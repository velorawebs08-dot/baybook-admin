import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUp, Ban, Check, Clock, Lock, PlusCircle, Wrench } from 'lucide-react';
import { BayId, BayMetadata, BaySlotState, TimeSlotOption } from '../types';
import { TopViewCarSvg } from './TopViewCarSvg';

interface GarageBayViewProps {
  dateDisplay: string;
  time24: string;
  timeDisplay: string;
  timeSlotsForDate: TimeSlotOption[];
  baysMetadata: BayMetadata[];
  bays: BaySlotState[];
  selectedBayId: BayId | null;
  holdingBayId?: BayId | null;
  holdExpiresAt: number | null;
  errorMessage?: string | null;
  onSelectBay: (bayId: BayId) => void;
  onChangeTimeSlot: (time24: string) => void;
  onContinue: () => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSecs = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GarageBayView({
  dateDisplay,
  time24,
  timeDisplay,
  timeSlotsForDate,
  baysMetadata,
  bays,
  selectedBayId,
  holdingBayId = null,
  holdExpiresAt,
  errorMessage = null,
  onSelectBay,
  onChangeTimeSlot,
  onContinue,
}: GarageBayViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const selectedBayMeta = selectedBayId
    ? baysMetadata.find((b) => b.id === selectedBayId) ?? {
        id: selectedBayId,
        code: `BAY 0${selectedBayId}`,
        label: `Bay 0${selectedBayId}`,
        specialty: 'Service Bay',
      }
    : null;

  const userHoldRemainingMs = holdExpiresAt ? Math.max(0, holdExpiresAt - now) : 0;

  return (
    <div className="space-y-4 pb-36 lg:pb-6">
      {/* Header + inline slot switcher */}
      <div className="space-y-3">
        <div>
          <p className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
            {dateDisplay} · {timeDisplay}
          </p>
          <h1 className="mt-0.5 font-heading text-2xl font-bold text-[var(--color-text)] lg:text-3xl">
            Choose your bay
          </h1>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {timeSlotsForDate
            .filter((s) => !s.isPast)
            .map((slot) => {
              const active = slot.time24 === time24;
              return (
                <button
                  key={slot.time24}
                  type="button"
                  onClick={() => onChangeTimeSlot(slot.time24)}
                  className={`min-h-[44px] shrink-0 cursor-pointer rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:bg-[var(--color-surface)]'
                  }`}
                >
                  {slot.timeDisplay}
                </button>
              );
            })}
        </div>
      </div>

      {/* Legend (Color + Icon + Text label) */}
      <div
        aria-label="Bay availability legend"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs text-[var(--color-text)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <PlusCircle className="h-3.5 w-3.5 text-[#16A34A]" />
          <span>Free</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-[#D97706]" />
          <span>On hold</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[#DC2626]" />
          <span>Booked</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Wrench className="h-3.5 w-3.5 text-[#0EA5E9]" />
          <span>In service</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Ban className="h-3.5 w-3.5 text-[#6B7280]" />
          <span>Closed</span>
        </span>
      </div>

      {/* hold_slot / bay error surfaced directly above the floor */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {errorMessage}
        </div>
      )}

      {/* Light Grey Garage Floor with White Bay Cards (2x2 below lg, 4 in a row on lg+) */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[#ECEEF5] p-3 shadow-xs sm:p-4 lg:p-5">
        <div className="mb-3 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">
          <span>Service Floor · Bays 01–0{bays.length}</span>
          <span>North Wall</span>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3.5">
          {bays.map((bayState) => {
            const meta = baysMetadata.find((b) => b.id === bayState.bayId) ?? {
              id: bayState.bayId,
              code: `BAY 0${bayState.bayId}`,
              label: `Bay 0${bayState.bayId}`,
              specialty: 'Service Bay',
            };
            const isSelectedByUser = selectedBayId === bayState.bayId;

            const isFree = bayState.status === 'free';
            const canClick = isFree && !isSelectedByUser && holdingBayId === null;

            const holdMs = isSelectedByUser
              ? userHoldRemainingMs
              : bayState.status === 'hold' && bayState.holdExpiresAt
                ? Math.max(0, bayState.holdExpiresAt - now)
                : 0;
            const holdFormatted = formatCountdown(holdMs);

            // State card border/background styling
            let cardStyle =
              'border-2 border-[#16A34A] bg-white hover:border-[#15803D] hover:bg-[#F8FAFC] hover:shadow-sm';
            if (isSelectedByUser) {
              cardStyle = 'border-[3px] border-[#141A3C] bg-white shadow-sm';
            } else if (bayState.status === 'hold') {
              cardStyle = 'border-2 border-[#D97706] bg-white';
            } else if (bayState.status === 'booked') {
              cardStyle = 'border-2 border-[#DC2626] bg-white';
            } else if (bayState.status === 'in_service') {
              cardStyle = 'border-2 border-[#0EA5E9] bg-white';
            } else if (bayState.status === 'closed') {
              cardStyle = 'border-2 border-[#9CA3AF] bay-closed-stripes';
            }

            return (
              <button
                key={bayState.bayId}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onSelectBay(bayState.bayId)}
                aria-label={`${meta.code} — ${
                  isSelectedByUser
                    ? `Selected, hold ${holdFormatted}`
                    : bayState.status === 'free'
                      ? 'Free, tap to select'
                      : bayState.status === 'hold'
                        ? `On hold, ${holdFormatted} remaining`
                        : bayState.status === 'booked'
                          ? 'Booked, unavailable'
                          : bayState.status === 'in_service'
                            ? 'In service, unavailable'
                            : 'Closed, unavailable'
                }`}
                className={`group relative flex min-h-[196px] flex-col items-center justify-between rounded-xl p-2.5 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141A3C] sm:min-h-[224px] sm:p-3.5 lg:min-h-[260px] ${cardStyle} ${
                  canClick
                    ? 'cursor-pointer'
                    : isSelectedByUser
                      ? 'cursor-default'
                      : 'cursor-not-allowed'
                }`}
              >
                {/* Bay bumper + code + selected tick */}
                <div className="pointer-events-none flex w-full flex-col items-center gap-1.5">
                  <div
                    aria-hidden="true"
                    className="h-1.5 w-12 rounded-full bg-[#D1D5DB]"
                  />
                  <div className="flex w-full items-center justify-between text-[11px] font-bold tracking-wider text-[var(--color-text)] tabular-nums">
                    <span>{meta.code}</span>
                    {isSelectedByUser && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#141A3C] text-white">
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                    )}
                  </div>
                </div>

                {/* Bay Interior */}
                <div className="pointer-events-none relative my-1.5 flex h-28 w-full items-center justify-center overflow-hidden sm:h-32 lg:h-40">
                  {isSelectedByUser && (
                    <motion.div
                      key={`selected-car-${bayState.bayId}`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { y: 80, opacity: 0.35, scale: 0.94 }
                      }
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.05 : 0.65,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="pointer-events-none flex items-center justify-center"
                    >
                      <TopViewCarSvg
                        className="h-28 w-16 sm:h-32 sm:w-20 lg:h-38 lg:w-22"
                        bodyColor="#141A3C"
                        trimColor="#4166E0"
                      />
                    </motion.div>
                  )}

                  {!isSelectedByUser && bayState.status === 'free' && (
                    <div className="flex h-22 w-14 flex-col items-center justify-center rounded-lg border border-dashed border-[#16A34A]/60 bg-[#F0FDF4] transition-transform group-hover:scale-105 lg:h-28 lg:w-18">
                      <PlusCircle className="h-5 w-5 text-[#16A34A] lg:h-6 lg:w-6" />
                    </div>
                  )}

                  {!isSelectedByUser && bayState.status === 'hold' && (
                    <TopViewCarSvg
                      className="h-24 w-15 sm:h-28 sm:w-18 lg:h-34 lg:w-20"
                      bodyColor="#B45309"
                      trimColor="#D97706"
                      muted
                    />
                  )}

                  {bayState.status === 'booked' && (
                    <TopViewCarSvg
                      className="h-24 w-15 sm:h-28 sm:w-18 lg:h-34 lg:w-20"
                      bodyColor="#991B1B"
                      trimColor="#DC2626"
                    />
                  )}

                  {bayState.status === 'in_service' && (
                    <div className="relative flex items-center justify-center">
                      <TopViewCarSvg
                        className="h-24 w-15 sm:h-28 sm:w-18 lg:h-34 lg:w-20"
                        bodyColor="#0369A1"
                        trimColor="#0EA5E9"
                      />
                      <div className="absolute flex h-8 w-8 items-center justify-center rounded-full border border-[#0EA5E9] bg-white text-[#0EA5E9] shadow-sm">
                        <Wrench className="h-4 w-4" />
                      </div>
                    </div>
                  )}

                  {bayState.status === 'closed' && (
                    <div className="flex flex-col items-center justify-center text-[#6B7280]">
                      <Ban className="h-6 w-6" />
                    </div>
                  )}
                </div>

                {/* Explicit Text Label + Icon */}
                <div className="pointer-events-none w-full pt-0.5">
                  {isSelectedByUser ? (
                    <div className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#141A3C] tabular-nums">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>Selected · {holdFormatted}</span>
                    </div>
                  ) : bayState.status === 'free' ? (
                    <div className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#16A34A]">
                      <PlusCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>Tap to select</span>
                    </div>
                  ) : bayState.status === 'hold' ? (
                    <div className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#D97706] tabular-nums">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>On hold · {holdFormatted}</span>
                    </div>
                  ) : bayState.status === 'booked' ? (
                    <div className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#DC2626]">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>Booked</span>
                    </div>
                  ) : bayState.status === 'in_service' ? (
                    <div className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#0EA5E9]">
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>In service</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#4B5563]">
                      <Ban className="h-3.5 w-3.5 shrink-0" />
                      <span>Unavailable</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Entrance Marker */}
        <div className="mt-4 flex items-center justify-center border-t border-dashed border-[var(--color-border)] pt-3">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-[var(--color-text)]">
            <ArrowUp className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            <span>ENTRANCE</span>
            <ArrowUp className="h-3.5 w-3.5 text-[var(--color-accent)]" />
          </div>
        </div>
      </div>

      {selectedBayMeta && (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-xs text-[var(--color-text)]">
          <span className="font-semibold">{selectedBayMeta.code}</span> · {selectedBayMeta.specialty}.
          Held for 5 minutes while you confirm.
        </div>
      )}

      {/* Sticky Bottom Bar on mobile/tablet; contained inline bar on desktop */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 pb-safe pt-3 shadow-[0_-2px_10px_rgba(20,26,60,0.05)] lg:static lg:z-auto lg:rounded-xl lg:border lg:px-5 lg:py-4 lg:shadow-xs">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2.5 pb-3 sm:flex-row sm:items-center sm:justify-between md:px-2 lg:max-w-none lg:px-0 lg:pb-0">
          <div className="flex items-center justify-between sm:block">
            {selectedBayMeta ? (
              <>
                <p className="text-sm font-semibold text-[var(--color-text)] tabular-nums">
                  {selectedBayMeta.code} · {timeDisplay}
                </p>
                <p className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
                  Hold expires in {formatCountdown(userHoldRemainingMs)}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[var(--color-text)]">Select a free bay</p>
                <p className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                  {timeDisplay}
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!selectedBayId}
            onClick={onContinue}
            className={`min-h-[48px] w-full rounded-xl px-6 text-sm font-semibold transition-colors sm:w-auto sm:min-w-[180px] whitespace-nowrap ${
              selectedBayId
                ? 'cursor-pointer bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)]'
                : 'cursor-not-allowed border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
            }`}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
