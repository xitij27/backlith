// SPDX-License-Identifier: GPL-3.0-or-later
// The planner's pane: one of five tabs (or four setup steps) at a time. The
// calendars Backlith reads, the calendar's style, the icon zones, the
// background, and events added by hand.
import { useEffect, useRef, useState } from "react";
import type { Api } from "../api";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannerState } from "../generated/PlannerState";
import type { ZoneSettings } from "../generated/ZoneSettings";
import { toFraction } from "../render/geometry";
import { CalendarSettings } from "./CalendarSettings";
import { MY_EVENTS_FILE } from "./EventPlanner";
import { findFreeSpot } from "./geometry";
import { readBytes, SourcesPanel } from "./SourcesPanel";
import { GLYPH, Icon, Note, PaneHeading, Section } from "./ui";

export const TABS = [
  { id: "calendars", label: "Calendars" },
  { id: "style", label: "Style" },
  { id: "layout", label: "Layout" },
  { id: "background", label: "Background" },
  { id: "events", label: "Events" },
] as const;
export type Tab = (typeof TABS)[number]["id"];
/** First run's steps: adding events is for later, not part of setting up. */
export const SETUP_TABS = TABS.filter((t) => t.id !== "events");

type Props = { tab: Tab; api: Api; state: PlannerState; layout: Layout; selectedId: string | null; onSelect: (id: string) => void; setLayout: (l: Layout) => void; reload: () => Promise<void> };

function zoneOf(item: LayoutItem): ZoneSettings | null {
  return item.item.kind === "iconZone" ? item.item : null;
}

export function SidePanel(props: Props) {
  switch (props.tab) {
    case "calendars":
      return (
        <>
          <PaneHeading title="Add your calendars">Backlith shows your week from every calendar you add here. These changes take effect straight away.</PaneHeading>
          <SourcesPanel api={props.api} state={props.state} reload={props.reload} />
        </>
      );
    case "style":
      return <StylePane {...props} />;
    case "layout":
      return <LayoutPane {...props} />;
    case "background":
      return <BackgroundPane {...props} />;
    case "events":
      return <EventsPane {...props} />;
  }
}

function EventsPane({ state }: Props) {
  const mine = state.settings.calendars.find((c) => c.kind.kind === "schedule" && c.kind.file === MY_EVENTS_FILE);
  return (
    <>
      <PaneHeading title="Add your own events">Drag down a day in the week on the left to choose a time, then name the event. Click one of your events to change or delete it.</PaneHeading>
      <Note>Your events go into a calendar called “My events”, shown on your wallpaper straight away. They stay on this computer: Backlith doesn't add them to Google, Outlook or any other calendar.</Note>
      {mine && !mine.enabled && <Note tone="error">“My events” is switched off on the Calendars tab, so these events don't show on your wallpaper.</Note>}
      <Note>For a timetable with repeating events, ask an LLM to write it and paste it on the Calendars tab.</Note>
    </>
  );
}

function StylePane({ layout, setLayout }: Props) {
  const calendar = layout.items.find((i) => i.item.kind === "calendar");
  return (
    <>
      <PaneHeading title="Choose a style">How your week is drawn. The preview shows each choice straight away.</PaneHeading>
      {calendar && calendar.item.kind === "calendar" ? (
        <CalendarSettings settings={calendar.item} onChange={(s) => setLayout({ ...layout, items: layout.items.map((i) => (i.id === calendar.id ? { ...i, item: { kind: "calendar", ...s } } : i)) })} />
      ) : (
        <Note>There is no calendar on this layout.</Note>
      )}
    </>
  );
}

function LayoutPane({ state, layout, selectedId, onSelect, setLayout }: Props) {
  const [noRoom, setNoRoom] = useState(false);
  const zones = layout.items.filter((i) => i.item.kind === "iconZone");
  const selected = zones.find((i) => i.id === selectedId);
  const zone = selected ? zoneOf(selected) : null;

  const setZone = (id: string, patch: Partial<ZoneSettings>) =>
    setLayout({ ...layout, items: layout.items.map((i) => (i.id === id ? { ...i, item: { ...(i.item as { kind: "iconZone" } & ZoneSettings), ...patch } } : i)) });

  const addZone = () => {
    const spot = findFreeSpot(layout, state.workArea, state.grid);
    if (!spot) {
      setNoRoom(true);
      return;
    }
    setNoRoom(false);
    let n = zones.length + 1;
    while (layout.items.some((i) => i.id === `zone-${n}`)) n += 1;
    setLayout({
      ...layout,
      items: [...layout.items, { id: `zone-${n}`, rect: toFraction(spot, state.workArea), item: { kind: "iconZone", name: `Zone ${n}`, takesNewIcons: zones.length === 0, iconOrder: [] } }],
    });
    onSelect(`zone-${n}`);
  };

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
      <PaneHeading title="Arrange your screen">Drag the calendar and the icon zones on the preview, and drag their edges to resize them. When you apply, your desktop icons move into the zones so they never cover the calendar.</PaneHeading>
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
        {noRoom && <Note tone="error">No free space for a new zone. Make room first.</Note>}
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
            <label className="cluster" style={{ gap: 12, minHeight: 32 }}>
              <input type="checkbox" className="check" checked={zone.takesNewIcons} disabled={zone.takesNewIcons} onChange={() => takeNewIcons(selected.id)} />
              New icons go here
            </label>
            {zone.takesNewIcons && zones.length > 1 && <p className="caption">To send new icons elsewhere, select another zone and tick this there.</p>}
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
    </>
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
