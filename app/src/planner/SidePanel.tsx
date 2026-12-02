// SPDX-License-Identifier: GPL-3.0-or-later
// The planner's side panel: the calendar's settings, icon zones, and the
// calendars Backlith reads.
import { useState } from "react";
import type { Api } from "../api";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannerState } from "../generated/PlannerState";
import type { ZoneSettings } from "../generated/ZoneSettings";
import { toFraction } from "../render/geometry";
import { CalendarSettings } from "./CalendarSettings";
import { findFreeSpot } from "./geometry";
import { readBytes, SourcesPanel } from "./SourcesPanel";
import { field, Note, primary, secondary, Section } from "./ui";

type Props = { api: Api; state: PlannerState; layout: Layout; selectedId: string | null; setLayout: (l: Layout) => void; reload: () => Promise<void> };

function zoneOf(item: LayoutItem): ZoneSettings | null {
  return item.item.kind === "iconZone" ? item.item : null;
}

export function SidePanel({ api, state, layout, selectedId, setLayout, reload }: Props) {
  const [noRoom, setNoRoom] = useState(false);
  const [undoNote, setUndoNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const choosePicture = async (file: File | undefined) => {
    if (!file) return;
    setPictureError(null);
    try {
      const extension = (file.name.split(".").pop() ?? "").toLowerCase();
      const path = await api.saveBasePicture(await readBytes(file), extension);
      setLayout({ ...layout, base: { kind: "image", path } });
    } catch (e) {
      setPictureError(typeof e === "string" ? e : String(e));
    }
  };
  const base = layout.base;
  const setStartAtSignIn = async (on: boolean) => {
    setStartError(null);
    try {
      await api.setStartAtSignIn(on);
      await reload();
    } catch (e) {
      setStartError(typeof e === "string" ? e : String(e));
    }
  };
  const undo = async (run: () => Promise<void>, done: string) => {
    try {
      await run();
      setUndoNote({ ok: true, text: done });
      await reload();
    } catch (e) {
      setUndoNote({ ok: false, text: typeof e === "string" ? e : String(e) });
    }
  };
  const calendar = layout.items.find((i) => i.item.kind === "calendar");
  const selected = layout.items.find((i) => i.id === selectedId && i.item.kind === "iconZone");
  const zones = layout.items.filter((i) => i.item.kind === "iconZone");

  const setItem = (id: string, f: (i: LayoutItem) => LayoutItem) => setLayout({ ...layout, items: layout.items.map((i) => (i.id === id ? f(i) : i)) });
  const setZone = (id: string, patch: Partial<ZoneSettings>) => setItem(id, (i) => ({ ...i, item: { ...(i.item as { kind: "iconZone" } & ZoneSettings), ...patch } }));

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

  const zone = selected ? zoneOf(selected) : null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {calendar && calendar.item.kind === "calendar" && (
        <Section title="Calendar">
          <CalendarSettings settings={calendar.item} onChange={(s) => setItem(calendar.id, (i) => ({ ...i, item: { kind: "calendar", ...s } }))} />
        </Section>
      )}
      <Section title="Icon zones">
        {selected && zone ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label htmlFor="zone-name" style={{ fontSize: 14 }}>
              Zone name
            </label>
            <input id="zone-name" value={zone.name} onChange={(e) => setZone(selected.id, { name: e.target.value })} style={field} />
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, minHeight: 32 }}>
              <input type="checkbox" checked={zone.takesNewIcons} disabled={zone.takesNewIcons} onChange={() => takeNewIcons(selected.id)} style={{ width: 20, height: 20 }} />
              New icons go here
            </label>
            <div>
              <button type="button" style={secondary} onClick={() => removeZone(selected.id)}>
                Remove zone
              </button>
            </div>
          </div>
        ) : (
          <Note>Select a zone on the screen to rename it or choose where new icons go.</Note>
        )}
        <div>
          <button type="button" style={primary} onClick={addZone}>
            Add icon zone
          </button>
        </div>
        {noRoom && <Note tone="error">No free space for a new zone. Make room first.</Note>}
      </Section>
      <SourcesPanel api={api} state={state} reload={reload} />
      <Section title="Background">
        <Note>{base.kind === "image" ? `A picture: ${base.path.split(/[\\/]/).pop()}` : `A solid colour: ${base.hex}`}. It changes at Apply.</Note>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ ...secondary, position: "relative", display: "inline-flex", alignItems: "center" }}>
            Choose picture…
            <input type="file" accept="image/png,image/jpeg,image/bmp,image/webp" onChange={(e) => void choosePicture(e.target.files?.[0])} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
          </label>
          <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 14 }}>
            <input type="color" value={base.kind === "color" ? base.hex : "#0D1117"} onChange={(e) => setLayout({ ...layout, base: { kind: "color", hex: e.target.value } })} style={{ width: 44, height: 32, border: "none", background: "transparent" }} />
            Solid colour
          </label>
        </div>
        {pictureError && <Note tone="error">{pictureError}</Note>}
      </Section>
      <Section title="Backlith">
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, cursor: "pointer" }}>
          <input type="checkbox" checked={state.settings.startAtSignIn} onChange={(e) => void setStartAtSignIn(e.target.checked)} style={{ width: 18, height: 18 }} />
          Start Backlith when I sign in to Windows
        </label>
        {startError && <Note tone="error">{startError}</Note>}
      </Section>
      <Section title="Undo">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" style={secondary} onClick={() => void undo(api.putIconsBack, "Your icons are back where they were.")}>
            Put my icons back
          </button>
          <button type="button" style={secondary} onClick={() => void undo(api.restoreWallpaper, "Your old wallpaper is back. Backlith is paused until you resume it from the tray.")}>
            Restore my old wallpaper
          </button>
        </div>
        {undoNote && <Note tone={undoNote.ok ? "good" : "error"}>{undoNote.text}</Note>}
      </Section>
    </div>
  );
}
