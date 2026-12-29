// SPDX-License-Identifier: GPL-3.0-or-later
import { readDue, readTitle } from "../typed";

// A Wednesday.
const TODAY = "2026-11-25";
/** What is read, in one line: title | day | times | the rest. */
function read(text: string): string {
  const r = readTitle(text, TODAY);
  if (!r) return "nothing";
  const { start, end, repeat, days, every, until, location } = r.event;
  const times = r.kind === "due" ? `due ${start}` : r.kind === "allDay" ? "all day" : start ? `${start}-${end}` : "";
  const again = repeat ? [every ? `every ${every}` : "", repeat, days?.join("+"), until && `until ${until}`].filter(Boolean).join(" ") : until ? `until ${until}` : "";
  return [r.title, r.day, times, again, location && `@ ${location}`].filter(Boolean).join(" | ");
}

test.each([
  ["Gym tomorrow 18:00", "Gym | 2026-11-26 | 18:00-19:00"],
  ["Gym 18:00 tomorrow", "Gym | 2026-11-26 | 18:00-19:00"],
  ["Gym, tomorrow at 6pm", "Gym | 2026-11-26 | 18:00-19:00"],
  ["Lunch with Sam Friday 12:30", "Lunch with Sam | 2026-11-27 | 12:30-13:30"],
  ["Lunch with Sam on Friday at 12.30", "Lunch with Sam | 2026-11-27 | 12:30-13:30"],
  ["Meet Anna at 6", "Meet Anna | 18:00-19:00"],
  ["Stand-up at 9", "Stand-up | 09:00-10:00"],
  ["Dinner tonight", "Dinner | 2026-11-25 | 19:00-20:00"],
  ["Dinner tonight 8pm", "Dinner | 2026-11-25 | 20:00-21:00"],
  ["Brunch Sunday 11am", "Brunch | 2026-11-29 | 11:00-12:00"],
  // Today counts as Wednesday; next Wednesday is next week's.
  ["Call Wed 17:00", "Call | 2026-11-25 | 17:00-18:00"],
  ["Call next Wed 17:00", "Call | 2026-12-02 | 17:00-18:00"],
  ["Call next Monday noon", "Call | 2026-11-30 | 12:00-13:00"],
  ["Trip planning next week", "Trip planning | 2026-11-30 | all day"],
  ["Dentist in 3 days 9:15", "Dentist | 2026-11-28 | 09:15-10:15"],
  ["Check-up in a month", "Check-up | 2026-12-25 | all day"],
])("a day and a time: %s", (text, says) => expect(read(text)).toBe(says));

test.each([
  ["Write the report by Friday", "Write the report", "2026-11-27"],
  ["Essay due 12 Feb", "Essay", "2027-02-12"],
  ["Essay, due on Monday.", "Essay", "2026-11-30"],
  ["Rent (due tomorrow)", "Rent", "2026-11-26"],
  ["Taxes by 31.5.", "Taxes", "2027-05-31"],
  // Only "by" and "due" say that something is due.
  ["Slides for Thursday", "Slides for Thursday", ""],
  ["Email Sam about Friday", "Email Sam about Friday", ""],
  ["Read the book by Sam Friday", "Read the book by Sam Friday", ""],
  ["by Friday", "by Friday", ""],
  ["Stand by", "Stand by", ""],
])("a card that is due: %s", (typed, text, due) => expect(readDue(typed, TODAY)).toEqual({ text, due }));

test.each([
  ["Workshop Fri 10-12", "Workshop | 2026-11-27 | 10:00-12:00"],
  ["Workshop Fri 10:00–11:30", "Workshop | 2026-11-27 | 10:00-11:30"],
  ["Workshop from 10 to 12 on Friday", "Workshop | 2026-11-27 | 10:00-12:00"],
  ["Shift tomorrow 2-4pm", "Shift | 2026-11-26 | 14:00-16:00"],
  ["Shift tomorrow 10-2pm", "Shift | 2026-11-26 | 10:00-14:00"],
  ["Nap 14:00 for 20 min", "Nap | 14:00-14:20"],
  ["Football Sat 3pm for 2 hours", "Football | 2026-11-28 | 15:00-17:00"],
  ["Football Sat 3pm for 1.5h", "Football | 2026-11-28 | 15:00-16:30"],
  ["Party Sat 11pm for 3h", "Party | 2026-11-28 | 23:00-23:59"],
])("how long: %s", (text, says) => expect(read(text)).toBe(says));

test.each([
  ["Mum's birthday 17 May", "Mum's birthday | 2027-05-17 | all day"],
  ["Mum's birthday May 17th", "Mum's birthday | 2027-05-17 | all day"],
  ["Conference 3 Dec", "Conference | 2026-12-03 | all day"],
  ["Exam 18 February 2027 9:00-11:00", "Exam | 2027-02-18 | 09:00-11:00"],
  ["Exam 2027-02-18 9am", "Exam | 2027-02-18 | 09:00-10:00"],
  ["Klausur 18.2. 9:00", "Klausur | 2027-02-18 | 09:00-10:00"],
  ["Klausur 18.02.2027", "Klausur | 2027-02-18 | all day"],
  ["Leap 29 Feb", "Leap | 2028-02-29 | all day"],
  ["Exam on 12 Feb", "Exam | 2027-02-12 | all day"],
  ["Exam on Feb 12 at 9", "Exam | 2027-02-12 | 09:00-10:00"],
  ["Klausur on 18.2. 9:00", "Klausur | 2027-02-18 | 09:00-10:00"],
  ["Rome on 3-7 Jan", "Rome | 2027-01-03 | all day | daily until 2027-01-07"],
  ["Rome 3-7 Jan", "Rome | 2027-01-03 | all day | daily until 2027-01-07"],
  ["Rome 29 Dec to 3 Jan", "Rome | 2026-12-29 | all day | daily until 2027-01-03"],
])("dates: %s", (text, says) => expect(read(text)).toBe(says));

test.each([
  ["Essay due Fri", "Essay | 2026-11-27 | due 23:59"],
  ["Essay due Friday 17:00", "Essay | 2026-11-27 | due 17:00"],
  ["Essay is due on 12 Dec at 5pm", "Essay | 2026-12-12 | due 17:00"],
  ["Submit form by tomorrow", "Submit form | 2026-11-26 | due 23:59"],
  ["Essay deadline Fri 17:00", "Essay | 2026-11-27 | due 17:00"],
])("deadlines: %s", (text, says) => expect(read(text)).toBe(says));

test.each([
  ["Lab every Tue 10-12 until 12 Feb", "Lab | 2026-12-01 | 10:00-12:00 | weekly until 2027-02-12"],
  ["Gym every Mon, Wed and Fri 18:00", "Gym | 2026-11-25 | 18:00-19:00 | weekly mon+wed+fri"],
  ["Lecture every Mon & Thu 10:00-11:30", "Lecture | 2026-11-26 | 10:00-11:30 | weekly mon+thu"],
  ["Pills every day 8am", "Pills | 08:00-09:00 | daily"],
  ["Pills daily at 8", "Pills | 08:00-09:00 | daily"],
  ["Stand-up every weekday 9:00 for 15 min", "Stand-up | 09:00-09:15 | weekly mon+tue+wed+thu+fri"],
  ["Bins every other Thursday", "Bins | 2026-11-26 | all day | every 2 weekly"],
  ["Rent every month", "Rent | all day | monthly"],
  ["Rent monthly 12:00", "Rent | 12:00-13:00 | monthly"],
  ["Gym Mondays 18:00", "Gym | 2026-11-30 | 18:00-19:00 | weekly"],
  ["Gym on Mondays and Thursdays at 6pm", "Gym | 2026-11-26 | 18:00-19:00 | weekly mon+thu"],
  ["Review every 3 weeks 15:00", "Review | 15:00-16:00 | every 3 weekly"],
  ["Lea's birthday every year 3 Mar", "Lea's birthday | 2027-03-03 | all day | yearly"],
])("repeats: %s", (text, says) => expect(read(text)).toBe(says));

test("a place comes after an @", () => {
  expect(read("Lunch 12:30 @ Mensa")).toBe("Lunch | 12:30-13:30 | @ Mensa");
  expect(read("Lecture Mon 10-12 @ Room A1, 2nd floor")).toBe("Lecture | 2026-11-30 | 10:00-12:00 | @ Room A1, 2nd floor");
  expect(read("Write to sam@example.com")).toBe("nothing");
  expect(read("Write to @sam.lee")).toBe("nothing");
});

// What is only a name stays one: each of these is how someone might call an event or a card.
test.each([
  "Gym", "Read chapter 10-12", "Read pages 10 - 12", "Sunday roast", "Friday drinks with Tom", "Black Friday", "Good Friday", "Buy sun cream", "May festival", "Meeting in room 12", "Exercise sheet 7",
  "Call Mo", "Plan week 3", "24", "Monday", "tomorrow 18:00", "Team vs 10-12", "Take the 10-12", "Report by Anna", "Prepare for 2", "Every day counts", "Weekly report", "Lecture 5", "Version 2.10", "Due diligence", "Marathon", "Satellite", "Look at that", "Release 1.10", "Marketing weekly", "Daily", "Team daily", "Party until midnight", "Supervisor 1:1", "Buy tickets for 2", "Vacation in May", "Phase 2-3", "Flight LH 123", "Read Dune by Frank Herbert", "Midnight snack", "Work from home",
])("a name stays a name: %s", (text) => expect(read(text)).toBe("nothing"));

test("only what stands at the end is read, and the rest is the name", () => {
  expect(read("Read chapter 10-12 tomorrow")).toBe("Read chapter 10-12 | 2026-11-26 | all day");
  expect(read("Sunday roast tomorrow 13:00")).toBe("Sunday roast | 2026-11-26 | 13:00-14:00");
  expect(read("Meeting in room 12 at 14:00")).toBe("Meeting in room 12 | 14:00-15:00");
  // The second day is part of the name.
  expect(read("Prepare Friday's talk Thursday")).toBe("Prepare Friday's talk | 2026-11-26 | all day");
  expect(read("Impossible 31 Feb")).toBe("nothing");
  expect(read("Late 25:00")).toBe("nothing");
  expect(read("Work from home Monday")).toBe("Work from home | 2026-11-30 | all day");
  expect(read("Klausur Fri 12.30")).toBe("Klausur | 2026-11-27 | 12:30-13:30");
});
