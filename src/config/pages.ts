/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "probestunde-buchen": {
    "slug": "probestunde-buchen",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "subject",
        "entity": "lehrkraefte",
        "parentRef": null,
        "mode": "all",
        "conditions": [
          {
            "field": "aktiv",
            "value": true
          }
        ],
        "maxRecords": null,
        "title": "nachname",
        "body": [
          "vorname"
        ],
        "scopedByDoor": false,
        "answers": [
          {
            "field": "instrumente",
            "answer": "instrument"
          }
        ]
      },
      {
        "role": "entries",
        "entity": "probestunden_buchen",
        "columns": [
          "termin"
        ],
        "by": "shown",
        "ref": "lehrkraft"
      },
      {
        "role": "overview",
        "entity": "sperrzeiten",
        "from": "startdatum",
        "to": "enddatum",
        "statusField": null,
        "freeKeys": []
      },
      {
        "role": "display",
        "entity": "probestundenzeiten",
        "columns": [
          "lehrkraft",
          "wochentag",
          "startzeit"
        ],
        "title": "startzeit",
        "sort": null,
        "refs": {
          "lehrkraft": {
            "entity": "lehrkraefte",
            "title": "nachname"
          }
        },
        "by": {
          "via": "lehrkraft",
          "on": "lehrkraft",
          "label": "Lehrkraft"
        }
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "probestunden_buchen",
        "fields": [
          {
            "key": "instrument",
            "required": true
          },
          {
            "key": "termin",
            "required": true,
            "taken": {
              "with": [
                "lehrkraft"
              ]
            },
            "window": {
              "earliestHours": 48,
              "latestDays": 42
            }
          },
          {
            "key": "schueler_vorname",
            "required": true
          },
          {
            "key": "schueler_nachname",
            "required": true
          },
          {
            "key": "geburtsdatum",
            "required": true
          },
          {
            "key": "vorkenntnisse",
            "required": true
          },
          {
            "key": "bisher_gespielt",
            "required": true,
            "when": {
              "field": "vorkenntnisse",
              "values": [
                "fortgeschritten"
              ],
              "op": "in"
            }
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "eb_vorname",
            "required": true,
            "when": {
              "field": "geburtsdatum",
              "values": [
                "18"
              ],
              "op": "lt"
            }
          },
          {
            "key": "eb_nachname",
            "required": true,
            "when": {
              "field": "geburtsdatum",
              "values": [
                "18"
              ],
              "op": "lt"
            }
          },
          {
            "key": "einverstaendnis",
            "required": true,
            "when": {
              "field": "geburtsdatum",
              "values": [
                "18"
              ],
              "op": "lt"
            }
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": "lehrkraft",
        "customBlocks": [
          {
            "id": "freie_termine",
            "kind": "display",
            "binds": "",
            "fields": [],
            "uses": [
              "probestundenzeiten",
              "sperrzeiten",
              "probestunden_buchen"
            ],
            "place": "after"
          }
        ]
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "lehrkraft",
        "source": "lehrkraefte"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "lehrkraefte": [
        "aktiv",
        "instrumente"
      ],
      "probestunden_buchen": [
        "lehrkraft",
        "termin"
      ],
      "probestundenzeiten": [
        "lehrkraft"
      ]
    },
    "choices": []
  }
};
