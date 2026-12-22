// Colors by the job they do in this book, on top of the engine's theme tokens
// (bookkit/figures/lib/theme.ts). The same thing keeps its color in every chapter, so
// a reader who has learned one figure can read the next.
//
//   sut      the system under test (the agent: model, harness, tools, budget) and the
//            numbers measured on it: petrol, the book's accent. Its translucent band
//            (sutBand) is an interval around a measured value.
//   env      the environment the agent acts in: sandbox, simulator, simulated user,
//            the state it leaves behind (blue).
//   grader   whatever turns a trial into a score: a test, a judge model, a rubric (orange).
//   human    a person in the loop: an expert grader, a user, an operator (magenta).
//   s1..s4   systems or conditions a chart compares side by side, in this fixed order:
//            petrol, orange, violet, green. s1 is the sut color, so a chart of one
//            system and a chart of several agree on the first.
//   ok, fail, warn   whether a trial succeeded, failed, or did harm; always paired with
//            a word or a shape (a filled cell, a cross), never told by color alone.
//   mark     what a figure points at without it being data: the value a reader set,
//            the cell that answers a question (magenta, the human color, used sparingly).
//
// Text and marks that are not data use C.ink, C.ink2, C.ink3. Hexadecimal colors are
// not written in figure modules: every color comes from here or from C.

import { C } from "bookkit/figures/lib/theme.ts";

export const R = {
  sut: "var(--accent)",
  sutSoft: "var(--accent-soft)",
  sutBand: "var(--fig-band-sut)",
  env: C.c1,
  grader: C.c2,
  human: C.c5,
  s1: "var(--accent)",
  s2: C.c2,
  s3: C.c7,
  s4: C.c6,
  ok: C.good,
  fail: C.bad,
  warn: C.warn,
  mark: C.c5,
} as const;

// The comparison colors in order, for charts that index systems by number.
export const SERIES = [R.s1, R.s2, R.s3, R.s4] as const;
