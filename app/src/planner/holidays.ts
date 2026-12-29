// SPDX-License-Identifier: GPL-3.0-or-later
// The public holidays of a country, as a calendar Google offers to anyone. Only
// days off, not Halloween or Mother's Day: that is what "official" is for. The
// names each country has in those addresses were tried on 29 December 2026.
const NAMES: Record<string, string> = {
  AR: "ar", AT: "austrian", AU: "australian", BD: "bd", BE: "be", BG: "bulgarian", BR: "brazilian", CA: "canadian", CH: "ch", CL: "cl",
  CN: "china", CO: "co", CY: "cy", CZ: "czech", DE: "german", DK: "danish", EE: "ee", EG: "eg", ES: "spain", FI: "finnish",
  FR: "french", GB: "uk", GR: "greek", HK: "hong_kong", HR: "croatian", HU: "hungarian", ID: "indonesian", IE: "irish", IL: "jewish", IN: "indian",
  IS: "is", IT: "italian", JP: "japanese", KE: "ke", KR: "south_korea", LT: "lithuanian", LU: "lu", LV: "latvian", MX: "mexican", MY: "malaysia",
  NG: "ng", NL: "dutch", NO: "norwegian", NZ: "new_zealand", PH: "philippines", PK: "pk", PL: "polish", PT: "portuguese", RO: "romanian", RS: "rs",
  RU: "russian", SE: "swedish", SG: "singapore", SI: "slovenian", SK: "slovak", TH: "th", TR: "turkish", TW: "taiwan", UA: "ukrainian", US: "usa",
  VN: "vietnamese", ZA: "sa",
};
const called = new Intl.DisplayNames("en", { type: "region" });

export const COUNTRIES = Object.keys(NAMES)
  .map((code) => ({ code, name: called.of(code)! }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** The country this computer is in, as far as its time zone tells, and else its language: many people have Windows in English elsewhere. */
export function likelyCountry(): string {
  const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  // TypeScript doesn't know it yet, nor does Node, where the tests run.
  const zonesOf = (code: string) => (new Intl.Locale(`und-${code}`) as Intl.Locale & { getTimeZones?: () => string[] }).getTimeZones?.() ?? [];
  const region = new Intl.Locale(navigator.language).maximize().region ?? "";
  return Object.keys(NAMES).find((code) => zonesOf(code).includes(zone)) ?? (region in NAMES ? region : COUNTRIES[0].code);
}

export const holidayLink = (code: string) => `https://calendar.google.com/calendar/ical/en.${NAMES[code]}.official%23holiday%40group.v.calendar.google.com/public/basic.ics`;
