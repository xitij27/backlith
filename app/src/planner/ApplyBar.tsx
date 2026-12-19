// SPDX-License-Identifier: GPL-3.0-or-later
// The command bar over the planner: the page's title, discarding unapplied
// changes, the Restore actions, Backlith's own settings, and Apply. The first apply asks before Backlith
// turns off "Auto arrange icons" and "Align icons to grid".
import { Dialog, GLYPH, Icon, Menu } from "./ui";

type Props = {
  setup: boolean;
  canApply: boolean;
  busy: boolean;
  pending: boolean;
  /** Apply also resumes a pause, so it stays the main action then. */
  paused?: boolean;
  startAtSignIn: boolean;
  onApply: () => void;
  onDiscard: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSkipSetup: () => void;
  onPutIconsBack: () => void;
  onRestoreWallpaper: () => void;
  onStartAtSignIn: (on: boolean) => void;
};

export function ApplyBar(props: Props) {
  return (
    <header className="commandbar">
      <h1 className="subtitle">{props.setup ? "Set up Backlith" : "Your desktop"}</h1>
      {props.setup ? (
        <button type="button" className="btn subtle" onClick={props.onSkipSetup}>
          Skip setup
        </button>
      ) : (
        <>
          <button type="button" className="btn subtle square" aria-label="Undo layout change" title="Undo your last change to the layout, style or background (Ctrl+Z)" disabled={!props.canUndo} onClick={props.onUndo}>
            <Icon glyph={GLYPH.undo} />
          </button>
          <button type="button" className="btn subtle square" aria-label="Redo layout change" title="Redo (Ctrl+Y)" disabled={!props.canRedo} onClick={props.onRedo}>
            <Icon glyph={GLYPH.redo} />
          </button>
          {props.pending && (
            <>
              <span className="pending caption">Not applied yet</span>
              <button type="button" className="btn subtle" onClick={props.onDiscard} title="Throw away all unapplied changes">
                Discard
              </button>
            </>
          )}
          {/* Not "Undo": these put back what Backlith changed on the desktop, not the last edit. */}
          <Menu
            label="Restore"
            glyph={GLYPH.history}
            items={[
              { label: "Put my icons back", onSelect: props.onPutIconsBack },
              { label: "Restore my old wallpaper", onSelect: props.onRestoreWallpaper },
            ]}
          />
          <Menu label="More options" glyph={GLYPH.more} showLabel={false} items={[{ label: "Start Backlith when I sign in to Windows", checked: props.startAtSignIn, onSelect: () => props.onStartAtSignIn(!props.startAtSignIn) }]} />
          {/* The accent marks Apply as the thing to do only when there is something to apply. */}
          <button type="button" className={`btn${props.pending || props.paused ? " accent" : ""}`} onClick={props.onApply} disabled={!props.canApply || props.busy} style={{ minWidth: 120 }}>
            {props.busy ? "Applying…" : "Apply"}
          </button>
        </>
      )}
    </header>
  );
}

export function AutoArrangeDialog({ autoArrange, alignToGrid, onContinue, onSaveOnly, onCancel }: { autoArrange: boolean; alignToGrid: boolean; onContinue: () => void; onSaveOnly: () => void; onCancel: () => void }) {
  const names = [autoArrange && "“Auto arrange icons”", alignToGrid && "“Align icons to grid”"].filter(Boolean).join(" and ");
  return (
    <Dialog
      title="Let Backlith place your icons?"
      onCancel={onCancel}
      buttons={
        <>
          <button type="button" className="btn accent" onClick={onContinue} autoFocus>
            Place my icons
          </button>
          <button type="button" className="btn" onClick={onSaveOnly}>
            Leave my icons
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        </>
      }
    >
      <p>To keep your icons inside their zones, Backlith turns off {names} in Windows. Restore › “Put my icons back” undoes it.</p>
      <p className="hint">If you leave your icons, your new wallpaper is still set, but Windows decides where icons go, so they may cover your calendar.</p>
    </Dialog>
  );
}
