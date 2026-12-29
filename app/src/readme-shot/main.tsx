// SPDX-License-Identifier: GPL-3.0-or-later
// The README's screenshot: a made-up week and one of each component, drawn by
// Backlith's own renderer over a landscape base picture and staged as a Windows
// 11 desktop with icons in the zone and a taskbar whose clock matches the "now"
// line. Dev-only (not in the build); see docs/development.md for how to capture it.
import { createRoot } from "react-dom/client";
import type { CSSProperties, ReactNode } from "react";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/600.css";
import type { RenderInput } from "../generated/RenderInput";
import mockup from "../render/__tests__/mockup-week.json";
import { Wallpaper } from "../render/Wallpaper";
import trayLogo from "../../src-tauri/icons/32x32.png";

const W = 1920;
const H = 1080;
const TASKBAR = 48;

// It is the sample week's Wednesday, so that a card due on its Friday says "Fri".
const NOW = new Date("2026-11-25T13:40").getTime();
window.Date = class extends Date {
  constructor(...args: [] | [number]) {
    super(...((args.length > 0 ? args : [NOW]) as [number]));
  }
} as DateConstructor;

const input = structuredClone(mockup) as unknown as RenderInput;
const wa = input.workArea;
const frac = (x: number, y: number, w: number, h: number) => ({ x: x / wa.w, y: y / wa.h, w: w / wa.w, h: h / wa.h });
const ZONE = { x: 16, y: 16, w: 108, h: wa.h - 32 };
input.layout.base = { kind: "image", path: "landscape.svg" };
for (const item of input.layout.items) {
  if (item.item.kind === "iconZone") {
    item.item.name = "Desktop";
    item.rect = frac(ZONE.x, ZONE.y, ZONE.w, ZONE.h);
  } else {
    item.rect = frac(140, 16, 1368, 668);
  }
}
input.layout.items.push(
  { id: "up", rect: frac(1524, 16, 380, 412), item: { kind: "upNext" } },
  { id: "count", rect: frac(1524, 444, 380, 240), item: { kind: "countdown" } },
  {
    id: "internship",
    rect: frac(140, 700, 810, 316),
    item: {
      kind: "board",
      name: "Internship",
      columns: [
        { name: "To do", cards: ["Write the weekly report (due 2026-11-27)", "Book a room for the demo", "Ask Sam about the test data"] },
        { name: "Doing", cards: ["Slides for the design review", "Fix the import of old files"] },
        { name: "Done", cards: ["Set up the laptop", "Read the handbook", "First pull request"] },
      ],
    },
  },
  { id: "house", rect: frac(966, 700, 542, 316), item: { kind: "board", name: "House", columns: [{ name: "To do", cards: ["Pay the rent", "Laundry", "Buy a new lamp", "Call the plumber"] }] } },
  { id: "note", rect: frac(1524, 700, 380, 316), item: { kind: "note", name: "Shopping", text: "Oat milk\nEggs\nBread\nWashing-up liquid" } },
);
const { days, nowMinute } = input.week;
const rooms: Record<string, string> = { "Project sync": "Room 4.12", "Lecture · Machine Learning": "Room A1", Dentist: "Main Street 8" };
for (const day of days) for (const e of day.events) e.location = rooms[e.title] ?? null;
const today = days.findIndex((d) => d.isToday);
input.coming = days
  .slice(today)
  .flatMap((day, inDays) => day.events.map((e) => ({ ...e, date: day.date, inDays, now: inDays === 0 && e.startMinute <= nowMinute })))
  .filter((e) => e.inDays > 0 || e.endMinute > nowMinute);
const counted = (title: string, date: string, inDays: number, minute: number | null = null) => ({ calendarId: "personal", title, location: null, date, inDays, startMinute: minute, endMinute: minute, now: false });
// The core puts a card that is due on its day and on the countdown, with its board's id (due_cards in crates/backlith-core/src/layout.rs).
const report = { ...counted("Write the weekly report", "2026-11-27", 2), calendarId: "internship" };
days[today + 2].allDay = [report];
input.counted = [report, counted("Hand in the essay", "2026-12-04", 9, 17 * 60), counted("Rome", "2026-12-18", 23), counted("Exam: Databases", "2027-02-12", 79, 9 * 60)];

/** A dusk landscape: sky, a low sun and layered ridges, drawn so the repository holds no photo. */
function landscape(): string {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // A ridgeline by midpoint displacement: big shapes with finer detail on them.
  const ridge = (base: number, amp: number, fill: string) => {
    const n = 256;
    const y = new Array<number>(n + 1).fill(0);
    y[0] = rand();
    y[n] = rand();
    for (let step = n, k = 1; step > 1; step /= 2, k *= 0.55) {
      for (let i = step / 2; i < n; i += step) y[i] = (y[i - step / 2] + y[i + step / 2]) / 2 + (rand() - 0.5) * k;
    }
    const d = y.map((v, i) => `L${((i / n) * W).toFixed(0)} ${(base - amp * v).toFixed(0)}`).join(" ");
    return `<path d="M0 ${H} ${d} L${W} ${H} Z" fill="${fill}"/>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b1a"/><stop offset=".38" stop-color="#16204a"/><stop offset=".6" stop-color="#4a3464"/><stop offset=".72" stop-color="#c8665c"/><stop offset=".8" stop-color="#f2a06b"/></linearGradient>
<radialGradient id="sun" cx="1240" cy="720" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd29a" stop-opacity=".95"/><stop offset=".25" stop-color="#ff8f6b" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a66" stop-opacity="0"/></radialGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1117" stop-opacity="0"/><stop offset="1" stop-color="#0d1117" stop-opacity=".9"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#sun)"/>
${ridge(690, 220, "#6b4a72")}${ridge(770, 240, "#3e3159")}${ridge(860, 220, "#241f3d")}${ridge(950, 170, "#151427")}${ridge(1030, 110, "#0b0b16")}
<rect y="560" width="${W}" height="${H - 560}" fill="url(#haze)"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// Desktop icons, 48 px, drawn in the style of Windows 11's.
const folder = (
  <>
    <path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#E8A62E" />
    <path d="M4 18a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="url(#fold)" />
  </>
);
const page = (extra: ReactNode) => (
  <>
    <path d="M10 4h20l10 10v28a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#F4F6F9" />
    <path d="M30 4v8a2 2 0 0 0 2 2h8z" fill="#C9D0DA" />
    {extra}
  </>
);
const lines = [20, 25, 30, 35].map((y) => <rect key={y} x="13" y={y} width={y === 35 ? 14 : 22} height="2" rx="1" fill="#9AA5B4" />);
const ICONS: { name: string; art: ReactNode }[] = [
  {
    name: "Recycle Bin",
    art: (
      <>
        <path d="M11 13h26l-2.4 28a3 3 0 0 1-3 2.7H16.4a3 3 0 0 1-3-2.7z" fill="#B9D3EE" fillOpacity=".55" stroke="#DCEBFA" strokeOpacity=".8" />
        <rect x="9" y="9" width="30" height="5" rx="2" fill="#DCEBFA" fillOpacity=".85" />
        <path d="M20 22l4-5 4 5M17 32l-2-5 6 1M31 32l2-5-6 1" fill="none" stroke="#5FA8E8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  { name: "Projects", art: folder },
  { name: "Lecture notes", art: folder },
  {
    name: "Report.pdf",
    art: page(
      <>
        {lines}
        <rect x="6" y="28" width="22" height="11" rx="2" fill="#D93B3B" />
        <text x="17" y="36.5" fontSize="7.5" fontWeight="700" fill="#fff" textAnchor="middle" fontFamily="Segoe UI, sans-serif">PDF</text>
      </>,
    ),
  },
  { name: "Notes.txt", art: page(lines) },
  {
    name: "Budget.csv",
    art: page(
      <>
        <rect x="12" y="18" width="24" height="20" rx="1" fill="#fff" stroke="#2E9B5F" />
        <rect x="12" y="18" width="24" height="5" fill="#2E9B5F" />
        <path d="M20 18v20M28 18v20M12 28h24M12 33h24" stroke="#2E9B5F" strokeWidth=".8" />
      </>,
    ),
  },
  {
    name: "Terminal",
    art: (
      <>
        <rect x="5" y="8" width="38" height="32" rx="4" fill="#1E1F24" stroke="#4A4D57" />
        <path d="M12 19l6 5-6 5" fill="none" stroke="#E6EBF2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="21" y="28" width="11" height="2.4" rx="1.2" fill="#E6EBF2" />
      </>
    ),
  },
  { name: "Photos", art: folder },
];

function DesktopIcons() {
  return (
    <>
      {ICONS.map((icon, i) => (
        <div key={icon.name} style={{ position: "absolute", left: ZONE.x + 8, top: ZONE.y + 34 + i * 100, width: ZONE.w - 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <svg width="48" height="48" viewBox="0 0 48 48" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.45))" }}>
            <defs>
              <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFD563" />
                <stop offset="1" stopColor="#F7B533" />
              </linearGradient>
            </defs>
            {icon.art}
          </svg>
          <span style={{ font: "12px 'Segoe UI', sans-serif", color: "#fff", textAlign: "center", lineHeight: "16px", textShadow: "0 1px 2px rgba(0,0,0,.9), 0 0 4px rgba(0,0,0,.6)" }}>{icon.name}</span>
        </div>
      ))}
    </>
  );
}

const GLYPH: CSSProperties = { fontFamily: "'Segoe Fluent Icons', 'Segoe MDL2 Assets'", fontSize: 16, color: "#fff" };

function TaskbarApp({ children, running, active }: { children: ReactNode; running?: boolean; active?: boolean }) {
  return (
    <div style={{ position: "relative", width: 40, height: 40, borderRadius: 4, display: "grid", placeItems: "center", background: active ? "rgba(255,255,255,0.08)" : undefined }}>
      {children}
      {running && <div style={{ position: "absolute", bottom: 2, width: active ? 16 : 6, height: 3, borderRadius: 2, background: active ? "#4CC2FF" : "rgba(255,255,255,0.55)" }} />}
    </div>
  );
}

function Taskbar() {
  const app = (art: ReactNode) => (
    <svg width="24" height="24" viewBox="0 0 48 48">
      <defs>
        <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD563" />
          <stop offset="1" stopColor="#F7B533" />
        </linearGradient>
      </defs>
      {art}
    </svg>
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: H - TASKBAR,
        width: W,
        height: TASKBAR,
        boxSizing: "border-box",
        borderTop: "1px solid rgba(255,255,255,0.08)",
        background: "rgba(28,29,34,0.78)",
        backdropFilter: "blur(40px) saturate(1.4)",
        font: "12px 'Segoe UI', sans-serif",
        color: "#fff",
      }}
    >
      <div style={{ position: "absolute", left: "50%", top: 4, transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 4 }}>
        <TaskbarApp>
          <div style={{ display: "grid", gridTemplateColumns: "11px 11px", gap: 2 }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ height: 11, background: "linear-gradient(135deg, #5CD0FF, #1A86E0)", borderRadius: 1 }} />
            ))}
          </div>
        </TaskbarApp>
        <div style={{ width: 210, height: 32, margin: "0 4px", borderRadius: 16, boxSizing: "border-box", border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10, padding: "0 14px", color: "rgba(255,255,255,0.75)", fontSize: 13 }}>
          <span style={{ ...GLYPH, fontSize: 14 }}>{""}</span>Search
        </div>
        <TaskbarApp running>{app(folder)}</TaskbarApp>
        <TaskbarApp running active>
          {app(
            <>
              <circle cx="24" cy="24" r="19" fill="#2F7FE0" />
              <path d="M5 24h38M24 5c-7 6-7 32 0 38M24 5c7 6 7 32 0 38" fill="none" stroke="#BFE0FF" strokeWidth="2.4" />
            </>,
          )}
        </TaskbarApp>
        <TaskbarApp running>{app(ICONS[6].art)}</TaskbarApp>
        <TaskbarApp>
          {app(
            <>
              <rect x="5" y="11" width="38" height="27" rx="4" fill="#3B8EEA" />
              <path d="M7 14l17 13 17-13" fill="none" stroke="#DCEBFA" strokeWidth="2.6" strokeLinejoin="round" />
            </>,
          )}
        </TaskbarApp>
        <TaskbarApp>{app(ICONS[3].art)}</TaskbarApp>
      </div>
      <div style={{ position: "absolute", right: 12, top: 0, height: TASKBAR - 1, display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ ...GLYPH, fontSize: 12 }}>{""}</span>
        <img src={trayLogo} width={16} height={16} alt="" />
        <div style={{ display: "flex", gap: 10, padding: "0 4px" }}>
          <span style={GLYPH}>{""}</span>
          <span style={GLYPH}>{""}</span>
        </div>
        <div style={{ textAlign: "right", lineHeight: "16px" }}>
          <div>1:40 pm</div>
          <div>25/11/2026</div>
        </div>
      </div>
    </div>
  );
}

document.body.style.margin = "0";
createRoot(document.getElementById("root")!).render(
  <div style={{ position: "relative", width: W, height: H, overflow: "hidden" }}>
    <Wallpaper input={input} baseImageUrl={landscape()} />
    <DesktopIcons />
    <Taskbar />
  </div>,
);
