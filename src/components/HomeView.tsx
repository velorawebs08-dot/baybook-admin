import {
  ArrowRight,
  Calendar,
  Car as CarIcon,
  ChevronRight,
  Clock,
  Droplets,
  Plus,
  RotateCcw,
  Settings,
  Wind,
  Wrench,
} from 'lucide-react';
import { getGreetingByTime } from '../services/baybookService';
import { SITE_DATA } from '../siteData';
import { BookingRecord, Car, ServiceId, ServiceOption, UserProfile } from '../types';
import { IllustrationImage } from './IllustrationImage';
import { ScreenGate } from './ScreenGate';
import { StatusTracker } from './StatusTracker';

interface HomeViewProps {
  user: UserProfile;
  services: ServiceOption[];
  bayCount: number;
  upcomingBookings: BookingRecord[];
  pastBookings: BookingRecord[];
  nextFreeSlot: {
    dateISO: string;
    dateDisplay: string;
    time24: string;
    timeDisplay: string;
    freeCount: number;
  } | null;
  onStartBooking: (preset?: {
    dateISO?: string;
    time24?: string;
    carId?: string;
    serviceId?: ServiceId;
    initialStep?: 1 | 2 | 3;
  }) => void;
  onOpenAddCar: () => void;
  onSelectBooking: (booking: BookingRecord) => void;
}

const SERVICE_ICONS: Record<ServiceId, typeof Wrench> = {
  general: Wrench,
  repair: Settings,
  washing: Droplets,
  ac: Wind,
};

export function HomeView({
  user,
  services,
  bayCount,
  upcomingBookings,
  pastBookings,
  nextFreeSlot,
  onStartBooking,
  onOpenAddCar,
  onSelectBooking,
}: HomeViewProps) {
  const greeting = getGreetingByTime();
  const primaryUpcoming = upcomingBookings[0] ?? null;

  const requiredImages = [
    SITE_DATA.images.logo,
    SITE_DATA.images.home,
    ...(primaryUpcoming ? [] : [SITE_DATA.images.noBookings]),
  ];

  const nextImages = [
    SITE_DATA.images.noBookings,
    SITE_DATA.images.confirmed,
    SITE_DATA.images.help,
    SITE_DATA.images.cancelled,
  ];

  return (
    <ScreenGate
      requiredImages={requiredImages}
      nextImages={nextImages}
      loaderText="Loading your garage..."
    >
      <div className="space-y-6 pb-6 lg:space-y-8">
        {/* Greeting */}
        <section>
          <p className="text-sm text-[var(--color-text-secondary)]">{greeting}</p>
          <h1 className="mt-0.5 truncate font-heading text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
            {user.firstName}
          </h1>
        </section>

        {/* Illustration Banner with Book a service */}
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-xs sm:p-5 md:grid md:grid-cols-12 md:items-center md:gap-6 md:p-6 lg:gap-10 lg:p-8">
          <div className="md:order-2 md:col-span-6 lg:col-span-5">
            <IllustrationImage
              src={SITE_DATA.images.home}
              alt="Book your car service bay in a minute"
              imgClassName="max-h-[26dvh] md:max-h-[300px] lg:max-h-[360px]"
            />
          </div>
          <div className="md:order-1 md:col-span-6 lg:col-span-7">
            <div className="mt-3 md:mt-0">
              <h2 className="font-heading text-xl font-bold text-[var(--color-text)] sm:text-2xl lg:text-3xl">
                Book your service in a minute.
              </h2>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)] lg:mt-2 lg:max-w-[46ch] lg:text-base">
                Pick your car, choose a time slot, and select your bay.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartBooking({ initialStep: 1 })}
              className="mt-4 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] md:mt-6 md:w-auto md:min-w-[220px] md:max-w-[280px]"
            >
              <span>Book a service</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* 4 Existing Services: 2 x 2 on mobile/tablet, 1 row of 4 on desktop */}
        <section>
          <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
            Services
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {services.map((service) => {
              const Icon = SERVICE_ICONS[service.id] ?? Wrench;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() =>
                    onStartBooking({
                      serviceId: service.id,
                      initialStep: 1,
                    })
                  }
                  className="flex min-h-[116px] cursor-pointer flex-col items-start justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-left shadow-xs transition-all hover:border-[var(--color-accent)]/50 hover:bg-[var(--color-surface)] hover:shadow-sm lg:min-h-[132px] lg:p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-surface)] text-[var(--color-accent)]">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div className="mt-3 w-full">
                    <p className="text-sm font-semibold leading-snug text-[var(--color-text)]">
                      {service.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] tabular-nums">
                      {service.durationLabel} · {service.priceLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Desktop 2-column area: Upcoming + Next free slot on left, My cars on right */}
        <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          <div className="space-y-6 lg:col-span-7">
            {/* Upcoming Booking */}
            <section>
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
                  Upcoming booking
                </h2>
                {upcomingBookings.length > 1 && (
                  <span className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
                    {upcomingBookings.length} scheduled
                  </span>
                )}
              </div>

              {primaryUpcoming ? (
                <div className="mt-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-xs transition-shadow hover:shadow-sm sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
                        {primaryUpcoming.referenceCode} · {primaryUpcoming.bayCode}
                      </p>
                      <h3 className="mt-0.5 truncate font-heading text-lg font-bold text-[var(--color-text)]">
                        {primaryUpcoming.serviceName}
                      </h3>
                      <p className="mt-0.5 truncate text-sm text-[var(--color-text-secondary)]">
                        {primaryUpcoming.carLabel} · {primaryUpcoming.carRegistration}
                      </p>
                      {primaryUpcoming.carNeedsVerification && (
                        <p className="mt-0.5 text-xs font-medium text-[var(--color-accent)]">
                          Garage will verify
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectBooking(primaryUpcoming)}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)]/50 whitespace-nowrap"
                    >
                      <span>Ticket</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 border-y border-[var(--color-border)] py-3 text-xs sm:grid-cols-2">
                    <div className="flex items-center gap-2 text-[var(--color-text)]">
                      <Calendar className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                      <span className="font-medium tabular-nums">
                        {primaryUpcoming.dateDisplay}, {primaryUpcoming.timeDisplay}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--color-text)]">
                      <Clock className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                      <span className="font-medium tabular-nums">
                        Report {primaryUpcoming.reportStart} – {primaryUpcoming.reportEnd}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <StatusTracker currentStage={primaryUpcoming.stage} />
                  </div>
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-center shadow-xs sm:p-5">
                  <IllustrationImage
                    src={SITE_DATA.images.noBookings}
                    alt="No bookings scheduled yet"
                    imgClassName="max-h-[20dvh] lg:max-h-[220px]"
                  />
                  <p className="mt-2 font-heading text-base font-semibold text-[var(--color-text)]">
                    No bookings yet.
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    Your upcoming slot and reporting window will appear here.
                  </p>
                </div>
              )}
            </section>

            {/* Next Free Slot */}
            {nextFreeSlot && (
              <section>
                <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
                  Next free slot
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onStartBooking({
                      dateISO: nextFreeSlot.dateISO,
                      time24: nextFreeSlot.time24,
                      initialStep: user.cars.length > 0 ? 3 : 1,
                    })
                  }
                  className="mt-3 flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-left transition-all hover:border-[var(--color-accent)]/50 hover:shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--color-text)] tabular-nums">
                      {nextFreeSlot.dateDisplay} · {nextFreeSlot.timeDisplay}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] tabular-nums">
                      {nextFreeSlot.freeCount} of {bayCount} bays free · Tap to select bay
                    </p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] text-white">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
              </section>
            )}
          </div>

          {/* My Cars */}
          <section className="lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
                My cars
              </h2>
              <button
                type="button"
                onClick={onOpenAddCar}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-surface)] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add car</span>
              </button>
            </div>

            <div className="mt-2 divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-xs">
              {user.cars.length > 0 ? (
                user.cars.map((car: Car) => (
                  <div
                    key={car.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--color-surface)]/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface)] text-[var(--color-accent)]">
                        <CarIcon className="h-5 w-5" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--color-text)]">
                          {car.brand} {car.model}
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                          {car.registrationNumber}
                          {car.needsVerification ? ' · Garage will verify' : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onStartBooking({
                          carId: car.id,
                          initialStep: 1,
                        })
                      }
                      className="min-h-[44px] shrink-0 cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-surface)] whitespace-nowrap"
                    >
                      Book
                    </button>
                  </div>
                ))
              ) : (
                <button
                  type="button"
                  onClick={onOpenAddCar}
                  className="flex min-h-[76px] w-full cursor-pointer items-center justify-center gap-2 p-4 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
                >
                  <Plus className="h-4 w-4 text-[var(--color-accent)]" />
                  <span>Add your first vehicle</span>
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Past Bookings with Book Again */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
              Past bookings
            </h2>
            {pastBookings.length > 0 && (
              <span className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                {pastBookings.length} total
              </span>
            )}
          </div>

          {pastBookings.length > 0 ? (
            <div className="mt-2 divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-xs md:mt-3 md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 md:rounded-none md:border-0 md:bg-transparent md:shadow-none lg:grid-cols-3">
              {pastBookings.slice(0, 6).map((booking) => (
                <div
                  key={booking.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition-shadow md:rounded-xl md:border md:border-[var(--color-border)] md:bg-[var(--color-bg)] md:p-4 md:shadow-xs md:hover:shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--color-text)]">
                      {booking.serviceName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-secondary)] tabular-nums">
                      {booking.carLabel} · {booking.dateDisplay} ·{' '}
                      {booking.state === 'cancelled' ? 'Cancelled' : 'Completed'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onStartBooking({
                        carId: booking.carId,
                        serviceId: booking.serviceId,
                        initialStep: 2,
                      })
                    }
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-surface)] whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Book again</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-xs text-[var(--color-text-secondary)]">
              Your past and cancelled service records will appear here for quick rebooking.
            </div>
          )}
        </section>
      </div>
    </ScreenGate>
  );
}
