/**
 * Every text that the pager sends to the maintainer, in each language that it
 * speaks: the messages and their states, the names of their topics, the buttons,
 * /help, the answers of the buttons, the errors that it shows and the reminders of
 * the tokens. LANGUAGE in wrangler.jsonc chooses one, and English is the default. A
 * text names its parts in braces, such as {repo}, and what fills them, such as the
 * title of an issue, goes in as it is: only the words around it change with the
 * language. The logs stay in English.
 *
 * Both catalogs have the same keys, the compiler says so, and the same placeholders
 * and tags of Telegram's HTML, as test/texts.test.ts checks.
 */
import { de } from "./texts-de.ts";
import { en } from "./texts-en.ts";

/** The languages of the pager; the first is the default. */
export const LANGUAGES = ["en", "de"] as const;

export type Language = (typeof LANGUAGES)[number];

export type Key = keyof typeof en;

/** The names in the braces of a text, such as "repo" of "in {repo}". */
type Names<Text extends string> =
  Text extends `${string}{${infer Name}}${infer Rest}`
    ? Name | Names<Rest>
    : never;

/** A key, with the values of its placeholders when it has any. */
type Fields<K extends Key> = [Names<(typeof en)[K]>] extends [never]
  ? { key: K }
  : { key: K; values: Record<Names<(typeof en)[K]>, string | number> };

/**
 * A text of the catalog with its values, but without a language: what the rules
 * hand on, such as why a release may not merge yet, for the pager to word.
 */
export type Phrase = { [K in Key]: Fields<K> }[Key];

/** The texts of one language. */
export interface Texts {
  /** The text of a key, its placeholders filled with the values. */
  <K extends Key>(
    key: K,
    ...values: Fields<K> extends { values: infer V } ? [V] : []
  ): string;
  /** The text of a phrase. */
  phrase(phrase: Phrase): string;
  /** A day, such as 2027-10-07, as the language writes it. */
  date(day: string): string;
  /**
   * A moment, in milliseconds since 1970, to the minute in the time zone of
   * TIME_ZONE, with the zone's short name: 2026-11-08 at 11:20 UTC, or in
   * Europe/Berlin 08.11.2026 um 12:20 GMT+1.
   */
  time(at: number): string;
  /**
   * A number, such as 48213 or 0.5, as the language writes it: 48,213 or 48.213,
   * 0.5 or 0,5.
   */
  number(value: number): string;
  /** A share between 0 and 1, such as 0.0231, as a percentage: 2.31 % or 2,31 %. */
  percent(share: number): string;
  readonly language: Language;
}

export type Catalog = { readonly [K in Key]: string };

export const CATALOGS: Readonly<Record<Language, Catalog>> = { en, de };

/** How each language writes a day of the form 2027-10-07. */
const DATES: Readonly<Record<Language, (day: string) => string>> = {
  en: (day) => day,
  de: (day) => day.split("-").reverse().join("."),
};

/** The word between the day and the hour of a moment in each language. */
const AT: Readonly<Record<Language, string>> = { en: "at", de: "um" };

/**
 * The parts of a moment in a time zone: its day, its hour and minute, and the
 * zone's short name, such as UTC, GMT+1 or EST. The names come in English for
 * every language, as the pager has always written UTC.
 */
function clock(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  });
}

/** A moment to the minute in the time zone of a clock, in the words of a language. */
function time(
  at: number,
  language: Language,
  zone: Intl.DateTimeFormat,
): string {
  const part: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of zone.formatToParts(at)) {
    part[type] = value;
  }
  const day = `${part.year}-${part.month}-${part.day}`;
  return `${DATES[language](day)} ${AT[language]} ${part.hour}:${part.minute} ${part.timeZoneName}`;
}

/** The sign between the thousands of a number in each language. */
const THOUSANDS: Readonly<Record<Language, string>> = { en: ",", de: "." };

/** The sign before the decimals of a number in each language. */
const DECIMALS: Readonly<Record<Language, string>> = { en: ".", de: "," };

/**
 * A share as a percentage with two decimals, as the visual check writes it: a
 * change too small for them is "< 0.01 %", and a share of 1 or more is "100 %".
 */
function percent(share: number, decimal: string): string {
  if (share >= 1) {
    return "100 %";
  }
  const text = share < 0.0001 ? "< 0.01" : (share * 100).toFixed(2);
  return `${text.replace(".", decimal)} %`;
}

/**
 * A text with its placeholders filled. One pass over the text of the catalog, so a
 * value that holds braces itself, such as a title, stays as it is.
 */
function fill(
  text: string,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
}

/** The language of LANGUAGE: English when it is empty, null when it is unknown. */
export function languageOf(value: string | undefined): Language | null {
  const name = value?.trim() ?? "";
  if (name === "") {
    return LANGUAGES[0];
  }
  return LANGUAGES.find((each) => each === name) ?? null;
}

/**
 * The texts of a language, with its moments in a time zone of the IANA, such as
 * Europe/Berlin, which readSettings() of src/settings.ts checked.
 */
export function texts(language: Language, timeZone = "UTC"): Texts {
  const catalog = CATALOGS[language];
  const zone = clock(timeZone);
  const say = (key: Key, values?: Record<string, string | number>) =>
    fill(catalog[key], values);
  return Object.assign(say, {
    phrase: (phrase: Phrase) =>
      fill(catalog[phrase.key], "values" in phrase ? phrase.values : {}),
    date: DATES[language],
    time: (at: number) => time(at, language, zone),
    number: (value: number) =>
      String(value)
        .replace(".", DECIMALS[language])
        .replace(/\B(?<![.,]\d*)(?=(\d{3})+(?!\d))/g, THOUSANDS[language]),
    percent: (share: number) => percent(share, DECIMALS[language]),
    language,
  }) as Texts;
}
