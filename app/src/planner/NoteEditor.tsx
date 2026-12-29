// SPDX-License-Identifier: GPL-3.0-or-later
// A note, opened to write on. Its text is ready to type in at once, and what is
// typed is kept as it is typed, so there is nothing to save.
import { useEffect, useRef } from "react";
import type { NoteSettings } from "../generated/NoteSettings";

export function NoteEditor({ note, onChange, onDone }: { note: NoteSettings; onChange: (note: NoteSettings, key: string) => void; onDone: () => void }) {
  const text = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    text.current!.focus({ preventScroll: true });
    text.current!.setSelectionRange(text.current!.value.length, text.current!.value.length);
  }, []);
  return (
    <div className="board note" onKeyDown={(e) => e.key === "Escape" && onDone()}>
      <input
        className="board-name"
        aria-label="Heading"
        placeholder="Heading"
        value={note.name}
        onChange={(e) => onChange({ ...note, name: e.target.value }, "name")}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          text.current!.focus();
        }}
      />
      <textarea ref={text} className="note-text" aria-label="Text" placeholder="What do you want to keep in sight?" value={note.text} onChange={(e) => onChange({ ...note, text: e.target.value }, "text")} />
    </div>
  );
}
