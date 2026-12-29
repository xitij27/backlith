// SPDX-License-Identifier: GPL-3.0-or-later
import type { PlannedEvent } from "../../generated/PlannedEvent";
import { addDays, change, daysOff, happensOn, inColours, whenIs, withDaysOff, withoutDaysOff, type Edit, type Scope } from "../events";

/** A lecture as a timetable has it: Mondays and Thursdays of a term, without the holidays. */
const LECTURE: PlannedEvent = { title: "Databases", location: "Room A1", date: "2026-10-19", start: "10:00", end: "11:40", repeat: "weekly", days: ["mon", "thu"], until: "2027-02-12", skip: ["2026-12-21/2027-01-03"] };
const GYM: PlannedEvent = { title: "Gym", date: "2026-11-05", start: "18:00", end: "19:00", repeat: "weekly", remind: 10 };

/** The days any of `events` is on within `from` and `to`, as `MM-DD`. */
function daysOn(events: PlannedEvent[], from: string, to: string): string {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) for (const e of events) if (happensOn(e, d)) out.push(d.slice(5));
  return out.join(" ");
}
const after = (e: PlannedEvent, on: string, edit: Edit | null, scope: Scope) => {
  const { kept, made } = change(e, on, edit, scope);
  return [...kept, ...made];
};
const NOVEMBER = ["2026-11-23", "2026-12-06"] as const; // Two weeks, from a Monday.

// The same cases as repeats_every_day_week_or_month_from_its_date and
// every_kind_of_repeat_can_be_every_other_one_and_leave_days_out in crates/backlith-core/tests/schedule.rs.
test("a repeat falls on the same days as in the core", () => {
  const on = (date: string, more: Partial<PlannedEvent>, from: string, to: string) => daysOn([{ title: "Laundry", date, start: "18:00", end: "19:00", ...more }], from, addDays(to, -1));
  expect(on("2026-11-25", { repeat: "daily" }, "2026-11-23", "2026-11-28")).toBe("11-25 11-26 11-27");
  expect(on("2026-11-04", { repeat: "weekly" }, "2026-11-23", "2026-12-07")).toBe("11-25 12-02");
  expect(on("2026-01-31", { repeat: "monthly" }, "2027-01-01", "2027-05-01")).toBe("01-31 02-28 03-31 04-30");
  expect(on("2026-11-25", { repeat: "daily", until: "2026-11-26" }, "2026-11-23", "2026-11-30")).toBe("11-25 11-26");
  const other = (repeat: PlannedEvent["repeat"], more = {}) => ({ repeat, every: 2, ...more });
  expect(on("2026-11-24", other("daily", { skip: ["2026-11-28"] }), "2026-11-23", "2026-12-04")).toBe("11-24 11-26 11-30 12-02");
  expect(on("2026-11-25", other("weekly", { skip: ["2026-12-20/2026-12-24"] }), "2026-11-23", "2027-01-11")).toBe("11-25 12-09 01-06");
  expect(on("2026-08-31", other("monthly"), "2026-08-01", "2027-03-01")).toBe("08-31 10-31 12-31 02-28");
  expect(on("2024-02-29", other("yearly"), "2026-01-01", "2028-12-31")).toBe("02-28 02-29");
  expect(on("2026-11-26", { repeat: "weekly", days: ["mon", "fri"] }, "2036-11-24", "2036-12-01")).toBe("11-24 11-28");
  expect(on("2026-11-25", {}, "2026-11-23", "2026-12-31")).toBe("11-25");
});

test("one of many is moved, changed or deleted by itself, and the others stay", () => {
  const { kept, made } = change(LECTURE, "2026-11-26", { event: { ...LECTURE, location: "Room B2", start: "14:00", end: "15:40" }, day: "2026-11-27" }, "one");
  expect(kept).toEqual([{ ...LECTURE, skip: ["2026-12-21/2027-01-03", "2026-11-26"] }]);
  // On its own, with nothing left of the repeats.
  expect(made).toEqual([{ title: "Databases", location: "Room B2", date: "2026-11-27", start: "14:00", end: "15:40" }]);
  expect(daysOn([...kept, ...made], ...NOVEMBER)).toBe("11-23 11-27 11-30 12-03");
  expect(daysOn(after(LECTURE, "2026-11-26", null, "one"), ...NOVEMBER)).toBe("11-23 11-30 12-03");
});

test("this one and later ones are a series of their own from that day on", () => {
  const edit = { event: { ...LECTURE, location: "Room B2" }, day: "2026-11-26" };
  const { kept, made } = change(LECTURE, "2026-11-26", edit, "later");
  // What is left out later is no business of the earlier part, and the other way round.
  expect(kept).toEqual([{ ...LECTURE, until: "2026-11-25", skip: undefined }]);
  expect(made).toEqual([{ ...LECTURE, location: "Room B2", date: "2026-11-26" }]);
  // No day twice, and none missing.
  expect(daysOn([...kept, ...made], "2026-10-19", "2027-02-12")).toBe(daysOn([LECTURE], "2026-10-19", "2027-02-12"));
  expect(daysOn(after(LECTURE, "2026-11-26", null, "later"), "2026-11-16", "2027-02-12")).toBe("11-16 11-19 11-23");
  // From its first day on, nothing is left of the old one: not even an empty series.
  expect(change({ ...LECTURE, days: ["thu"] }, "2026-10-22", edit, "later").kept).toEqual([]);
  expect(change(GYM, GYM.date, null, "later")).toEqual({ kept: [], made: [] });
});

test("all of them go along to another day", () => {
  const to = (e: PlannedEvent, on: string, day: string) => change(e, on, { event: e, day }, "all").made[0];
  // Of a timetable's weekdays one gives way to another, and the term stays as long as it is.
  expect(to(LECTURE, "2026-11-26", "2026-11-27")).toEqual({ ...LECTURE, days: ["mon", "fri"] });
  expect(to({ ...LECTURE, skip: ["2026-11-26", "2026-11-30", "2026-12-21/2027-01-03"] }, "2026-12-03", "2026-12-04").skip).toEqual(["2026-11-27", "2026-11-30", "2026-12-21/2027-01-03"]);
  expect(to(LECTURE, "2026-11-26", "2026-12-03")).toEqual({ ...LECTURE, date: "2026-10-26", until: "2027-02-19" });
  expect(to({ ...GYM, until: "2026-12-17" }, "2026-11-26", "2026-11-25")).toEqual({ ...GYM, date: "2026-11-04", until: "2026-12-16" });
  // A rent on the 31st, moved on a 28 February to the 27th, is on the 27th from then on.
  const rent: PlannedEvent = { title: "Rent", date: "2026-10-31", start: "12:00", end: "12:00", repeat: "monthly" };
  expect(to(rent, "2027-02-28", "2027-02-27").date).toBe("2026-10-27");
  expect(to(rent, "2026-12-31", "2027-01-01").date).toBe("2026-11-01");
  // The first one is in a month that has a 30th.
  expect(to({ ...rent, date: "2027-02-28" }, "2027-03-28", "2027-03-30").date).toBe("2027-03-30");
  const birthday: PlannedEvent = { title: "Mia", date: "2020-05-17", start: "", end: "", repeat: "yearly" };
  expect(to(birthday, "2027-05-17", "2027-06-02").date).toBe("2020-06-02");
});

test("the last one of a term can be moved past its end, and the first before its start", () => {
  const on = (day: string, to: string, scope: Scope) => daysOn(after(LECTURE, day, { event: LECTURE, day: to }, scope), "2026-10-12", "2027-02-28");
  expect(on("2027-02-11", "2027-02-15", "later").endsWith("02-04 02-08 02-15")).toBe(true);
  expect(on("2026-10-19", "2026-10-16", "later").startsWith("10-16 10-22 10-23 10-29")).toBe(true);
});

test("whatever is moved wherever, that day is there and nothing else is lost", () => {
  const series: PlannedEvent[] = [
    LECTURE,
    { ...LECTURE, every: 2, skip: undefined },
    { ...LECTURE, days: ["mon", "tue", "wed", "thu", "fri"], until: undefined },
    GYM,
    { ...GYM, every: 3, until: "2027-02-01", skip: ["2026-12-17"] },
    { ...GYM, repeat: "daily", until: "2027-01-10" },
    { ...GYM, repeat: "daily", every: 2 },
    { ...GYM, repeat: "monthly", date: "2026-08-31" },
    { ...GYM, repeat: "yearly", date: "2025-11-26" },
  ];
  const [from, to] = ["2026-08-01", "2027-06-30"];
  const holidays = (e: PlannedEvent, d: string) => !!e.skip?.some((s) => s.includes("/") && s.slice(0, 10) <= d && d <= s.slice(11));
  let tried = 0;
  for (const e of series) {
    const days = daysOn([e], from, to).split(" ").map((d) => (d >= "08" ? "2026-" : "2027-") + d);
    for (const on of days.filter((_, i) => i % 13 === 0 || i === days.length - 1)) {
      for (const by of [-20, -3, -1, 0, 1, 4, 7, 11]) {
        const day = addDays(on, by);
        const whole = (scope: Scope) => daysOn(after(e, on, { event: e, day }, scope), addDays(from, -30), addDays(to, 40)).split(" ");
        const has = (list: string[], d: string) => list.includes(d.slice(5));
        const where = `${e.title} ${e.repeat} ${e.every ?? 1} from ${on} to ${day}`;
        const one = whole("one");
        expect(has(one, day), `${where}, one`).toBe(true);
        expect(days.filter((d) => d !== on && !has(one, d)), `${where}, one: lost`).toEqual([]);
        for (const scope of ["later", "all"] as const) if (!holidays(e, day)) expect(has(whole(scope), day), `${where}, ${scope}`).toBe(true);
        const later = whole("later");
        expect(days.filter((d) => d < on && !has(later, d)), `${where}, later: lost before`).toEqual([]);
        if (by === 0) expect([later, whole("all")], `${where}: nothing changed`).toEqual([days.map((d) => d.slice(5)), days.map((d) => d.slice(5))].map((x) => expect.arrayContaining(x)));
        tried++;
      }
    }
  }
  expect(tried).toBeGreaterThan(300);
});

test("what no longer repeats is on the day it was opened on", () => {
  expect(change(LECTURE, "2026-11-26", { event: { ...LECTURE, repeat: undefined }, day: "2026-11-26" }, "all").made).toEqual([{ title: "Databases", location: "Room A1", date: "2026-11-26", start: "10:00", end: "11:40" }]);
});

test("an event that doesn't repeat is simply changed or deleted, whatever is said of others", () => {
  const dentist: PlannedEvent = { title: "Dentist", date: "2026-12-05", start: "08:30", end: "09:00" };
  for (const scope of ["one", "later", "all"] as const) {
    expect(change(dentist, "2026-12-05", { event: { ...dentist, end: "10:00" }, day: "2026-12-07" }, scope)).toEqual({ kept: [], made: [{ ...dentist, date: "2026-12-07", end: "10:00" }] });
    expect(change(dentist, "2026-12-05", null, scope)).toEqual({ kept: [], made: [] });
  }
});

test("each subject has a colour of its own, whatever kind of class it is", () => {
  const of = (title: string, color?: string): PlannedEvent => ({ title, date: "2026-11-27", start: "10:00", end: "11:00", ...(color && { color }) });
  const events = [of("Databases (lecture)"), of("Statistics", "#123456"), of("Databases (tutorial)"), of("databases [exam]"), of("Law")];
  expect(inColours(events, ["#1", "#2"]).map((e) => e.color)).toEqual(["#1", "#2", "#1", "#1", "#1"]);
  expect(inColours(events, null).some((e) => "color" in e)).toBe(false);
  expect(inColours(events, null).map((e) => e.title)).toEqual(events.map((e) => e.title));
});

test("days off leave out all that repeats, and only days without any of it count as such", () => {
  const exam: PlannedEvent = { title: "Exam", date: "2026-11-30", start: "09:00", end: "11:00" };
  const all = withDaysOff([LECTURE, GYM, exam], "2026-11-25", "2026-12-01");
  expect(daysOn(all, ...NOVEMBER)).toBe("11-23 11-30 12-03 12-03");
  expect(all[2]).toEqual(exam);
  // The lecture's own holidays aren't, as the gym is open then.
  expect(daysOff(all)).toEqual(["2026-11-25/2026-12-01"]);
  expect(daysOff([LECTURE])).toEqual(["2026-12-21/2027-01-03"]);
  expect(withoutDaysOff(all, "2026-11-25/2026-12-01")).toEqual([LECTURE, { ...GYM, skip: undefined }, { ...exam, skip: undefined }]);
  expect(withDaysOff([GYM], "2026-11-26", "2026-11-26")[0].skip).toEqual(["2026-11-26"]);
});

test("when an event is, in a few words", () => {
  const is = (more: Partial<PlannedEvent>) => whenIs({ title: "x", date: "2026-11-27", start: "10:00", end: "11:00", ...more }, "en-GB");
  expect([is({}), is({ end: "10:00" }), is({ start: "", end: "" })]).toEqual(["Fri 27, 10:00", "Fri 27, due 10:00", "Fri 27"]);
  expect([is({ repeat: "daily" }), is({ repeat: "daily", every: 2 }), is({ repeat: "daily", every: 3 })]).toEqual(["every day, 10:00", "every other day, 10:00", "every 3 days, 10:00"]);
  expect(is({ repeat: "weekly" })).toBe("every Fri, 10:00");
  expect(is({ repeat: "weekly", days: ["wed", "mon", "fri"] })).toBe("every Mon, Wed and Fri, 10:00");
  expect(is({ repeat: "weekly", every: 2 })).toBe("every other week on Fri, 10:00");
  expect(is({ start: "", end: "", repeat: "daily", until: "2026-12-02" })).toBe("Fri 27 – Wed 2");
  expect([is({ repeat: "monthly" }), is({ repeat: "yearly" })]).toEqual(["day 27 of every month, 10:00", "27 November, every year, 10:00"]);
});
