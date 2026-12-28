// SPDX-License-Identifier: GPL-3.0-or-later
// Adding, changing, moving or deleting a card on a board: the box that opens
// from the board's page. Cards are saved at once, like events, or with the board when it is new.
import { useState } from "react";
import type { BoardSettings } from "../generated/BoardSettings";
import type { CardSpot } from "./cards";
import { Dialog, Select } from "./ui";

/** `from` is the card being changed, null for a new one; `to` is where it goes. */
export type CardDraft = { from: CardSpot | null; to: CardSpot; title: string };

export function CardDialog({ draft, boards, busy, onSave, onDelete, onClose }: { draft: CardDraft; boards: { id: string; board: BoardSettings }[]; busy: boolean; onSave: (title: string, to: CardSpot) => void; onDelete: () => void; onClose: () => void }) {
  const [title, setTitle] = useState(draft.title);
  const [to, setTo] = useState(draft.to);
  return (
    <Dialog
      title={draft.from ? "Edit card" : "New card"}
      onCancel={onClose}
      buttons={
        <>
          <button type="submit" form="card-form" className="btn accent" disabled={title.trim() === "" || busy}>
            Save
          </button>
          {draft.from && (
            <button type="button" className="btn danger" disabled={busy} onClick={onDelete}>
              Delete
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </>
      }
    >
      <form
        id="card-form"
        className="stack"
        style={{ gap: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) onSave(title.trim(), to);
        }}
      >
        <div>
          <label htmlFor="card-title" className="label">
            Card
          </label>
          <input id="card-title" className="field" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Email my supervisor, laundry…" />
        </div>
        <div>
          <label htmlFor="card-column" className="label">
            Column
          </label>
          <Select
            id="card-column"
            value={`${to.board}/${to.column}`}
            onChange={(e) => {
              const [board, column] = e.target.value.split("/");
              // Back in its own column, the card keeps its place.
              const home = draft.to.board === board && draft.to.column === Number(column);
              setTo(home ? draft.to : { board, column: Number(column), card: null });
            }}
          >
            {boards.flatMap(({ id, board }) =>
              board.columns.map((c, i) => (
                <option key={`${id}/${i}`} value={`${id}/${i}`}>
                  {`${board.name} · ${c.name}`}
                </option>
              )),
            )}
          </Select>
        </div>
      </form>
    </Dialog>
  );
}
