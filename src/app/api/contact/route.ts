import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import nodemailer from "nodemailer";
import { escapeHtml } from "@/lib/urlSafety";
import { getContentRepoName, type GitHubMessageItem } from "@/lib/github";
import { CACHE_TAGS, invalidateOriginCache } from "@/lib/originPool";

export const dynamic = "force-dynamic";

async function archiveInquiryToGitHub(
  name: string,
  email: string,
  message: string
): Promise<boolean> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return false;

  const username = process.env.GITHUB_USERNAME || "ZAndrie";
  const repoName = getContentRepoName();
  const filePath = "messages/messages.json";
  const headers = {
    Accept: "application/vnd.github.v3+json",
    Authorization: `Bearer ${token}`,
    "User-Agent": "ZAndrie-Portfolio-Contact",
    "Content-Type": "application/json",
  };

  try {
    let sha: string | undefined;
    let list: GitHubMessageItem[] = [];

    const existingRes = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${filePath}`,
      { headers, cache: "no-store", signal: AbortSignal.timeout(5000) }
    );
    if (existingRes.ok) {
      const jsonData = await existingRes.json();
      sha = jsonData.sha;
      if (jsonData.content) {
        const decoded = Buffer.from(jsonData.content, "base64").toString("utf-8");
        const parsed = JSON.parse(decoded);
        if (Array.isArray(parsed)) list = parsed;
      }
    }

    const now = new Date().toISOString();
    const entry: GitHubMessageItem = {
      id: `msg-${Date.now()}`,
      name,
      email,
      message,
      status: "unread",
      notes: "",
      createdAt: now,
      updatedAt: now,
    };

    const nextList = [entry, ...list].slice(0, 500);

    const putRes = await fetch(
      `https://api.github.com/repos/${username}/${repoName}/contents/${filePath}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: `Record portfolio inquiry from ${name}`,
          content: Buffer.from(JSON.stringify(nextList, null, 2)).toString("base64"),
          sha,
          branch: "main",
        }),
        signal: AbortSignal.timeout(6000),
      }
    );

    if (putRes.ok) {
      invalidateOriginCache("messages");
      revalidateTag(CACHE_TAGS.messages, "max");
      revalidatePath("/admin/messages");
      revalidatePath("/admin");
      return true;
    }
  } catch (err) {
    console.warn("Non-blocking inbox archive failed:", err);
  }
  return false;
}

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const MAX_NAME_LEN = 120;
const MAX_EMAIL_LEN = 254;
const MAX_MESSAGE_LEN = 4000;

// In-memory sliding-window rate limiter per client IP (5 requests / 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;

  // Prevent unbounded growth under synthetic traffic
  if (rateBuckets.size > 500) {
    for (const [key, stamps] of rateBuckets.entries()) {
      const fresh = stamps.filter((t) => t > cutoff);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }

  const recent = (rateBuckets.get(ip) || []).filter((t) => t > cutoff);
  if (recent.length >= RATE_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    rateBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateBuckets.set(ip, recent);
  return { allowed: true };
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many messages sent recently. Please try again in a few minutes.",
        },
        {
          status: 429,
          headers: rate.retryAfterSec
            ? { "Retry-After": String(rate.retryAfterSec) }
            : undefined,
        }
      );
    }

    const body = await req.json();

    // Silent anti-bot honeypot field
    if (typeof body?.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({
        success: true,
        message: "Message received.",
      });
    }

    const rawName = typeof body?.name === "string" ? body.name.trim() : "";
    const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";
    const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";

    if (!rawName || !rawEmail || !rawMessage) {
      return NextResponse.json(
        { success: false, error: "Please provide your name, email, and message." },
        { status: 400 }
      );
    }

    if (
      rawName.length > MAX_NAME_LEN ||
      rawEmail.length > MAX_EMAIL_LEN ||
      rawMessage.length > MAX_MESSAGE_LEN
    ) {
      return NextResponse.json(
        { success: false, error: "One or more fields exceed the allowed length." },
        { status: 400 }
      );
    }

    // Block CR/LF header injection in subject/reply-to fields
    if (/[\r\n]/.test(rawName) || /[\r\n]/.test(rawEmail)) {
      return NextResponse.json(
        { success: false, error: "Invalid characters in name or email." },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(rawEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const name = rawName;
    const email = rawEmail;
    const message = rawMessage;
    const safeNameHtml = escapeHtml(name);
    const safeEmailHtml = escapeHtml(email);
    const safeMessageHtml = escapeHtml(message);

    const targetEmail =
      process.env.CONTACT_EMAIL || process.env.GMAIL_USER || "zandriebarraba.1305@gmail.com";
    let delivered = false;
    let deliveryMethod = "";

    // 1. Primary: Formspree (configured via environment variable only)
    const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT?.trim();
    if (formspreeEndpoint && /^https:\/\/formspree\.io\//i.test(formspreeEndpoint)) {
      try {
        const formspreeRes = await fetch(formspreeEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            message,
            _replyto: email,
            _subject: `New Portfolio Message from ${name}`,
          }),
        });

        if (formspreeRes.ok) {
          delivered = true;
          deliveryMethod = "formspree";
        }
      } catch (err) {
        console.warn("Formspree dispatch error:", err);
      }
    }

    // 2. Secondary: Direct Gmail SMTP using Nodemailer (if configured)
    if (!delivered && process.env.GMAIL_APP_PASSWORD) {
      try {
        const gmailUser = process.env.GMAIL_USER || "zandriebarraba.1305@gmail.com";
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: gmailUser,
            pass: process.env.GMAIL_APP_PASSWORD,
          },
        });

        await transporter.sendMail({
          from: `"Portfolio Contact Form" <${gmailUser}>`,
          to: targetEmail,
          replyTo: email,
          subject: `New Portfolio Message from ${name}`,
          text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
          html: `
            <div style="font-family: Arial, sans-serif; background-color: #f7f7f7; padding: 25px; color: #161616;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d4d4d4; overflow: hidden;">
                <div style="background-color: #161616; padding: 20px 25px; color: #f7f7f7;">
                  <h2 style="margin: 0; font-size: 18px; font-weight: 400; font-family: Georgia, 'Times New Roman', serif; color: #f7f7f7;">
                    New Portfolio Inquiry
                  </h2>
                </div>
                <div style="padding: 25px;">
                  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                    <tr>
                      <td style="padding: 8px 0; color: #666666; font-size: 12px; text-transform: uppercase; width: 120px;">Sender Name</td>
                      <td style="padding: 8px 0; color: #161616; font-size: 15px; font-weight: 600;">${safeNameHtml}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666666; font-size: 12px; text-transform: uppercase;">Sender Email</td>
                      <td style="padding: 8px 0; color: #161616; font-size: 15px;">
                        <a href="mailto:${safeEmailHtml}" style="color: #161616; text-decoration: underline;">${safeEmailHtml}</a>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666666; font-size: 12px; text-transform: uppercase;">Sent At</td>
                      <td style="padding: 8px 0; color: #4b4b4b; font-size: 13px;">${escapeHtml(
                        new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })
                      )} (PHT)</td>
                    </tr>
                  </table>

                  <div style="color: #666666; font-size: 12px; text-transform: uppercase; margin-bottom: 8px;">Message</div>
                  <div style="background-color: #f3f3f3; padding: 18px; font-size: 14px; line-height: 1.6; color: #161616; border-left: 3px solid #161616; white-space: pre-wrap;">${safeMessageHtml}</div>

                  <div style="margin-top: 25px; padding-top: 15px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #6e6e6e; text-align: center;">
                    Reply directly in your email client to respond to ${safeNameHtml}.
                  </div>
                </div>
              </div>
            </div>
          `,
        });

        delivered = true;
        deliveryMethod = "gmail-smtp";
      } catch (e) {
        console.warn("Gmail SMTP error:", e);
      }
    }

    // 3. Secondary: Resend API (configured via environment variable only)
    if (!delivered && process.env.RESEND_API_KEY) {
      try {
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Portfolio Contact <onboarding@resend.dev>",
            to: [targetEmail],
            reply_to: email,
            subject: `New Portfolio Message from ${name}`,
            text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
          }),
        });

        if (resendRes.ok) {
          delivered = true;
          deliveryMethod = "resend";
        }
      } catch (err) {
        console.warn("Resend dispatch error:", err);
      }
    }

    // 4. Fallback: Web3Forms API (configured via environment variable only — never hardcoded)
    const web3Key = process.env.WEB3FORMS_ACCESS_KEY?.trim();
    if (!delivered && web3Key) {
      try {
        const web3Res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: web3Key,
            name,
            email,
            message,
            subject: `New Portfolio Message from ${name}`,
            from_name: name,
          }),
        });

        const contentType = web3Res.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const web3Data = await web3Res.json();
          if (web3Data.success) {
            delivered = true;
            deliveryMethod = "web3forms";
          }
        }
      } catch (err) {
        console.warn("Web3Forms dispatch error:", err);
      }
    }

    // 5. Non-blocking archive into Admin Messages inbox (messages/messages.json in portfolio-contents)
    const archivedInInbox = await archiveInquiryToGitHub(name, email, message);

    if (delivered || archivedInInbox) {
      return NextResponse.json({
        success: true,
        message: "Message delivered successfully.",
        method: delivered ? deliveryMethod : "admin-inbox",
        archived: archivedInInbox,
      });
    }

    return NextResponse.json(
      {
        success: false,
        code: "NOT_CONFIGURED",
        error: "Email delivery service is not configured on the server.",
      },
      { status: 503 }
    );
  } catch (error: unknown) {
    console.error("Error sending contact message:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send message. Please try again." },
      { status: 500 }
    );
  }
}
