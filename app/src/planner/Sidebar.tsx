// SPDX-License-Identifier: GPL-3.0-or-later
// The sidebar: everything there is, always in sight and one click away. It is the
// only navigation. The options of what is open come under it, but only when they
// are asked for.
import type { ReactNode } from "react";
import type { LayoutItem } from "../generated/LayoutItem";
import { itemName, KINDS } from "./kinds";
import { GLYPH, Icon } from "./ui";

/** What is open: the whole desktop, what can be added to it, Backlith's settings, or a component by its id. */
export type View = "desktop" | "add" | "settings" | (string & {});

type Props = {
  items: LayoutItem[];
  view: View;
  /** Marked on the preview, but not open. */
  selected: string | null;
  /** A component with something wrong in its options, and what. */
  trouble: { id: string; what: string } | null;
  /** Whether the open component's options show; null when it has none of its own to open. */
  options: boolean | null;
  onOpen: (view: View) => void;
  onOptions: () => void;
  children: ReactNode;
};

export function Sidebar({ items, view, selected, trouble, options, onOpen, onOptions, children }: Props) {
  const row = (to: View, glyph: number, name: string) => (
    <div key={to} className="nav-row" data-selected={(view === "desktop" && selected === to) || undefined}>
      <button type="button" aria-current={view === to ? "page" : undefined} onClick={() => onOpen(to)}>
        <Icon glyph={glyph} />
        <span className="name">{name}</span>{" "}
        {trouble?.id === to && (
          <span className="bad" title={trouble.what} role="img" aria-label={trouble.what}>
            <Icon glyph={GLYPH.error} />
          </span>
        )}
      </button>
      {view === to && options !== null && (
        <button type="button" className="options" aria-expanded={options} onClick={onOptions}>
          Options
        </button>
      )}
    </div>
  );
  return (
    <aside className="sidebar">
      <nav aria-label="Your desktop">
        {row("desktop", GLYPH.desktop, "My desktop")}
        {KINDS.flatMap(({ kind, glyph }) => items.filter((i) => i.item.kind === kind).map((i) => row(i.id, glyph, itemName(i))))}
        {row("add", GLYPH.add, "Add a component")}
      </nav>
      {/* A new one for each view, so that it starts at its top. */}
      <section key={`options of ${view}`} className="details" aria-label="Options">
        {children}
      </section>
      <nav aria-label="Backlith">{row("settings", GLYPH.settings, "Settings")}</nav>
    </aside>
  );
}
