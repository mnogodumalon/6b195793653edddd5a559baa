/**
 * useProbestundeBuchenPage — the workings of the public page „probestunde-buchen“, generated from the plan.
 * (designed page hook — a view `src/pages/public/ProbestundeBuchenView.tsx` draws what it returns; without one the
 *  generated page `designed/ProbestundeBuchen` draws it)
 *
 * Interessierte buchen ohne Login eine kostenlose 30-Minuten-Probestunde. Zuerst wählt man das Instrument, danach werden nur aktive Lehrkräfte angeboten, die dieses Instrument unterrichten, und dann nur deren freie Termine. Die festen Probestundenzeiten der Lehrkraft, die Sperrzeiten (Ferien, Feiertage) und die bereits vergebenen Termine sind sichtbar, damit nur freie Zeiten wählbar sind, ohne Daten anderer Personen. Der Termin liegt frühestens 48 Stunden und höchstens 6 Wochen in der Zukunft. Erfasst werden Name und Geburtsdatum des Schülers, Vorkenntnisse, E-Mail und Telefon. Bei Schülern unter 18 kommen Erziehungsberechtigte und deren Einverständnis dazu, bei Vorkenntnissen fortgeschritten ein Freitext.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useProbestundeBuchenPage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import type { JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import type { PublicPageBase } from '@/lib/journey/usePublicPage';
import { frameHeading, frameState, usePageFacts, usePageFrame, usePageLists, type PageList, type PageListDef } from '@/lib/journey/pageFrame';
import { ENTRIES } from '@/config/entries';

export const ProbestundeBuchenSlug = 'probestunde-buchen';

export type ProbestundeBuchenState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type ProbestundeBuchenFactKey = never;

export interface ProbestundeBuchenFact {
  key: ProbestundeBuchenFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface ProbestundeBuchenPage {
  state: ProbestundeBuchenState;
  /** the link record's name, else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: ProbestundeBuchenFact[];
  fact(key: ProbestundeBuchenFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  /** the lists the page shows beside its main part, by entity — narrowed to the link record (and to the visitor's
   *  choice where the plan says so; `.waits` = the choice is not made yet) and ordered (draw them where they help the
   *  visitor; `text(r, key)` reads a field, a reference by its record's name) */
  lists: Record<string, PageList>;
  /** each input step's title, in the order of `entry`'s steps ('' = none; never „Schritt n“ when one is given) */
  stepTitles: string[];
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: ProbestundeBuchenFactKey; label: string }> = [];
const HEAD: EntityKey | null = null;
/** the lists the page shows beside its main part (the plan's display lists) */
const LISTS_READ: PageListDef[] = [{"entity": "probestundenzeiten", "per": null, "sort": null, "by": {"via": "lehrkraft", "on": "lehrkraft", "label": "Lehrkraft"}}];

/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [["instrument", "termin"], ["schueler_vorname", "schueler_nachname", "geburtsdatum", "vorkenntnisse", "bisher_gespielt"], ["email", "telefon", "eb_vorname", "eb_nachname", "einverstaendnis"]];
/** each step's title as the design named it ('' = none) — draw it on the step's chip and its „Weiter“ */
const STEP_TITLES: string[] = ["Instrument und Termin", "Der Schüler", "Kontakt"];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = true;

export function useProbestundeBuchenPage(): ProbestundeBuchenPage {
  // the frame (base, door, link record, facts), then the page's one section with its send
  const frame = usePageFrame(ProbestundeBuchenSlug, HEAD);
  const { base, record } = frame;
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[ProbestundeBuchenSlug], linkedId: base.linkedId, draftKey: ProbestundeBuchenSlug, steps: STEPS, review: REVIEW });
  const { facts, fact } = usePageFacts(record, FACTS);
  const lists = usePageLists(base.port, base.linkedId, LISTS_READ, entry.form.values);
  const state: ProbestundeBuchenState = frameState(base, frame.head)
    ?? (entry.status === 'loading' ? 'loading'
      : entry.status === 'error' ? 'unavailable'
        : entry.status === 'done' ? 'sent'
          : entry.status === 'empty' ? 'empty' : 'open');
  return {
    state,
    heading: frameHeading(base, record, null),
    lead: base.description,
    facts,
    fact,
    record,
    entry,
    lists,
    stepTitles: STEP_TITLES,
    retry: () => { frame.reloadHead(); entry.reload(); },
    base,
  };
}
