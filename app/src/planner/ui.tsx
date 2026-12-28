// SPDX-License-Identifier: GPL-3.0-or-later
// Small Fluent pieces of the planner, styled by fluent.css.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes } from "react";

/** Glyphs in Windows' icon font (Segoe Fluent Icons, or Segoe MDL2 Assets on Windows 10). */
export const GLYPH = {
  add: 0xe710,
  cancel: 0xe711,
  more: 0xe712,
  chevronDown: 0xe70d,
  chevronLeft: 0xe76b,
  chevronRight: 0xe76c,
  delete: 0xe74d,
  rename: 0xe70f,
  undo: 0xe7a7,
  redo: 0xe7a6,
  history: 0xe81c,
  calendar: 0xe787,
  board: 0xe8fd,
  link: 0xe71b,
  upload: 0xe898,
  copy: 0xe8c8,
  picture: 0xe8b9,
  color: 0xe790,
  check: 0xe73e,
  info: 0xe946,
  success: 0xe930,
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

/** A pane's heading and what it is for. */
export function PaneHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="stack">
      <h2 className="subtitle">{title}</h2>
      <p className="hint">{children}</p>
    </div>
  );
}

/** A titled group of controls inside a pane. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** Muted help text, or an InfoBar for a state, a result or an error, with an optional action button. */
export function Note({ tone = "muted", children, onDismiss, action }: { tone?: "muted" | "info" | "error" | "good"; children: ReactNode; onDismiss?: () => void; action?: ReactNode }) {
  if (tone === "muted") return <p className="hint">{children}</p>;
  return (
    <div className={`infobar ${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon glyph={tone === "error" ? GLYPH.error : tone === "info" ? GLYPH.info : GLYPH.success} />
      <div className="grow">{children}</div>
      {action && <div className="action">{action}</div>}
      {onDismiss && (
        <button type="button" className="btn subtle square close" aria-label="Dismiss" onClick={onDismiss}>
          <Icon glyph={GLYPH.cancel} />
        </button>
      )}
    </div>
  );
}

export type MenuItem = { label: string; glyph?: number; checked?: boolean; onSelect: () => void } | "divider";

/** A button that opens a Fluent flyout menu. Escape or a click outside closes it. */
export function Menu({ label, glyph, showLabel = true, items }: { label: string; glyph: number; showLabel?: boolean; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("[role^='menuitem']")?.focus();
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const all = [...(box.current?.querySelectorAll<HTMLElement>("[role^='menuitem']") ?? [])];
      const at = all.indexOf(document.activeElement as HTMLElement);
      all[(at + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length]?.focus();
    }
  };
  return (
    <div className="menu-anchor" ref={box} onKeyDown={onKeyDown}>
      <button ref={button} type="button" className={`btn subtle${showLabel ? "" : " square"}`} aria-haspopup="menu" aria-expanded={open} aria-label={showLabel ? undefined : label} onClick={() => setOpen(!open)}>
        <Icon glyph={glyph} />
        {showLabel && label}
        {showLabel && <Icon glyph={GLYPH.chevronDown} />}
      </button>
      {open && (
        <div className="flyout" role="menu" aria-label={label}>
          {items.map((item, i) =>
            item === "divider" ? (
              <hr key={i} />
            ) : (
              <button
                key={i}
                type="button"
                role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
                aria-checked={item.checked}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.checked !== undefined ? <span className="tick">{item.checked && <Icon glyph={GLYPH.check} />}</span> : item.glyph !== undefined && <Icon glyph={item.glyph} />}
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/** A Fluent content dialog: a question, then its answers along the bottom. Tab stays inside it, and focus goes back where it was when it closes. */
export function Dialog({ title, children, buttons, onCancel }: { title: string; children: ReactNode; buttons: ReactNode; onCancel: () => void }) {
  const id = useRef(`dialog-${Math.random().toString(36).slice(2)}`).current;
  const box = useRef<HTMLDivElement>(null);
  // Taken while rendering, before autoFocus moves focus into the dialog.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) box.current?.querySelector<HTMLElement>("input, button:not([disabled])")?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);
  const trap = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onCancel();
    if (e.key !== "Tab") return;
    const all = [...(box.current?.querySelectorAll<HTMLElement>("input, select, textarea, button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])") ?? [])];
    if (all.length === 0) return;
    const [first, last] = [all[0], all[all.length - 1]];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  return (
    <div className="smoke" onKeyDown={trap}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={id} ref={box}>
        <div className="body">
          <h2 id={id} className="subtitle">
            {title}
          </h2>
          {children}
        </div>
        <footer>{buttons}</footer>
      </div>
    </div>
  );
}

/** Fluent's selector bar: tabs with the accent pill sliding under the chosen one. */
/** `marked` tabs get a dot, named by `markLabel` for screen readers (e.g. tabs with unapplied changes). */
export function Selector<T extends string>({ label, tabs, value, onChange, marked, markLabel }: { label: string; tabs: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void; marked?: Set<T>; markLabel?: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const [pillX, setPillX] = useState<number | null>(null);
  useLayoutEffect(() => {
    const tab = bar.current?.querySelector<HTMLElement>("[aria-selected='true']");
    if (tab) setPillX(tab.offsetLeft + tab.offsetWidth / 2 - 8);
  }, [value]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const at = tabs.findIndex((t) => t.id === value);
    const next = tabs[(at + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    onChange(next.id);
    bar.current?.querySelector<HTMLElement>(`#tab-${next.id}`)?.focus();
  };
  return (
    <div className="selector" role="tablist" aria-label={label} ref={bar} onKeyDown={onKeyDown}>
      {tabs.map((t) => (
        <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={t.id === value} aria-controls="pane-content" tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}>
          {t.label}
          {marked?.has(t.id) && (
            <>
              {" "}
              <span className="mark" role="img" aria-label={markLabel} />
            </>
          )}
        </button>
      ))}
      {pillX !== null && <span className="pill" style={{ left: 0, transform: `translateX(${pillX}px)` }} />}
    </div>
  );
}

/** The setup's steps, in order, with the current one marked. */
/** Finished steps are buttons back to themselves, when `onStep` is given. */
export function Steps({ steps, current, onStep }: { steps: readonly { label: string }[]; current: number; onStep?: (i: number) => void }) {
  return (
    <ol className="steps" aria-label="Setup steps">
      {steps.map((s, i) => {
        const face = (
          <>
            <span className="dot num">{i < current ? <Icon glyph={GLYPH.check} /> : i + 1}</span>
            {s.label}
          </>
        );
        return (
          <li key={s.label} aria-current={i === current ? "step" : undefined} data-state={i < current ? "done" : undefined}>
            {i < current && onStep ? (
              <button type="button" aria-label={`Back to ${s.label}`} onClick={() => onStep(i)}>
                {face}
              </button>
            ) : (
              face
            )}
          </li>
        );
      })}
    </ol>
  );
}
