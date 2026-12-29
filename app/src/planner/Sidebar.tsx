// SPDX-License-Identifier: GPL-3.0-or-later
// The sidebar: everything there is, always in sight and one click away. It is the
// only navigation. A component's row is also where it is renamed and taken off
// the desktop, as in a Windows folder: a click on the name of the open one, or
// F2, lets you type it, and the cross or Delete removes it. The options of the
// open calendar come under the list, but only when they are asked for.
import { useEffect, useRef, type ReactNode } from "react";
import type { LayoutItem } from "../generated/LayoutItem";
import { itemName, KINDS } from "./kinds";
import { Cross, GLYPH, Icon, NameField } from "./ui";

/** What is open: the whole desktop, what can be added to it, Backlith's settings, or a component by its id. */
export type View = "desktop" | "add" | "settings" | (string & {});

type Props = {
  items: LayoutItem[];
  view: View;
  /** Marked on the preview, but not open. */
  selected: string | null;
  /** The component whose name is being typed. */
  naming: string | null;
  /** A component with something wrong in its options, and what. */
  trouble: { id: string; what: string } | null;
  /** Whether the open component's options show; null when it has none to open. */
  options: boolean | null;
  onOpen: (view: View) => void;
  onOptions: () => void;
  onNaming: (item: LayoutItem) => void;
  onRename: (item: LayoutItem, name: string) => void;
  onRemove: (item: LayoutItem) => void;
  children: ReactNode;
};

export function Sidebar({ items, view, selected, naming, trouble, options, onOpen, onOptions, onNaming, onRename, onRemove, children }: Props) {
  // In a small window the list gives way to the options under it, and what is open must not go out of sight.
  const list = useRef<HTMLElement>(null);
  useEffect(() => void list.current?.querySelector("[data-here]")?.scrollIntoView?.({ block: "nearest" }), [view, options]);
  const row = (to: View, glyph: number, name: string, item?: LayoutItem) => {
    const here = view === to;
    const rename = item && "name" in item.item ? () => onNaming(item) : undefined;
    return (
      <div key={to} className="nav-row" data-here={here || undefined} data-selected={(view === "desktop" && selected === to) || undefined}>
        {item && naming === to ? (
          <span>
            <Icon glyph={glyph} />
            <NameField name={name} label="Name" onDone={(typed) => onRename(item, typed)} />
          </span>
        ) : (
          <button
            type="button"
            aria-current={here ? "page" : undefined}
            aria-keyshortcuts={item && (rename ? "F2 Delete" : "Delete")}
            title={here && rename ? "Rename" : undefined}
            onClick={here && rename ? rename : () => onOpen(to)}
            onKeyDown={(e) => {
              if (e.key === "Delete" && item) onRemove(item);
              if (e.key === "F2") rename?.();
            }}
          >
            <Icon glyph={glyph} />
            <span className="name">{name}</span>{" "}
            {trouble?.id === to && (
              <span className="bad" title={trouble.what} role="img" aria-label={trouble.what}>
                <Icon glyph={GLYPH.error} />
              </span>
            )}
          </button>
        )}
        {here && options !== null && (
          <button type="button" className="options" aria-expanded={options} onClick={onOptions}>
            Options
          </button>
        )}
        {item && <Cross label={`Remove ${name}`} title="Remove from desktop" onClick={() => onRemove(item)} />}
      </div>
    );
  };
  return (
    <aside className="sidebar">
      <nav ref={list} aria-label="Your desktop">
        {row("desktop", GLYPH.desktop, "My desktop")}
        {KINDS.flatMap(({ kind, glyph }) => items.filter((i) => i.item.kind === kind).map((i) => row(i.id, glyph, itemName(i), i)))}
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
