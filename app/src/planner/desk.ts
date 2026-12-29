// SPDX-License-Identifier: GPL-3.0-or-later
// The desktop being edited, kept outside React: the layout and your own events
// as they are on screen, the steps back and forth, and getting them onto the
// real desktop. There is no Apply: a change is on the desktop a moment after it
// is made, and Undo takes it off again.
import type { Api } from "../api";
import type { Layout } from "../generated/Layout";
import type { PlannedEvent } from "../generated/PlannedEvent";
import type { PlannerState } from "../generated/PlannerState";
import { isMine } from "./events";

/** How long after the last change it goes onto the desktop, so that a row of changes is one redraw. */
const SETTLE_MS = 600;
const MAX_STEPS = 100;

/** All the events of a calendar. Without an id it is "My events", which may not be there yet. */
export type EventsOf = { calendar: string | null; events: PlannedEvent[] };
/** One step back or forward. Edits in a row with the same `key`, such as the letters of a name, are one step. */
type Step = { key?: string; layout?: { from: Layout; to: Layout }; events?: { from: EventsOf[]; to: EventsOf[] } };

export const errorText = (e: unknown) => (typeof e === "string" ? e : e instanceof Error ? e.message : String(e));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const zonesOf = (l: Layout | null) => l?.items.filter((i) => i.item.kind === "iconZone") ?? [];

export class Desk {
  /** What the core last said; null until it has. */
  state: PlannerState | null = null;
  layout: Layout | null = null;
  /** Whether what is on screen is on the desktop too, as the core tells with `drawing` and `drawn`. */
  status: "shown" | "updating" | "failed" = "shown";
  /** Why it isn't, or why there is nothing to show. */
  problem: string | null = null;
  /** Goes up with every step made, undone or redone, so that a note's Undo can tell whether its step is still the last. */
  moment = 0;

  private api: Api;
  private version = 0;
  private listeners = new Set<() => void>();
  private saved: Layout | null = null;
  /** Zones have moved and their icons haven't yet, also after a try that failed. */
  private iconsDue = false;
  private past: Step[] = [];
  private future: Step[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;

  constructor(api: Api) {
    this.api = api;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  snapshot = () => this.version;
  private tell() {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }

  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  /** Whether something on screen isn't on the desktop yet. */
  get dirty() {
    return !same(this.layout, this.saved);
  }
  /** Whether icons are Backlith's to move: not if the user kept them, nor while Windows arranges them itself. */
  get iconsFollow() {
    return !!this.state && !this.state.iconsLeftAlone && !this.state.autoArrange && !this.state.alignToGrid;
  }

  /** Asks the core for everything again. Changes that aren't on the desktop yet stay on screen. */
  async reload() {
    try {
      const state = await this.api.plannerState();
      if (!this.layout || !this.dirty) this.layout = state.settings.layout;
      this.state = state;
      this.saved = state.settings.layout;
    } catch (e) {
      this.problem = errorText(e);
    }
    this.tell();
  }

  /** Changes the layout, and puts it on the desktop once the changes pause. */
  edit(to: Layout, key?: string) {
    const last = this.past.at(-1);
    if (key && last?.key === key && last.layout && this.future.length === 0) last.layout.to = to;
    else this.did({ key, layout: { from: this.layout!, to } });
    this.show(to);
  }

  /** The events of one of Backlith's own calendars, or without one, of "My events". */
  eventsOf(calendar: string | null): PlannedEvent[] {
    const id = calendar ?? this.state?.settings.calendars.find(isMine)?.id;
    return this.state?.events.find((l) => l.calendarId === id)?.events ?? [];
  }

  /** Saves what the events of calendars become, at once and as one step. Rejects with what is wrong with them, and then changes nothing. */
  async saveEvents(to: EventsOf[]) {
    const from = to.map(({ calendar }) => ({ calendar, events: this.eventsOf(calendar) }));
    await this.sendEvents(from, to);
    this.did({ events: { from, to } });
    await this.reload();
  }

  private async sendEvents(from: EventsOf[], to: EventsOf[]) {
    const sent: EventsOf[] = [];
    try {
      for (const [i, { calendar, events }] of to.entries()) {
        await this.api.savePlannedEvents(calendar, events);
        sent.unshift(from[i]);
      }
    } catch (e) {
      // All or nothing: an event moved to another calendar must not end up in both.
      for (const { calendar, events } of sent) await this.api.savePlannedEvents(calendar, events).catch(() => {});
      throw e;
    }
  }

  undo = () => this.go(this.past, this.future, "from");
  redo = () => this.go(this.future, this.past, "to");

  /** Sends what is on screen to the desktop now. Resolves to whether all of it was taken. */
  flush = async (): Promise<boolean> => {
    clearTimeout(this.timer);
    // One at a time: what changed meanwhile goes right after.
    while (this.running) await this.running;
    if (!this.layout || !this.state || this.state.firstRun) return true;
    // After a failure the same layout is sent once more, which also has it drawn again.
    if (!this.dirty && this.status !== "failed") return true;
    this.running = this.put(this.layout);
    await this.running;
    this.running = null;
    return this.failed ? false : !this.dirty || this.flush();
  };

  /** The wallpaper is being drawn, after a change or because time went by. */
  drawing = () => {
    if (this.status === "shown") this.status = "updating";
    this.tell();
  };
  /** It is on the desktop, or it can't be drawn. What is on screen follows, as calendars and the time move on by themselves. */
  drawn = (problem: string | null) => {
    if (problem) {
      this.status = "failed";
      this.problem = problem;
    } else if (!this.dirty) {
      this.status = "shown";
      this.problem = null;
    }
    void this.reload();
  };

  /** The end of the welcome: the first layout goes onto the desktop, and from then on changes go by themselves. */
  async begin(): Promise<boolean> {
    const layout = this.layout!;
    await this.attempt(async () => {
      await this.api.saveLayout(layout);
      if (zonesOf(layout).length > 0) await this.api.applyLayout();
      else await this.api.applyWithoutMovingIcons();
      this.past = [];
    });
    return !this.failed;
  }

  /** The user agrees to Backlith placing the icons, which turns off Windows' own arranging. */
  async placeIcons(): Promise<boolean> {
    await this.flush();
    await this.attempt(async () => void (await this.api.applyLayout()));
    return !this.failed;
  }

  private get failed() {
    return this.status === "failed";
  }

  private did(step: Step) {
    this.past = [...this.past.slice(1 - MAX_STEPS), step];
    this.future = [];
    this.moment += 1;
  }

  private show(layout: Layout) {
    this.layout = layout;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), SETTLE_MS);
    this.tell();
  }

  private async go(out: Step[], into: Step[], side: "from" | "to") {
    const step = out.pop();
    if (!step) return;
    into.push(step);
    this.moment += 1;
    if (step.layout) this.show(step.layout[side]);
    if (step.events) await this.attempt(() => this.sendEvents(step.events![side === "from" ? "to" : "from"], step.events![side]));
  }

  private put(layout: Layout) {
    this.iconsDue ||= !same(zonesOf(layout), zonesOf(this.saved));
    return this.attempt(async () => {
      await this.api.saveLayout(layout);
      this.saved = layout;
      // Icons go along with their zones. Not while paused, as applying resumes.
      if (this.iconsDue && this.iconsFollow && !this.state!.settings.paused) await this.api.applyLayout();
      this.iconsDue = false;
    });
  }

  /** Runs a change to the desktop, and takes in what the core made of it. When it works, `drawn` follows once it can be seen. */
  private async attempt(work: () => Promise<void>) {
    this.status = "updating";
    this.tell();
    try {
      await work();
      this.problem = null;
    } catch (e) {
      this.status = "failed";
      this.problem = errorText(e);
    }
    await this.reload();
  }
}
