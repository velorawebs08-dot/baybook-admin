import { Calendar, Clock, MessageSquare, RotateCcw, Ticket, XCircle } from 'lucide-react';
import { SITE_DATA } from '../siteData';
import { BookingRecord, ServiceId } from '../types';
import { IllustrationImage } from './IllustrationImage';
import { ScreenGate } from './ScreenGate';
import { StatusTracker } from './StatusTracker';

interface BookingsViewProps {
  upcomingBookings: BookingRecord[];
  pastBookings: BookingRecord[];
  onViewTicket: (booking: BookingRecord) => void;
  onNeedHelp: (booking: BookingRecord) => void;
  onCancelBooking: (booking: BookingRecord) => void;
  onBookAgain: (preset: {
    carId: string;
    serviceId: ServiceId;
    initialStep: 2;
  }) => void;
  onStartNewBooking: () => void;
}

export function BookingsView({
  upcomingBookings,
  pastBookings,
  onViewTicket,
  onNeedHelp,
  onCancelBooking,
  onBookAgain,
  onStartNewBooking,
}: BookingsViewProps) {
  const requiredImages =
    upcomingBookings.length === 0 ? [SITE_DATA.images.noBookings] : [];

  const nextImages = [
    SITE_DATA.images.confirmed,
    SITE_DATA.images.carReceived,
    SITE_DATA.images.inService,
    SITE_DATA.images.ready,
    SITE_DATA.images.thankYou,
    SITE_DATA.images.cancelled,
    SITE_DATA.images.help,
  ];

  return (
    <ScreenGate
      requiredImages={requiredImages}
      nextImages={nextImages}
      loaderText="Loading bookings..."
    >
      <div className="space-y-6 pb-6 lg:space-y-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
              My bookings
            </h1>
            <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              Track live bay progress or manage your visits
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewBooking}
            className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-[var(--color-accent)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] whitespace-nowrap"
          >
            Book a service
          </button>
        </div>

        {/* Upcoming */}
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
            Upcoming slots
          </h2>

          {upcomingBookings.length > 0 ? (
            <div className="space-y-4 md:grid md:grid-cols-2 md:gap-5 md:space-y-0">
              {upcomingBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-xs transition-shadow hover:shadow-sm sm:p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
                          {booking.referenceCode} · {booking.bayCode} ·{' '}
                          <span className="capitalize">{booking.rawStatus}</span>
                        </p>
                        <h3 className="mt-0.5 truncate font-heading text-lg font-bold text-[var(--color-text)]">
                          {booking.serviceName}
                        </h3>
                        <p className="mt-0.5 truncate text-sm text-[var(--color-text-secondary)]">
                          {booking.carLabel} · {booking.carRegistration}
                        </p>
                        {booking.carNeedsVerification && (
                          <p className="mt-0.5 text-xs font-medium text-[var(--color-accent)]">
                            Garage will verify
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-[var(--color-text)] tabular-nums">
                        {booking.priceLabel}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-2 border-y border-[var(--color-border)] py-3 text-xs sm:grid-cols-2">
                      <div className="flex items-center gap-2 text-[var(--color-text)]">
                        <Calendar className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                        <span className="font-medium tabular-nums">
                          {booking.dateDisplay}, {booking.timeDisplay}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[var(--color-text)]">
                        <Clock className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                        <span className="font-medium tabular-nums">
                          Report {booking.reportStart} – {booking.reportEnd}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <StatusTracker currentStage={booking.stage} />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onViewTicket(booking)}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] whitespace-nowrap"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>View ticket</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNeedHelp(booking)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-xs font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)] whitespace-nowrap"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                      <span>Need help</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelBooking(booking)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-center shadow-xs md:py-8">
              <IllustrationImage
                src={SITE_DATA.images.noBookings}
                alt="No bookings yet illustration"
                imgClassName="max-h-[22dvh] lg:max-h-[260px]"
              />
              <h3 className="mt-2 font-heading text-lg font-bold text-[var(--color-text)]">
                No bookings yet.
              </h3>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                Book a slot to see your live status tracker and arrival window.
              </p>
            </div>
          )}
        </section>

        {/* Past & Cancelled */}
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
            Past &amp; cancelled
          </h2>

          {pastBookings.length > 0 ? (
            <div className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-xs md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 md:rounded-none md:border-0 md:bg-transparent md:shadow-none">
              {pastBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-col gap-3 p-4 transition-shadow sm:flex-row sm:items-center sm:justify-between md:rounded-xl md:border md:border-[var(--color-border)] md:bg-[var(--color-bg)] md:shadow-xs md:hover:shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] tabular-nums">
                      <span>{booking.referenceCode}</span>
                      <span>·</span>
                      <span className="capitalize">
                        {booking.rawStatus}
                      </span>
                    </div>
                    <h3 className="mt-0.5 truncate font-heading text-base font-bold text-[var(--color-text)]">
                      {booking.serviceName}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-secondary)] tabular-nums">
                      {booking.carLabel} · {booking.dateDisplay}, {booking.timeDisplay}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewTicket(booking)}
                      className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-[var(--color-border)] px-3.5 text-xs font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)] sm:flex-none whitespace-nowrap"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onBookAgain({
                          carId: booking.carId,
                          serviceId: booking.serviceId,
                          initialStep: 2,
                        })
                      }
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-border)]/40 sm:flex-none whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Book again</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-xs text-[var(--color-text-secondary)]">
              Past and cancelled appointments will appear here.
            </div>
          )}
        </section>
      </div>
    </ScreenGate>
  );
}
