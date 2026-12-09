/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <ProbestundeBuchenQr size="34vh" />   → #/public/probestunde-buchen (one link for everybody)
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „probestunde-buchen“ — one link for everybody — Interessierte buchen ohne Login eine kostenlose 30-Minuten-Probestunde. Zuerst wählt man das Instrument, danach werden nur aktive Lehrkräfte angeboten, die dies */
export function ProbestundeBuchenQr(qr: QrProps) {
  return <PublicPageQr entity="" recordId={null} page="probestunde-buchen" {...qr} />;
}
export function useProbestundeBuchenLink() {
  return usePublicPageLink('', null, 'probestunde-buchen');
}
