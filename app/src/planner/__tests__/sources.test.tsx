// SPDX-License-Identifier: GPL-3.0-or-later
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import type { Api } from "../../api";
import type { PlannerState } from "../../generated/PlannerState";
import { SourcesPanel } from "../SourcesPanel";
import { plannerState } from "./fixture";

const writeText = vi.fn(async () => {});
Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

function setup(overrides: Partial<Record<keyof Api, unknown>> = {}, state: PlannerState = plannerState()) {
  const api = {
    addLink: vi.fn(),
    upload: vi.fn(),
    updateSource: vi.fn(async () => {}),
    removeSource: vi.fn(async () => {}),
    llmPrompt: vi.fn(async () => "PROMPT"),
    ...overrides,
  } as unknown as Api;
  const reload = vi.fn(async () => {});
  render(<SourcesPanel api={api} state={state} reload={reload} />);
  // There are calendars already, so adding another waits behind its button.
  fireEvent.click(screen.getByRole("button", { name: "Add a calendar" }));
  return { api, reload };
}

function chooseFile(name: string, text = "{}") {
  if (!screen.queryByLabelText("Choose a file")) fireEvent.click(screen.getByRole("radio", { name: /^A calendar file/ }));
  const input = screen.getByLabelText("Choose a file") as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File([text], name)] } });
}

beforeEach(() => writeText.mockClear());

test("adding a link shows events found", async () => {
  const { api, reload } = setup({ addLink: vi.fn(async () => ({ id: "src-1", ok: true, message: null, eventCount: 42 })) });
  fireEvent.change(screen.getByLabelText("Name (optional)"), { target: { value: "Work" } });
  fireEvent.change(screen.getByLabelText("Calendar link"), { target: { value: "https://example.com/work.ics" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText("Added Work: 42 events in the next 8 weeks.")).toBeInTheDocument();
  expect(api.addLink).toHaveBeenCalledWith("Work", expect.stringMatching(/^#[0-9A-F]{6}$/), "https://example.com/work.ics");
  expect(reload).toHaveBeenCalled();
});

test("a bad link shows why", async () => {
  setup({ addLink: vi.fn(async () => Promise.reject("the link no longer returns a calendar")) });
  fireEvent.change(screen.getByLabelText("Name (optional)"), { target: { value: "Work" } });
  fireEvent.change(screen.getByLabelText("Calendar link"), { target: { value: "https://example.com/x" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText("the link no longer returns a calendar")).toBeInTheDocument();
});

test("upload errors list and copy", async () => {
  const errors = ["Event 1 (Gym): `start` \"10am\" is not a time like 09:30.", "Event 2 (Lab): unknown field `room`."];
  setup({ upload: vi.fn(async () => Promise.reject({ kind: "invalid", errors })) });
  chooseFile("gym.json");
  expect(await screen.findByText(errors[0])).toBeInTheDocument();
  expect(screen.getByText(errors[1])).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Copy errors" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(errors.join("\n")));
});

test("same name asks to replace", async () => {
  const upload = vi.fn(async (_n: string, _b: Uint8Array, replace: boolean) => (replace ? { id: "src-1", ok: true, message: null, eventCount: 30 } : Promise.reject({ kind: "exists", name: "Uni" })));
  setup({ upload });
  chooseFile("uni.json");
  expect(await screen.findByText("Replace “Uni”?")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Replace" }));
  await waitFor(() => expect(upload).toHaveBeenLastCalledWith("uni.json", expect.any(Uint8Array), true));
});

test("a pasted chatbot answer is added without its code fence, then cleared", async () => {
  const upload = vi.fn(async () => ({ id: "src-1", ok: true, message: null, eventCount: 12 }));
  setup({ upload });
  fireEvent.click(screen.getByRole("radio", { name: /^A timetable, with an AI chatbot/ }));
  const box = screen.getByLabelText("The chatbot's answer") as HTMLTextAreaElement;
  fireEvent.change(box, { target: { value: 'Here it is:\n```json\n{ "name": "Uni" }\n```' } });
  fireEvent.click(screen.getByRole("button", { name: "Add timetable" }));
  expect(await screen.findByText("Added: 12 events in the next 8 weeks.")).toBeInTheDocument();
  const [name, bytes, replace] = upload.mock.calls[0] as unknown as [string, Uint8Array, boolean];
  expect([name, new TextDecoder().decode(bytes), replace]).toEqual(["pasted.json", '{ "name": "Uni" }', false]);
  expect(box.value).toBe("");
});

test("copy prompt", async () => {
  setup();
  fireEvent.click(screen.getByRole("radio", { name: /^A timetable, with an AI chatbot/ }));
  fireEvent.click(screen.getByRole("button", { name: "Copy the request for a chatbot" }));
  expect(await screen.findByText("Copied")).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith("PROMPT");
});

test("sources can be switched off and recoloured", async () => {
  const { api } = setup();
  fireEvent.click(screen.getByLabelText("Show Work · Outlook"));
  await waitFor(() => expect(api.updateSource).toHaveBeenCalledWith("work", "Work · Outlook", "#F5B65C", false));
  fireEvent.click(screen.getByRole("button", { name: "Colour for Work · Outlook" }));
  fireEvent.click(screen.getByRole("button", { name: "Colour #4FBF9F" }));
  await waitFor(() => expect(api.updateSource).toHaveBeenLastCalledWith("work", "Work · Outlook", "#4FBF9F", true));
});

test("accepts .json and .ics only", () => {
  const { api } = setup();
  fireEvent.click(screen.getByRole("radio", { name: /^A calendar file/ }));
  expect((screen.getByLabelText("Choose a file") as HTMLInputElement).accept).toBe(".json,.ics");
  chooseFile("timetable.pdf");
  expect(screen.getByText("Use a .json schedule or an .ics calendar file.")).toBeInTheDocument();
  expect(api.upload).not.toHaveBeenCalled();
});

test("a failing link says since when", () => {
  const state = plannerState();
  state.sources = [{ id: "work", ok: false, message: "unreachable since 10:20", eventCount: 12 }];
  setup({}, state);
  expect(screen.getByText("unreachable since 10:20")).toBeInTheDocument();
});

test("removing My events warns that the events go with it", async () => {
  const state = plannerState();
  state.settings.calendars.push({ id: "mine", name: "My events", color: "#8FD15A", enabled: true, kind: { kind: "schedule", file: "my-events.json" } });
  const { api } = setup({}, state);
  fireEvent.click(screen.getByRole("button", { name: "Remove My events" }));
  expect(screen.getByText(/Every event you added in Backlith is deleted, and this can't be undone/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  await waitFor(() => expect(api.removeSource).toHaveBeenCalledWith("mine"));
});

test("the link help says where to find the link in each service", () => {
  setup();
  fireEvent.click(screen.getByText("Where do I find this link?"));
  for (const service of ["Google Calendar", "Outlook", "iCloud"]) expect(screen.getByText(service)).toBeInTheDocument();
});

test("one way to add a calendar shows at a time, the link first", () => {
  setup();
  expect(screen.getByLabelText("Calendar link")).toBeInTheDocument();
  expect(screen.queryByLabelText("Choose a file")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: /^A calendar file/ }));
  expect(screen.queryByLabelText("Calendar link")).toBeNull();
  expect(screen.getByLabelText("Choose a file")).toBeInTheDocument();
});

test("a calendar can be renamed in its row", async () => {
  const { api } = setup();
  fireEvent.click(screen.getByRole("button", { name: "Rename Work · Outlook" }));
  const field = screen.getByLabelText("New name for Work · Outlook");
  fireEvent.change(field, { target: { value: "Office" } });
  fireEvent.keyDown(field, { key: "Enter" });
  await waitFor(() => expect(api.updateSource).toHaveBeenCalledWith(expect.any(String), "Office", expect.any(String), true));
});

test("errors scrolled into view don't break the page when they go (scrollIntoView returns a Promise in WebView2)", async () => {
  const original = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function () {
    return Promise.resolve() as unknown as void;
  };
  try {
    setup({ upload: vi.fn(async () => Promise.reject({ kind: "invalid", errors: ["Event 1: `title` is missing."] })) });
    chooseFile("bad.json");
    expect(await screen.findByText("Event 1: `title` is missing.")).toBeInTheDocument();
    // Switching the way unmounts the errors and their scroll helper.
    expect(() => fireEvent.click(screen.getByRole("radio", { name: /^An online calendar/ }))).not.toThrow();
    expect(screen.getByLabelText("Calendar link")).toBeInTheDocument();
  } finally {
    Element.prototype.scrollIntoView = original;
  }
});

test("adding a calendar waits behind a button, but not before the first one, whose result stays in sight", async () => {
  const props = { api: { addLink: vi.fn(async () => ({ id: "x", ok: true, message: null, eventCount: 3 })) } as unknown as Api, reload: async () => {} };
  const { unmount } = render(<SourcesPanel {...props} state={plannerState()} />);
  const button = screen.getByRole("button", { name: "Add a calendar" });
  expect(screen.queryByLabelText("Calendar link")).toBeNull();
  fireEvent.click(button);
  expect(screen.getByLabelText("Calendar link")).toBeInTheDocument();
  fireEvent.click(button);
  expect(screen.queryByLabelText("Calendar link")).toBeNull();
  unmount();

  const none = plannerState();
  none.settings.calendars = [];
  const { rerender } = render(<SourcesPanel {...props} state={none} />);
  expect(screen.queryByRole("button", { name: "Add a calendar" })).toBeNull();
  fireEvent.change(screen.getByLabelText("Calendar link"), { target: { value: "https://example.com/work.ics" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByText(/^Added Calendar: 3 events/)).toBeInTheDocument();
  rerender(<SourcesPanel {...props} state={plannerState()} />);
  expect(screen.getByText(/^Added Calendar: 3 events/)).toBeInTheDocument();
});
