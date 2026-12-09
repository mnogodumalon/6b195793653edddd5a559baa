/**
 * ProbestundeBuchenView — die öffentliche Seite „Probestunde buchen“.
 * Zeichnet nur, was der generierte Hook liefert: Schritte, Auswahl der Lehrkraft, deren Zeiten, Prüfen, Danke.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { IconArrowLeft, IconCalendarEvent, IconLoader2 } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { fieldText, type JourneyRecord } from '@/lib/journey';
import { useProbestundeBuchenPage } from '@/lib/journey/pages/ProbestundeBuchen';
import { Bound } from '@/components/blocks/Bound';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { PublicShell } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

const SLUG = 'probestunde-buchen';

export default function ProbestundeBuchenView() {
  const page = useProbestundeBuchenPage();
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist nicht mehr gültig. Bitte öffne den Link oder QR-Code, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }

  const W = e.wizard;
  const titleOf = (r: JourneyRecord): string => `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim() || '—';
  const teacher = e.subject ? titleOf(e.subject) : '';

  const field = (k: string): ReactNode => {
    if (!e.fields.includes(k)) return null;
    const fb = e.fieldBlock(k);
    const drawn = <Bound key={k} form={e.form} name={k} rows={4} />;
    return fb ? <div key={k}><CustomSlot slot={`${SLUG}/${fb.id}`} contract={fb} fallback={drawn} /></div> : drawn;
  };

  const times = page.lists.probestundenzeiten;
  const timesBox = times ? (
    <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4" data-display="probestundenzeiten">
      <h3 className="flex items-center gap-2 text-base font-semibold">
        <IconCalendarEvent size={18} stroke={1.5} className="shrink-0 text-primary" aria-hidden="true" />
        {teacher ? tx`Feste Probestunden von ${teacher}` : tx('Feste Probestundenzeiten')}
      </h3>
      {times.waits ? (
        <p className="text-sm text-[var(--text-subtle)]">{times.waits}</p>
      ) : times.error ? (
        <p role="alert" className="text-sm text-destructive">{tx('Die Zeiten konnten nicht geladen werden.')}</p>
      ) : !times.loaded ? (
        <p className="text-sm text-[var(--text-subtle)]">{tx('Zeiten werden geladen …')}</p>
      ) : times.records.length === 0 ? (
        <p className="text-sm text-[var(--text-subtle)]">{tx('Für diese Lehrkraft sind keine festen Zeiten hinterlegt.')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {times.records.map(r => (
            <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm" data-display-row={r.id}>
              <span className="font-medium">{times.text(r, 'wochentag')}</span>
              <span className="text-[var(--text-subtle)]">{times.text(r, 'startzeit')}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  ) : null;

  const displayBlocks = (place: 'before' | 'after'): ReactNode =>
    e.displayBlocks.filter(d => d.place === place).map(d => (
      <CustomSlot key={`${place}-${d.contract.id}`} slot={`${SLUG}/${d.contract.id}`} contract={d.contract} fallback={null} />
    ));

  const subjectChoice = (): ReactNode => {
    if (!e.needsPick) return null;
    const open = e.tried && !e.subject;
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium" id="lehrkraft-label">{tx('Lehrkraft')}</p>
        {e.subjectNote ? <p className="text-sm text-[var(--text-subtle)]" data-entry-subject-note="">{e.subjectNote}</p> : null}
        {e.subjects.length > 0 ? (
          <div
            role="radiogroup"
            aria-labelledby="lehrkraft-label"
            aria-required="true"
            aria-invalid={open || undefined}
            className={`grid gap-2 sm:grid-cols-2 ${open ? 'rounded-2xl ring-2 ring-destructive/40 ring-offset-2 ring-offset-background' : ''}`}
            data-entry-subjects=""
          >
            {e.subjects.map(r => {
              const on = e.picked === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => e.pick(r.id)}
                  className={`min-h-11 min-w-11 rounded-2xl border p-4 text-left font-semibold leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    on ? 'border-primary bg-accent' : 'border-border bg-card hover:border-foreground/40'
                  }`}
                >
                  {titleOf(r)}
                </button>
              );
            })}
          </div>
        ) : null}
        {open ? <p role="alert" className="text-sm text-destructive">{tx('Bitte wähle zuerst eine Lehrkraft aus.')}</p> : null}
        {timesBox}
      </div>
    );
  };

  let body: ReactNode;
  if (e.uncertain && page.state !== 'sent') {
    body = (
      <div className="flex flex-col items-start gap-3" role="alert" data-entry-state="uncertain">
        <p className="text-sm">{e.uncertain}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3" data-entry-state="empty">
        <p className="text-sm text-muted-foreground">{tx('Gerade sind keine Probestunden buchbar. Schau später noch einmal vorbei.')}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <div className="flex flex-col gap-4" data-entry-state="done">
        <SuccessCard
          focusRef={thanksRef}
          tabIndex={-1}
          className="outline-none"
          role="status"
          heading={tx('Danke — deine Probestunde ist gebucht.')}
          rows={[
            ...(e.subject ? [{ key: 'subject', label: tx('Lehrkraft'), value: teacher }] : []),
            ...e.sent.map(row => ({ key: row.key, label: row.label, value: row.value })),
          ]}
          rowsProps={{ 'data-entry-sent': '' }}
          actions={(
            <Button type="button" variant="outline" className="min-h-11" onClick={e.another} data-journey-again="">
              {tx('Weitere Probestunde buchen')}
            </Button>
          )}
        />
      </div>
    );
  } else if (W) {
    body = (
      <div className="flex flex-col gap-6">
        {displayBlocks('before')}
        <IntentWizardShell
          currentStep={W.step}
          onStepChange={W.go}
          forms={[e.form]}
          draftKey={W.draftKey}
          back={false}
          surface="plain"
          answers={e.needsPick && e.subject ? [{ key: 'subject', label: tx('Lehrkraft'), value: teacher, step: W.pickStep }] : undefined}
        >
          {W.steps.map((keys, i) => {
            const n = i + 1;
            const last = n === W.steps.length && !W.review;
            const title = page.stepTitles[i] || tx('Deine Angaben');
            const nextTitle = n === W.steps.length ? tx('Prüfen') : page.stepTitles[i + 1] || undefined;
            // the choice stands AFTER the answer it depends on (the instrument)
            const hasPick = n === W.pickStep && e.needsPick;
            return (
              <WizardStep key={`step-${n}`} label={title}>
                <form
                  onSubmit={ev => {
                    if (last) { void e.send(ev); return; }
                    ev.preventDefault();
                    ev.currentTarget.querySelector<HTMLButtonElement>('[data-journey-next]')?.click();
                  }}
                  noValidate
                  className="flex flex-col gap-4"
                  data-entry-state="form"
                  data-entry-step={n}
                >
                  <h2 className="text-lg font-semibold">{title}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {keys.map(k => {
                      const f = field(k);
                      if (!f) return null;
                      const kind = e.form.rules[k]?.kind;
                      const wide = kind === 'textarea' || kind === 'lookup' || kind === 'bool';
                      return <div key={k} className={wide ? 'sm:col-span-2' : undefined}>{f}</div>;
                    })}
                  </div>
                  {hasPick ? subjectChoice() : null}
                  {!hasPick && times && keys.includes('termin') ? timesBox : null}
                  {last ? (
                    <>
                      {e.submit.error ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p> : null}
                      {e.blocked ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p> : null}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <Button type="button" variant="ghost" className="min-h-11 gap-1.5" onClick={() => W.go(n - 1)} data-journey-back="">
                          <IconArrowLeft size={16} aria-hidden="true" />{tx('Zurück')}
                        </Button>
                        <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
                          {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : null}
                          {e.submit.submitting ? tx('Wird gesendet …') : tx('Probestunde buchen')}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <StepNav onNext={W.check} nextStepLabel={nextTitle} />
                  )}
                </form>
              </WizardStep>
            );
          })}
          {W.review ? (
            <WizardStep key="review" label={tx('Prüfen')}>
              <div className="flex flex-col gap-4">
                <SummaryStep
                  forms={[e.form]}
                  submit={e.submit}
                  variants={[{ id: 'send', label: tx('Probestunde buchen'), confirm: () => e.send() }]}
                  items={e.subject ? [{ key: 'subject', label: tx('Lehrkraft'), value: teacher, ...(e.needsPick ? { step: W.pickStep } : {}) }] : []}
                >
                  {e.blocked ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p> : null}
                  {e.submit.error ? <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p> : null}
                </SummaryStep>
              </div>
            </WizardStep>
          ) : null}
        </IntentWizardShell>
        {displayBlocks('after')}
      </div>
    );
  } else {
    body = null;
  }

  return (
    <PublicShell title={page.heading} description={page.lead || undefined}>
      {body}
    </PublicShell>
  );
}
