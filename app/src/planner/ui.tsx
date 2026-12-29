// SPDX-License-Identifier: GPL-3.0-or-later
// Small pieces the planner is made of, styled by planner.css.
import { useEffect, useRef, useState, type ReactNode, type SelectHTMLAttributes } from "react";
import { PALETTE } from "./palette";

/** Whether a key is a letter or a digit that no field or list takes. */
export const isTyping = (e: KeyboardEvent) => /^[\p{L}\p{N}]$/u.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof Element && e.target.closest("input:not([type=checkbox]), textarea, select, [role=dialog]"));

/** Glyphs in Windows' icon font (Segoe Fluent Icons, or Segoe MDL2 Assets on Windows 10). */
export const GLYPH = {
  add: 0xe710,
  cancel: 0xe711,
  chevronDown: 0xe70d,
  chevronLeft: 0xe76b,
  chevronRight: 0xe76c,
  delete: 0xe74d,
  edit: 0xe70f,
  undo: 0xe7a7,
  redo: 0xe7a6,
  desktop: 0xe7f4,
  calendar: 0xe787,
  board: 0xe8fd,
  clock: 0xe823,
  stopwatch: 0xe916,
  note: 0xe70b,
  zone: 0xe8a9,
  picture: 0xe8b9,
  settings: 0xe713,
  open: 0xe8a7,
  copy: 0xe8c8,
  check: 0xe73e,
  error: 0xe783,
} as const;

export function Icon({ glyph }: { glyph: number }) {
  return (
    <span className="icon" aria-hidden="true">
      {String.fromCharCode(glyph)}
    </span>
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select">
      <select {...props} className="field" />
      <Icon glyph={GLYPH.chevronDown} />
    </span>
  );
}

/** The cross beside a name: it takes away what it stands beside. */
export function Cross({ label, title, onClick }: { label: string; title: string; onClick: () => void }) {
  return (
    <button type="button" className="x" aria-label={label} title={title} onClick={onClick}>
      <Icon glyph={GLYPH.cancel} />
    </button>
  );
}

/** A name being typed where it stands. Enter or leaving it keeps what was typed; Escape, or leaving it empty, what it was. `byKey` tells that the focus is still here. */
export function NameField({ name, label, onDone }: { name: string; label: string; onDone: (name: string, byKey: boolean) => void }) {
  const [value, setValue] = useState(name);
  /** A key can take the field away, which also leaves it: that must not count twice. */
  const over = useRef(false);
  const done = (to: string, byKey: boolean) => {
    if (over.current) return;
    over.current = true;
    setValue(to.trim() || name);
    onDone(to.trim() || name, byKey);
  };
  return (
    <input
      className="name-field"
      aria-label={label}
      autoFocus
      value={value}
      onFocus={(e) => {
        over.current = false;
        e.target.select();
      }}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => done(value, false)}
      onKeyDown={(e) => {
        // On keyboards for Japanese, for example, Enter also picks a word.
        if (e.nativeEvent.isComposing) return;
        if (e.key !== "Enter" && e.key !== "Escape") return;
        // Or the same press goes on to press what takes the focus next.
        e.preventDefault();
        done(e.key === "Enter" ? value : name, true);
      }}
    />
  );
}

/** A button that opens the days to pick one from. The date field lies unseen under it, so that its list opens there. */
export function PickDay({ day, label, title, onPick, children }: { day: string; label: string; title?: string; onPick: (day: string) => void; children: ReactNode }) {
  const field = useRef<HTMLInputElement>(null);
  return (
    <span className="pick-day">
      <button type="button" className="btn quiet" title={title} onClick={() => field.current!.showPicker?.()}>
        {children}
      </button>
      <input ref={field} type="date" tabIndex={-1} aria-label={label} value={day} onChange={(e) => onPick(e.target.value)} />
    </span>
  );
}

/** The colours a calendar or an event can have. */
export function Swatches({ value, onPick }: { value: string; onPick: (hex: string) => void }) {
  return (
    <div className="swatches" role="group" aria-label="Colour">
      {PALETTE.map(({ hex, name }) => (
        <button key={hex} type="button" aria-label={name} title={name} aria-pressed={hex === value} onClick={() => onPick(hex)} style={{ background: hex }} />
      ))}
    </div>
  );
}

/** A titled group of controls in the sidebar. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** A switch with its label on the left, and what it does under it. */
export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="toggle">
      <span>
        {label}
        {hint && <span className="caption">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** What went wrong and what to do about it, where it went wrong. */
export function Problem({ children }: { children: ReactNode }) {
  return (
    <div className="problem" role="alert">
      <Icon glyph={GLYPH.error} />
      <div>{children}</div>
    </div>
  );
}

export type Toast = { text: string; actions?: { label: string; run: () => void }[] };
const TOAST_MS = 8000;

/** What just happened, over the stage, with a way back. It goes by itself, but not while it is pointed at or has focus. */
export function ToastBar({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const held = useRef(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => (timer = setTimeout(() => (held.current ? wait() : onDismiss()), TOAST_MS));
    wait();
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);
  const hold = (on: boolean) => () => void (held.current = on);
  return (
    <div className="toast" role="status" onPointerEnter={hold(true)} onPointerLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)}>
      <span>{toast.text}</span>
      {toast.actions?.map(({ label, run }) => (
        <button key={label} type="button" className="btn quiet" onClick={run}>
          {label}
        </button>
      ))}
      <button type="button" className="btn quiet square" aria-label="Dismiss" onClick={onDismiss}>
        <Icon glyph={GLYPH.cancel} />
      </button>
    </div>
  );
}
