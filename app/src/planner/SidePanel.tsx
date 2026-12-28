// SPDX-License-Identifier: GPL-3.0-or-later
// The planner's pane, and the way around it: the components on the desktop, all
// as equals, with the background and the components to add. Clicking one opens
// its page, with everything about it, while the stage shows that one alone. The
// setup steps show the same parts in order.
import { useEffect, useRef, useState } from "react";
import type { Api } from "../api";
import type { CalendarToolSettings } from "../generated/CalendarToolSettings";
import type { Layout } from "../generated/Layout";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannerState } from "../generated/PlannerState";
import { toFraction } from "../render/geometry";
import { CalendarSettings } from "./CalendarSettings";
import { MY_EVENTS_FILE } from "./EventDialog";
import { boardSize, findFreeSpot, largestFreeSpot, makeRoom, placeIcons } from "./geometry";
import { KINDS, itemName, type Kind } from "./kinds";
import { readBytes, SourcesPanel, type LinkDraft } from "./SourcesPanel";
import { GLYPH, Icon, Note, PaneHeading, Section, Select } from "./ui";

/** The setup's steps, in order. "calendars" and "style" are about the calendar, so without one they are left out. */
export const STEPS = [
  { id: "components", label: "Components" },
  { id: "calendars", label: "Calendars" },
  { id: "style", label: "Style" },
  { id: "background", label: "Background" },
] as const;
/** What the pane shows. After setup that is "components", with one's own page over the list, or "background". */
export type Page = (typeof STEPS)[number]["id"];

/** The calendar as it starts out: CalendarToolSettings::default() in crates/backlith-core/src/layout.rs. */
const NEW_CALENDAR: CalendarToolSettings = { style: "timeGrid", week: { mode: "thisWeek", days: 7, showWeekend: true, fullDayMinutes: 480 }, calendarIds: [], showTitles: true, dayStartHour: 7, dayEndHour: 22 };
/** How many of your coming events the calendar's page lists before "Show all". */
const FEW_EVENTS = 3;

type Props = {
  page: Page;
  /** The component whose page is open, over the list of them. */
  open?: LayoutItem;
  /** The first run: the steps' headings show here. */
  setup?: boolean;
  api: Api;
  state: PlannerState;
  layout: Layout;
  selectedId: string | null;
  /** The ids of components with unapplied changes, and "background". */
  unapplied?: Set<string>;
  setLayout: (l: Layout) => void;
  /** Marks a component on the preview and in the list. */
  onSelect: (id: string) => void;
  /** Shows a component's own page, or without an id the page itself. */
  onShow: (page: Page, id?: string) => void;
  onRemove: (item: LayoutItem) => void;
  /** Your own coming events. */
  events?: { title: string; when: string; onOpen: () => void }[];
  onNewEvent?: () => void;
  onNewCard?: () => void;
  onPlaceIcons?: () => void;
  reload: () => Promise<void>;
  linkDraft?: LinkDraft;
  setLinkDraft?: (d: LinkDraft) => void;
};

/** The component just added, and whether the calendar was narrowed for it. */
type Added = { id: string; narrowed: boolean };

export function SidePanel(props: Props) {
  const [added, setAdded] = useState<Added | null>(null);
  switch (props.page) {
    case "components":
      return props.open ? <ItemPage key={props.open.id} {...props} open={props.open} isNew={added?.id === props.open.id} onSeen={() => setAdded(null)} /> : <ItemList {...props} added={added} setAdded={setAdded} />;
    case "calendars":
      return (
        <>
          <PaneHeading title="Add your calendars">Backlith shows your days from every calendar you add here.</PaneHeading>
          <SourcesPanel {...props} />
        </>
      );
    case "style":
      return (
        <>
          <PaneHeading title="Choose a style">How your days are drawn. The preview shows each choice at once.</PaneHeading>
          <CalendarStyle {...props} />
        </>
      );
    case "background":
      return <BackgroundPane {...props} />;
  }
}

const count = (n: number, noun: string) => (n === 1 ? `1 ${noun}` : `${n} ${noun}s`);

function ItemList({ setup, state, layout, selectedId, unapplied, setLayout, onSelect, onShow, added, setAdded }: Props & { added: Added | null; setAdded: (a: Added) => void }) {
  /** The kind that couldn't be added, as the screen is full. */
  const [noRoom, setNoRoom] = useState<Kind | null>(null);
  const icons = placeIcons(layout, state.icons, state.workArea, state.grid).lists;
  const isNew = layout.items.find((i) => i.id === added?.id);

  const summary = ({ id, item }: LayoutItem): string => {
    switch (item.kind) {
      case "calendar": {
        const shown = state.settings.calendars.filter((c) => c.enabled).length;
        const days = item.week.mode === "thisWeek" ? "This week" : item.week.days === 1 ? "Today" : `Next ${item.week.days} days`;
        return `${days} · ${shown === 0 ? "no calendars" : count(shown, "calendar")}`;
      }
      case "board": {
        const cards = item.columns.reduce((n, c) => n + c.cards.length, 0);
        return `Board · ${cards === 0 ? "no cards yet" : count(cards, "card")}`;
      }
      case "iconZone":
        return `Icon zone · ${count(icons.get(id)?.length ?? 0, "icon")}`;
    }
  };

  /** Puts a new component in free space, marked there and in the list. The calendar often fills the screen: then it is narrowed to make room. */
  const add = (kind: Kind) => {
    const { workArea, grid } = state;
    const n = layout.items.filter((i) => i.item.kind === kind).length + 1;
    const item: LayoutItem["item"] =
      kind === "calendar"
        ? // Taken off but not applied yet, it comes back as it was.
          (state.settings.layout.items.find((i) => i.item.kind === kind)?.item ?? { kind, ...NEW_CALENDAR })
        : kind === "board"
          ? { kind, name: `Board ${n}`, columns: ["To do", "Doing", "Done"].map((name) => ({ name, cards: [] })) }
          : { kind, name: `Zone ${n}`, takesNewIcons: n === 1, iconOrder: [] };
    const size = kind === "board" ? boardSize(grid) : undefined;
    const spot = kind === "calendar" ? largestFreeSpot(layout, workArea, grid) : findFreeSpot(layout, workArea, grid, size);
    const place = spot ? { layout, spot } : makeRoom(layout, workArea, grid, size);
    setNoRoom(place ? null : kind);
    if (!place) return;
    // Never an id used before: cards are saved by it, and the old board may still be on the wallpaper.
    const id = `${kind}-${Date.now().toString(36)}`;
    setLayout({ ...place.layout, items: [...place.layout.items, { id, rect: toFraction(place.spot, workArea), item }] });
    setAdded({ id, narrowed: !spot });
    onSelect(id);
  };

  const row = (id: string, glyph: number, name: string, about: string, onClick: () => void) => (
    <button key={id} type="button" className="row item-row" aria-current={id === selectedId || undefined} onClick={onClick}>
      <Icon glyph={glyph} />
      <span className="grow">
        <span className="titled">
          <span>{name}</span>
          {unapplied?.has(id) && <span className="mark" role="img" aria-label="not applied yet" />}
        </span>
        <span className="caption">{about}</span>
      </span>
      <Icon glyph={GLYPH.chevronRight} />
    </button>
  );

  return (
    <>
      <PaneHeading title={setup ? "Choose your components" : undefined}>
        {setup ? "Pick what you want on your desktop, then drag each one into place on the preview. You can change all of it later." : layout.items.length > 0 ? "Click one to edit it." : "Nothing here yet. Add your first component below."}
      </PaneHeading>
      <div className="stack">
        {layout.items.length > 0 && <div className="card rows">{KINDS.flatMap(({ kind, glyph }) => layout.items.filter((i) => i.item.kind === kind).map((i) => row(i.id, glyph, itemName(i), summary(i), () => onShow("components", i.id))))}</div>}
        {/* In setup the background is a step of its own. */}
        {!setup && <div className="card rows">{row("background", GLYPH.picture, "Background", layout.base.kind === "image" ? "A picture" : "A solid colour", () => onShow("background"))}</div>}
      </div>
      <Section title="Add a component">
        <div className="choices">
          {KINDS.map(({ kind, label, about, drawing: Drawing }) => {
            // One calendar at most (TwoCalendars in layout.rs), and as many boards and zones as fit.
            const there = kind === "calendar" && layout.items.some((i) => i.item.kind === kind);
            return (
              <button key={kind} type="button" className="choice" disabled={there} onClick={() => add(kind)}>
                <Drawing />
                <span className="titled">
                  <Icon glyph={there ? GLYPH.check : GLYPH.add} />
                  <span>
                    {!there && <span className="visually-hidden">Add</span>} {label}
                  </span>
                </span>
                <span className="caption">{there ? "On your desktop" : about}</span>
              </button>
            );
          })}
        </div>
        {noRoom ? (
          <Note tone="error">There's no free space for {noRoom === "calendar" ? "the calendar" : noRoom === "board" ? "another board" : "another icon zone"}. Make a component smaller on the preview, or remove one, then add it again.</Note>
        ) : (
          isNew && (
            <Note tone="good">
              Added {itemName(isNew)}. Click it above to edit it, or drag it into place on the preview.{added?.narrowed && " The calendar was made narrower to fit it."}
            </Note>
          )
        )}
      </Section>
    </>
  );
}

/** What removing a component takes with it, or leaves, said beside the button. */
function goesWith({ item }: LayoutItem): string | null {
  if (item.kind === "calendar") return "Your calendars and events are kept, and events still remind you.";
  if (item.kind === "iconZone") return "Its icons stay on your desktop.";
  const cards = item.columns.reduce((n, c) => n + c.cards.length, 0);
  return cards === 0 ? null : `Its ${count(cards, "card")} ${cards === 1 ? "goes" : "go"} with it.`;
}

/** Everything about one component: what's in it, its settings, and taking it off the desktop. */
function ItemPage(props: Props & { open: LayoutItem; /** Just added, so its name is the first thing to type. */ isNew: boolean; onSeen: () => void }) {
  const { open, isNew, onSeen, layout, setLayout, onRemove, onNewCard } = props;
  const { item } = open;
  // Once a page has been opened, the list no longer has to say what was added.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(onSeen, []);
  return (
    <>
      {item.kind !== "calendar" && (
        <div>
          <label htmlFor="item-name" className="label">
            Name
          </label>
          <input
            id="item-name"
            className="field"
            autoFocus={isNew}
            onFocus={(e) => isNew && e.target.select()}
            value={item.name}
            onChange={(e) => setLayout({ ...layout, items: layout.items.map((i) => (i.id === open.id ? { ...i, item: { ...item, name: e.target.value } } : i)) })}
          />
        </div>
      )}
      {item.kind === "calendar" && (
        <>
          <YourEvents {...props} />
          <SourcesPanel {...props} />
          <Section title="Style">
            <p className="hint">You see each choice at once. Press Apply to put it on your wallpaper.</p>
            <CalendarStyle {...props} />
          </Section>
        </>
      )}
      {item.kind === "board" && (
        <div>
          <button type="button" className="btn" onClick={onNewCard}>
            <Icon glyph={GLYPH.add} />
            New card
          </button>
        </div>
      )}
      {item.kind === "iconZone" && <ZoneSettings {...props} takesNewIcons={item.takesNewIcons} />}
      <div className="stack remove">
        {/* A zone can be moved with its page open; for the others the stage shows only what's in them. */}
        {item.kind !== "iconZone" && <p className="hint">To move or resize it, go back and drag it on the preview.</p>}
        <div>
          <button type="button" className="btn danger" onClick={() => onRemove(open)}>
            <Icon glyph={GLYPH.delete} />
            Remove from desktop
          </button>
        </div>
        {goesWith(open) && <p className="caption">{goesWith(open)}</p>}
      </div>
    </>
  );
}

/** The events you added yourself, so that every one can be reached without a pointer, or weeks ahead. */
function YourEvents({ state, events = [], onNewEvent }: Props) {
  const [all, setAll] = useState(false);
  const off = state.settings.calendars.some((c) => c.kind.kind === "schedule" && c.kind.file === MY_EVENTS_FILE && !c.enabled);
  return (
    <Section title="Your events">
      {events.length > 0 && (
        <div className="card rows">
          {(all ? events : events.slice(0, FEW_EVENTS)).map((e, i) => (
            <button key={i} type="button" className="row item-row" onClick={e.onOpen}>
              <span className="grow">
                <span className="titled">
                  <span>{e.title}</span>
                </span>
                <span className="caption">{e.when}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="cluster">
        <button type="button" className="btn" onClick={onNewEvent}>
          <Icon glyph={GLYPH.add} />
          New event
        </button>
        {events.length > FEW_EVENTS && !all && (
          <button type="button" className="btn subtle" onClick={() => setAll(true)}>
            Show all {events.length}
          </button>
        )}
      </div>
      {off && <Note tone="error">“My events” is switched off below, so your events don't show and don't remind you.</Note>}
    </Section>
  );
}

function CalendarStyle({ layout, setLayout }: Pick<Props, "layout" | "setLayout">) {
  const calendar = layout.items.find((i) => i.item.kind === "calendar");
  if (calendar?.item.kind !== "calendar") return null;
  return <CalendarSettings settings={calendar.item} onChange={(s) => setLayout({ ...layout, items: layout.items.map((i) => (i.id === calendar.id ? { ...i, item: { kind: "calendar", ...s } } : i)) })} />;
}

function ZoneSettings({ open, takesNewIcons, state, layout, setLayout, onPlaceIcons }: Props & { open: LayoutItem; takesNewIcons: boolean }) {
  const several = layout.items.filter((i) => i.item.kind === "iconZone").length > 1;
  return (
    <>
      {state.iconsLeftAlone ? (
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
          As you chose, Backlith leaves your icons where Windows puts them, so they may cover your components.
        </Note>
      ) : (
        <Note>When you apply, your desktop icons move into their zones, so they never cover your other components.</Note>
      )}
      {takesNewIcons ? (
        <Note>New icons on your desktop go into this zone.{several && " To send them elsewhere, open another zone."}</Note>
      ) : (
        <div>
          <button
            type="button"
            className="btn"
            onClick={() => setLayout({ ...layout, items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, takesNewIcons: i.id === open.id } } : i)) })}
          >
            Put new icons here
          </button>
        </div>
      )}
      {several && (
        <Section title="Icons in this zone">
          <ZoneIcons {...{ state, layout, setLayout }} zoneId={open.id} />
        </Section>
      )}
    </>
  );
}

/** A zone's icons, each with "Move to", so icons can change zones without dragging. */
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

function BackgroundPane({ setup, api, layout, setLayout }: Props) {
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
      <PaneHeading title={setup ? "Choose a background" : undefined}>What shows behind your components. It changes when you apply.</PaneHeading>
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
