// SPDX-License-Identifier: GPL-3.0-or-later
// The calendars Backlith reads: their colours and switches, adding a
// calendar link, and uploading schedule files. These changes take effect
// straight away; only layout changes wait for Apply.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Api } from "../api";
import type { CalendarSource } from "../generated/CalendarSource";
import type { PlannerState } from "../generated/PlannerState";
import type { SourceStatus } from "../generated/SourceStatus";
import type { UploadError } from "../generated/UploadError";
import { copyText } from "./clipboard";
import { MY_EVENTS_FILE } from "./EventDialog";
import { nextColor, PALETTE } from "./palette";
import { Dialog, GLYPH, Icon, Note, Section } from "./ui";

/** A link typed but not yet added: kept by the planner so setup's Next can add it instead of losing it. */
export type LinkDraft = { name: string; url: string };
type Props = { api: Api; state: PlannerState; reload: () => Promise<void>; linkDraft?: LinkDraft; setLinkDraft?: (d: LinkDraft) => void };

/** The name for a calendar left unnamed: its service's, so two of them can be told apart. */
export function calendarName(name: string, url: string): string {
  if (name.trim()) return name.trim();
  const host = url.toLowerCase();
  if (host.includes("google.com")) return "Google calendar";
  if (host.includes("outlook") || host.includes("live.com") || host.includes("office365") || host.includes("office.com")) return "Outlook calendar";
  if (host.includes("icloud.com")) return "iCloud calendar";
  return "Calendar";
}

const upcoming = (n: number) => (n === 1 ? "1 event in the next 8 weeks" : `${n} events in the next 8 weeks`);
const errorText = (e: unknown) => (typeof e === "string" ? e : e instanceof Error ? e.message : String(e));

function SourceRow({ source, status, api, reload }: { source: CalendarSource; status?: SourceStatus; api: Api; reload: () => Promise<void> }) {
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMine = source.kind.kind === "schedule" && source.kind.file === MY_EVENTS_FILE;
  const [naming, setNaming] = useState<string | null>(null);
  const rename = async () => {
    const name = naming?.trim();
    setNaming(null);
    if (!name || name === source.name) return;
    try {
      await api.updateSource(source.id, name, source.color, source.enabled);
      await reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  const update = async (color: string, enabled: boolean) => {
    try {
      await api.updateSource(source.id, source.name, color, enabled);
      await reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <li>
      <div className="row">
        <button type="button" className="swatch" aria-label={`Colour for ${source.name}`} aria-expanded={picking} onClick={() => setPicking(!picking)} style={{ background: source.color }} />
        <div className="grow">
          {naming !== null ? (
            <input
              className="field"
              aria-label={`New name for ${source.name}`}
              autoFocus
              value={naming}
              onChange={(e) => setNaming(e.target.value)}
              onBlur={() => void rename()}
              onKeyDown={(e) => {
                if (e.key === "Enter") void rename();
                if (e.key === "Escape") setNaming(null);
              }}
            />
          ) : (
            <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{source.name}</div>
          )}
          {status && !status.ok && status.message ? (
            <>
              <p className="caption bad">{status.message}</p>
              <p className="caption">Backlith keeps showing the last copy it got. Check the link and your internet connection.</p>
            </>
          ) : status ? <p className="caption">{upcoming(status.eventCount)}</p> : null}
          {confirming && (
            <p className="caption bad">
              {isMine ? "Remove “My events”? Every event you added in Backlith is deleted, and this can't be undone." : `Remove “${source.name}” from Backlith? You can add it again later.`}
            </p>
          )}
        </div>
        {confirming ? (
          <span className="cluster">
            <button type="button" className="btn danger" onClick={() => void api.removeSource(source.id).then(reload, (e) => setError(errorText(e)))}>
              Remove
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              Keep
            </button>
          </span>
        ) : (
          <>
            <button type="button" className="btn subtle square" aria-label={`Rename ${source.name}`} title="Rename" onClick={() => setNaming(source.name)}>
              <Icon glyph={GLYPH.rename} />
            </button>
            <input type="checkbox" role="switch" className="switch" aria-label={`Show ${source.name}`} checked={source.enabled} onChange={() => void update(source.color, !source.enabled)} />
            <button type="button" className="btn subtle square danger" aria-label={`Remove ${source.name}`} onClick={() => setConfirming(true)}>
              <Icon glyph={GLYPH.delete} />
            </button>
          </>
        )}
      </div>
      {picking && (
        <div className="swatches">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              aria-pressed={c === source.color}
              onClick={() => {
                setPicking(false);
                void update(c, source.enabled);
              }}
              style={{ background: c }}
            />
          ))}
        </div>
      )}
      {error && (
        <div style={{ padding: "0 16px 16px" }}>
          <Note tone="error">{error}</Note>
        </div>
      )}
    </li>
  );
}

function AddLinkForm({ api, state, reload, linkDraft, setLinkDraft }: Props) {
  const [local, setLocal] = useState<LinkDraft>({ name: "", url: "" });
  const draft = linkDraft ?? local;
  const setDraft = setLinkDraft ?? setLocal;
  const { name, url } = draft;
  const setName = (v: string) => setDraft({ ...draft, name: v });
  const setUrl = (v: string) => setDraft({ ...draft, url: v });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const add = async () => {
    setBusy(true);
    setResult(null);
    try {
      const added = calendarName(name, url);
      const status = await api.addLink(added, nextColor(state.settings.calendars.map((c) => c.color)), url.trim());
      setResult({ ok: true, text: `Added ${added}: ${upcoming(status.eventCount)}.` });
      setDraft({ name: "", url: "" });
      await reload();
    } catch (e) {
      setResult({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void add();
      }}
      className="card stack"
      style={{ padding: 16, gap: 12 }}
    >
      <div>
        <label htmlFor="link-url" className="label">
          Calendar link
        </label>
        <input id="link-url" className="field" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste the link here" autoComplete="off" spellCheck={false} aria-describedby="link-url-help" />
      </div>
      <p id="link-url-help" className="caption">
        Every online calendar has a private link that lets other apps read it. Backlith keeps it in Windows' password store, never in its own files.
      </p>
      {/* Open on the first run, when finding the link is the whole task. */}
      <details className="caption" open={state.firstRun}>
        <summary>Where do I find this link?</summary>
        <dl className="stack" style={{ gap: 8, margin: "8px 0 0" }}>
          <div>
            <dt className="strong">Google Calendar</dt>
            <dd>On calendar.google.com, open Settings, choose your calendar under "Settings for my calendars", and copy "Secret address in iCal format". Work accounts may hide it.</dd>
          </div>
          <div>
            <dt className="strong">Outlook</dt>
            <dd>On outlook.com, open Settings › Calendar › Shared calendars. Under "Publish a calendar", choose your calendar and "Can view all details", press Publish, and copy the ICS link.</dd>
          </div>
          <div>
            <dt className="strong">iCloud</dt>
            <dd>In the Calendar app or on icloud.com, share the calendar, turn on "Public Calendar", and copy the link.</dd>
          </div>
        </dl>
      </details>
      <div>
        <label htmlFor="link-name" className="label">
          Name (optional)
        </label>
        <input id="link-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example, Work" />
      </div>
      <div>
        <button type="submit" className="btn accent" disabled={busy || url.trim() === ""}>
          <Icon glyph={GLYPH.link} />
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
      {result && (
        <InView key={result.text}>
          <Note tone={result.ok ? "good" : "error"}>{result.text}</Note>
        </InView>
      )}
    </form>
  );
}

/** Scrolls itself into view when it appears: results land below the pane's fold, where nobody would see them. */
function InView({ children }: { children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // Braces matter: scrollIntoView returns a Promise in current Chromium, which React would take for a cleanup function.
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, []);
  return <div ref={box}>{children}</div>;
}

export async function readBytes(file: File): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === "function") return new Uint8Array(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** The name a pasted timetable is sent under: the schedule's own `name` names the calendar. */
const PASTED = "pasted.json";

/** A file, or a chatbot's answer pasted in; they share the checking and its errors. */
function Uploads({ api, reload, part }: Props & { part: "file" | "chatbot" }) {
  const [errors, setErrors] = useState<string[]>([]);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [replacing, setReplacing] = useState<{ name: string; fileName: string; bytes: Uint8Array } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");

  const send = async (fileName: string, bytes: Uint8Array, replace: boolean) => {
    setErrors([]);
    setNote(null);
    try {
      const status = await api.upload(fileName, bytes, replace);
      setNote({ ok: true, text: `Added: ${upcoming(status.eventCount)}.` });
      if (fileName === PASTED) setPasted("");
      await reload();
    } catch (e) {
      const err = e as UploadError | string;
      if (typeof err === "string") setNote({ ok: false, text: err });
      else if (err.kind === "exists") setReplacing({ name: err.name, fileName, bytes });
      else if (err.kind === "invalid") setErrors(err.errors);
      else setNote({ ok: false, text: "The file is larger than 20 MB." });
    }
  };
  const take = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(json|ics)$/i.test(file.name)) {
      setErrors([]);
      setNote({ ok: false, text: "Use a .json schedule or an .ics calendar file." });
      return;
    }
    await send(file.name, await readBytes(file), false);
  };
  const addPasted = () => {
    const text = pasted.trim();
    // LLMs often wrap the JSON in ``` fences or a sentence: keep from the first { to the last }.
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1) || text;
    void send(PASTED, new TextEncoder().encode(json), false);
  };
  const copy = async (what: string, text: string) => {
    await copyText(text);
    setCopied(what);
  };

  return (
    <div className="stack" style={{ gap: 12 }}>
      {part === "file" && (
        <div
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void take(e.dataTransfer.files[0]);
          }}
        >
          <Icon glyph={GLYPH.upload} />
          <p>Drop a calendar or timetable file here (.ics, or a .json made for Backlith).</p>
          <label>
            <span className="btn">Choose a file</span>
            <input type="file" aria-label="Choose a file" accept=".json,.ics" onChange={(e) => void take(e.target.files?.[0])} className="visually-hidden" />
          </label>
        </div>
      )}
      {part === "chatbot" && (
        <div className="card stack" style={{ padding: 16, gap: 4, alignItems: "flex-start" }}>
          <p>Timetable as a picture, a PDF or a web page?</p>
          <p className="caption">An AI chatbot such as Copilot or ChatGPT can turn it into a calendar:</p>
        <ol className="caption" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Copy the request.</li>
          <li>Paste it into the chatbot, with your timetable.</li>
          <li>Paste the chatbot's answer below.</li>
        </ol>
          <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => void api.llmPrompt().then((p) => copy("prompt", p))}>
            <Icon glyph={copied === "prompt" ? GLYPH.check : GLYPH.copy} />
            {copied === "prompt" ? "Copied" : "Copy the request for a chatbot"}
          </button>
          <label htmlFor="pasted-timetable" className="label" style={{ marginTop: 12 }}>
            The chatbot's answer
          </label>
          <textarea
            id="pasted-timetable"
            className="field"
            rows={6}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="Paste the chatbot's answer here"
            spellCheck={false}
            style={{ resize: "vertical", fontFamily: "ui-monospace, Consolas, monospace", fontSize: 12 }}
          />
          <button type="button" className="btn accent" style={{ marginTop: 8 }} disabled={pasted.trim() === ""} onClick={addPasted}>
            Add timetable
          </button>
        </div>
      )}
      {note && (
        <InView key={note.text}>
          <Note tone={note.ok ? "good" : "error"}>{note.text}</Note>
        </InView>
      )}
      {errors.length > 0 && (
        <div className="infobar error" role="alert">
          <Icon glyph={GLYPH.error} />
          <div className="grow">
            <p className="strong">Backlith can't read this timetable yet.</p>
            <p className="caption">If a chatbot made it, copy the errors, paste them back into the chatbot, and it will fix the timetable. Then paste or add it again.</p>
            <details style={{ marginTop: 8 }}>
              <summary>Details for the chatbot ({errors.length === 1 ? "1 problem" : `${errors.length} problems`})</summary>
              <ul>
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </details>
            <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => void copy("errors", errors.join("\n"))}>
              <Icon glyph={copied === "errors" ? GLYPH.check : GLYPH.copy} />
              {copied === "errors" ? "Copied" : "Copy errors"}
            </button>
          </div>
        </div>
      )}
      {/* After the list, so scrolling to it brings the whole list into view. */}
      {errors.length > 0 && <InView key={errors.join()} />}
      {replacing && (
        <Dialog
          title={`Replace “${replacing.name}”?`}
          onCancel={() => setReplacing(null)}
          buttons={
            <>
              <button
                type="button"
                className="btn accent"
                autoFocus
                onClick={() => {
                  const r = replacing;
                  setReplacing(null);
                  void send(r.fileName, r.bytes, true);
                }}
              >
                Replace
              </button>
              <button type="button" className="btn" onClick={() => setReplacing(null)}>
                Cancel
              </button>
            </>
          }
        >
          <p>A calendar with this name is already here. Replacing it keeps its colour and switch.</p>
        </Dialog>
      )}
    </div>
  );
}

export function SourcesPanel(props: Props) {
  const { state } = props;
  const none = state.settings.calendars.length === 0;
  // With calendars there already, adding another waits behind its button.
  const [adding, setAdding] = useState(none);
  const [way, setWay] = useState<(typeof WAYS)[number]["id"]>("link");
  const statuses = new Map(state.sources.map((s) => [s.id, s]));
  return (
    <>
      <Section title="Your calendars">
        {none ? (
          <div className="card row">
            <Icon glyph={GLYPH.calendar} />
            <p className="grow hint">No calendars yet. Add one below.</p>
          </div>
        ) : (
          <>
            <ul className="card" style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {state.settings.calendars.map((c) => (
                <SourceRow key={c.id} source={c} status={statuses.get(c.id)} api={props.api} reload={props.reload} />
              ))}
            </ul>
            <p className="caption">Changes to your calendars show on your wallpaper straight away.</p>
          </>
        )}
      </Section>
      <section className="group">
        {none ? (
          <h3>Add a calendar</h3>
        ) : (
          <div>
            <button type="button" className="btn" aria-expanded={adding} onClick={() => setAdding(!adding)}>
              <Icon glyph={GLYPH.add} />
              Add a calendar
            </button>
          </div>
        )}
        {(none || adding) && (
          <>
            <div className="card" role="radiogroup" aria-label="How to add a calendar">
              {WAYS.map((w) => (
                <label key={w.id} className="row">
                  <input type="radio" className="radio" name="add-way" checked={way === w.id} onChange={() => setWay(w.id)} />
                  <span className="grow">
                    {w.label}
                    <span className="caption" style={{ display: "block" }}>
                      {w.hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {way === "link" ? <AddLinkForm {...props} /> : <Uploads key={way} {...props} part={way} />}
          </>
        )}
      </section>
    </>
  );
}

/** One way to add a calendar shown at a time, so the step asks one question, not four. */
const WAYS = [
  { id: "link", label: "An online calendar", hint: "Google, Outlook or iCloud, by its private link" },
  { id: "file", label: "A calendar file", hint: "An .ics file on this computer" },
  { id: "chatbot", label: "A timetable, with an AI chatbot", hint: "From a picture, a PDF or a web page" },
] as const;
