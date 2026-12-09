import { useMemo, useState } from 'react';
import { format, parseISO, addMinutes, isBefore } from 'date-fns';
import { IconAlertTriangle, IconCalendarOff, IconFileCheck, IconPlus, IconChecklist, IconUserPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { ProbestundenBuchen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import {
  ResourceTimeline,
  type ResourceEvent,
  type ResourceGroup,
  type ResourceTone,
} from '@/components/widgets/ResourceTimeline';

// Analyse: Hub-artig (Lehrkraft ← Probestunden), Zeit × Ressource → ResourceTimeline (Zeilen = Lehrkräfte,
// Spalten = Wochentage) ist das Primärwerkzeug "Probestunden pro Lehrkraft und Woche".
// Hero = vergangene, noch nicht ausgewertete Probestunden (Flow „Probestunde auswerten“); die Listen darunter
// zeigen andere Achsen (Vertrag offen, Sperrzeiten). Variante wide + StatStrip; mobil scrollt die Timeline selbst.
const SLOT_MINUTES = 30;
const FLOW_HREF = '#/intents/probestunde-markieren';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { lehrkraefte, sperrzeiten, probestundenBuchen } = data;
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'probestundenBuchen') return undefined;
      const r = top.record;
      if (!r.fields.stattgefunden && isPast(r, new Date())) {
        const go = flowActionFor('probestunden_buchen', 'stattgefunden', r.record_id, 'true');
        return go ? { label: tx('Als stattgefunden markieren'), onClick: go } : undefined;
      }
      if (r.fields.stattgefunden && !r.fields.vertrag) {
        const go = flowActionFor('probestunden_buchen', 'vertrag', r.record_id, 'true');
        return go ? { label: tx('Vertrag ist zustande gekommen'), onClick: go } : undefined;
      }
      return undefined;
    },
  });
  const enriched = crud.enriched.probestundenBuchen;
  const clock = useClock();
  const [onlyUpcoming, setOnlyUpcoming] = useState(false);

  const todayKey = format(clock, 'yyyy-MM-dd');

  const withTermin = useMemo(() => enriched.filter(b => !!b.fields.termin), [enriched]);

  const unmarked = useMemo(
    () => withTermin
      .filter(b => !b.fields.stattgefunden && !b.fields.vertrag && isPast(b, clock))
      .sort((a, b) => (a.fields.termin ?? '').localeCompare(b.fields.termin ?? '')),
    [withTermin, clock],
  );
  const noContract = useMemo(
    () => withTermin
      .filter(b => b.fields.stattgefunden && !b.fields.vertrag)
      .sort((a, b) => (b.fields.termin ?? '').localeCompare(a.fields.termin ?? '')),
    [withTermin],
  );
  const upcoming = useMemo(
    () => withTermin.filter(b => !isPast(b, clock)).sort((a, b) => (a.fields.termin ?? '').localeCompare(b.fields.termin ?? '')),
    [withTermin, clock],
  );
  const heldCount = useMemo(() => withTermin.filter(b => b.fields.stattgefunden).length, [withTermin]);
  const contractCount = useMemo(() => withTermin.filter(b => b.fields.stattgefunden && b.fields.vertrag).length, [withTermin]);
  const quote = heldCount > 0 ? Math.round((contractCount / heldCount) * 100) : 0;

  const todays = upcoming.filter(b => (b.fields.termin ?? '').slice(0, 10) === todayKey);

  const upcomingBlocks = useMemo(
    () => sperrzeiten
      .filter(s => (s.fields.enddatum ?? s.fields.startdatum ?? '') >= todayKey)
      .sort((a, b) => (a.fields.startdatum ?? '').localeCompare(b.fields.startdatum ?? '')),
    [sperrzeiten, todayKey],
  );

  const groups = useMemo<ResourceGroup[]>(
    () => lehrkraefte
      .filter(l => l.fields.aktiv !== false)
      .sort((a, b) => `${a.fields.nachname ?? ''}${a.fields.vorname ?? ''}`.localeCompare(`${b.fields.nachname ?? ''}${b.fields.vorname ?? ''}`))
      .map(l => ({ key: l.record_id, label: `${l.fields.vorname ?? ''} ${l.fields.nachname ?? ''}`.trim() })),
    [lehrkraefte],
  );

  const events = useMemo<ResourceEvent[]>(() => {
    const src = onlyUpcoming ? upcoming : withTermin;
    return src.flatMap(b => {
      const group = extractRecordId(b.fields.lehrkraft);
      if (!group || !b.fields.termin) return [];
      const tone: ResourceTone = b.fields.vertrag ? 'success'
        : b.fields.stattgefunden ? 'warning'
        : isPast(b, clock) ? 'destructive' : 'primary';
      return [{
        id: `probe:${b.record_id}`,
        start: b.fields.termin.slice(0, 10),
        allDay: true,
        title: `${b.fields.termin.slice(11, 16)} ${studentName(b)}`,
        subtitle: b.fields.instrument?.label,
        tone,
        group,
      }];
    });
  }, [withTermin, upcoming, onlyUpcoming, clock]);

  const openByEventId = (id: string) => {
    const rec = enriched.find(b => b.record_id === id.split(':')[1]);
    if (rec) crud.probestundenBuchen.openDetail(rec);
  };
  const openById = (id: string) => {
    const rec = enriched.find(b => b.record_id === id);
    if (rec) crud.probestundenBuchen.openDetail(rec);
  };

  const markHeld = (id: string) => flowActionFor('probestunden_buchen', 'stattgefunden', id, 'true');
  const markContract = (id: string) => flowActionFor('probestunden_buchen', 'vertrag', id, 'true');

  // Kontextzeile: benennt immer Personen
  const lehrName = (b: ProbestundenBuchen & { lehrkraftName?: string }) => b.lehrkraftName ?? '';
  let context: string;
  if (todays.length > 0) {
    context = tx`Heute kommen ${namen(todays.map(b => b.fields.schueler_vorname ?? ''))} zur Probestunde.`;
  } else if (unmarked.length > 0) {
    context = tx`${namen(unmarked.map(b => b.fields.schueler_vorname ?? ''))} warten noch auf die Auswertung.`;
  } else if (upcoming.length > 0) {
    const n = upcoming[0];
    context = tx`Nächste Probestunde: ${n.fields.schueler_vorname ?? ''} bei ${lehrName(n)} am ${formatDate(n.fields.termin)}.`;
  } else {
    context = tx`Aktuell sind keine Probestunden gebucht — neue Buchungen erscheinen hier automatisch.`;
  }

  const first = unmarked[0];
  const firstGo = first ? markHeld(first.record_id) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={FLOW_HREF}><IconChecklist size={16} className="shrink-0" />{tx('Probestunde auswerten')}</a>
          </Button>
          {crud.lehrkraefte.canWrite && (
            <Button variant="outline" size="sm" onClick={() => crud.lehrkraefte.openCreate({})}>
              <IconUserPlus size={16} className="shrink-0" />{tx('Lehrkraft anlegen')}
            </Button>
          )}
          {crud.sperrzeiten.canWrite && (
            <Button size="sm" onClick={() => crud.sperrzeiten.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />{tx('Sperrzeit eintragen')}
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        hero={first ? (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={firstGo
              ? { label: tx('Jetzt auswerten'), onClick: firstGo }
              : { label: tx('Öffnen'), onClick: () => crud.probestundenBuchen.openDetail(first) }}
          >
            {unmarked.length === 1
              ? tx`${namen(unmarked.map(b => b.fields.schueler_vorname ?? ''))} (${first.lehrkraftName}, ${formatDate(first.fields.termin)}): Probestunde ist vorbei — hat sie stattgefunden?`
              : tx`${namen(unmarked.map(b => b.fields.schueler_vorname ?? ''))}: ${countOf('probestunden_buchen', unmarked.length, appLabel('probestunden_buchen'))} sind vorbei, aber noch nicht ausgewertet.`}
          </HeroBanner>
        ) : undefined}
        kpis={(
          <StatStrip>
            <StatStripItem
              title={tx('Anstehend')}
              value={upcoming.length}
              onClick={() => setOnlyUpcoming(v => !v)}
              active={onlyUpcoming}
            />
            <StatStripItem
              title={tx('Vertragsquote')}
              value={heldCount > 0 ? `${quote} %` : '—'}
              tone={heldCount > 0 && quote >= 50 ? 'success' : 'default'}
            />
          </StatStrip>
        )}
        primary={(
          <ResourceTimeline
            axis="day"
            defaultRange="week"
            groups={groups}
            events={events}
            locale={dateFnsLocale()}
            onEventClick={ev => openByEventId(ev.id)}
            renderGroupHeader={g => (
              <div className="flex w-full items-center justify-between gap-2 min-w-0">
                <span className="truncate text-sm font-medium text-foreground">{g.label}</span>
              </div>
            )}
          />
        )}
        aside={(
          <>
            <WorkList
              title={tx('Gehalten, aber noch kein Vertrag')}
              icon={<IconFileCheck size={16} />}
              items={noContract.map(b => {
                const go = markContract(b.record_id);
                return {
                  id: b.record_id,
                  title: studentName(b),
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{tx('Vertrag offen')}</span>
                      <span className="text-muted-foreground"> · {b.lehrkraftName} · {formatDate(b.fields.termin)}</span>
                    </>
                  ),
                  action: go ? { label: tx('Vertrag ✓'), onClick: go } : undefined,
                };
              })}
              onItemClick={openById}
              empty={{ text: upcoming[0]
                ? tx`Alles ausgewertet — nächste Probestunde: ${studentName(upcoming[0])} am ${formatDate(upcoming[0].fields.termin)}`
                : tx`Alles ausgewertet.` }}
            />
            <WorkList
              title={tx('Anstehende Sperrzeiten')}
              icon={<IconCalendarOff size={16} />}
              items={upcomingBlocks.map(s => ({
                id: s.record_id,
                title: s.fields.bezeichnung ?? '—',
                secondLine: (
                  <span className="text-muted-foreground">
                    {formatDate(s.fields.startdatum)}{s.fields.enddatum && s.fields.enddatum !== s.fields.startdatum ? ` – ${formatDate(s.fields.enddatum)}` : ''}
                  </span>
                ),
              }))}
              onItemClick={id => {
                const rec = sperrzeiten.find(s => s.record_id === id);
                if (rec) crud.sperrzeiten.openDetail(rec);
              }}
              empty={crud.sperrzeiten.canWrite
                ? { text: tx('Keine Ferien oder Feiertage hinterlegt.'), action: { label: tx('Sperrzeit eintragen'), onClick: () => crud.sperrzeiten.openCreate({}) } }
                : { text: tx('Keine Ferien oder Feiertage hinterlegt.') }}
            />
          </>
        )}
      />
      {crud.surfaces}
    </div>
  );
}

function studentName(b: ProbestundenBuchen): string {
  return `${b.fields.schueler_vorname ?? ''} ${b.fields.schueler_nachname ?? ''}`.trim() || '—';
}

function isPast(b: ProbestundenBuchen, now: Date): boolean {
  if (!b.fields.termin) return false;
  try { return isBefore(addMinutes(parseISO(b.fields.termin), SLOT_MINUTES), now); } catch { return false; }
}
