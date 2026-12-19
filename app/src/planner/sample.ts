// SPDX-License-Identifier: GPL-3.0-or-later
// A sample week for the preview before any calendar is added, so the styles
// can be judged on the user's own screen. Only the planner's preview shows
// it; the wallpaper never does.
import type { CalendarSource } from "../generated/CalendarSource";
import type { DayEvent } from "../generated/DayEvent";
import type { Level } from "../generated/Level";
import type { WeekView } from "../generated/WeekView";

export const SAMPLE_CALENDAR: CalendarSource = { id: "sample", name: "Sample week", color: "#5A8CF0", enabled: true, kind: { kind: "link" } };

/** Each weekday's events as [start hour, end hour, title], Monday first. */
const PLAN: [number, number, string][][] = [
  [[9, 9.5, "Team stand-up"], [10, 12, "Focus time"], [14, 15, "Project review"]],
  [[9, 9.5, "Team stand-up"], [11, 12.5, "Design workshop"], [13, 14, "Lunch with Sam"], [16, 17.5, "Lecture"]],
  [[9, 9.5, "Team stand-up"], [10, 11.5, "Planning"], [12, 13, "Lunch"], [13.5, 15, "Client call"], [15.5, 17, "Focus time"]],
  [[9, 9.5, "Team stand-up"], [14, 15, "Dentist"]],
  [[9, 9.5, "Team stand-up"], [10, 12, "Lecture"], [13, 16, "Hackathon"]],
  [[11, 13, "Football"], [19, 21, "Dinner with friends"]],
  [[16, 17, "Call home"]],
];

function level(booked: number, fullDay: number): Level {
  if (booked * 8 < fullDay * 3) return "light";
  if (booked * 4 < fullDay * 3) return "steady";
  return booked < fullDay ? "busy" : "packed";
}

/** `week` with the sample events in place of its own, keeping its days, today and the time now. */
export function sampleWeek(week: WeekView, fullDayMinutes: number): WeekView {
  const days = week.days.map((day) => {
    const weekday = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(day.weekday);
    const events: DayEvent[] = (PLAN[weekday] ?? []).map(([s, e, title]) => ({
      calendarId: SAMPLE_CALENDAR.id,
      title,
      location: null,
      startMinute: s * 60,
      endMinute: e * 60,
      done: day.isPast || (day.isToday && e * 60 <= week.nowMinute),
      countsAsBusy: true,
      continuesFromPreviousDay: false,
      continuesToNextDay: false,
    }));
    const booked = events.reduce((n, ev) => n + ev.endMinute - ev.startMinute, 0);
    const freeGaps = events.slice(1).flatMap((ev, i) => (ev.startMinute - events[i].endMinute >= 60 ? [{ startMinute: events[i].endMinute, endMinute: ev.startMinute }] : []));
    return { ...day, events, allDay: [], bookedMinutes: booked, level: level(booked, fullDayMinutes), freeGaps };
  });
  const total = days.reduce((n, d) => n + d.bookedMinutes, 0);
  const ref = (d: (typeof days)[number]) => ({ date: d.date, bookedMinutes: d.bookedMinutes });
  const busiest = days.reduce((a, d) => (d.bookedMinutes > a.bookedMinutes ? d : a), days[0]);
  const lightest = days.reduce((a, d) => (d.bookedMinutes < a.bookedMinutes ? d : a), days[0]);
  return { ...week, days, totalBookedMinutes: total, busiest: days.length ? ref(busiest) : null, lightest: days.length ? ref(lightest) : null };
}
