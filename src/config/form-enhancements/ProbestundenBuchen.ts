// Auto-generated. Per-entity form-enhancements config for "Probestunden buchen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["schueler_vorname", "schueler_nachname"]}, "geburtsdatum", "instrument", "lehrkraft", "termin", "vorkenntnisse", "bisher_gespielt", "email", "telefon", {"row": ["eb_vorname", "eb_nachname"]}, "einverstaendnis", "stattgefunden", "vertrag"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
