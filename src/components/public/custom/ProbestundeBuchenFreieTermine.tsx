// block-brief: 5f191441195f
import { useMemo } from 'react';
import type { DisplayBlockContract } from '@/lib/journey/usePublicEntry';
import { IconBan, IconCalendarOff, IconClock, IconLock } from '@tabler/icons-react';

const DAY_NAMES = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const DAY_LABELS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MIN_LEAD_HOURS = 48;
const HORIZON_WEEKS = 6;

type Rec = { id: string; values: Record<string, string> };

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDate(text: string | undefined): Date | null {
  if (!text) return null;
  let m = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  m = text.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return null;
}

function parseTime(text: string | undefined): string | null {
  if (!text) return null;
  const m = text.match(/(\d{1,2}):(\d{2})/);
  return m ? `${pad(Number(m[1]))}:${m[2]}` : null;
}

function parseWeekday(text: string | undefined): number | null {
  if (!text) return null;
  const t = text.toLowerCase();
  const i = DAY_NAMES.findIndex((n) => t.includes(n) || t.includes(n.slice(0, 2) + '.'));
  return i >= 0 ? i : null;
}

const dateFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
const shortFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

export default function ProbestundeBuchenFreieTermine(props: DisplayBlockContract) {
  const zeiten: Rec[] = props.lists.probestundenzeiten ?? [];
  const sperren: Rec[] = props.lists.sperrzeiten ?? [];
  const gebucht: Rec[] = props.lists.probestunden_buchen ?? [];

  const weeks = useMemo(() => {
    const now = new Date();
    const earliest = now.getTime() + MIN_LEAD_HOURS * 3600 * 1000;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last = new Date(today);
    last.setDate(last.getDate() + HORIZON_WEEKS * 7);

    const blocked = sperren
      .map((s) => ({ from: parseDate(s.values.startdatum), to: parseDate(s.values.enddatum) }))
      .filter((s): s is { from: Date; to: Date | null } => s.from !== null);
    const taken = new Set<string>();
    for (const g of gebucht) {
      const d = parseDate(g.values.termin);
      const t = parseTime(g.values.termin);
      if (d && t) taken.add(`${dayKey(d)} ${t}`);
    }
    const slots = zeiten
      .map((z) => ({ wd: parseWeekday(z.values.wochentag), time: parseTime(z.values.startzeit) }))
      .filter((z): z is { wd: number; time: string } => z.wd !== null && z.time !== null);

    const byWeek = new Map<string, { start: Date; days: Map<string, { date: Date; items: { time: string; state: 'frei' | 'sperre' | 'vergeben' | 'zufrueh' }[] }> }>();
    for (let d = new Date(today); d <= last; d.setDate(d.getDate() + 1)) {
      const date = new Date(d);
      const daySlots = slots.filter((s) => s.wd === date.getDay()).sort((a, b) => a.time.localeCompare(b.time));
      if (daySlots.length === 0) continue;
      const inBlock = blocked.some((b) => date >= b.from && date <= (b.to ?? b.from));
      const items = daySlots.map((s) => {
        const [h, m] = s.time.split(':').map(Number);
        const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m).getTime();
        let state: 'frei' | 'sperre' | 'vergeben' | 'zufrueh' = 'frei';
        if (inBlock) state = 'sperre';
        else if (taken.has(`${dayKey(date)} ${s.time}`)) state = 'vergeben';
        else if (at < earliest) state = 'zufrueh';
        return { time: s.time, state };
      });
      const ws = startOfWeek(date);
      const wk = dayKey(ws);
      if (!byWeek.has(wk)) byWeek.set(wk, { start: ws, days: new Map() });
      byWeek.get(wk)!.days.set(dayKey(date), { date, items });
    }
    return Array.from(byWeek.values());
  }, [zeiten, sperren, gebucht]);

  return (
    <section className="space-y-6" aria-label="Freie Termine">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Freie Termine</h2>
        <p className="text-sm text-muted-foreground">
          Freie Termine sind hervorgehoben. Graue, durchgestrichene Kästchen sind nicht buchbar. Tragen Sie Ihren Wunschtermin im Terminfeld ein.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-4 w-4 rounded border border-primary bg-primary/10" /> frei
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-4 w-4 rounded border border-border bg-muted" /> nicht verfügbar
        </span>
      </div>

      {weeks.length === 0 ? (
        <p className="rounded-md border border-border bg-muted p-4 text-sm text-muted-foreground">
          Zurzeit gibt es keine Termine in diesem Zeitraum.
        </p>
      ) : (
        <div className="space-y-5">
          {weeks.map((w) => (
            <div key={dayKey(w.start)} className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">Woche ab {shortFmt.format(w.start)}</h3>
              <div className="overflow-x-auto">
                <div className="space-y-2 min-w-[18rem]">
                  {Array.from(w.days.entries()).map(([k, day]) => (
                    <div key={k} className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
                      <div className="w-full text-sm font-medium sm:w-56">{dateFmt.format(day.date)}</div>
                      <div className="flex flex-wrap gap-2">
                        {day.items.map((it) => {
                          const free = it.state === 'frei';
                          const reason =
                            it.state === 'sperre' ? 'Sperrzeit' : it.state === 'vergeben' ? 'Vergeben' : it.state === 'zufrueh' ? 'Zu kurzfristig' : 'Frei';
                          return (
                            <div
                              key={it.time}
                              className={
                                'flex min-h-[44px] min-w-[88px] flex-col items-center justify-center rounded-md border px-3 py-1 text-sm ' +
                                (free
                                  ? 'border-primary bg-primary/10 font-semibold'
                                  : 'border-dashed border-border bg-muted text-muted-foreground line-through')
                              }
                              aria-label={`${dateFmt.format(day.date)} ${it.time} Uhr, ${reason}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {free ? <IconClock size={14} /> : <IconLock size={14} />}
                                {it.time} Uhr
                              </span>
                              <span className="text-[11px] no-underline">{reason}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <h3 className="flex items-center gap-1 text-sm font-medium">
            <IconClock size={16} /> Feste Probestundenzeiten
          </h3>
          <ul className="space-y-1">
            {zeiten.map((z) => (
              <li key={z.id} data-block-value={JSON.stringify(z.id)} className="flex min-h-[44px] items-center rounded-md border border-border px-3 text-sm">
                {z.values.wochentag ?? ''} {z.values.startzeit ?? ''}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <h3 className="flex items-center gap-1 text-sm font-medium">
            <IconCalendarOff size={16} /> Sperrzeiten
          </h3>
          <ul className="space-y-1">
            {sperren.map((s) => (
              <li key={s.id} data-block-value={JSON.stringify(s.id)} className="flex min-h-[44px] flex-col justify-center rounded-md border border-dashed border-border bg-muted px-3 py-1 text-sm text-muted-foreground">
                <span className="font-medium">{s.values.bezeichnung ?? ''}</span>
                <span>
                  {s.values.startdatum ?? ''} – {s.values.enddatum ?? ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <h3 className="flex items-center gap-1 text-sm font-medium">
            <IconBan size={16} /> Bereits vergeben
          </h3>
          <ul className="space-y-1">
            {gebucht.map((g) => (
              <li key={g.id} data-block-value={JSON.stringify(g.id)} className="flex min-h-[44px] items-center rounded-md border border-dashed border-border bg-muted px-3 text-sm text-muted-foreground line-through">
                {g.values.termin ?? ''}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
