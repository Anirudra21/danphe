"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Redo2,
  Undo2,
} from "lucide-react";
import "./rich-text-editor.css";

interface RichTextEditorProps {
  /** Accessible label for the editable area. */
  label: string;
  /** Sanitized-on-save HTML. */
  value: string;
  onChange: (html: string) => void;
  /**
   * Bump this value to force-sync an externally changed `value` into the
   * editor (e.g. restoring a draft). Regular keystrokes do NOT re-sync.
   */
  resetKey?: number | string;
  error?: string;
  disabled?: boolean;
}

/**
 * Tiptap rich-text editor with a sticky toolbar (Bold, Italic, H2, H3, lists,
 * Link, Undo/Redo). Output HTML is a small whitelist that the API sanitizes
 * again with sanitize-html before persisting.
 */
export function RichTextEditor({
  label,
  value,
  onChange,
  resetKey,
  error,
  disabled = false,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // StarterKit v3 bundles Link — disable it and register our own config.
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
    ],
    content: value || "<p></p>",
    immediatelyRender: false,
    editable: !disabled,
    editorProps: {
      attributes: {
        class: "admin-richtext-content",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor: current }) => {
      onChangeRef.current(current.getHTML());
    },
  });

  // Keep editable in sync when the disabled prop changes.
  useEffect(() => {
    if (editor) editor.setEditable(!disabled);
  }, [editor, disabled]);

  // Force-sync external content changes (draft restore / post-save sanitize).
  useEffect(() => {
    if (!editor) return;
    const incoming = value ?? "";
    if (editor.getHTML() !== incoming) {
      editor.commands.setContent(incoming || "<p></p>", { emitUpdate: false });
    }
    // value is intentionally not a dependency — only resetKey triggers syncs.
  }, [resetKey, editor]);

  function openLinkPopover() {
    if (!editor) return;
    const existing = editor.getAttributes("link").href;
    setLinkUrl(typeof existing === "string" ? existing : "");
    setLinkOpen(true);
  }

  function applyLink(event: React.FormEvent) {
    event.preventDefault();
    if (!editor) return;
    const url = linkUrl.trim();
    if (url) {
      const href = /^https?:\/\//i.test(url) || /^mailto:/i.test(url) ? url : `https://${url}`;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setLinkOpen(false);
  }

  function removeLink() {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
  }

  const toolbarButton =
    "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50";

  return (
    <div className={`admin-richtext ${error ? "admin-richtext-error" : ""}`}>
      <div
        className="admin-richtext-toolbar sticky top-14 z-10 flex flex-wrap items-center gap-0.5 rounded-t-lg border-b border-border bg-card px-1.5 py-1"
        role="toolbar"
        aria-label={`${label} formatting`}
      >
        <button
          type="button"
          title="Bold"
          aria-label="Bold"
          aria-pressed={editor?.isActive("bold") ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={`${toolbarButton} ${editor?.isActive("bold") ? "bg-accent text-accent-foreground" : ""}`}
        >
          <Bold className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          title="Italic"
          aria-label="Italic"
          aria-pressed={editor?.isActive("italic") ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={`${toolbarButton} ${editor?.isActive("italic") ? "bg-accent text-accent-foreground" : ""}`}
        >
          <Italic className="h-4 w-4" aria-hidden />
        </button>
        <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        <button
          type="button"
          title="Heading 2"
          aria-label="Heading 2"
          aria-pressed={editor?.isActive("heading", { level: 2 }) ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`${toolbarButton} ${editor?.isActive("heading", { level: 2 }) ? "bg-accent text-accent-foreground" : ""}`}
        >
          <Heading2 className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          title="Heading 3"
          aria-label="Heading 3"
          aria-pressed={editor?.isActive("heading", { level: 3 }) ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`${toolbarButton} ${editor?.isActive("heading", { level: 3 }) ? "bg-accent text-accent-foreground" : ""}`}
        >
          <Heading3 className="h-4 w-4" aria-hidden />
        </button>
        <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        <button
          type="button"
          title="Bullet list"
          aria-label="Bullet list"
          aria-pressed={editor?.isActive("bulletList") ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          className={`${toolbarButton} ${editor?.isActive("bulletList") ? "bg-accent text-accent-foreground" : ""}`}
        >
          <List className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          title="Numbered list"
          aria-label="Numbered list"
          aria-pressed={editor?.isActive("orderedList") ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          className={`${toolbarButton} ${editor?.isActive("orderedList") ? "bg-accent text-accent-foreground" : ""}`}
        >
          <ListOrdered className="h-4 w-4" aria-hidden />
        </button>
        <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        <Popover open={linkOpen} onOpenChange={setLinkOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="Link"
              aria-label="Link"
              aria-pressed={editor?.isActive("link") ?? false}
              disabled={!editor}
              onClick={openLinkPopover}
              className={`${toolbarButton} ${editor?.isActive("link") ? "bg-accent text-accent-foreground" : ""}`}
            >
              <Link2 className="h-4 w-4" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="start">
            <form onSubmit={applyLink} className="flex flex-col gap-2">
              <label htmlFor="richtext-link-url" className="text-xs font-medium text-foreground">
                Link URL
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id="richtext-link-url"
                  type="text"
                  inputMode="url"
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  autoComplete="off"
                />
                <Button type="submit" size="sm">
                  Apply
                </Button>
                {editor?.isActive("link") ? (
                  <Button type="button" size="sm" variant="outline" onClick={removeLink}>
                    <Link2Off className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Links get rel=&quot;noopener noreferrer&quot; when saved.
              </p>
            </form>
          </PopoverContent>
        </Popover>
        <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        <button
          type="button"
          title="Undo"
          aria-label="Undo"
          disabled={!editor || !editor.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
          className={toolbarButton}
        >
          <Undo2 className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          title="Redo"
          aria-label="Redo"
          disabled={!editor || !editor.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
          className={toolbarButton}
        >
          <Redo2 className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <EditorContent editor={editor} />
      {error ? (
        <p className="px-3 py-2 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
