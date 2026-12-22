// Plot margins that keep every label inside the SVG. bookkit's frame() puts a rotated y
// title at x = 6 at phone width (left 40 minus the title offset 34), so the title's
// ascenders sit about 6 px outside the SVG; and it ends the plot 10 px from the right edge,
// so a last x tick label wider than about 20 px ("100%", "1000") runs past it. The book's
// figures take frame() from here: the same frame with the left edge from titledLeft and the
// right edge pulled in until the last bottom tick label fits. Where neither overflows, the
// frame is bookkit's unchanged. Figures that build their own bottom axis use fitRight.

import { frame as kitFrame, type Frame, type FrameOpts } from "bookkit/figures/lib/plot.ts";
import { tickWidth, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear, type Scale } from "bookkit/figures/lib/scale.ts";
import { tick } from "bookkit/figures/lib/format.ts";

// The right end of a bottom axis whose last tick label fits inside a figure w wide, with
// pad px to spare. at(right) builds the axis scale for a given right end; count, ticks and
// format are those passed to axis(), so the ticks and their text are the ones it draws.
export function fitRight(
  w: number,
  right: number,
  at: (right: number) => Scale,
  o: { count?: number; ticks?: number[]; format?: (v: number) => string } = {},
  pad = 2,
): number {
  for (let i = 0; i < 6; i++) {
    const s = at(right);
    const ts = o.ticks ?? s.ticks(o.count ?? 5);
    if (!ts.length) return right;
    const step = ts.length > 1 ? Math.abs(ts[1] - ts[0]) : 1;
    const fmt = o.format ?? ((v: number) => (s.kind === "log" ? String(v) : tick(v, step)));
    const last = ts.reduce((a, b) => (s(b) > s(a) ? b : a));
    const over = s(last) + tickWidth(fmt(last)) / 2 - (w - pad);
    if (over <= 0) return right;
    right = Math.floor(right - over);
  }
  return right;
}

// frame() options plus the bottom axis's tick count and format, as later passed to
// frameAxes (its count is 4 below 480 px and 5 above).
export interface BookFrameOpts extends FrameOpts {
  xCount?: number;
  xFormat?: (v: number) => string;
}

export function frame(o: BookFrameOpts): Frame {
  const f0 = kitFrame(o);
  const left = o.left ?? (o.yTitle ? titledLeft({ scale: f0.y, count: o.yCount ?? 4, format: o.yFormat }, f0.left) : f0.left);
  // Without an x domain the figure draws its own bottom axis, so only the left edge is set here.
  const right = o.right ?? (o.xTicks === false || !o.xDomain
    ? f0.right
    : fitRight(o.w, f0.right, (r) => linear(o.xDomain ?? [0, 1], [left, r]), { count: o.xCount ?? (o.w < 480 ? 4 : 5), format: o.xFormat }));
  return kitFrame({ ...o, left, right });
}
