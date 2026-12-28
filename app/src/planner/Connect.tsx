// SPDX-License-Identifier: GPL-3.0-or-later
// Connecting a calendar: first where it is, then only the steps for that. A
// link or an answer pasted in is tried at once; there is nothing else to press.
import { useRef, useState, type ReactNode } from "react";
import type { Api } from "../api";
import type { SourceStatus } from "../generated/SourceStatus";
import type { UploadError } from "../generated/UploadError";
import { copyText } from "./clipboard";
import { errorText } from "./desk";
import { GLYPH, Icon, Problem } from "./ui";

/** Where a calendar can come from. The steps were checked against each service's help pages on 28 December 2026 (see docs/decisions.md). */
const PLACES = [
  { id: "google", name: "Google Calendar", hint: "In your Google account", glyph: GLYPH.calendar },
  { id: "outlook", name: "Outlook", hint: "On outlook.com, or for work or school", glyph: GLYPH.calendar },
  { id: "icloud", name: "iCloud", hint: "On your iPhone or Mac", glyph: GLYPH.calendar },
  { id: "timetable", name: "A photo, PDF or web page", hint: "An AI chatbot turns it into your calendar", glyph: GLYPH.camera },
  { id: "file", name: "A calendar file", hint: "An .ics file on this PC", glyph: GLYPH.file },
  { id: "other", name: "Somewhere else", hint: "Any calendar that gives you a link", glyph: GLYPH.link },
] as const;
type Place = (typeof PLACES)[number]["id"];

/** The name for a pasted link's calendar: its service's, so that two of them can be told apart. */
export function calendarName(url: string): string {
  const host = url.toLowerCase();
  if (host.includes("google.com")) return "Google calendar";
  if (/outlook|live\.com|office365|office\.com/.test(host)) return "Outlook calendar";
  if (host.includes("icloud.com")) return "iCloud calendar";
  return "Calendar";
}

export const upcoming = (n: number) => (n === 1 ? "1 event in the next 8 weeks" : `${n} events in the next 8 weeks`);

export async function readBytes(file: File): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === "function") return new Uint8Array(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

type Props = {
  api: Api;
  /** The colour the new calendar gets. */
  color: string;
  /** Hears of a calendar connected, with a line to say so. */
  onDone: (said: string) => void;
  /** Goes to the calendar without connecting one. */
  onSkip: () => void;
  /** The very first one: it says what connecting is for. */
  first: boolean;
};

/** The page's question or service takes the focus, as what was pressed is gone. Not made inline: it must only run when the heading is new. */
const focusHeading = (heading: HTMLElement | null) => heading?.focus();

export function Connect(props: Props) {
  const [place, setPlace] = useState<Place | null>(null);
  const chosen = PLACES.find((p) => p.id === place);
  return (
    <div className="connect">
      {chosen ? (
        <>
          <button type="button" className="btn quiet back" onClick={() => setPlace(null)}>
            <Icon glyph={GLYPH.chevronLeft} />
            Other calendars
          </button>
          <h2 tabIndex={-1} ref={focusHeading}>
            {chosen.id === "timetable" ? "Let an AI chatbot read it" : chosen.id === "file" ? "Add a calendar file" : `Connect ${chosen.id === "other" ? "a calendar" : chosen.name}`}
          </h2>
          <Steps key={chosen.id} place={chosen.id} {...props} />
        </>
      ) : (
        <>
          <h2 tabIndex={-1} ref={focusHeading}>
            Where is your calendar?
          </h2>
          <p>{props.first ? "Connect it once, and your events are on your desktop from then on. Backlith only reads them." : "You can have as many as you like. Backlith only reads them."}</p>
          <div className="places">
            {PLACES.map((p) => (
              <button key={p.id} type="button" onClick={() => setPlace(p.id)}>
                <Icon glyph={p.glyph} />
                <span>
                  {p.name}
                  <span className="caption">{p.hint}</span>
                </span>
              </button>
            ))}
          </div>
          <button type="button" className="btn quiet" onClick={props.onSkip}>
            {props.first ? "Not now, I'll add my own events" : "Back to the calendar"}
          </button>
        </>
      )}
    </div>
  );
}

function Steps({ place, ...props }: Props & { place: Place }) {
  switch (place) {
    case "google":
      return (
        <ol className="how">
          <li>
            <OpenPage {...props} page="google">
              Open Google Calendar's settings
            </OpenPage>
          </li>
          <li>
            On the left, under “Settings for my calendars”, choose your calendar, then <b>Integrate calendar</b>.
          </li>
          <li>
            Copy the <b>Secret address in iCal format</b>. Not the public one above it, which only works for calendars open to everyone.
          </li>
          <li>
            <PasteLink {...props} />
          </li>
          <li className="aside">Can't find it? Work and school accounts often hide it. Only the person who runs yours can change that.</li>
        </ol>
      );
    case "outlook":
      return (
        <ol className="how">
          <li>
            <OpenPage {...props} page="outlook">
              Open Outlook's calendar
            </OpenPage>
          </li>
          <li>
            Go to <b>Settings › Calendar › Shared calendars</b>.
          </li>
          <li>
            Under “Publish a calendar”, choose your calendar and <b>Can view all details</b>, and press <b>Publish</b>.
          </li>
          <li>Copy the ICS link, not the HTML one.</li>
          <li>
            <PasteLink {...props} />
          </li>
          <li className="aside">No “Publish a calendar” there? Your work or school has turned it off.</li>
        </ol>
      );
    case "icloud":
      return (
        <ol className="how">
          <li>
            On your iPhone, open Calendar and tap <b>Calendars</b>.
          </li>
          <li>
            Tap the ⓘ beside your calendar and turn on <b>Public Calendar</b>. Anyone who has its link can then see it.
          </li>
          <li>
            Tap <b>Share Link</b>, and send the link to yourself, for example by email.
          </li>
          <li>
            <PasteLink {...props} />
          </li>
        </ol>
      );
    case "other":
      return (
        <ol className="how">
          <li>In your calendar's settings, look for a link called iCal, ICS or webcal, often under Share, Export or Subscribe, and copy it.</li>
          <li>
            <PasteLink {...props} />
          </li>
        </ol>
      );
    case "timetable":
      return <Timetable {...props} />;
    case "file":
      return <PickFile {...props} />;
  }
}

function OpenPage({ api, page, children }: Props & { page: "google" | "outlook"; children: ReactNode }) {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <>
      <button type="button" className="btn main" onClick={() => void api.openCalendarPage(page).catch((e) => setProblem(errorText(e)))}>
        <Icon glyph={GLYPH.open} />
        {children}
      </button>
      {problem && <Problem>{problem}</Problem>}
    </>
  );
}

function PasteLink({ api, color, onDone }: Props) {
  const [url, setUrl] = useState("");
  const pasted = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const connect = async (text: string) => {
    const link = text.trim();
    if (!link || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const name = calendarName(link);
      const status = await api.addLink(name, color, link);
      onDone(`${name} is connected: ${upcoming(status.eventCount)}.`);
    } catch (e) {
      setProblem(errorText(e));
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void connect(url);
      }}
    >
      <label htmlFor="link">Paste the link here</label>
      <div className="with-button">
        <input
          id="link"
          className="field"
          value={url}
          disabled={busy}
          onPaste={() => void (pasted.current = true)}
          onChange={(e) => {
            const text = e.target.value;
            setUrl(text);
            // Pasted, it is tried straight away.
            if (pasted.current && /^\s*(https?|webcals?):\/\/\S+\s*$/i.test(text)) void connect(text);
            pasted.current = false;
          }}
          placeholder="https://…"
          autoComplete="off"
          spellCheck={false}
          aria-describedby="link-help"
        />
        <button type="submit" className="btn" disabled={busy || url.trim() === ""}>
          {busy ? "Connecting…" : "Connect"}
        </button>
      </div>
      <p id="link-help" className="caption">
        The link is like a key to your calendar. Backlith keeps it in Windows' password store and shows it nowhere.
      </p>
      {problem && (
        <Problem>
          {/* The core gives half a sentence, as it stands beside a calendar's name elsewhere. */}
          <p>{/^[a-z]/.test(problem) ? `That link didn't work: ${problem}.` : problem}</p>
          <p className="caption">Copy the link once more and paste it again.</p>
        </Problem>
      )}
    </form>
  );
}

/** The name a pasted timetable is sent under: the schedule's own `name` names the calendar. */
const PASTED = "pasted.json";

/** Sends a file or a pasted answer to the core, which checks it, and asks before replacing a calendar of the same name. */
function useUpload({ api, onDone }: Pick<Props, "api" | "onDone">) {
  const [problem, setProblem] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [replacing, setReplacing] = useState<{ name: string; fileName: string; bytes: Uint8Array } | null>(null);
  const send = async (fileName: string, bytes: Uint8Array, replace = false) => {
    setProblem(null);
    setErrors([]);
    setReplacing(null);
    try {
      const status: SourceStatus = await api.upload(fileName, bytes, replace);
      onDone(`Added it to your calendar: ${upcoming(status.eventCount)}.`);
    } catch (e) {
      const why = e as UploadError | string;
      if (typeof why === "string") setProblem(why);
      else if (why.kind === "exists") setReplacing({ name: why.name, fileName, bytes });
      else if (why.kind === "invalid") setErrors(why.errors);
      else setProblem("The file is larger than 20 MB.");
    }
  };
  const outcome = (
    <>
      {problem && <Problem>{problem}</Problem>}
      {replacing && (
        <div className="ask" role="alert">
          <p>You already have a calendar called “{replacing.name}”. Put this one in its place?</p>
          <button type="button" className="btn main" onClick={() => void send(replacing.fileName, replacing.bytes, true)}>
            Replace it
          </button>
          <button type="button" className="btn quiet" autoFocus onClick={() => setReplacing(null)}>
            Keep the old one
          </button>
        </div>
      )}
    </>
  );
  return { send, errors, setProblem, outcome };
}

function PickFile(props: Props) {
  const { send, errors, setProblem, outcome } = useUpload(props);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const take = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(json|ics)$/i.test(file.name)) return setProblem("That isn't a calendar file. It should end in .ics, or in .json if it was made for Backlith.");
    await send(file.name, await readBytes(file));
  };
  return (
    <div
      className="drop"
      data-over={over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void take(e.dataTransfer.files[0]);
      }}
    >
      <Icon glyph={GLYPH.file} />
      <p>Drop the file here, or</p>
      <button type="button" className="btn main" onClick={() => input.current?.click()}>
        Choose a file
      </button>
      <input ref={input} type="file" aria-label="Choose a file" accept=".json,.ics" onChange={(e) => void take(e.target.files?.[0])} hidden />
      {outcome}
      {errors.length > 0 && (
        <Problem>
          <p>Backlith can't read this file:</p>
          <ul>
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Problem>
      )}
    </div>
  );
}

function Timetable(props: Props) {
  const { api } = props;
  const { send, errors, outcome } = useUpload(props);
  const [answer, setAnswer] = useState("");
  const pasted = useRef(false);
  const [copied, setCopied] = useState<"request" | "errors" | null>(null);
  const add = (text: string) => {
    // Chatbots often wrap the JSON in ``` fences or a sentence: keep from the first { to the last }.
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1) || text.trim();
    if (json) void send(PASTED, new TextEncoder().encode(json));
  };
  const copy = async (what: "request" | "errors", text: string) => {
    await copyText(text);
    setCopied(what);
  };
  return (
    <ol className="how">
      <li>
        <button type="button" className="btn main" onClick={() => void api.llmPrompt().then((p) => copy("request", p))}>
          <Icon glyph={copied === "request" ? GLYPH.check : GLYPH.copy} />
          {copied === "request" ? "Copied" : "Copy the prompt"}
        </button>
      </li>
      <li>Paste it into an AI chatbot such as ChatGPT or Copilot, and add your photo, your PDF or the page's address.</li>
      <li>
        <label htmlFor="answer">Copy its answer, and paste it here</label>
        <textarea
          id="answer"
          className="field"
          rows={5}
          value={answer}
          spellCheck={false}
          onPaste={() => void (pasted.current = true)}
          onChange={(e) => {
            setAnswer(e.target.value);
            // Pasted, it is tried straight away.
            if (pasted.current) add(e.target.value);
            pasted.current = false;
          }}
        />
        <button type="button" className="btn" disabled={answer.trim() === ""} onClick={() => add(answer)}>
          Add it
        </button>
        {outcome}
        {errors.length > 0 && (
          <Problem>
            <p>Backlith can't read this answer yet. Tell the chatbot what is wrong, and it will mend it.</p>
            <button type="button" className="btn" onClick={() => void copy("errors", errors.join("\n"))}>
              <Icon glyph={copied === "errors" ? GLYPH.check : GLYPH.copy} />
              {copied === "errors" ? "Copied" : "Copy what is wrong"}
            </button>
            <details>
              <summary>{errors.length === 1 ? "1 thing is wrong" : `${errors.length} things are wrong`}</summary>
              <ul>
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </details>
          </Problem>
        )}
      </li>
    </ol>
  );
}
