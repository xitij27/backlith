// SPDX-License-Identifier: GPL-3.0-or-later
// The command bar over the planner: the page's title, discarding unapplied
// changes, the Restore actions, Backlith's own settings, and Apply. The first apply asks before Backlith
// turns off "Auto arrange icons" and "Align icons to grid".
import { Dialog, GLYPH, Menu } from "./ui";

type Props = {
  setup: boolean;
  canApply: boolean;
  busy: boolean;
  pending: boolean;
  startAtSignIn: boolean;
  onApply: () => void;
  onDiscard: () => void;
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
          {props.pending && (
            <>
              <span className="pending caption">Not applied yet</span>
              <button type="button" className="btn subtle" onClick={props.onDiscard}>
                Discard
              </button>
            </>
          )}
          {/* Not "Undo": these put back what Backlith changed on the desktop, not the last edit. */}
          <Menu
            label="Restore"
            glyph={GLYPH.undo}
            items={[
              { label: "Put my icons back", onSelect: props.onPutIconsBack },
              { label: "Restore my old wallpaper", onSelect: props.onRestoreWallpaper },
            ]}
          />
          <Menu label="More options" glyph={GLYPH.more} showLabel={false} items={[{ label: "Start Backlith when I sign in to Windows", checked: props.startAtSignIn, onSelect: () => props.onStartAtSignIn(!props.startAtSignIn) }]} />
          <button type="button" className="btn accent" onClick={props.onApply} disabled={!props.canApply || props.busy} style={{ minWidth: 120 }}>
            {props.busy ? "Applying…" : "Apply"}
          </button>
        </>
      )}
    </header>
  );
}

export function AutoArrangeDialog({ autoArrange, alignToGrid, onContinue, onSaveOnly, onCancel }: { autoArrange: boolean; alignToGrid: boolean; onContinue: () => void; onSaveOnly: () => void; onCancel: () => void }) {
  const titles = [autoArrange && "Auto arrange", alignToGrid && "Align icons to grid"].filter(Boolean).join(" and ");
  const names = [autoArrange && "“Auto arrange icons”", alignToGrid && "“Align icons to grid”"].filter(Boolean).join(" and ");
  return (
    <Dialog
      title={`Turn off ${titles}?`}
      onCancel={onCancel}
      buttons={
        <>
          <button type="button" className="btn accent" onClick={onContinue} autoFocus>
            Continue
          </button>
          <button type="button" className="btn" onClick={onSaveOnly}>
            Save without moving icons
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        </>
      }
    >
      <p>Backlith will turn off {names} so your icons stay exactly in their zones.</p>
      <p className="hint">
        To keep {autoArrange && alignToGrid ? "them" : "it"}, save the layout without moving icons. Windows then decides where icons go, so they may cover your tools.
      </p>
    </Dialog>
  );
}
