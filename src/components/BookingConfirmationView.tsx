import { Calendar, Clock, MapPin, MessageCircle } from 'lucide-react';
import { buildWhatsAppPreviewText } from '../services/baybookService';
import { SITE_DATA } from '../siteData';
import { BookingRecord } from '../types';
import { IllustrationImage } from './IllustrationImage';
import { ScreenGate } from './ScreenGate';
import { StatusTracker } from './StatusTracker';

interface BookingConfirmationViewProps {
  booking: BookingRecord;
  isFreshConfirmation?: boolean;
  helpSentNotice?: string | null;
  onConfirmDone: () => void;
  onOpenNeedHelp: () => void;
  onOpenCancel: () => void;
}

function getHeroMeta(booking: BookingRecord): { src: string; heading: string; alt: string } {
  if (booking.state === 'cancelled') {
    return {
      src: SITE_DATA.images.cancelled,
      heading: 'Booking cancelled.',
      alt: 'Booking cancelled illustration',
    };
  }
  if (booking.state === 'completed') {
    return {
      src: SITE_DATA.images.thankYou,
      heading: 'Thank you. Drive safe.',
      alt: 'Service completed illustration',
    };
  }
  switch (booking.stage) {
    case 'Arrived':
      return {
        src: SITE_DATA.images.carReceived,
        heading: "We've got your car.",
        alt: 'Car received at service bay',
      };
    case 'Servicing':
    case 'Washing':
      return {
        src: SITE_DATA.images.inService,
        heading: 'Your car is being serviced.',
        alt: 'Car currently being serviced',
      };
    case 'Ready':
      return {
        src: SITE_DATA.images.ready,
        heading: 'Ready for the road.',
        alt: 'Car ready for pickup',
      };
    case 'Booked':
    default:
      return {
        src: SITE_DATA.images.confirmed,
        heading: 'Your slot is reserved.',
        alt: 'Booking slot reserved illustration',
      };
  }
}

export function BookingConfirmationView({
  booking,
  helpSentNotice,
  onConfirmDone,
  onOpenNeedHelp,
  onOpenCancel,
}: BookingConfirmationViewProps) {
  const whatsappText = buildWhatsAppPreviewText(booking);
  const hero = getHeroMeta(booking);

  return (
    <ScreenGate
      requiredImages={[hero.src]}
      nextImages={[SITE_DATA.images.help, SITE_DATA.images.cancelled]}
      loaderText="Loading your service ticket..."
    >
      <div className="space-y-5 pb-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-10 lg:space-y-0 lg:py-4">
        {/* Illustration & Heading (Left on Desktop) */}
        <div className="text-center lg:col-span-5 lg:sticky lg:top-24 lg:text-left">
          <IllustrationImage
            src={hero.src}
            alt={hero.alt}
            imgClassName="max-h-[28dvh] md:max-h-[340px] lg:max-h-[440px]"
          />
          <p className="mt-2 text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums lg:mt-4">
            {booking.referenceCode} · {SITE_DATA.atelierName} ·{' '}
            <span className="capitalize">{booking.rawStatus}</span>
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-[var(--color-text)] sm:text-3xl lg:text-4xl">
            {hero.heading}
          </h1>
        </div>

        {/* Ticket, WhatsApp Preview & Actions (Right on Desktop) */}
        <div className="space-y-5 lg:col-span-7">
          {helpSentNotice && (
            <div
              role="status"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm font-medium text-[var(--color-text)]"
            >
              {helpSentNotice}
            </div>
          )}

          {/* Booking Ticket Card */}
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-xs sm:p-5 lg:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
                  {booking.carRegistration}
                </p>
                <h2 className="mt-0.5 truncate font-heading text-xl font-bold text-[var(--color-text)]">
                  {booking.carLabel}
                </h2>
                {booking.carNeedsVerification && (
                  <p className="mt-0.5 text-xs font-medium text-[var(--color-accent)]">
                    Garage will verify
                  </p>
                )}
                <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">
                  {booking.serviceName} · {booking.durationLabel} · {booking.priceLabel}
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Bay
                </p>
                <p className="font-heading text-lg font-bold text-[var(--color-text)] tabular-nums">
                  0{booking.bayId}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-y border-dashed border-[var(--color-border)] py-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Slot time</p>
                  <p className="font-semibold text-[var(--color-text)] tabular-nums">
                    {booking.dateDisplay}, {booking.timeDisplay}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Reporting window</p>
                  <p className="font-semibold text-[var(--color-text)] tabular-nums">
                    {booking.reportStart} to {booking.reportEnd}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Service centre</p>
                  <p className="font-medium text-[var(--color-text)]">
                    {SITE_DATA.atelierName} · {SITE_DATA.address}
                  </p>
                </div>
              </div>
            </div>

            {booking.state !== 'cancelled' && (
              <div className="mt-4">
                <p className="mb-2.5 text-xs font-semibold text-[var(--color-text-secondary)]">
                  Live progress
                </p>
                <StatusTracker currentStage={booking.stage} />
              </div>
            )}
          </div>

          {/* WhatsApp Message Preview */}
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text)]">
                <MessageCircle className="h-4 w-4 text-[var(--color-accent)]" />
                <span>WhatsApp notification</span>
              </div>
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                Preview
              </span>
            </div>
            <div className="mt-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm leading-relaxed text-[var(--color-text)]">
              {whatsappText}
            </div>
          </div>

          {/* Action Buttons: Confirm, Need help, Cancel booking */}
          <div className="space-y-2.5 pt-1 md:max-w-[480px]">
            <button
              type="button"
              onClick={onConfirmDone}
              className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              Confirm
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenNeedHelp}
                className="min-h-[48px] cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-sm font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
              >
                Need help
              </button>
              {booking.state === 'active' ? (
                <button
                  type="button"
                  onClick={onOpenCancel}
                  className="min-h-[48px] cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                >
                  Cancel booking
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onConfirmDone}
                  className="min-h-[48px] cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-sm font-semibold text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)]"
                >
                  Back to bookings
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ScreenGate>
  );
}
