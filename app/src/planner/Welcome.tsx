// SPDX-License-Identifier: GPL-3.0-or-later
// The first start: one question, with the answer to see on the user's own
// screen beside it, and one button. Everything else can wait until it's there.
import { useState } from "react";
import { type Desk } from "./desk";
import { KINDS, withNew, without, type Kind } from "./kinds";
import { Brand } from "./Sidebar";
import { Problem } from "./ui";

export function Welcome({ desk, onStart }: { desk: Desk; onStart: () => void }) {
  const [busy, setBusy] = useState(false);
  const layout = desk.layout!;
  const state = desk.state!;
  const toggle = (kind: Kind) => {
    const there = layout.items.find((i) => i.item.kind === kind);
    const next = there ? without(layout, there) : withNew(kind, layout, state)?.layout;
    if (next) desk.edit(next);
  };
  const start = async () => {
    setBusy(true);
    if (await desk.begin()) onStart();
    else setBusy(false);
  };
  const arranges = state.autoArrange || state.alignToGrid;
  return (
    <aside className="sidebar welcome">
      <Brand />
      <div className="details">
        <h2>What would you like on your desktop?</h2>
        <p>Pick what you need. It shows on your screen beside this, and you can change all of it later.</p>
        <div className="kinds" role="group" aria-label="Components">
          {KINDS.map(({ kind, label, about, drawing: Drawing }) => (
            <label key={kind}>
              <Drawing />
              <span>
                {label}
                <span className="caption">{about}</span>
              </span>
              <input type="checkbox" role="switch" className="switch" checked={layout.items.some((i) => i.item.kind === kind)} onChange={() => toggle(kind)} />
            </label>
          ))}
        </div>
        {arranges && layout.items.some((i) => i.item.kind === "iconZone") && <p className="caption">For the icon zone, Backlith moves your icons and turns off Windows' own arranging. You can put them back at any time.</p>}
        {desk.status === "failed" && <Problem>{desk.problem}</Problem>}
      </div>
      <button type="button" className="btn main big" disabled={busy} onClick={() => void start()}>
        {busy ? "One moment…" : "Put it on my desktop"}
      </button>
    </aside>
  );
}
