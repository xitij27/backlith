// SPDX-License-Identifier: GPL-3.0-or-later
// What comes under the sidebar's list: the options of what is open, what can be
// added, and the settings.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Api } from "../api";
import type { CalendarSource } from "../generated/CalendarSource";
import type { LayoutItem } from "../generated/LayoutItem";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { SourceStatus } from "../generated/SourceStatus";
import { parseDate } from "../render/format";
import { CalendarLook } from "./CalendarLook";
import { readBytes, upcoming } from "./Connect";
import { errorText, type Desk } from "./desk";
import { addDays, daysOff, happensOn, inColours, isMine, isoDate, isSeries, isStay, subjects, whenIs, withDaysOff, withoutDaysOff } from "./events";
import type { Draft } from "./EventCard";
import { placeIcons } from "./geometry";
import { itemName, KINDS, withItem, type Kind } from "./kinds";
import { coloursFor } from "./palette";
import { Cross, GLYPH, Icon, NameField, Problem, Section, Select, Swatches, Toggle } from "./ui";

type Of<K extends Kind> = LayoutItem & { item: { kind: K } };
export const isKind = <K extends Kind>(item: LayoutItem | undefined, kind: K): item is Of<K> => item?.item.kind === kind;

export function AddDetails({ onAdd, noRoom }: { onAdd: (kind: Kind) => void; noRoom: Kind | null }) {
  return (
    <>
      <div className="kinds" role="group" aria-label="Add a component">
        {KINDS.map(({ kind, label, about }) => (
          <button key={kind} type="button" onClick={() => onAdd(kind)}>
            {label}
            <span className="caption">{about}</span>
          </button>
        ))}
      </div>
      {noRoom && <Problem>Your desktop is full. Make something smaller by dragging its edge, or remove something, and try again.</Problem>}
    </>
  );
}

/** When none of a calendar's repeating events are on, such as holidays: added for all of them at once. */
function DaysOff({ events, locale, onChange }: { events: PlannedEvent[]; locale?: string; /** `said` ends a sentence that begins with the calendar's name. */ onChange: (events: PlannedEvent[], said: string) => void }) {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const between = (off: string, [on, and]: [string, string]) => {
    const [from, to = from] = off.split("/");
    const day = (date: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(parseDate(date));
    return from === to ? on + day(from) : `${on && "from "}${day(from)}${and}${day(to)}`;
  };
  const name = (off: string) => between(off, ["", " – "]);
  const when = (off: string) => between(off, ["on ", " to "]);
  const end = last || first;
  return (
    <details className="more">
      <summary>Days off</summary>
      <ul className="off">
        {/* Those that are over are of no use any more. */}
        {daysOff(events).filter((off) => off.slice(-10) >= isoDate(new Date())).map((off) => (
          <li key={off}>
            {name(off)}
            <Cross label={`Put ${name(off)} back`} title="Put it back" onClick={() => onChange(withoutDaysOff(events, off), `is on again ${when(off)}.`)} />
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!first || end < first) return;
          onChange(withDaysOff(events, first, end), `is off ${when(`${first}/${end}`)}.`);
          // The button goes with the dates, and what has no focus any more is taken for left.
          e.currentTarget.querySelector("input")!.focus();
          setFirst("");
          setLast("");
        }}
      >
        <label>
          First day
          <input type="date" className="field" value={first} onChange={(e) => setFirst(e.target.value)} />
        </label>
        <label>
          Last day
          <input type="date" className="field" min={first} value={last} onChange={(e) => setLast(e.target.value)} />
        </label>
        {first && end >= first && (
          <button type="submit" className="btn">
            Add days off
          </button>
        )}
      </form>
    </details>
  );
}

/** One calendar: a box in its colour to show or hide it, as calendars have elsewhere, and its name, which a click lets you change together with the colour. */
function Source({ source, status, api, desk, locale, onSaid }: { source: CalendarSource; status?: SourceStatus; api: Api; desk: Desk; locale?: string; onSaid: (said: string) => void }) {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** Closed by a key, its name takes the focus back. */
  const back = useRef(false);
  const own = isMine(source);
  const events = desk.eventsOf(source.id);
  const coloured = events.some((e) => e.color);
  const run = async (work: Promise<void>) => {
    try {
      await work;
      setProblem(null);
    } catch (e) {
      setProblem(errorText(e));
    }
    await desk.reload();
  };
  /** As the core was last told: a colour can be picked before a name typed just now comes back from it. */
  const told = useRef(source);
  useEffect(() => void (told.current = source), [source]);
  const update = (patch: Partial<Pick<CalendarSource, "name" | "color" | "enabled">>) => {
    told.current = { ...told.current, ...patch };
    const { name, color, enabled } = told.current;
    void run(api.updateSource(source.id, name, color, enabled));
  };
  const save = async (changed: PlannedEvent[], said: string) => {
    try {
      await desk.saveEvents([{ calendar: source.id, events: changed }]);
      onSaid(said);
    } catch (e) {
      setProblem(errorText(e));
    }
  };
  const colourEach = () =>
    save(
      inColours(events, coloured ? null : coloursFor(source.color, desk.state!.settings.calendars.map((c) => c.color))),
      coloured ? `“${source.name}” is in one colour again.` : `Each subject of “${source.name}” has its own colour now.`,
    );
  return (
    // Whoever goes on to something else is done with it, and keeps it.
    <li onBlur={(e) => e.currentTarget.contains(e.relatedTarget) || (setOpen(false), setSure(false))}>
      <div className="source">
        <input type="checkbox" className="check" style={{ "--its": source.color } as CSSProperties} aria-label={`Show ${source.name}`} title={source.enabled ? "Hide it" : "Show it"} checked={source.enabled} onChange={() => update({ enabled: !source.enabled })} />
        {open ? (
          <NameField
            name={source.name}
            label="Name"
            onDone={(name, byKey) => {
              if (name !== source.name) update({ name });
              if (!byKey) return;
              back.current = true;
              setOpen(false);
            }}
          />
        ) : (
          <button
            type="button"
            className="name"
            ref={(el) => {
              if (el && back.current) el.focus();
              back.current = false;
            }}
            title="Change its name or colour"
            onClick={() => setOpen(true)}
          >
            {source.name}
            {status && !status.ok && status.message && <span className="caption bad">{status.message}</span>}
          </button>
        )}
        <Cross label={`Remove ${source.name}`} title="Remove this calendar" onClick={() => setSure(true)} />
      </div>
      {open && (
        <div className="source-more">
          <Swatches value={source.color} onPick={(color) => update({ color })} />
          {/* A timetable has many subjects, and only one colour of its own. */}
          {subjects(events).length > 1 && (
            <button type="button" className="btn quiet" onClick={() => void colourEach()}>
              {coloured ? "One colour for all" : "A colour for each subject"}
            </button>
          )}
          {events.some(isSeries) && <DaysOff events={events} locale={locale} onChange={(changed, said) => void save(changed, `“${source.name}” ${said}`)} />}
          {status && <p className="caption">{status.ok ? upcoming(status.eventCount) : "Backlith keeps showing the last copy it got. Check your internet connection. If it goes on, remove this calendar and connect it again."}</p>}
        </div>
      )}
      {/* A calendar can't be brought back with Undo: its link is gone from Windows' password store with it. */}
      {sure && (
        <div className="ask" role="alert">
          <p>{own ? "Every event you added in Backlith goes with it, for good." : "You can connect it again later."}</p>
          <button type="button" className="btn danger" onClick={() => void run(api.removeSource(source.id))}>
            Remove {own ? "all my events" : "it"}
          </button>
          {/* The focus brings it into sight, and rests on the safe answer. */}
          <button type="button" className="btn quiet" autoFocus onClick={() => setSure(false)}>
            Keep it
          </button>
        </div>
      )}
      {problem && <Problem>{problem}</Problem>}
    </li>
  );
}

/** How many of the coming events are listed: a calendar file can hold thousands. */
const MOST_LISTED = 50;

/** The next day an event is on, from today on, and within a year when it repeats. */
function nextDay(event: PlannedEvent): string | undefined {
  let day = isoDate(new Date());
  if (!event.repeat) return event.date >= day ? event.date : undefined;
  // A trip under way is on today.
  if (event.date > day) day = event.date;
  for (let i = 0; i < 366; i++, day = addDays(day, 1)) if (happensOn(event, day)) return day;
}

export function CalendarDetails({ desk, api, open, locale, onConnect, onEvent, onSaid }: { desk: Desk; api: Api; open: Of<"calendar">; locale?: string; onConnect: () => void; onEvent: (event: Omit<Draft, "beside">) => void; /** Hears of a change to events, which can be undone. */ onSaid: (said: string) => void }) {
  const { calendars } = desk.state!.settings;
  const statuses = new Map(desk.state!.sources.map((s) => [s.id, s]));
  // Those that can be changed, for whoever can't press them on the calendar.
  const coming = desk
    .state!.events.flatMap((l) => l.events.map((event, index) => ({ calendar: l.calendarId, timeZone: l.timeZone, index, event, on: nextDay(event) ?? "" })))
    .filter((e) => e.on !== "")
    .sort((a, b) => (a.on + a.event.start).localeCompare(b.on + b.event.start))
    .slice(0, MOST_LISTED);
  return (
    <>
      <div>
        <ul>
          {calendars.map((c) => (
            <Source key={c.id} source={c} status={statuses.get(c.id)} api={api} desk={desk} locale={locale} onSaid={onSaid} />
          ))}
        </ul>
        <button type="button" className="btn quiet" onClick={onConnect}>
          <Icon glyph={GLYPH.add} />
          Connect a calendar
        </button>
      </div>
      <CalendarLook settings={open.item} onChange={(s, key) => desk.edit(withItem(desk.layout!, open.id, { ...s, kind: "calendar" }), key)} />
      {coming.length > 0 && (
        <details className="more">
          <summary>Your coming events ({coming.length})</summary>
          <ul className="coming">
            {coming.map((e) => (
              <li key={`${e.calendar} ${e.index}`}>
                <button type="button" onClick={() => onEvent({ ...e, on: isStay(e.event) ? e.event.date : e.on })}>
                  {e.event.title}
                  <span className="caption">{whenIs(e.event, locale)}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

export function ZoneDetails({ desk, open }: { desk: Desk; open: Of<"iconZone"> }) {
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
      ) : others.length === 0 ? null : open.item.takesNewIcons ? (
        <p className="caption">New icons go into this zone.</p>
      ) : (
        <button type="button" className="btn quiet" onClick={() => desk.edit({ ...layout, items: layout.items.map((i) => (i.item.kind === "iconZone" ? { ...i, item: { ...i.item, takesNewIcons: i.id === open.id } } : i)) })}>
          Put new icons here
        </button>
      )}
      {desk.iconsFollow && others.length > 0 && here.length > 0 && (
        // Dragging them on the picture does the same.
        <details className="more">
          <summary>Icons here ({here.length})</summary>
          <ul className="icons">
            {here.map((id) => {
              const name = icons.find((i) => i.id === id)?.name ?? id;
              return (
                <li key={id}>
                  <span>{name}</span>
                  <Select aria-label={`Move ${name} to`} value="" onChange={(e) => e.target.value && moveTo(id, e.target.value)}>
                    <option value="" hidden>
                      Move to
                    </option>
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
        </details>
      )}
    </>
  );
}

function Background({ desk, api }: { desk: Desk; api: Api }) {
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
    <Section title="Background">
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
        <button type="button" className="btn quiet" onClick={() => input.current?.click()}>
          <Icon glyph={GLYPH.picture} />
          Choose a picture
        </button>
        <input ref={input} type="file" aria-label="Choose a picture" accept="image/png,image/jpeg,image/bmp,image/webp" onChange={(e) => void choose(e.target.files?.[0])} hidden />
        {problem && <Problem>{problem}</Problem>}
        <label className="colour" data-on={base.kind === "color" || undefined}>
          <input type="color" value={base.kind === "color" ? base.hex : "#0D1117"} onClick={(e) => base.kind !== "color" && desk.edit({ ...desk.layout!, base: { kind: "color", hex: e.currentTarget.value } })} onChange={(e) => desk.edit({ ...desk.layout!, base: { kind: "color", hex: e.target.value } }, "colour")} />
          {base.kind === "color" ? "Your colour" : "Use a colour instead"}
        </label>
    </Section>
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
      <div>
        <Toggle label="Show on my desktop" checked={!paused} onChange={(on) => void run(on ? api.resume : api.pause)} />
        <Toggle label="Start with Windows" checked={startAtSignIn} onChange={(on) => void run(() => api.setStartAtSignIn(on))} />
      </div>
      <Background desk={desk} api={api} />
      <div>
        <button type="button" className="btn quiet" onClick={() => void run(async () => (await api.putIconsBack(), "Your icons are back where they were before Backlith, and stay there."))}>
          Put my icons back
        </button>
        <button
          type="button"
          className="btn quiet"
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
      </div>
    </>
  );
}
