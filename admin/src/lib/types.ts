/** The words a project is described with. `src/project/config.ts` is written in them; nothing here changes per project. */
import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

/** One record: a lead, a sale, a task, a product. `id` is required; `url` opens its card in the source system. */
export type Row = {
  id: string;
  /** The number shown as «#…» when it is not the id itself (a stay of a lead shows the lead). */
  ref?: string;
  url?: string | null;
  [field: string]: string | number | boolean | null | undefined;
};
export type Data = Record<string, Row[]>;

export type Option = { value: string; label: string; color?: string; /** won / lost: the dot in a list is green / red. */ sem?: 'won' | 'lost' };

export type Column = {
  key: string;
  label: string;
  /** text: searched · choice, person, stage: a filter with counts · date: from / to · money, number, hours: right-aligned */
  type: 'text' | 'choice' | 'person' | 'stage' | 'date' | 'money' | 'number' | 'hours';
  /** Fixed values in their own order (stages, categories): order of table columns and rows, and their colours. */
  options?: Option[];
  /** Only in the Excel file, not on the screen. */
  excelOnly?: boolean;
  /** CSS grid width in the list; a good one is chosen by type. */
  width?: string;
};

export type Entity = {
  /** The word after a count: «12 lid». */
  unit: string;
  /** The field the period filter reads; none = the period does not touch it (a stock level, an open task). */
  date?: string;
  /** The first column is the record's own name and carries the #id link. */
  columns: Column[];
};

/**
 * One metric. It is defined once and used by every card, cell and list, so a number and its list can never disagree.
 * Plain = a count of the records that pass `test`. `of` = its share of another metric. `sum` / `avg` = a field added up / its mean.
 */
export type Measure = {
  label: string;
  entity: string;
  color: string;
  icon?: LucideIcon;
  test?: (r: Row) => boolean;
  of?: string;
  sum?: string;
  avg?: string;
  /**
   * A cost per record across two entities: `sum` (a metric that adds up money) divided by the count of `count` (a count
   * metric). «Lid narxi» = spend / leads. It opens the records of `count`, with the sum in the list's head.
   */
  per?: { sum: string; count: string };
  /** RESTYLES ONLY: the «?» text the client's old screen had for this number, word for word. Needs `brand.restyle`. */
  info?: string;
  /** The source does not give this number yet: every cell is «—». Never a formula of our own under an official name. */
  missing?: boolean;
};

/**
 * `info` / `note`: RESTYLES ONLY, the «?» text and the subtitle the old screen had for this block, word for word. A new dashboard has no helper text
 * and no «?» (owner); a restyle keeps every one it had (owner 2026-12-12: "we may only add").
 */
type Base = {
  title: string; icon: LucideIcon; color?: string;
  /** RESTYLES ONLY: the old screen's «?» text and its subtitle / note under the title, word for word. */
  info?: string; note?: string;
  /** Two neighbours with `half` share a row on a wide screen. */
  half?: boolean;
};
export type Block = Base & (
  /** People (or anything) × the values of a field: how many records in each crossing. */
  | { kind: 'matrix'; entity: string; rows: string; rowsLabel: string; cols: string; test?: (r: Row) => boolean }
  /** One set of metrics cut several ways, a tab per cut. */
  /**
   * `bars`: the 1-2 key columns that get a bar (e.g. spend and sales); the rest are plain numbers. Missing = the first
   * count or sum column only. Costs and averages never get a bar. All bars of one table share the panel's hue.
   */
  | { kind: 'breakdown'; measures: string[]; tabs: { by: string; label: string }[]; bars?: string[] }
  /** Plain sortable numbers per person; two lines per person on a phone. At most 5 metrics. */
  | { kind: 'people'; by: string; label: string; measures: string[] }
  /** Shortest, average and longest of an `avg` metric. */
  | { kind: 'timebar'; measure: string }
  /** Time in each stage: `time` is an `avg` metric over the stays, `now` counts the records standing there. */
  | { kind: 'stages'; by: string; label: string; time: string; now: string }
  /** The usual time inside the long one (95 of 100 records are within it). */
  | { kind: 'longest'; by: string; time: string }
  /**
   * A field with many answers (reasons, sources, «Kim uchun»): ONE ranked list, biggest first, the bar inline in the row,
   * full names, count and share. Never a donut, never a big % + a stacked bar + a list for the same answers.
   */
  | { kind: 'bars'; by: string; measure: string }
  /**
   * A field with two answers (Ha / Yo'q): ONE split bar, each part with its count and share. Records without an answer
   * are a third grey part, so the parts always add up to the whole. Never a donut.
   */
  | { kind: 'split'; by: string; measure: string; yes: string; no: string }
  /** One point per day, week or month of the period. */
  | { kind: 'trend'; measure: string }
  /** Your own block; it can use everything in `usePage()`. */
  | { kind: 'custom'; render: ComponentType<{ block: Base }> }
);

export type Tab = {
  /** '' = the section's own address. */
  path: string;
  label: string;
  /** Show the period filter. false = the page is «right now»: the filters sit open on the page instead of behind «Filtrlar». */
  period?: boolean;
  /**
   * Fields offered as filters, named exactly as in the source system (Bitrix, amoCRM, OnlinePBX). Every entity on the page
   * must have them, or a filter would not reach every number. '@day' is not a filter.
   */
  filters: string[];
  cards?: string[];
  /** What stands under a card's number: its own trend (or a bar for a share), or how many records it rests on. */
  cardFoot?: 'trend' | 'count';
  /** «O'rtacha / Mediana» switch for the `avg` metrics. */
  median?: boolean;
  blocks: Block[];
};

export type Section = { path: string; label: string; icon: LucideIcon; tabs: Tab[] };

export type Brand = {
  name: string;
  /** One colour: buttons, links, the open tab's icon, the chosen filter. Any hex works, the shades are worked out. */
  accent: string;
  /** A file in /public, e.g. '/logo.svg'. null = the first letter on the accent colour. */
  logo: string | null;
  lang: 'uz' | 'ru' | 'en';
  currency: string;
  timeZone: string;
  /** The system the records come from; a row of a list opens there. */
  source: string;
  /**
   * true = this is a restyle of a client's existing dashboard: the old screen's «?» tooltips, notes and subtitles are kept
   * (`info`). false / missing = a new dashboard: no helper text, no «?».
   */
  restyle?: boolean;
};

/** Uzbek text → [Russian, English]. */
export type Words = Record<string, [ru: string, en: string]>;

export type Project = {
  brand: Brand;
  entities: Record<string, Entity>;
  measures: Record<string, Measure>;
  sections: Section[];
  words: Words;
};

/** What `load()` in `src/project/data.ts` gives back. */
export type Loaded = { data: Data; /** When the source was last read. */ updatedAt: string };
