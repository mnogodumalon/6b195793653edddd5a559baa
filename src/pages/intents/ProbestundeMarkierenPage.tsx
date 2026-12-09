/**
 * Probestunde auswerten — 3-Schritt-Wizard.
 * Steps: 1) Vergangene Probestunde wählen → 2) Stattgefunden / Vertrag markieren → 3) Prüfen & speichern.
 * Reads: probestunden_buchen. Writes: probestunden_buchen (update stattgefunden, vertrag).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldLookup, nowIso } from '@/lib/journey';
import { useProbestundeMarkierenFlow } from '@/lib/journey/flows/ProbestundeMarkieren';
import { tx } from '@/i18n';

export default function ProbestundeMarkierenPage() {
  const [step, setStep] = useState(1);
  const flow = useProbestundeMarkierenFlow({
    steps: { probestunden_buchen: 1, stattgefunden: 2, vertrag: 2 },
    items: {
      probestunden_buchen: (r, ctx) => {
        const termin = fieldDate(r, 'termin');
        return {
          id: r.id,
          title: `${fieldText(r, 'schueler_vorname')} ${fieldText(r, 'schueler_nachname')}`.trim(),
          subtitle: [
            termin ? format(parseISO(termin), 'dd.MM.yyyy HH:mm') : '',
            fieldLookup(r, 'instrument')?.label ?? '',
            ctx.ref('lehrkraft') ?? '',
          ].filter(Boolean).join(' · '),
        };
      },
    },
    // nur vergangene Probestunden, bei denen noch nichts markiert ist
    where: {
      probestunden_buchen: r => {
        const termin = fieldDate(r, 'termin');
        return Boolean(termin) && (termin as string) < nowIso()
          && r.fields.stattgefunden !== true && r.fields.vertrag !== true;
      },
    },
  });

  return (
    <IntentWizardShell
      title={tx('Probestunde auswerten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Markiere, ob eine Probestunde stattgefunden hat und ob ein Vertrag zustande kam.'),
        needs: [tx('Eine vergangene Probestunde')],
      }}
    >
      <WizardStep label={tx('Probestunde')} description={tx('Welche vergangene Probestunde möchtest du auswerten?')}>
        <EntitySelectStep
          {...flow.picks.probestunden_buchen.select}
          {...flow.pick('probestunden_buchen')}
          searchPlaceholder={tx('Name des Schülers …')}
          emptyText={tx('Keine vergangene Probestunde ohne Markierung gefunden.')}
        />
      </WizardStep>
      <WizardStep label={tx('Markieren')} description={tx('Hat die Probestunde stattgefunden und kam danach ein Vertrag zustande?')} needs={['probestunden_buchen']}>
        <div className="space-y-4">
          <Bound form={flow.forms.probestunden_buchen} name="stattgefunden" />
          <Bound form={flow.forms.probestunden_buchen} name="vertrag" />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Die Markierung wird an der Probestunde gespeichert.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
