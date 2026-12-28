// SPDX-License-Identifier: GPL-3.0-or-later
// The desktop icons, drawn as labelled outlines where they will sit.
// Drag one into a zone to move it there.
import { useState } from "react";
import type { DesktopIcon } from "../generated/DesktopIcon";
import type { IconGrid } from "../generated/IconGrid";
import type { PointPx } from "../generated/PointPx";
import { usePointerDrag } from "./usePointerDrag";

// Shortcuts don't say what they open, so guess the kind of app from well-known names.
// shortcut: a guess by name; reading the shortcut's real icon from Windows would be exact.
const APP_KINDS: [RegExp, number][] = [
  [/steam|\bepic|ubisoft|uplay|\bgog\b|battle\.?net|xbox|\briot\b|valorant|league|minecraft|playnite|ea app|origin|rockstar|game/, 0xe7fc], // Game
  [/discord|teams|slack|whatsapp|telegram|signal|zoom|skype|messenger/, 0xe8bd], // Message
  [/\bedge|chrome|firefox|opera|brave|vivaldi|browser/, 0xe774], // Globe
  [/outlook|thunderbird|mail/, 0xe715], // Mail
  [/spotify|music|itunes|audacity|foobar/, 0xe8d6], // Audio
  [/vlc|video|netflix|\bobs\b|premiere|davinci|media player|movies/, 0xe714], // Video
  [/photoshop|gimp|paint|photos|lightroom|krita|figma|inkscape/, 0xeb9f], // Photo
  [/visual studio|vs ?code|\bcode\b|jetbrains|intellij|pycharm|github|\bgit\b|sublime|notepad\+\+/, 0xe943], // Code
  [/terminal|powershell|command prompt|\bcmd\b|wsl|ubuntu/, 0xe756], // Command prompt
  [/\bword\b|excel|powerpoint|onenote|office|notepad|acrobat|reader/, 0xe8a5], // Document
  [/settings|control panel/, 0xe713], // Settings
  [/\bstore\b/, 0xe719], // Shop
];

const FILE_KINDS: [string[], number][] = [
  [["png", "jpg", "jpeg", "gif", "bmp", "webp", "heic", "svg", "tif", "tiff", "ico"], 0xeb9f], // Photo
  [["mp4", "mkv", "avi", "mov", "wmv", "webm"], 0xe714], // Video
  [["mp3", "wav", "flac", "m4a", "ogg", "aac", "wma"], 0xe8d6], // Audio
  [["zip", "7z", "rar", "tar", "gz", "cab"], 0xf012], // Zip folder
  [["pdf"], 0xea90], // PDF
  [["js", "ts", "py", "rs", "json", "html", "css", "c", "cpp", "cs", "java", "sh", "ps1", "bat", "cmd"], 0xe943], // Code
];

/** The Segoe Fluent Icons glyph for a desktop item: shell items (`::{GUID}`), folders, shortcuts and files. */
export function iconGlyph(icon: DesktopIcon): number {
  const id = icon.id.toLowerCase();
  // By the shell's GUID, not the name, which Windows translates.
  if (id.includes("645ff040-5081-101b-9f08-00aa002f954e")) return 0xe74d; // Recycle Bin
  if (id.includes("20d04fe0-3aea-1069-a2d8-08002b30309d")) return 0xe7f4; // This PC
  if (id.startsWith("::")) return 0xe8b7; // other shell folders
  const ext = id.match(/\.([a-z0-9-]+)$/)?.[1];
  if (!ext) return 0xe8b7; // folder
  if (["lnk", "url", "exe", "appref-ms"].includes(ext)) {
    const name = icon.name.toLowerCase();
    return APP_KINDS.find(([re]) => re.test(name))?.[1] ?? (ext === "url" ? 0xe774 : 0xecaa); // web link, app
  }
  return FILE_KINDS.find(([exts]) => exts.includes(ext))?.[1] ?? 0xe8a5; // document
}

function Icon({ icon, at, grid, origin, scale, onDrop, onTap, onOpen }: { icon: DesktopIcon; at: PointPx; grid: IconGrid; origin: { x: number; y: number }; scale: number; onDrop: (id: string, center: PointPx) => void; onTap?: (center: PointPx) => void; onOpen?: (center: PointPx) => void }) {
  const [offset, setOffset] = useState<[number, number] | null>(null);
  const drag = usePointerDrag({
    scale,
    onMove: (dx, dy) => setOffset([dx, dy]),
    onEnd: (dx, dy) => {
      setOffset(null);
      if (dx !== 0 || dy !== 0) onDrop(icon.id, { x: at.x + dx + grid.cellW / 2, y: at.y + dy + grid.cellH / 2 });
      // A click without a drag means the zone under it: icons cover their zone's frame.
      else onTap?.({ x: at.x + grid.cellW / 2, y: at.y + grid.cellH / 2 });
    },
  });
  const [dx, dy] = offset ?? [0, 0];
  return (
    <div
      data-testid={`icon-${icon.name}`}
      title={icon.name}
      className="desk-icon"
      data-dragging={offset ? true : undefined}
      {...drag}
      onDoubleClick={() => onOpen?.({ x: at.x + grid.cellW / 2, y: at.y + grid.cellH / 2 })}
      style={{
        left: `${(at.x + dx - origin.x) * scale}px`,
        top: `${(at.y + dy - origin.y) * scale}px`,
        width: `${grid.cellW * scale}px`,
        height: `${grid.cellH * scale}px`,
        zIndex: offset ? 3 : 2,
      }}
    >
      <span className="glyph icon" aria-hidden="true" style={{ fontSize: Math.max(8, grid.cellW * scale * 0.3) }}>
        {String.fromCharCode(iconGlyph(icon))}
      </span>
      <span className="name">{icon.name}</span>
    </div>
  );
}

export function IconLayer(props: { icons: DesktopIcon[]; positions: Map<string, PointPx>; grid: IconGrid; origin: { x: number; y: number }; scale: number; onDrop: (id: string, center: PointPx) => void; onTap?: (center: PointPx) => void; onOpen?: (center: PointPx) => void }) {
  return (
    <>
      {props.icons.map((icon) => (
        <Icon key={icon.id} icon={icon} at={props.positions.get(icon.id) ?? icon.position} grid={props.grid} origin={props.origin} scale={props.scale} onDrop={props.onDrop} onTap={props.onTap} onOpen={props.onOpen} />
      ))}
    </>
  );
}
