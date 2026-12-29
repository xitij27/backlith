// SPDX-License-Identifier: GPL-3.0-or-later
// Up next or a countdown, opened: the events it shows as a list to read, each a
// click away from being changed. The cross takes a date off the countdown.
import type { ReactNode } from "react";
import type { ComingEvent } from "../generated/ComingEvent";
import { colorOf, Dot, placeOf, whenText } from "../render/calendar/parts";
import { daysColor } from "../render/CountdownBlock";
import { dateLabel, dayName, formatTime } from "../render/format";
import { isTimed, until } from "../render/UpNextBlock";
import { Cross } from "./ui";

type Props = {
  kind: "upNext" | "countdown";
  events: ComingEvent[];
  colors: Map<string, string>;
  locale?: string;
  /** `at` is where it is in the window, for what opens beside it. */
  onOpen: (event: ComingEvent, at: { left: number; top: number; right: number }) => void;
  onRemove: (event: ComingEvent) => void;
  /** What there is to say without any. */
  children: ReactNode;
};

export function ShownEvents({ kind, events, colors, locale, onOpen, onRemove, children }: Props) {
  const day = (e: ComingEvent) => (kind === "countdown" ? "" : e.now ? "Now" : e.inDays === 0 ? "Today" : dayName(e.date, e.inDays, locale));
  const days = [...new Set(events.map(day))];
  return (
    <div className="board shown" data-kind={kind}>
      {events.length === 0 && <div className="none">{children}</div>}
      {days.map((name) => (
        <section key={name} aria-label={name || undefined}>
          {name && <h2>{name}</h2>}
          <ul>
            {events
              .filter((e) => day(e) === name)
              .map((e, i) => (
                <li key={`${e.calendarId} ${e.date} ${e.startMinute} ${e.title} ${i}`}>
                  {/* What opens stands beside its name, not beside the whole line. */}
                  <button type="button" title="Click to change it" onClick={(press) => onOpen(e, press.currentTarget.querySelector(".what")!.getBoundingClientRect())}>
                    {kind === "countdown" ? (
                      <span className="lead">
                        <b style={{ color: daysColor(e, colors) }}>{e.inDays === 0 ? "Today" : e.inDays}</b>
                        {e.inDays > 0 && ` ${e.inDays === 1 ? "day" : "days"}`}
                      </span>
                    ) : (
                      isTimed(e) && (
                        <span className="lead">
                          <Dot e={e} color={colorOf(e, colors)} />
                          {e.now ? until(e, locale) : whenText(e.startMinute, e.endMinute, locale)}
                        </span>
                      )
                    )}{" "}
                    <span className="what">
                      {e.title}
                      <span className="caption">{kind === "countdown" ? dateLabel(e.date, locale) + (e.startMinute === null ? "" : `, ${formatTime(e.startMinute, locale)}`) : placeOf(e)}</span>
                    </span>
                  </button>
                  {kind === "countdown" && e.event && <Cross label={`Don't count down to ${e.title}`} title="Don't count down to it" onClick={() => onRemove(e)} />}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
