// SPDX-License-Identifier: GPL-3.0-or-later
// A note: its heading, if it has one, and its text, as large as there is room
// for. So a few words can be read from across the room, and a long list fits.
import { useLayoutEffect, useRef } from "react";
import type { NoteSettings } from "../generated/NoteSettings";
import type { Box } from "./geometry";
import { heading, lines, Nothing, Panel } from "./Panel";

const SIZES = [32, 26, 21, 17.5, 15, 13];
const LINE = 1.4;

export function NoteBlock({ id, note, box }: { id: string; note: NoteSettings; box: Box }) {
  const room = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      if (!room.current || !text.current) return;
      const { clientWidth, clientHeight } = room.current;
      const { style } = text.current;
      for (const px of SIZES) {
        style.fontSize = `${px}px`;
        style.webkitLineClamp = "none";
        if (text.current.offsetHeight <= clientHeight && text.current.scrollWidth <= clientWidth) return;
      }
      // Too long even so: what fits, and an ellipsis.
      style.webkitLineClamp = String(Math.max(1, Math.floor(clientHeight / (SIZES.at(-1)! * LINE))));
    };
    fit();
    // The page is drawn before its fonts are there.
    void document.fonts?.ready.then(fit);
  });
  return (
    <Panel name={`note-${id}`} box={box}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, height: "100%" }}>
        {note.name.trim() !== "" && <div style={{ ...heading, ...lines(1), flex: "none" }}>{note.name}</div>}
        <div ref={room} style={{ flex: "1 1 0", minHeight: 0, overflow: "hidden" }}>
          {note.name.trim() === "" && note.text.trim() === "" ? (
            <Nothing>An empty note</Nothing>
          ) : (
            <div ref={text} style={{ ...lines(1), lineHeight: LINE, whiteSpace: "pre-wrap" }}>
              {note.text}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
