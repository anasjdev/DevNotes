import DOMPurify from "dompurify";
import { marked } from "marked";
import { useMemo, useRef, useState } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

const highlight = (source: string) =>
  source
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/(^#{1,6}\s.*$)/gm, '<span class="syntax-heading">$1</span>')
    .replace(/(`[^`\n]+`)/g, '<span class="syntax-code">$1</span>')
    .replace(/(\*\*[^*\n]+\*\*|__[^_\n]+__)/g, '<span class="syntax-bold">$1</span>')
    .replace(/(\[[^\]]+\]\([^)]+\))/g, '<span class="syntax-link">$1</span>');

export default function MarkdownEditor({ value, onChange }: Props) {
  const [mode, setMode] = useState<"write" | "preview">("write");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const syntaxRef = useRef<HTMLPreElement>(null);
  const preview = useMemo(
    () => DOMPurify.sanitize(marked.parse(value, { async: false }) as string),
    [value],
  );

  const toggleMode = () => setMode((current) => (current === "write" ? "preview" : "write"));

  return (
    <section className="editor-shell" aria-label="Markdown editor">
      <div className="editor-toolbar">
        <span className="editor-mode">{mode === "write" ? "Write" : "Preview"}</span>
        <button className="quiet-button" onClick={toggleMode} title="Toggle preview (Ctrl/⌘ + E)">
          {mode === "write" ? "Preview" : "Write"}
          <kbd>⌘E</kbd>
        </button>
      </div>
    <div className="editor-wrap">
      {mode === "write" ? (
        <>
          <pre ref={syntaxRef} className="syntax-layer" aria-hidden="true">
            <span dangerouslySetInnerHTML={{ __html: highlight(value) }} />
            {"\n"}
          </pre>
          <textarea
            ref={textareaRef}
            className="markdown-input"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onScroll={(event) => {
              if (syntaxRef.current) {
                syntaxRef.current.scrollTop = event.currentTarget.scrollTop;
                syntaxRef.current.scrollLeft = event.currentTarget.scrollLeft;
              }
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e") {
                event.preventDefault();
                toggleMode();
              }
            }}
            spellCheck
            aria-label="Markdown note"
            autoFocus
          />
        </>
      ) : (
        <article
          className="markdown-preview"
          dangerouslySetInnerHTML={{ __html: preview }}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e") {
              event.preventDefault();
              toggleMode();
            }
          }}
          tabIndex={0}
        />
      )}
    </div>
    </section>
  );
}
