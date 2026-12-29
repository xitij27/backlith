// SPDX-License-Identifier: GPL-3.0-or-later
// The whole background: the base, the icon zone panels and the tools. The
// planner shows it as a live preview, and plan 2 draws it to the picture.
import type { RenderInput } from "../generated/RenderInput";
import { BoardBlock } from "./BoardBlock";
import { CalendarBlock } from "./calendar/CalendarBlock";
import { colorsOf } from "./calendar/parts";
import { CountdownBlock } from "./CountdownBlock";
import { toPx, type Box } from "./geometry";
import { NoteBlock } from "./NoteBlock";
import { inherited, theme } from "./theme";
import { UpNextBlock } from "./UpNextBlock";
import { ZonePanel } from "./ZonePanel";

export function Wallpaper({ input, baseImageUrl, locale }: { input: RenderInput; baseImageUrl?: string; locale?: string }) {
  const scale = input.scale || 1;
  const { base, items } = input.layout;
  const colors = colorsOf(input.calendars);
  // Hidden on the calendar, what events are must not be told beside it.
  const showTitles = !items.some((i) => i.item.kind === "calendar" && !i.item.showTitles);
  const box = (px: { x: number; y: number; w: number; h: number }): Box => ({
    left: (px.x - input.screen.x) / scale,
    top: (px.y - input.screen.y) / scale,
    width: px.w / scale,
    height: px.h / scale,
  });
  return (
    <div
      data-testid="wallpaper"
      style={{
        position: "relative",
        width: input.screen.w / scale,
        height: input.screen.h / scale,
        overflow: "hidden",
        background: base.kind === "color" ? base.hex : theme.ground,
        ...inherited,
      }}
    >
      {base.kind === "image" && baseImageUrl && (
        <img src={baseImageUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      )}
      {items.map((item) => {
        const b = box(toPx(item.rect, input.workArea));
        switch (item.item.kind) {
          case "iconZone":
            return <ZonePanel key={item.id} id={item.id} name={item.item.name} box={b} />;
          case "board":
            return <BoardBlock key={item.id} id={item.id} board={item.item} box={b} locale={locale} />;
          case "calendar":
            return <CalendarBlock key={item.id} settings={item.item} week={input.week} calendars={input.calendars} box={b} locale={locale} />;
          case "upNext":
            return <UpNextBlock key={item.id} events={input.coming} colors={colors} showTitles={showTitles} box={b} locale={locale} />;
          case "countdown":
            return <CountdownBlock key={item.id} events={input.counted} colors={colors} showTitles={showTitles} box={b} locale={locale} />;
          case "note":
            return <NoteBlock key={item.id} id={item.id} note={item.item} box={b} />;
        }
      })}
    </div>
  );
}
