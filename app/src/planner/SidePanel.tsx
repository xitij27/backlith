// SPDX-License-Identifier: GPL-3.0-or-later
// The planner's pane: one of four tabs (or setup steps) at a time. The
// calendars Backlith reads, the calendar's style, the icon zones and boards,
// and the background.
import { useEffect, useRef, useState } from "react";
import type { Api } from "../api";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannerState } from "../generated/PlannerState";
import type { ZoneSettings } from "../generated/ZoneSettings";
import { toFraction } from "../render/geometry";
import { CalendarSettings } from "./CalendarSettings";
import { boardSize, findFreeSpot, makeRoom, placeIcons } from "./geometry";
import { readBytes, SourcesPanel, type LinkDraft } from "./SourcesPanel";
import { GLYPH, Icon, Note, PaneHeading, Section, Select } from "./ui";

export const TABS = [
  { id: "calendars", label: "Calendars" },
  { id: "style", label: "Style" },
  { id: "layout", label: "Layout" },
  { id: "background", label: "Background" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

type Props = { tab: Tab; api: Api; state: PlannerState; layout: Layout; selectedId: string | null; onSelect: (id: string) => void; setLayout: (l: Layout) => void; reload: () => Promise<void>; linkDraft?: LinkDraft; setLinkDraft?: (d: LinkDraft) => void; onPlaceIcons?: () => void };

function zoneOf(item: LayoutItem): ZoneSettings | null {
  return item.item.kind === "iconZone" ? item.item : null;
}

export function SidePanel(props: Props) {
  switch (props.tab) {
    case "calendars":
      return (
        <>
          <PaneHeading title="Add your calendars">Backlith shows your week from every calendar you add here. These changes take effect straight away.</PaneHeading>
          <SourcesPanel api={props.api} state={props.state} reload={props.reload} linkDraft={props.linkDraft} setLinkDraft={props.setLinkDraft} />
        </>
      );
    case "style":
      return <StylePane {...props} />;
    case "layout":
      return <LayoutPane {...props} />;
    case "background":
      return <BackgroundPane {...props} />;
  }
}

function StylePane({ layout, setLayout }: Props) {
  const calendar = layout.items.find((i) => i.item.kind === "calendar");
  return (
    <>
      <PaneHeading title="Choose a style">How your week is drawn. The preview shows each choice at once; press Apply to put it on your wallpaper.</PaneHeading>
      {calendar && calendar.item.kind === "calendar" ? (
        <CalendarSettings settings={calendar.item} onChange={(s) => setLayout({ ...layout, items: layout.items.map((i) => (i.id === calendar.id ? { ...i, item: { kind: "calendar", ...s } } : i)) })} />
      ) : (
        <Note>There is no calendar on this layout.</Note>
      )}
    </>
  );
}

function LayoutPane({ state, layout, selectedId, onSelect, setLayout, onPlaceIcons }: Props) {
  /** What the last Add did for room: narrowed the calendar, or found none. */
  const [room, setRoom] = useState<{ what: "zone" | "board"; made: boolean } | null>(null);
  /** The board just added, whose name is to be typed first. */
  const [added, setAdded] = useState<string | null>(null);
  const zones = layout.items.filter((i) => i.item.kind === "iconZone");
  const boards = layout.items.flatMap((i) => (i.item.kind === "board" ? [{ id: i.id, name: i.item.name }] : []));
  const selected = zones.find((i) => i.id === selectedId);
  const zone = selected ? zoneOf(selected) : null;

  const setZone = (id: string, patch: Partial<ZoneSettings>) =>
    setLayout({ ...layout, items: layout.items.map((i) => (i.id === id ? { ...i, item: { ...(i.item as { kind: "iconZone" } & ZoneSettings), ...patch } } : i)) });

  /** Adds a block in free space. The calendar often fills the screen: then it is narrowed to make room. */
  const add = (what: "zone" | "board", id: string, item: LayoutItem["item"], size?: { w: number; h: number }) => {
    const spot = findFreeSpot(layout, state.workArea, state.grid, size);
    const place = spot ? { layout, spot } : makeRoom(layout, state.workArea, state.grid, size);
    setRoom(spot ? null : { what, made: place !== null });
    if (!place) return;
    setLayout({ ...place.layout, items: [...place.layout.items, { id, rect: toFraction(place.spot, state.workArea), item }] });
    onSelect(id);
  };
  const addZone = () => {
    let n = zones.length + 1;
    while (layout.items.some((i) => i.id === `zone-${n}`)) n += 1;
    add("zone", `zone-${n}`, { kind: "iconZone", name: `Zone ${n}`, takesNewIcons: zones.length === 0, iconOrder: [] });
  };
  const addBoard = () => {
    // Never an id used before: cards are saved by it, and the old board may still be on the wallpaper.
    const id = `board-${Date.now().toString(36)}`;
    setAdded(id);
    add("board", id, { kind: "board", name: `Board ${boards.length + 1}`, columns: ["To do", "Doing", "Done"].map((name) => ({ name, cards: [] })) }, boardSize(state.grid));
  };
  const roomNote = (what: "zone" | "board") =>
    room?.what === what &&
    (room.made ? (
      <Note tone="good">The calendar was made narrower to fit the new {what}. Drag its edge on the preview to change that.</Note>
    ) : (
      <Note tone="error">There's no free space for a new {what}. Drag an edge of the calendar inward on the preview to make room, then add the {what} again.</Note>
    ));

  const takeNewIcons = (id: string) =>
    setLayout({ ...layout, items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, takesNewIcons: i.id === id } } : i)) });

  const removeZone = (id: string) => {
    const gone = layout.items.find((i) => i.id === id);
    const items = layout.items.filter((i) => i.id !== id);
    if (gone && zoneOf(gone)?.takesNewIcons) {
      const heir = items.find((i) => i.item.kind === "iconZone");
      if (heir && heir.item.kind === "iconZone") heir.item = { ...heir.item, takesNewIcons: true };
    }
    setLayout({ ...layout, items });
  };

  return (
    <>
      <PaneHeading title="Arrange your screen">Drag the calendar, boards and icon zones on the preview, and drag their edges to resize them. Drag an icon from one zone to another to move it. When you apply, your desktop icons move into the zones so they never cover the rest.</PaneHeading>
      {state.iconsLeftAlone && (
        <Note
          tone="info"
          action={
            onPlaceIcons && (
              <button type="button" className="btn" onClick={onPlaceIcons}>
                Place my icons
              </button>
            )
          }
        >
          As you chose, Backlith leaves your icons where Windows puts them, so they may cover your calendar.
        </Note>
      )}
      <Section title="Icon zones">
        {zones.length > 0 && (
          <div
            className="card"
            role="listbox"
            aria-label="Icon zones"
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const at = zones.findIndex((z) => z.id === selectedId);
              const next = zones[Math.min(zones.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)))];
              onSelect(next.id);
              e.currentTarget.querySelector<HTMLElement>(`[data-zone="${next.id}"]`)?.focus();
            }}
          >
            {zones.map((z, i) => {
              const s = zoneOf(z)!;
              const current = selected ? z.id === selected.id : i === 0;
              return (
                <div
                  key={z.id}
                  data-zone={z.id}
                  role="option"
                  aria-selected={z.id === selectedId}
                  tabIndex={current ? 0 : -1}
                  className="row zone-row"
                  onClick={() => onSelect(z.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    onSelect(z.id);
                  }}
                >
                  <span className="grow">{s.name}</span>
                  {s.takesNewIcons && <span className="caption">New icons go here</span>}
                </div>
              );
            })}
          </div>
        )}
        <div>
          <button type="button" className="btn" onClick={addZone}>
            <Icon glyph={GLYPH.add} />
            Add icon zone
          </button>
        </div>
        {roomNote("zone")}
      </Section>
      {selected && zone ? (
        <Section title="Selected zone">
          <div className="card stack" style={{ padding: 16, gap: 12 }}>
            <div>
              <label htmlFor="zone-name" className="label">
                Zone name
              </label>
              <input id="zone-name" className="field" value={zone.name} onChange={(e) => setZone(selected.id, { name: e.target.value })} />
            </div>
            {zones.length > 1 && <ZoneIcons {...{ state, layout, setLayout }} zoneId={selected.id} />}
            {zone.takesNewIcons ? (
              <p className="caption">New icons on your desktop go into this zone.{zones.length > 1 && " To send them elsewhere, select another zone."}</p>
            ) : (
              <div>
                <button type="button" className="btn" onClick={() => takeNewIcons(selected.id)}>
                  Put new icons here
                </button>
              </div>
            )}
            <div>
              <button type="button" className="btn danger" onClick={() => removeZone(selected.id)}>
                <Icon glyph={GLYPH.delete} />
                Remove zone
              </button>
            </div>
          </div>
        </Section>
      ) : (
        zones.length > 0 && <Note>Select a zone here or on the preview to rename it or choose where new icons go.</Note>
      )}
      <Section title="Boards">
        <p className="hint">A board keeps what you have going on in one part of your life, such as an internship, the house or your studies: to do, doing and done.</p>
        {boards.length > 0 && (
          <div className="card">
            {boards.map((b) => (
              <div key={b.id} className="row">
                <div className="grow">
                  <input
                    className="field"
                    aria-label="Board name"
                    autoFocus={b.id === added}
                    onFocus={(e) => b.id === added && e.target.select()}
                    value={b.name}
                    onChange={(e) => setLayout({ ...layout, items: layout.items.map((i) => (i.id === b.id && i.item.kind === "board" ? { ...i, item: { ...i.item, name: e.target.value } } : i)) })}
                  />
                </div>
                <button type="button" className="btn subtle square danger" aria-label={`Remove ${b.name}`} onClick={() => setLayout({ ...layout, items: layout.items.filter((i) => i.id !== b.id) })}>
                  <Icon glyph={GLYPH.delete} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div>
          <button type="button" className="btn" onClick={addBoard}>
            <Icon glyph={GLYPH.add} />
            Add board
          </button>
        </div>
        {roomNote("board")}
        {boards.length > 0 && (
          <p className="caption">
            {boards.every((b) => state.settings.layout.items.some((i) => i.id === b.id)) ? "Add and move cards with Edit boards, above the preview." : "Press Apply to put it on your wallpaper. Then add cards with Edit boards, above the preview."}
          </p>
        )}
      </Section>
    </>
  );
}

/** The selected zone's icons, each with "Move to", so icons can change zones without dragging. */
function ZoneIcons({ state, layout, setLayout, zoneId }: Pick<Props, "state" | "layout" | "setLayout"> & { zoneId: string }) {
  const lists = placeIcons(layout, state.icons, state.workArea, state.grid).lists;
  const here = lists.get(zoneId) ?? [];
  const others = layout.items.filter((i) => i.item.kind === "iconZone" && i.id !== zoneId);
  const moveTo = (iconId: string, target: string) => {
    const next = new Map([...lists].map(([z, ids]) => [z, ids.filter((x) => x !== iconId)]));
    next.set(target, [...(next.get(target) ?? []), iconId]);
    setLayout({ ...layout, items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, iconOrder: next.get(i.id) ?? [] } } : i)) });
  };
  if (here.length === 0) return <p className="caption">No icons here yet. Drag icons in on the preview, or move them here from another zone.</p>;
  return (
    <div className="stack" style={{ gap: 4 }}>
      <p className="label">Icons in this zone</p>
      {here.map((id) => {
        const icon = state.icons.find((i) => i.id === id);
        return (
          <div key={id} className="cluster" style={{ gap: 8, justifyContent: "space-between" }}>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{icon?.name ?? id}</span>
            <span style={{ width: 160, flex: "none" }}>
              <Select aria-label={`Move ${icon?.name ?? id} to`} value="" onChange={(e) => e.target.value && moveTo(id, e.target.value)}>
                <option value="">Move to…</option>
                {others.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.item.kind === "iconZone" ? z.item.name : z.id}
                  </option>
                ))}
              </Select>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function BackgroundPane({ api, layout, setLayout }: Props) {
  const [pictureError, setPictureError] = useState<string | null>(null);
  const base = layout.base;
  // The last picture and colour chosen, so switching back and forth keeps them.
  const [lastPicture, setLastPicture] = useState(base.kind === "image" ? base.path : null);
  const [lastColor, setLastColor] = useState(base.kind === "color" ? base.hex : "#0D1117");
  const fileInput = useRef<HTMLInputElement>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const loadRecent = () => void api.recentPictures?.().then(setRecent, () => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(loadRecent, [api]);
  const useImage = (path: string) => {
    setLastPicture(path);
    setLayout({ ...layout, base: { kind: "image", path } });
  };
  const useColor = (hex: string) => {
    setLastColor(hex);
    setLayout({ ...layout, base: { kind: "color", hex } });
  };
  const choosePicture = async (file: File | undefined) => {
    if (!file) return;
    setPictureError(null);
    try {
      const extension = (file.name.split(".").pop() ?? "").toLowerCase();
      useImage(await api.saveBasePicture(await readBytes(file), extension));
      loadRecent();
    } catch (e) {
      setPictureError(typeof e === "string" ? e : String(e));
    }
  };
  return (
    <>
      <PaneHeading title="Choose a background">What shows behind your calendar. It changes when you apply.</PaneHeading>
      <div className="card" role="radiogroup" aria-label="Background">
        <div className="row">
          <input
            type="radio"
            className="radio"
            name="base"
            id="base-picture"
            checked={base.kind === "image"}
            onChange={() => {
              const pick = lastPicture ?? recent[0];
              if (pick) useImage(pick);
              else fileInput.current?.click();
            }}
          />
          <div className="grow">
            <label htmlFor="base-picture">Picture</label>
            <p className="caption">{lastPicture ? `${base.kind === "image" ? "In use: " : ""}${lastPicture.split(/[\\/]/).pop()}` : "PNG, JPEG, BMP or WebP"}</p>
          </div>
          <label>
            <span className="btn">{lastPicture ? "Change…" : "Choose picture…"}</span>
            <input ref={fileInput} type="file" aria-label="Choose picture…" accept="image/png,image/jpeg,image/bmp,image/webp" onChange={(e) => void choosePicture(e.target.files?.[0])} className="visually-hidden" />
          </label>
        </div>
        {recent.length > 0 && (
          <div className="recent">
            <p className="caption" id="recent-label">
              Recent pictures
            </p>
            <div className="cluster" role="group" aria-labelledby="recent-label">
              {recent.map((path) => {
                const name = path.split(/[\\/]/).pop() ?? path;
                return (
                  <button key={path} type="button" className="thumb" aria-label={`Use ${name}`} aria-pressed={base.kind === "image" && base.path === path} title={name} onClick={() => useImage(path)}>
                    {api.assetUrl && <img src={api.assetUrl(path)} alt="" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="row">
          <input type="radio" className="radio" name="base" id="base-color" checked={base.kind === "color"} onChange={() => useColor(lastColor)} />
          <div className="grow">
            <label htmlFor="base-color">Solid colour</label>
            {base.kind === "color" && <p className="caption">In use</p>}
          </div>
          <input type="color" className="swatch" aria-label="Pick a colour" value={lastColor} onChange={(e) => useColor(e.target.value)} style={{ padding: 2 }} />
        </div>
      </div>
      {pictureError && <Note tone="error">{pictureError}</Note>}
    </>
  );
}
