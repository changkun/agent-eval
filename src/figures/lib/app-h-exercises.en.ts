// The English of appendix H's rows, keyed by the exercise's id. It holds words only: modes,
// trials, tokens, hours and commands are read from the Chinese rows (app-h-exercises.ts),
// and an exercise's title from docs/en/HEADINGS.en.tsv. An exercise has one entry per
// project with as many ways as the Chinese, in the same order; a way has a `scale`, a `why`
// (the Chinese `tokens.why`) and `refs` exactly where the Chinese has them.
//
// `expect` holds strings of the command's output with --lang en, as many as the Chinese; it
// is left out where the Chinese strings hold no Chinese and the English output has the same.
// `node tools/app-h.ts --refs --lang en` proves them.
//
// tools/app-h.ts checks all this and writes en/appendix/h-exercises.md once every exercise
// has its English; until then it lists those that do not.

import type { Project } from "./app-h-exercises.ts";
import { ROWS_EN as ROWS_01 } from "./app-h-rows-01.en.ts";
import { ROWS_EN as ROWS_13 } from "./app-h-rows-13.en.ts";
import { ROWS_EN as ROWS_19 } from "./app-h-rows-19.en.ts";
import { ROWS_EN as ROWS_31 } from "./app-h-rows-31.en.ts";

export interface RefEn { says: string; expect?: string[] }
export interface WayEn { how: string; scale?: string; why?: string; refs?: RefEn[] }
export interface ExerciseEn { general: string; entries: Record<Project, WayEn[]> }

export const EXERCISES_EN: Record<string, ExerciseEn> = { ...ROWS_01, ...ROWS_13, ...ROWS_19, ...ROWS_31 };
