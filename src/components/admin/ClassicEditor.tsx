"use client";

import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { useEffect, useState, useMemo } from "react";

interface ClassicEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export default function ClassicEditor({ value, onChange }: ClassicEditorProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const modules = useMemo(
    () => ({
      toolbar: [
        [{ header: [1, 2, 3, 4, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ align: "" }, { align: "center" }, { align: "right" }, { align: "justify" }],
        [{ list: "ordered" }, { list: "bullet" }, "blockquote"],
        ["link", "image", "video"],
        ["clean"],
      ],
    }),
    []
  );

  if (!mounted) {
    return (
      <div className="h-[480px] rounded-xl bg-neutral-50 border border-neutral-200 animate-pulse" />
    );
  }

  return (
    <div
      data-lenis-prevent
      className="bg-white text-black quill-dark-text quill-editorial-shell"
    >
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
      />
    </div>
  );
}
