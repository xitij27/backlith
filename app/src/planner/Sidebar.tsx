// SPDX-License-Identifier: GPL-3.0-or-later
// The sidebar: everything there is, always in sight and one click away, and
// under it the options of what is open. It is the only navigation.
import type { ReactNode } from "react";
import logo from "../../icon-source.svg";
import type { LayoutItem } from "../generated/LayoutItem";
import { isDone } from "./cards";
import { itemName, KINDS } from "./kinds";
import { GLYPH, Icon } from "./ui";

/** What is open: the whole desktop, its background, Backlith's settings, or a component by its id. */
export type View = "desktop" | "background" | "settings" | (string & {});

export function Brand() {
  return (
    <div className="brand">
      <img src={logo} alt="" width={28} height={28} />
      <h1>Backlith</h1>
    </div>
  );
}

export function Sidebar({ items, view, selected, onOpen, onAdd, children }: { items: LayoutItem[]; view: View; /** Marked on the preview, but not open. */ selected: string | null; onOpen: (view: View) => void; onAdd: () => void; children: ReactNode }) {
  const row = (to: View, glyph: number, name: string, count?: number) => (
    <button key={to} type="button" className="nav-row" aria-current={view === to ? "page" : undefined} data-selected={(view === "desktop" && selected === to) || undefined} onClick={() => onOpen(to)}>
      <Icon glyph={glyph} />
      <span className="name">{name}</span>{" "}
      {count ? (
        <span className="count" title={count === 1 ? "1 card to do" : `${count} cards to do`}>
          {count}
        </span>
      ) : null}
    </button>
  );
  const open = ({ item }: LayoutItem) => (item.kind === "board" ? item.columns.reduce((n, c, i) => (isDone(item, i) ? n : n + c.cards.length), 0) : undefined);
  return (
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Your desktop">
        {row("desktop", GLYPH.desktop, "My desktop")}
        <div className="nav-head">
          <h2>Components</h2>
          {/* The desktop's own options are what can be added. */}
          {view !== "desktop" && (
            <button type="button" className="btn quiet square" aria-label="Add a component" title="Add a component" onClick={onAdd}>
              <Icon glyph={GLYPH.add} />
            </button>
          )}
        </div>
        {KINDS.flatMap(({ kind, glyph }) => items.filter((i) => i.item.kind === kind).map((i) => row(i.id, glyph, itemName(i), open(i))))}
      </nav>
      {/* A new one for each view, so that it starts at its top. */}
      <section key={`options of ${view}`} className="details" aria-label="Options">
        {children}
      </section>
      <nav className="foot" aria-label="Background and settings">
        {row("background", GLYPH.picture, "Background")}
        {row("settings", GLYPH.settings, "Settings")}
      </nav>
    </aside>
  );
}
