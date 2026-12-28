// SPDX-License-Identifier: GPL-3.0-or-later
// Calendar colours, the same as PALETTE in app/src-tauri/src/core.rs:
// neighbours differ in lightness, not only in hue.
export const PALETTE = [
  { hex: "#5A8CF0", name: "Blue" },
  { hex: "#F5B65C", name: "Amber" },
  { hex: "#4FBF9F", name: "Teal" },
  { hex: "#E06C9F", name: "Pink" },
  { hex: "#9B8CF0", name: "Violet" },
  { hex: "#F08A5A", name: "Orange" },
  { hex: "#8FD15A", name: "Green" },
  { hex: "#5AC8E0", name: "Sky" },
];

export function nextColor(used: string[]): string {
  return (PALETTE.find((c) => !used.includes(c.hex)) ?? PALETTE[0]).hex;
}
