import sanitizeHtml from "sanitize-html";

export const ALLOWED_IMAGE_EXTS = ["png", "jpg", "jpeg", "webp"] as const;
export const ALLOWED_CERTIFICATE_EXTS = ["png", "jpg", "jpeg", "webp", "pdf"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Server-side HTML allowlist sanitizer for blog/devlog prose.
 * Strips scripts, event handlers, iframes, objects, styles, and unsafe URI schemes
 * while preserving clean editorial formatting from Quill or Markdown.
 */
export function sanitizeBlogHtml(dirtyHtml: string): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") return "";

  const cleaned = sanitizeHtml(dirtyHtml, {
    allowedTags: [
      "h1",
      "h2",
      "h3",
      "h4",
      "p",
      "br",
      "hr",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "blockquote",
      "ul",
      "ol",
      "li",
      "pre",
      "code",
      "a",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "span",
      "div",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel", "class"],
      img: ["src", "alt", "width", "height", "class"],
      "*": ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["http", "https"],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const nextAttribs = { ...attribs };
        if (nextAttribs.target === "_blank") {
          nextAttribs.rel = "noopener noreferrer";
        }
        return { tagName, attribs: nextAttribs };
      },
    },
  });

  // Normalize Quill non-breaking spaces (&nbsp; / \u00A0) to regular spaces so prose wraps naturally at word boundaries
  return cleaned
    .replace(/&nbsp;/gi, " ")
    .replace(/\u00a0/g, " ");
}

/**
 * Escapes and normalizes a single-line YAML double-quoted frontmatter string.
 */
export function sanitizeYamlString(value: unknown, maxLen = 300): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, maxLen)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
}

/**
 * Validates file extension allowlist and decoded base64 byte size before
 * committing uploaded assets to GitHub.
 */
export function validateUploadFile(
  fileName: string,
  fileBase64: string,
  allowedExts: readonly string[],
  maxBytes = MAX_UPLOAD_BYTES
): { ok: true; ext: string; cleanBase64: string } | { ok: false; error: string } {
  if (typeof fileName !== "string" || !fileName.includes(".")) {
    return { ok: false, error: "Invalid file name or missing file extension." };
  }

  const ext = fileName.split(".").pop()?.trim().toLowerCase() || "";
  if (!/^[a-z0-9]+$/.test(ext) || !allowedExts.includes(ext)) {
    return {
      ok: false,
      error: `Unsupported file type ".${ext || "unknown"}". Allowed formats: ${allowedExts.join(", ")}.`,
    };
  }

  if (typeof fileBase64 !== "string" || !fileBase64.trim()) {
    return { ok: false, error: "Uploaded file payload is empty." };
  }

  const cleanBase64 = fileBase64.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+=*$/.test(cleanBase64)) {
    return { ok: false, error: "Uploaded file data is malformed." };
  }

  const padding = cleanBase64.endsWith("==") ? 2 : cleanBase64.endsWith("=") ? 1 : 0;
  const decodedBytes = Math.floor((cleanBase64.length * 3) / 4) - padding;
  if (decodedBytes <= 0 || decodedBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return { ok: false, error: `File exceeds the maximum allowed size of ${maxMb} MB.` };
  }

  return { ok: true, ext, cleanBase64 };
}
