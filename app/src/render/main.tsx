// SPDX-License-Identifier: GPL-3.0-or-later
// The wallpaper page: draws one RenderInput at the screen's size, for the
// picture capture. The app sets window.backlith in an initialization script;
// body[data-ready] is set once drawn with its fonts and base picture loaded.
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/600.css";
import type { RenderInput } from "../generated/RenderInput";
import { Wallpaper } from "./Wallpaper";

declare global {
  interface Window {
    backlith?: { input: RenderInput; baseImageUrl?: string };
  }
}

const data = window.backlith;
document.body.style.margin = "0";
if (!data) {
  document.body.textContent = "No render input.";
} else {
  const root = createRoot(document.getElementById("root")!);
  flushSync(() => root.render(<Wallpaper input={data.input} baseImageUrl={data.baseImageUrl} />));
  // Ready once the fonts and the base picture have loaded (a broken picture still counts).
  const images = Array.from(document.images, (img) => img.decode().catch(() => undefined));
  void Promise.all([document.fonts.ready, ...images]).then(() => {
    document.body.dataset.ready = "1";
  });
}
