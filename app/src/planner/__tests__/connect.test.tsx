// SPDX-License-Identifier: GPL-3.0-or-later
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { PlannerState } from "../../generated/PlannerState";
import { calendarName } from "../Connect";
import { likelyCountry } from "../holidays";
import { Planner } from "../Planner";
import { fakeCore, open, options, plannerState, row, remove, rename } from "./fixture";

const writeText = vi.fn(async () => {});
Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
beforeEach(() => writeText.mockClear());

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));

/** The calendar, open to connect one from `place`. */
async function connect(place: string, extra: Parameters<typeof fakeCore>[2] = {}, state: PlannerState = plannerState()) {
  const core = fakeCore(state, [], extra);
  render(<Planner api={core.api} locale="en-GB" />);
  await open("Calendar");
  if (state.settings.calendars.length > 0) {
    options();
    click("Connect a calendar");
  }
  click(new RegExp(`^${place}`));
  return core;
}
function paste(label: string, text: string) {
  const field = screen.getByLabelText(label);
  fireEvent.paste(field);
  fireEvent.change(field, { target: { value: text } });
}
const choose = (name: string, text = "{}") => fireEvent.change(screen.getByLabelText("Choose a file"), { target: { files: [new File([text], name)] } });
const LINK = "https://calendar.google.com/calendar/ical/x/private-1/basic.ics";

test("without a calendar yet, opening the calendar asks where it is, and can be left for later", async () => {
  const state = plannerState();
  state.settings.calendars = [];
  render(<Planner api={fakeCore(state).api} locale="en-GB" />);
  await open("Calendar");
  expect(screen.getByRole("heading", { name: "Where is your calendar?" })).toBeInTheDocument();
  expect(["Google Calendar", "Outlook", "iCloud", "A photo, PDF or web page", "A calendar file", "Another calendar with a link", "Public holidays"].map((n) => button(new RegExp(`^${n}`)))).toHaveLength(7);
  // The way over a chatbot says so: it was missed once, without the word.
  expect(button(/^A photo, PDF or web page/)).toHaveTextContent("An AI chatbot reads it, with a prompt");
  click("Not now");
  expect(screen.getByTestId("calendar-stage")).toBeInTheDocument();
});

test("the public holidays of a country are two presses", async () => {
  const core = await connect("Public holidays");
  expect(screen.getByLabelText("Country")).toHaveValue("US");
  fireEvent.change(screen.getByLabelText("Country"), { target: { value: "DE" } });
  click("Add them");
  expect(await screen.findByText("Holidays in Germany is connected: 3 events in the next 8 weeks.")).toBeInTheDocument();
  expect(core.api.addLink).toHaveBeenCalledExactlyOnceWith("Holidays in Germany", expect.any(String), "https://calendar.google.com/calendar/ical/en.german.official%23holiday%40group.v.calendar.google.com/public/basic.ics");
});

test("the country is the one the time zone is in, whatever language Windows speaks", async () => {
  const [locale, format] = [Intl.Locale.prototype as Intl.Locale & { getTimeZones?: () => string[] }, vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")];
  const { getTimeZones } = locale;
  locale.getTimeZones = function (this: Intl.Locale) {
    return { DE: ["Europe/Berlin", "Europe/Busingen"], US: ["America/New_York"] }[this.region!] ?? [];
  };
  format.mockReturnValue({ timeZone: "Europe/Berlin" } as Intl.ResolvedDateTimeFormatOptions);
  expect(likelyCountry()).toBe("DE");
  // Not one of those there are holidays for: the language is all there is to go by.
  format.mockReturnValue({ timeZone: "Etc/UTC" } as Intl.ResolvedDateTimeFormatOptions);
  expect(likelyCountry()).toBe("US");
  format.mockRestore();
  locale.getTimeZones = getTimeZones;
});

test("a pasted link is connected at once, named after its service, and its events counted", async () => {
  const core = await connect("Google Calendar");
  click("Open Google Calendar's settings");
  expect(core.api.openCalendarPage).toHaveBeenCalledWith("google");
  paste("Paste the link here", LINK);
  expect(await screen.findByText("Google calendar is connected: 3 events in the next 8 weeks.")).toBeInTheDocument();
  // In a colour none of the others has.
  expect(core.api.addLink).toHaveBeenCalledExactlyOnceWith("Google calendar", expect.stringMatching(/^#[0-9A-F]{6}$/), LINK);
  expect(plannerState().settings.calendars.map((c) => c.color)).not.toContain(core.state.settings.calendars.at(-1)!.color);
  expect(screen.getByTestId("calendar-stage")).toBeInTheDocument();
  options();
  expect(await screen.findByLabelText("Show Google calendar")).toBeInTheDocument();
});

test("a typed link waits for Connect, and what is wrong with one is told where it is", async () => {
  const core = await connect("Another calendar with a link", { addLink: vi.fn(async () => Promise.reject("the calendar server answered 404")) });
  expect(button("Connect")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Paste the link here"), { target: { value: "https://example.com/work.ics" } });
  expect(core.api.addLink).not.toHaveBeenCalled();
  click("Connect");
  expect(await screen.findByText("That link didn't work: the calendar server answered 404.")).toBeInTheDocument();
  expect(screen.getByLabelText("Paste the link here")).toHaveValue("https://example.com/work.ics");
});

test("a browser that doesn't open is told", async () => {
  await connect("Outlook", { openCalendarPage: vi.fn(async () => Promise.reject("Windows could not open your browser.")) });
  click("Open Outlook's calendar");
  expect(await screen.findByText("Windows could not open your browser.")).toBeInTheDocument();
});

test("each service has its own steps, and one can go back to the others", async () => {
  await connect("Outlook");
  expect(screen.getByText("Settings › Calendar › Shared calendars")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Connect Outlook" })).toHaveFocus();
  click("Other calendars");
  expect(screen.getByRole("heading", { name: "Where is your calendar?" })).toHaveFocus();
  click(/^iCloud/);
  expect(screen.getByText("Public Calendar")).toBeInTheDocument();
});

test("a link's calendar is named after its service", () => {
  expect(["https://calendar.google.com/x", "webcal://outlook.live.com/x", "https://outlook.office365.com/x", "webcal://p1.icloud.com/x", "https://example.com/x"].map(calendarName)).toEqual(["Google calendar", "Outlook calendar", "Outlook calendar", "iCloud calendar", "Calendar"]);
});

test("a timetable goes to a chatbot and back, and its answer is tried as soon as it is pasted", async () => {
  const core = await connect("A photo, PDF or web page");
  click("Copy the prompt");
  expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith("PROMPT");
  // Chatbots wrap the JSON in a sentence and ``` fences.
  paste("Copy its answer, and paste it here", 'Here it is:\n```json\n{ "name": "Uni" }\n```');
  expect(await screen.findByText("Added it to your calendar: 3 events in the next 8 weeks.")).toBeInTheDocument();
  const [name, bytes, replace] = core.api.upload.mock.calls[0] as unknown as [string, Uint8Array, boolean];
  expect([name, new TextDecoder().decode(bytes), replace]).toEqual(["pasted.json", '{ "name": "Uni" }', false]);
});

test("what is wrong with an answer can be copied for the chatbot", async () => {
  const errors = ['Event 1 (Gym): `start` "10am" is not a time like 09:30.', "Event 2 (Lab): unknown field `room`."];
  await connect("A photo, PDF or web page", { upload: vi.fn(async () => Promise.reject({ kind: "invalid", errors })) });
  paste("Copy its answer, and paste it here", "{}");
  expect(await screen.findByText("2 things are wrong")).toBeInTheDocument();
  click("Copy what is wrong");
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(errors.join("\n")));
});

test("a file is chosen or dropped, and one of another kind is turned away", async () => {
  const core = await connect("A calendar file");
  choose("timetable.pdf");
  expect(screen.getByText(/^That isn't a calendar file\./)).toBeInTheDocument();
  expect(core.api.upload).not.toHaveBeenCalled();
  fireEvent.drop(screen.getByText("Drop the file here, or").parentElement!, { dataTransfer: { files: [new File(["BEGIN:VCALENDAR"], "Uni.ICS")] } });
  expect(await screen.findByText(/^Added it to your calendar/)).toBeInTheDocument();
  expect(core.api.upload).toHaveBeenCalledWith("Uni.ICS", expect.any(Uint8Array), false);
});

test("a file dropped beside the place for it is turned away, or it would open in place of the planner", async () => {
  await connect("A calendar file");
  // fireEvent answers whether the browser would go on with its own handling.
  expect(fireEvent.dragOver(document.body)).toBe(false);
  expect(fireEvent.drop(screen.getByRole("heading", { name: "Add a calendar file" }))).toBe(false);
});

test("a calendar of the same name is only replaced when asked to", async () => {
  const upload = vi.fn(async (_name: string, _bytes: Uint8Array, replace: boolean) => (replace ? { id: "uni", ok: true, message: null, eventCount: 30 } : Promise.reject({ kind: "exists", name: "Uni" })));
  await connect("A calendar file", { upload });
  choose("uni.json");
  expect(await screen.findByText("You already have a calendar called “Uni”. Put this one in its place? What you changed in that one goes with it.")).toBeInTheDocument();
  click("Keep the old one");
  expect(upload).toHaveBeenCalledTimes(1);
  choose("uni.json");
  fireEvent.click(await screen.findByRole("button", { name: "Replace it" }));
  await waitFor(() => expect(upload).toHaveBeenLastCalledWith("uni.json", expect.any(Uint8Array), true));
  expect(await screen.findByText("Added it to your calendar: 30 events in the next 8 weeks.")).toBeInTheDocument();
});

test("adding a calendar connects one more to the calendar that is there", async () => {
  render(<Planner api={fakeCore().api} locale="en-GB" />);
  await open("Add a component");
  click(/^Calendar ?From/);
  expect(screen.getByRole("heading", { name: "Where is your calendar?" })).toBeInTheDocument();
  expect(await row("Calendar")).toHaveAttribute("aria-current", "page");
  click("Cancel");
  expect(screen.getByTestId("calendar-stage")).toBeInTheDocument();
});

describe("a connected calendar", () => {
  async function setup(state = plannerState()) {
    const core = fakeCore(state);
    render(<Planner api={core.api} locale="en-GB" />);
    await open("Calendar");
    return core;
  }
  const work = () => plannerState().settings.calendars.find((c) => c.id === "work")!;

  test("is switched, renamed and recoloured where it is listed", async () => {
    const { api } = await setup();
    options();
    fireEvent.click(screen.getByLabelText(`Show ${work().name}`));
    await waitFor(() => expect(api.updateSource).toHaveBeenLastCalledWith("work", work().name, work().color, false));
    click(work().name);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Office" } });
    act(() => button("Teal").focus());
    // Before the core has answered, a colour doesn't bring the old name back.
    click("Teal");
    expect(api.updateSource).toHaveBeenLastCalledWith("work", "Office", "#4FBF9F", false);
    // Enter is done with it, and the name has the focus again. Escape and an empty name change nothing.
    rename("Desk");
    await waitFor(() => expect(button("Desk")).toHaveFocus());
    expect(screen.queryByRole("group", { name: "Colour" })).toBeNull();
    for (const [typed, end] of [["Nope", "Escape"], ["  ", "Enter"]]) {
      click("Desk");
      rename(typed, end);
    }
    expect(api.updateSource).toHaveBeenLastCalledWith("work", "Desk", "#4FBF9F", false);
  });

  test("being changed is over once something else has the focus", async () => {
    await setup();
    options();
    click(work().name);
    act(() => button("Teal").focus());
    expect(button("Teal")).toBeInTheDocument();
    act(() => button("New event").focus());
    expect(screen.queryByRole("button", { name: "Teal" })).toBeNull();
    remove(work().name);
    act(() => button("New event").focus());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("that can't be reached is marked in the sidebar, and its options say since when and what that means", async () => {
    render(<Planner api={fakeCore({ ...plannerState(), sources: [{ id: "work", ok: false, message: "unreachable since 10:20", eventCount: 12 }] }).api} locale="en-GB" />);
    // Seen from anywhere, while the options are closed.
    expect(await screen.findByRole("img", { name: `${work().name}: unreachable since 10:20` })).toBeInTheDocument();
    await open(`Calendar ${work().name}: unreachable since 10:20`);
    options();
    expect(screen.getByText("unreachable since 10:20")).toBeInTheDocument();
    click(new RegExp(`^${work().name}`));
    expect(screen.getByText(/^Backlith keeps showing the last copy it got\./)).toBeInTheDocument();
  });

  test("is removed after a second look, which for your own events says they go for good", async () => {
    const state = plannerState();
    state.settings.calendars.push({ id: "mine", name: "My events", color: "#8FD15A", enabled: true, kind: { kind: "schedule", file: "my-events.json" } });
    const { api } = await setup(state);
    options();
    remove(work().name);
    expect(screen.getByText("You can connect it again later.")).toBeInTheDocument();
    expect(button("Keep it")).toHaveFocus();
    click("Keep it");
    expect(api.removeSource).not.toHaveBeenCalled();
    remove("My events");
    expect(within(screen.getByRole("alert")).getByText("Every event you added in Backlith goes with it, for good.")).toBeInTheDocument();
    click("Remove all my events");
    await waitFor(() => expect(api.removeSource).toHaveBeenCalledWith("mine"));
  });
});
