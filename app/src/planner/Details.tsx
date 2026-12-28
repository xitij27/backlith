// SPDX-License-Identifier: GPL-3.0-or-later
// The lower part of the sidebar: the options of whatever is open. For the whole
// desktop, that is what can be added to it.
import { useEffect, useRef, useState } from "react";
import type { Api } from "../api";
import type { CalendarSource } from "../generated/CalendarSource";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { SourceStatus } from "../generated/SourceStatus";
import { CalendarLook } from "./CalendarLook";
import { asColumns, asList, isList } from "./cards";
import { readBytes, upcoming } from "./Connect";
import { errorText, type Desk } from "./desk";
import { MY_EVENTS_FILE, whenIs } from "./events";
import { placeIcons } from "./geometry";
import { BoardDrawing, itemName, KINDS, ListDrawing, withItem, type Kind } from "./kinds";
import { PALETTE } from "./palette";
import { GLYPH, Icon, Looks, Problem, Section, Select, Toggle } from "./ui";

type Of<K extends Kind> = LayoutItem & { item: { kind: K } };
export const isKind = <K extends Kind>(item: LayoutItem | undefined, kind: K): item is Of<K> => item?.item.kind === kind;

export function DesktopDetails({ desk, onAdd, noRoom }: { desk: Desk; onAdd: (kind: Kind) => void; noRoom: Kind | null }) {
  // One calendar at most (TwoCalendars in layout.rs); boards and zones, as many as fit.
  const there = desk.layout!.items.some((i) => i.item.kind === "calendar");
  return (
    <Section title="Add a component">
      <div className="kinds" role="group" aria-label="Add a component">
        {KINDS.filter((k) => !(k.kind === "calendar" && there)).map(({ kind, label, about, drawing: Drawing }) => (
          <button key={kind} type="button" onClick={() => onAdd(kind)}>
            <Drawing />
            <span>
              {label}
              <span className="caption">{about}</span>
            </span>
            <Icon glyph={GLYPH.add} />
          </button>
        ))}
      </div>
      {noRoom && <Problem>Your desktop is full. Make something smaller by dragging its edge, or remove something, and try again.</Problem>}
    </Section>
  );
}

function Remove({ children, onRemove }: { children?: string; onRemove: () => void }) {
  return (
    <div className="remove">
      <button type="button" className="btn quiet danger" onClick={onRemove}>
        <Icon glyph={GLYPH.delete} />
        Remove from desktop
      </button>
      {children && <p className="caption">{children}</p>}
    </div>
  );
}

/** One calendar: its colour, name and switch, with the rest behind a click on it. */
function Source({ source, status, api, desk }: { source: CalendarSource; status?: SourceStatus; api: Api; desk: Desk }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(source.name);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const isMine = source.kind.kind === "schedule" && source.kind.file === MY_EVENTS_FILE;
  const run = async (work: Promise<void>) => {
    try {
      await work;
      setProblem(null);
    } catch (e) {
      setProblem(errorText(e));
    }
    await desk.reload();
  };
  const update = (patch: Partial<Pick<CalendarSource, "name" | "color" | "enabled">>) => {
    const next = { ...source, ...patch };
    void run(api.updateSource(source.id, next.name, next.color, next.enabled));
  };
  const rename = () => (name.trim() && name.trim() !== source.name ? update({ name: name.trim() }) : setName(source.name));
  return (
    <li>
      <div className="source">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} title="Change its name or colour">
          <span className="dot" style={{ background: source.color }} />
          <span>
            {source.name}
            {status && !status.ok && status.message && <span className="caption bad">{status.message}</span>}
          </span>
        </button>
        <input type="checkbox" role="switch" className="switch" aria-label={`Show ${source.name}`} checked={source.enabled} onChange={() => update({ enabled: !source.enabled })} />
      </div>
      {open && (
        <div className="source-more">
          {status && <p className="caption">{status.ok ? upcoming(status.eventCount) : "Backlith keeps showing the last copy it got. Check your internet connection. If it goes on, remove this calendar and connect it again."}</p>}
          <label>
            Name
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && rename()} />
          </label>
          <div className="swatches" role="group" aria-label="Colour">
            {PALETTE.map(({ hex, name: colour }) => (
              <button key={hex} type="button" aria-label={colour} title={colour} aria-pressed={hex === source.color} onClick={() => update({ color: hex })} style={{ background: hex }} />
            ))}
          </div>
          {sure ? (
            <div className="ask" role="alert">
              <p>{isMine ? "Every event you added in Backlith goes with it, for good." : "You can connect it again later."}</p>
              <button type="button" className="btn danger" onClick={() => void run(api.removeSource(source.id))}>
                Remove {isMine ? "all my events" : "it"}
              </button>
              {/* The focus brings it into sight, and rests on the safe answer. */}
              <button type="button" className="btn quiet" autoFocus onClick={() => setSure(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" className="btn quiet danger" onClick={() => setSure(true)}>
              <Icon glyph={GLYPH.delete} />
              Remove this calendar
            </button>
          )}
        </div>
      )}
      {problem && <Problem>{problem}</Problem>}
    </li>
  );
}

export function CalendarDetails({ desk, api, open, locale, onConnect, onEvent, onRemove }: { desk: Desk; api: Api; open: Of<"calendar">; locale?: string; onConnect: () => void; onEvent: (event: PlannedEvent) => void; onRemove: () => void }) {
  const { calendars } = desk.state!.settings;
  const statuses = new Map(desk.state!.sources.map((s) => [s.id, s]));
  const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD
  const coming = desk.events.filter((e) => (e.repeat ? !e.until || e.until >= today : e.date >= today));
  return (
    <>
      <Section title="Calendars">
        {calendars.length > 0 && (
          <ul className="sources">
            {calendars.map((c) => (
              <Source key={c.id} source={c} status={statuses.get(c.id)} api={api} desk={desk} />
            ))}
          </ul>
        )}
        <button type="button" className="btn" onClick={onConnect}>
          <Icon glyph={GLYPH.add} />
          Connect a calendar
        </button>
      </Section>
      <Section title="Look">
        <CalendarLook settings={open.item} onChange={(s, key) => desk.edit(withItem(desk.layout!, open.id, { ...s, kind: "calendar" }), key)} />
      </Section>
      {coming.length > 0 && (
        <details className="more">
          <summary>Your coming events ({coming.length})</summary>
          <ul className="coming">
            {coming.map((e, i) => (
              <li key={i}>
                <button type="button" onClick={() => onEvent(e)}>
                  {e.title}
                  <span className="caption">{whenIs(e, locale)}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Remove onRemove={onRemove}>Your calendars and events are kept, and events still remind you.</Remove>
    </>
  );
}

function Name({ desk, open, autoFocus }: { desk: Desk; open: Of<"board"> | Of<"iconZone">; autoFocus?: boolean }) {
  return (
    <label>
      Name
      <input className="field" autoFocus={autoFocus} onFocus={(e) => autoFocus && e.target.select()} value={open.item.name} onChange={(e) => desk.edit(withItem(desk.layout!, open.id, { ...open.item, name: e.target.value }), `${open.id} name`)} />
    </label>
  );
}

export function BoardDetails({ desk, open, onSaid, onRemove }: { desk: Desk; open: Of<"board">; /** Hears what a change took away. */ onSaid: (said: string) => void; onRemove: () => void }) {
  const cards = open.item.columns.reduce((n, c) => n + c.cards.length, 0);
  const list = isList(open.item);
  const done = list ? 0 : open.item.columns.at(-1)!.cards.length;
  const theDone = done === 1 ? "the card that is done" : `the ${done} cards that are done`;
  return (
    <>
      <Name desk={desk} open={open} />
      <Section title="Look">
        <Looks
          label="Look"
          looks={[
            { value: "list", label: "One list", drawing: ListDrawing },
            { value: "columns", label: "Columns", drawing: BoardDrawing },
          ]}
          value={list ? "list" : "columns"}
          onChange={(look) => {
            desk.edit(withItem(desk.layout!, open.id, { ...(look === "list" ? asList : asColumns)(open.item), kind: "board" }));
            if (done > 0) onSaid(`“${itemName(open)}” is one list now, without ${theDone}.`);
          }}
        />
        {done > 0 && <p className="caption">One list shows only what's to do, so {theDone} would go.</p>}
      </Section>
      <Remove onRemove={onRemove}>{cards === 0 ? undefined : cards === 1 ? "Its card goes with it." : `Its ${cards} cards go with it.`}</Remove>
    </>
  );
}

export function ZoneDetails({ desk, open, isNew, onRemove }: { desk: Desk; open: Of<"iconZone">; isNew: boolean; onRemove: () => void }) {
  const layout = desk.layout!;
  const { icons, workArea, grid } = desk.state!;
  const lists = placeIcons(layout, icons, workArea, grid).lists;
  const here = lists.get(open.id) ?? [];
  const others = layout.items.filter((i) => isKind(i, "iconZone") && i.id !== open.id);
  const moveTo = (icon: string, zone: string) => {
    const next = new Map([...lists].map(([z, ids]) => [z, ids.filter((x) => x !== icon)]));
    next.set(zone, [...(next.get(zone) ?? []), icon]);
    desk.edit({ ...layout, items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, iconOrder: next.get(i.id) ?? [] } } : i)) });
  };
  const [placing, setPlacing] = useState(false);
  return (
    <>
      <Name desk={desk} open={open} autoFocus={isNew} />
      {!desk.iconsFollow ? (
        <div className="ask">
          <p>Your icons are still where Windows keeps them. Backlith can place them in this zone and move them along with it. You can put them back in Settings.</p>
          <button
            type="button"
            className="btn main"
            disabled={placing}
            onClick={() => {
              setPlacing(true);
              void desk.placeIcons().finally(() => setPlacing(false));
            }}
          >
            Place my icons here
          </button>
        </div>
      ) : open.item.takesNewIcons ? (
        <p className="caption">New icons on your desktop go into this zone.</p>
      ) : (
        <button type="button" className="btn" onClick={() => desk.edit({ ...layout, items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, takesNewIcons: i.id === open.id } } : i)) })}>
          Put new icons here
        </button>
      )}
      {desk.iconsFollow && others.length > 0 && here.length > 0 && (
        <Section title="Icons here">
          <ul className="icons">
            {here.map((id) => {
              const name = icons.find((i) => i.id === id)?.name ?? id;
              return (
                <li key={id}>
                  <span>{name}</span>
                  <Select aria-label={`Move ${name} to`} value="" onChange={(e) => e.target.value && moveTo(id, e.target.value)}>
                    <option value="">Move to…</option>
                    {others.map((z) => (
                      <option key={z.id} value={z.id}>
                        {itemName(z)}
                      </option>
                    ))}
                  </Select>
                </li>
              );
            })}
          </ul>
        </Section>
      )}
      <Remove onRemove={onRemove}>Its icons stay on your desktop.</Remove>
    </>
  );
}

export function BackgroundDetails({ desk, api }: { desk: Desk; api: Api }) {
  const { base } = desk.layout!;
  const [problem, setProblem] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const load = () => void api.recentPictures().then(setRecent, () => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [api]);
  const use = (path: string) => desk.edit({ ...desk.layout!, base: { kind: "image", path } });
  const choose = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    try {
      use(await api.saveBasePicture(await readBytes(file), (file.name.split(".").pop() ?? "").toLowerCase()));
      load();
    } catch (e) {
      setProblem(errorText(e));
    }
  };
  // The one in use may be older than the recent ones.
  const pictures = base.kind === "image" && !recent.includes(base.path) ? [base.path, ...recent] : recent;
  return (
    <>
      <Section title="A picture">
        {pictures.length > 0 && (
          <div className="pictures">
            {pictures.map((path) => {
              const name = path.split(/[\\/]/).pop() ?? path;
              return (
                <button key={path} type="button" aria-label={`Use ${name}`} aria-pressed={base.kind === "image" && base.path === path} title={name} onClick={() => use(path)}>
                  <img src={api.assetUrl(path)} alt="" />
                </button>
              );
            })}
          </div>
        )}
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          <Icon glyph={GLYPH.picture} />
          Choose a picture
        </button>
        <input ref={input} type="file" aria-label="Choose a picture" accept="image/png,image/jpeg,image/bmp,image/webp" onChange={(e) => void choose(e.target.files?.[0])} hidden />
        {problem && <Problem>{problem}</Problem>}
      </Section>
      <Section title="Or one colour">
        <label className="colour" data-on={base.kind === "color" || undefined}>
          <input type="color" value={base.kind === "color" ? base.hex : "#0D1117"} onClick={(e) => base.kind !== "color" && desk.edit({ ...desk.layout!, base: { kind: "color", hex: e.currentTarget.value } })} onChange={(e) => desk.edit({ ...desk.layout!, base: { kind: "color", hex: e.target.value } }, "colour")} />
          {base.kind === "color" ? "Your colour. Click to change it" : "Use a colour instead"}
        </label>
      </Section>
    </>
  );
}

export function SettingsDetails({ desk, api, onDone }: { desk: Desk; api: Api; onDone: (said: string) => void }) {
  const { startAtSignIn, paused } = desk.state!.settings;
  const [problem, setProblem] = useState<string | null>(null);
  const run = async (work: () => Promise<string | void>) => {
    setProblem(null);
    try {
      await desk.flush();
      const said = await work();
      if (said) onDone(said);
    } catch (e) {
      setProblem(errorText(e));
    }
    await desk.reload();
  };
  return (
    <>
      <Section title="Backlith">
        <Toggle label="On my desktop" hint={paused ? "Off: your wallpaper stays as it is" : "Off, it leaves your wallpaper as it is"} checked={!paused} onChange={(on) => void run(on ? api.resume : api.pause)} />
        <Toggle label="Start with Windows" hint="Your desktop is up to date when you sign in" checked={startAtSignIn} onChange={(on) => void run(() => api.setStartAtSignIn(on))} />
      </Section>
      <Section title="Put things back">
        <button type="button" className="btn" onClick={() => void run(async () => (await api.putIconsBack(), "Your icons are back where they were before Backlith, and stay there."))}>
          Put my icons back
        </button>
        <button
          type="button"
          className="btn"
          onClick={() =>
            void run(async () =>
              (await api.restoreWallpaper()) === false
                ? "There was no old picture to put back, so Windows' plain background shows. For Spotlight, choose it in Windows Settings › Personalization › Background."
                : "Your old wallpaper is back, and Backlith is off until you switch it on again.",
            )
          }
        >
          Put my old wallpaper back
        </button>
        {problem && <Problem>{problem}</Problem>}
      </Section>
    </>
  );
}
