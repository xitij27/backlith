// SPDX-License-Identifier: GPL-3.0-or-later
// Small pieces the planner is made of, styled by planner.css.
import { useEffect, useId, useRef, type ReactElement, type ReactNode, type SelectHTMLAttributes } from "react";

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
  zone: 0xe8a9,
  picture: 0xe8b9,
  settings: 0xe713,
  link: 0xe71b,
  file: 0xe8a5,
  camera: 0xe722,
  open: 0xe8a7,
  copy: 0xe8c8,
  check: 0xe73e,
  minus: 0xe738,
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

/** A titled group of controls in the sidebar. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** One of several looks, each shown as a small drawing of it. */
export function Looks<T extends string>({ label, looks, value, onChange }: { label: string; looks: { value: T; label: string; drawing: () => ReactElement }[]; value: T; onChange: (value: T) => void }) {
  const name = useId();
  return (
    <div className="looks" role="radiogroup" aria-label={label}>
      {looks.map(({ value: look, label, drawing: Drawing }) => (
        <label key={look} className="look">
          <input type="radio" name={name} checked={look === value} onChange={() => onChange(look)} />
          <Drawing />
          <span>{label}</span>
        </label>
      ))}
    </div>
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

export type Toast = { text: string; action?: { label: string; run: () => void } };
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
      {toast.action && (
        <button type="button" className="btn quiet" onClick={toast.action.run}>
          {toast.action.label}
        </button>
      )}
      <button type="button" className="btn quiet square" aria-label="Dismiss" onClick={onDismiss}>
        <Icon glyph={GLYPH.cancel} />
      </button>
    </div>
  );
}
