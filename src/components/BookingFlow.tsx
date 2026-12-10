import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Calendar, Check, Clock, Plus } from 'lucide-react';
import {
  CatalogData,
  computeReportingWindow,
  createBookingRpc,
  fetchBayStatesForDate,
  formatDateDisplay,
  formatTime12,
  getUpcomingDates,
  holdSlotRpc,
  isSlotInPast,
  validateAndFormatIndianMobile,
} from '../services/baybookService';
import { backgroundPreload } from '../services/imageLoader';
import { SITE_DATA } from '../siteData';
import {
  ActiveHold,
  BayId,
  BookingRecord,
  Car,
  ServiceId,
  TimeSlotOption,
  UserProfile,
} from '../types';
import { CarFormFields, CarFormValue, validateCarFormInput } from './CarFormFields';
import { GarageBayView } from './GarageBayView';
import { LoadingStateView } from './LoadingStateView';

interface BookingFlowProps {
  user: UserProfile;
  catalog: CatalogData;
  liveRevision: number;
  initialPreset?: {
    dateISO?: string;
    time24?: string;
    carId?: string;
    serviceId?: ServiceId;
    initialStep?: 1 | 2 | 3;
  };
  onAddCar: (carInput: {
    brand: string;
    model: string;
    registrationNumber: string;
    needsVerification: boolean;
  }) => Promise<Car>;
  onUpdateProfile: (updates: {
    mobile: string;
    whatsappConsent: boolean;
  }) => Promise<void>;
  onExit: () => void;
  onBookingCreated: (booking: BookingRecord) => void;
}

const STEP_LABELS = ['Car & service', 'Date & time', 'Select bay', 'Review'];

export function BookingFlow({
  user,
  catalog,
  liveRevision,
  initialPreset,
  onAddCar,
  onUpdateProfile,
  onExit,
  onBookingCreated,
}: BookingFlowProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(7), []);

  const defaultDateISO = useMemo(() => {
    if (initialPreset?.dateISO) return initialPreset.dateISO;
    const todayISO = upcomingDates[0].dateISO;
    const hasOpenTimeToday = catalog.timeSlots.some(
      (s) => !isSlotInPast(todayISO, s.time24)
    );
    return hasOpenTimeToday ? todayISO : upcomingDates[1].dateISO;
  }, [initialPreset?.dateISO, upcomingDates, catalog.timeSlots]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(() => {
    if (initialPreset?.initialStep && user.cars.length > 0) {
      return initialPreset.initialStep;
    }
    return 1;
  });

  const [selectedCarId, setSelectedCarId] = useState<string>(() => {
    if (initialPreset?.carId && user.cars.some((c) => c.id === initialPreset.carId)) {
      return initialPreset.carId;
    }
    return user.cars[0]?.id ?? '';
  });

  const [showInlineNewCar, setShowInlineNewCar] = useState(user.cars.length === 0);
  const [inlineCarValue, setInlineCarValue] = useState<CarFormValue>({
    brand: '',
    model: '',
    registrationNumber: '',
    needsVerification: false,
  });

  // Before the first booking: ask for mobile number (+91XXXXXXXXXX) and unticked WhatsApp checkbox
  const needsMobilePrompt = !user.mobile;
  const [mobileDigits, setMobileDigits] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);

  const [selectedServiceId, setSelectedServiceId] = useState<ServiceId>(() => {
    if (
      initialPreset?.serviceId &&
      catalog.services.some((s) => s.id === initialPreset.serviceId)
    ) {
      return initialPreset.serviceId;
    }
    return catalog.services[0]?.id ?? 'general';
  });

  const [selectedDateISO, setSelectedDateISO] = useState<string>(defaultDateISO);
  const [selectedTime24, setSelectedTime24] = useState<string>(() => {
    if (initialPreset?.time24) return initialPreset.time24;
    const firstOpen = catalog.timeSlots.find(
      (s) => !isSlotInPast(defaultDateISO, s.time24)
    );
    return firstOpen?.time24 ?? catalog.timeSlots[0]?.time24 ?? '09:00';
  });

  const [timeSlotsForDate, setTimeSlotsForDate] = useState<TimeSlotOption[]>(() =>
    catalog.timeSlots.map((slot) => ({
      time24: slot.time24,
      rawTime: slot.rawTime,
      timeDisplay: slot.timeDisplay,
      isPast: isSlotInPast(defaultDateISO, slot.time24),
      freeCount: catalog.bays.length,
      totalBays: catalog.bays.length,
      bays: catalog.bays.map((b) => ({ bayId: b.id, status: 'free' })),
    }))
  );

  const [selectedHold, setSelectedHold] = useState<ActiveHold | null>(null);
  const [holdingBayId, setHoldingBayId] = useState<BayId | null>(null);
  const [holdExpiredNotice, setHoldExpiredNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSavingStep, setIsSavingStep] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [tick, setTick] = useState(0);

  const selectedHoldRef = useRef<ActiveHold | null>(null);
  selectedHoldRef.current = selectedHold;
  const isHoldingRef = useRef(false);

  const selectedBayId =
    selectedHold &&
    selectedHold.dateISO === selectedDateISO &&
    selectedHold.time24 === selectedTime24
      ? selectedHold.bayId
      : null;
  const holdExpiresAt = selectedBayId ? selectedHold?.expiresAt ?? null : null;

  const loadBayStates = useCallback(
    async (dateISO: string) => {
      try {
        const slots = await fetchBayStatesForDate({
          dateISO,
          catalog,
          currentUserId: user.id,
        });
        setTimeSlotsForDate(slots);

        // Check if the user's separately tracked bay was taken by another or closed
        const activeHold = selectedHoldRef.current;
        let holdTakenByOther = false;
        if (activeHold && activeHold.dateISO === dateISO) {
          const heldSlot = slots.find((s) => s.time24 === activeHold.time24);
          const heldBay = heldSlot?.bays.find((b) => b.bayId === activeHold.bayId);
          // NOTE: get_bay_states returns "free" for the current user's own hold,
          // so ONLY clear when it becomes booked, closed, or on_hold by another.
          if (
            heldBay &&
            (heldBay.status === 'booked' ||
              heldBay.status === 'closed' ||
              (heldBay.status === 'hold' && !heldBay.heldByCurrentUser))
          ) {
            holdTakenByOther = true;
            selectedHoldRef.current = null;
            setSelectedHold(null);
            setStep((currStep) => (currStep === 4 ? 3 : currStep));
            setHoldExpiredNotice(
              'That bay is no longer available. Please choose another free bay.'
            );
          }
        }

        // Keep selected time valid if current time became unavailable & no active hold
        setSelectedTime24((prevTime) => {
          const currentHold = selectedHoldRef.current;
          if (
            !holdTakenByOther &&
            currentHold &&
            currentHold.dateISO === dateISO &&
            currentHold.time24 === prevTime
          ) {
            return prevTime;
          }
          const matched = slots.find((s) => s.time24 === prevTime);
          if (matched && !matched.isPast && matched.freeCount > 0) {
            return prevTime;
          }
          const firstValid = slots.find((s) => !s.isPast && s.freeCount > 0);
          return firstValid?.time24 ?? prevTime;
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load bay availability right now.'
        );
      }
    },
    [catalog, user.id]
  );

  // Fetch bay states on date change, catalog change, or Realtime/30s liveRevision tick
  useEffect(() => {
    void loadBayStates(selectedDateISO);
  }, [selectedDateISO, liveRevision, loadBayStates]);

  // Preload confirmation & help images in background as user progresses
  useEffect(() => {
    if (step >= 2) {
      backgroundPreload([SITE_DATA.images.confirmed, SITE_DATA.images.help]);
    }
  }, [step]);

  // 1-second timer for hold countdown + automatic expiry release
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTick((t) => t + 1);
      const currentHold = selectedHoldRef.current;
      if (currentHold && Date.now() >= currentHold.expiresAt) {
        selectedHoldRef.current = null;
        setSelectedHold(null);
        setHoldExpiredNotice(
          'Your bay hold expired and the bay was released. Please choose a bay again.'
        );
        setStep((currStep) => (currStep === 4 ? 3 : currStep));
        void loadBayStates(selectedDateISO);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [selectedDateISO, loadBayStates]);

  const currentSlot = useMemo(() => {
    void tick;
    return (
      timeSlotsForDate.find((s) => s.time24 === selectedTime24) ??
      timeSlotsForDate[0]
    );
  }, [timeSlotsForDate, selectedTime24, tick]);

  const baysForSlot = useMemo(() => {
    return currentSlot?.bays ?? [];
  }, [currentSlot]);

  const selectedCar = user.cars.find((c) => c.id === selectedCarId) ?? null;
  const selectedService =
    catalog.services.find((s) => s.id === selectedServiceId) ?? catalog.services[0];

  if (isConfirming) {
    return <LoadingStateView subtext="Confirming your private service bay..." />;
  }

  const handleBack = () => {
    setError(null);
    if (step === 1) {
      onExit();
    } else {
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleStep1Next = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let validatedMobile: string | null = null;
    if (needsMobilePrompt) {
      const mobileCheck = validateAndFormatIndianMobile(mobileDigits);
      if (!mobileCheck.valid || !mobileCheck.formatted) {
        setError(
          mobileCheck.error ?? 'Please enter your 10-digit mobile number to continue.'
        );
        return;
      }
      validatedMobile = mobileCheck.formatted;
    }

    if (!showInlineNewCar && !selectedCar) {
      setError('Please choose a vehicle or add a new one.');
      return;
    }

    let cleanedInlineCar: CarFormValue | null = null;
    if (showInlineNewCar) {
      const validation = validateCarFormInput(inlineCarValue);
      if (!validation.valid || !validation.cleaned) {
        setError(validation.error ?? 'Please check your vehicle details.');
        return;
      }
      cleanedInlineCar = validation.cleaned;
    }

    setIsSavingStep(true);
    try {
      if (needsMobilePrompt && validatedMobile) {
        await onUpdateProfile({
          mobile: validatedMobile,
          whatsappConsent,
        });
      }

      if (cleanedInlineCar) {
        const created = await onAddCar({
          brand: cleanedInlineCar.brand,
          model: cleanedInlineCar.model,
          registrationNumber: cleanedInlineCar.registrationNumber,
          needsVerification: cleanedInlineCar.needsVerification,
        });
        setSelectedCarId(created.id);
        setShowInlineNewCar(false);
      }

      setStep(2);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save details right now.'
      );
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleDateSelect = (dateISO: string) => {
    setSelectedDateISO(dateISO);
    setError(null);
    selectedHoldRef.current = null;
    setSelectedHold(null);
  };

  const handleTimeSelect = (time24: string) => {
    setSelectedTime24(time24);
    setError(null);
    selectedHoldRef.current = null;
    setSelectedHold(null);
  };

  const handleStep2Next = () => {
    setError(null);
    const chosenSlot = timeSlotsForDate.find((s) => s.time24 === selectedTime24);
    if (!chosenSlot || chosenSlot.isPast) {
      setError('That time slot has already passed. Please select an upcoming time.');
      return;
    }
    if (chosenSlot.freeCount === 0) {
      setError('All bays are occupied for this time. Please choose another slot.');
      return;
    }
    setHoldExpiredNotice(null);
    setStep(3);
  };

  const handleSelectBay = async (bayId: BayId) => {
    if (isHoldingRef.current) return;
    if (!currentSlot) return;

    const currentHold = selectedHoldRef.current;
    if (
      currentHold &&
      currentHold.bayId === bayId &&
      currentHold.dateISO === selectedDateISO &&
      currentHold.time24 === selectedTime24 &&
      currentHold.expiresAt > Date.now()
    ) {
      return;
    }

    isHoldingRef.current = true;
    setError(null);
    setHoldExpiredNotice(null);
    setHoldingBayId(bayId);

    try {
      const hold = await holdSlotRpc({
        bayId,
        dateISO: selectedDateISO,
        rawTime: currentSlot.rawTime,
        time24: selectedTime24,
      });
      selectedHoldRef.current = hold;
      setSelectedHold(hold);
      await loadBayStates(selectedDateISO);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to hold that bay right now. Please try another bay.'
      );
      await loadBayStates(selectedDateISO);
    } finally {
      isHoldingRef.current = false;
      setHoldingBayId(null);
    }
  };

  const handleConfirmBooking = async () => {
    setError(null);
    if (!selectedCar || !selectedBayId || !currentSlot) {
      setError('Please verify your vehicle and bay selection.');
      return;
    }

    if (needsMobilePrompt) {
      const mobileCheck = validateAndFormatIndianMobile(mobileDigits);
      if (!mobileCheck.valid || !mobileCheck.formatted) {
        setError(
          mobileCheck.error ?? 'Please enter your 10-digit mobile number before booking.'
        );
        return;
      }
      setIsConfirming(true);
      try {
        await onUpdateProfile({
          mobile: mobileCheck.formatted,
          whatsappConsent,
        });
      } catch (err) {
        setIsConfirming(false);
        setError(
          err instanceof Error ? err.message : 'Unable to save your mobile number.'
        );
        return;
      }
    } else {
      setIsConfirming(true);
    }

    try {
      const booking = await createBookingRpc({
        user,
        catalog,
        carId: selectedCar.id,
        serviceId: selectedServiceId,
        bayId: selectedBayId,
        dateISO: selectedDateISO,
        rawTime: currentSlot.rawTime,
        time24: selectedTime24,
      });
      selectedHoldRef.current = null;
      setSelectedHold(null);
      setIsConfirming(false);
      onBookingCreated(booking);
    } catch (err) {
      setIsConfirming(false);
      setError(
        err instanceof Error ? err.message : 'Unable to confirm booking right now.'
      );
      await loadBayStates(selectedDateISO);
    }
  };

  const { reportStart, reportEnd } = computeReportingWindow(selectedTime24);
  const dateDisplay = formatDateDisplay(selectedDateISO);
  const timeDisplay = formatTime12(selectedTime24);

  const holdRemainingSeconds = holdExpiresAt
    ? Math.max(0, Math.ceil((holdExpiresAt - Date.now()) / 1000))
    : null;
  const holdFormattedSummary =
    holdRemainingSeconds !== null
      ? `${String(Math.floor(holdRemainingSeconds / 60)).padStart(2, '0')}:${String(
          holdRemainingSeconds % 60
        ).padStart(2, '0')}`
      : null;

  const summaryCarTitle = showInlineNewCar
    ? inlineCarValue.brand.trim() && inlineCarValue.model.trim()
      ? `${inlineCarValue.brand.trim()} ${inlineCarValue.model.trim()}`
      : 'New vehicle'
    : selectedCar
      ? `${selectedCar.brand} ${selectedCar.model}`
      : 'Select a vehicle';

  const summaryCarSub = showInlineNewCar
    ? inlineCarValue.registrationNumber.trim().toUpperCase() || 'Enter registration'
    : selectedCar
      ? `${selectedCar.registrationNumber}${
          selectedCar.needsVerification ? ' · Garage will verify' : ''
        }`
      : 'No car selected yet';

  return (
    <div className="min-h-[100dvh] bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* Top Flow Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 py-2.5 md:px-6 lg:px-10">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-lg pr-2 text-sm font-medium text-[var(--color-text)] transition-colors hover:text-[var(--color-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{step === 1 ? 'Home' : 'Back'}</span>
          </button>

          <span className="text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
            Step {step} of 4 · {STEP_LABELS[step - 1]}
          </span>

          <button
            type="button"
            onClick={onExit}
            className="min-h-[44px] cursor-pointer px-2 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
          >
            Cancel
          </button>
        </div>

        {/* 4-segment progress bar */}
        <div className="mx-auto grid max-w-[1200px] grid-cols-4 gap-1.5 px-4 pb-3 md:px-6 lg:px-10">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className={`h-1 rounded-full transition-colors ${
                idx <= step ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-border)]'
              }`}
            />
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 pt-5 pb-safe md:px-6 lg:px-10 lg:py-8">
        <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Left (~65%): Active Booking Step */}
          <div className="lg:col-span-8">
            {holdExpiredNotice && (
              <div
                role="status"
                className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
              >
                {holdExpiredNotice}
              </div>
            )}

            {error && step !== 3 && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            {/* STEP 1: CAR AND SERVICE */}
            {step === 1 && (
              <form onSubmit={handleStep1Next} className="space-y-6 pb-8">
                <div>
                  <h1 className="font-heading text-2xl font-bold text-[var(--color-text)] lg:text-3xl">
                    Select car &amp; service
                  </h1>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    Choose your vehicle and the service you need.
                  </p>
                </div>

                {/* Vehicle Selection */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[var(--color-text)]">
                      1. Your vehicle
                    </h2>
                    {user.cars.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowInlineNewCar((v) => !v);
                          setError(null);
                        }}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--color-accent)] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{showInlineNewCar ? 'Use saved vehicle' : 'Use a new car'}</span>
                      </button>
                    )}
                  </div>

                  {!showInlineNewCar && user.cars.length > 0 ? (
                    <div className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                      {user.cars.map((car) => {
                        const isSelected = car.id === selectedCarId;
                        return (
                          <button
                            key={car.id}
                            type="button"
                            onClick={() => setSelectedCarId(car.id)}
                            className={`flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                              isSelected ? 'bg-[var(--color-surface)]' : 'hover:bg-[var(--color-surface)]/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[var(--color-text)]">
                                {car.brand} {car.model}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] tabular-nums">
                                {car.registrationNumber}
                                {car.needsVerification ? ' · Garage will verify' : ''}
                              </p>
                            </div>
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                                  : 'border-[var(--color-border)] bg-white'
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="max-w-[480px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                      <CarFormFields
                        idPrefix="flow-car"
                        value={inlineCarValue}
                        onChange={(next) => {
                          setInlineCarValue(next);
                          setError(null);
                        }}
                      />
                    </div>
                  )}
                </section>

                {/* Service Selection */}
                <section className="space-y-2.5">
                  <h2 className="text-sm font-semibold text-[var(--color-text)]">
                    2. Service type
                  </h2>
                  <div className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                    {catalog.services.map((service) => {
                      const isSelected = service.id === selectedServiceId;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => setSelectedServiceId(service.id)}
                          className={`flex w-full cursor-pointer items-start justify-between gap-3 p-4 text-left transition-colors ${
                            isSelected ? 'bg-[var(--color-surface)]' : 'hover:bg-[var(--color-surface)]/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <h3 className="font-heading text-base font-bold text-[var(--color-text)]">
                              {service.name}
                            </h3>
                            <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                              {service.subtitle}
                            </p>
                            <p className="mt-1.5 text-xs font-semibold text-[var(--color-text)] tabular-nums">
                              {service.durationLabel} · {service.priceLabel}
                            </p>
                          </div>
                          <span
                            className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                                : 'border-[var(--color-border)] bg-white'
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Mobile & WhatsApp Consent before first booking */}
                {needsMobilePrompt && (
                  <section className="max-w-[480px] space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                    <div>
                      <h2 className="text-sm font-semibold text-[var(--color-text)]">
                        3. Your mobile number
                      </h2>
                      <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                        Used by the service centre to coordinate bay arrival.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-mobile"
                        className="block text-xs font-medium text-[var(--color-text)]"
                      >
                        Mobile number
                      </label>
                      <div className="mt-1.5 flex min-h-[48px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] focus-within:border-[var(--color-accent)]">
                        <span className="flex items-center border-r border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-text)] tabular-nums">
                          +91
                        </span>
                        <input
                          id="booking-mobile"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={mobileDigits}
                          onChange={(e) => {
                            setMobileDigits(e.target.value.replace(/\D/g, '').slice(0, 10));
                            setError(null);
                          }}
                          placeholder="10-digit mobile number"
                          className="min-h-[48px] w-full bg-transparent px-3.5 text-base text-[var(--color-text)] tabular-nums placeholder:text-[var(--color-text-secondary)]/60 focus:outline-none"
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--color-text)]">
                      <input
                        type="checkbox"
                        checked={whatsappConsent}
                        onChange={(e) => setWhatsappConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[var(--color-border)] accent-[var(--color-accent)]"
                      />
                      <span>Send me booking updates on WhatsApp</span>
                    </label>
                  </section>
                )}

                <button
                  type="submit"
                  disabled={isSavingStep}
                  className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-65 md:max-w-[360px]"
                >
                  {isSavingStep ? 'Saving...' : 'Choose date and time'}
                </button>
              </form>
            )}

            {/* STEP 2: DATE AND TIME */}
            {step === 2 && (
              <div className="space-y-6 pb-8">
                <div>
                  <h1 className="font-heading text-2xl font-bold text-[var(--color-text)] lg:text-3xl">
                    Pick date &amp; time
                  </h1>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {selectedService.name} · {selectedCar?.brand} {selectedCar?.model}
                  </p>
                </div>

                {/* Horizontal Date Strip (scrolls only inside itself) */}
                <section className="space-y-2.5">
                  <h2 className="text-sm font-semibold text-[var(--color-text)]">
                    1. Choose a day
                  </h2>
                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {upcomingDates.map((d) => {
                      const isSelected = d.dateISO === selectedDateISO;
                      return (
                        <button
                          key={d.dateISO}
                          type="button"
                          onClick={() => handleDateSelect(d.dateISO)}
                          className={`flex min-h-[72px] min-w-[68px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors ${
                            isSelected
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                              : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:bg-[var(--color-surface)]'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-medium ${
                              isSelected ? 'text-white/85' : 'text-[var(--color-text-secondary)]'
                            }`}
                          >
                            {d.dayName}
                          </span>
                          <span className="mt-0.5 font-heading text-xl font-bold tabular-nums">
                            {d.dayNum}
                          </span>
                          <span
                            className={`text-[10px] ${
                              isSelected ? 'text-white/85' : 'text-[var(--color-text-secondary)]'
                            }`}
                          >
                            {d.monthLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Large Time Chips: 4-column grid on desktop */}
                <section className="space-y-2.5">
                  <h2 className="text-sm font-semibold text-[var(--color-text)]">
                    2. Available arrival slots
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {timeSlotsForDate.map((slot) => {
                      const isSelected = slot.time24 === selectedTime24 && !slot.isPast;
                      const disabled = slot.isPast || slot.freeCount === 0;

                      return (
                        <button
                          key={slot.time24}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleTimeSelect(slot.time24)}
                          className={`flex min-h-[72px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                            disabled
                              ? 'cursor-not-allowed border-[var(--color-border)] bg-[var(--color-surface)] opacity-55'
                              : isSelected
                                ? 'cursor-pointer border-2 border-[var(--color-accent)] bg-[var(--color-surface)]'
                                : 'cursor-pointer border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-accent)]/40 hover:bg-[var(--color-surface)]'
                          }`}
                        >
                          <span className="text-sm font-bold text-[var(--color-text)] tabular-nums">
                            {slot.timeDisplay}
                          </span>
                          <span
                            className={`mt-1 text-xs font-medium tabular-nums ${
                              slot.isPast
                                ? 'text-[var(--color-text-secondary)]'
                                : slot.freeCount === 0
                                  ? 'text-rose-700'
                                  : isSelected
                                    ? 'text-[var(--color-accent)]'
                                    : 'text-[var(--color-text-secondary)]'
                            }`}
                          >
                            {slot.isPast
                              ? 'Passed'
                              : slot.freeCount === 0
                                ? `Full · 0 of ${slot.totalBays} free`
                                : `${slot.freeCount} of ${slot.totalBays} free`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <button
                  type="button"
                  onClick={handleStep2Next}
                  className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] md:max-w-[360px]"
                >
                  Select your bay
                </button>
              </div>
            )}

            {/* STEP 3: GARAGE BAY VIEW */}
            {step === 3 && (
              <GarageBayView
                dateDisplay={dateDisplay}
                time24={selectedTime24}
                timeDisplay={timeDisplay}
                timeSlotsForDate={timeSlotsForDate}
                baysMetadata={catalog.bays}
                bays={baysForSlot}
                selectedBayId={selectedBayId}
                holdingBayId={holdingBayId}
                holdExpiresAt={holdExpiresAt}
                errorMessage={error}
                onSelectBay={handleSelectBay}
                onChangeTimeSlot={handleTimeSelect}
                onContinue={() => {
                  if (!selectedBayId) {
                    setError('Please tap a free bay to continue.');
                    return;
                  }
                  setStep(4);
                }}
              />
            )}

            {/* STEP 4: REVIEW AND CONFIRM */}
            {step === 4 && selectedCar && selectedBayId && (
              <div className="space-y-5 pb-8">
                <div>
                  <h1 className="font-heading text-2xl font-bold text-[var(--color-text)] lg:text-3xl">
                    Review &amp; confirm
                  </h1>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    Confirm your booking before your bay hold expires.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-xs sm:p-6">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                        {SITE_DATA.atelierName}
                      </p>
                      <h2 className="mt-0.5 font-heading text-xl font-bold text-[var(--color-text)]">
                        {selectedService.name}
                      </h2>
                      <p className="mt-0.5 truncate text-sm text-[var(--color-text-secondary)]">
                        {selectedCar.brand} {selectedCar.model} · {selectedCar.registrationNumber}
                      </p>
                      {selectedCar.needsVerification && (
                        <p className="mt-0.5 text-xs font-medium text-[var(--color-accent)]">
                          Garage will verify
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-xs text-[var(--color-text-secondary)]">Estimate</p>
                      <p className="font-heading text-lg font-bold text-[var(--color-text)]">
                        {selectedService.priceLabel}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                        <Calendar className="h-4 w-4 text-[var(--color-accent)]" />
                        <span>Date &amp; time</span>
                      </span>
                      <span className="font-semibold text-[var(--color-text)] tabular-nums">
                        {dateDisplay}, {timeDisplay}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                        <Clock className="h-4 w-4 text-[var(--color-accent)]" />
                        <span>Reporting window</span>
                      </span>
                      <span className="font-semibold text-[var(--color-text)] tabular-nums">
                        {reportStart} – {reportEnd}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-text-secondary)]">Reserved bay</span>
                      <span className="font-semibold text-[var(--color-text)] tabular-nums">
                        BAY 0{selectedBayId} · {selectedService.durationLabel}
                      </span>
                    </div>
                  </div>

                  {holdExpiresAt && (
                    <div className="mt-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-text)] tabular-nums">
                      {(() => {
                        const totalSecs = Math.max(
                          0,
                          Math.ceil((holdExpiresAt - Date.now()) / 1000)
                        );
                        const mm = String(Math.floor(totalSecs / 60)).padStart(2, '0');
                        const ss = String(totalSecs % 60).padStart(2, '0');
                        return `Bay hold active — ${mm}:${ss} remaining`;
                      })()}
                    </div>
                  )}

                  {needsMobilePrompt && (
                    <div className="mt-4 max-w-[480px] space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                      <div>
                        <label
                          htmlFor="review-mobile"
                          className="block text-xs font-semibold text-[var(--color-text)]"
                        >
                          Mobile number
                        </label>
                        <div className="mt-1.5 flex min-h-[48px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] focus-within:border-[var(--color-accent)]">
                          <span className="flex items-center border-r border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-text)] tabular-nums">
                            +91
                          </span>
                          <input
                            id="review-mobile"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={mobileDigits}
                            onChange={(e) => {
                              setMobileDigits(e.target.value.replace(/\D/g, '').slice(0, 10));
                              setError(null);
                            }}
                            placeholder="10-digit mobile number"
                            className="min-h-[48px] w-full bg-transparent px-3.5 text-base text-[var(--color-text)] tabular-nums placeholder:text-[var(--color-text-secondary)]/60 focus:outline-none"
                          />
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--color-text)]">
                        <input
                          type="checkbox"
                          checked={whatsappConsent}
                          onChange={(e) => setWhatsappConsent(e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[var(--color-border)] accent-[var(--color-accent)]"
                        />
                        <span>Send me booking updates on WhatsApp</span>
                      </label>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleConfirmBooking}
                    className="mt-5 min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] md:max-w-[360px]"
                  >
                    Confirm booking
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right (~35%): Sticky Booking Summary on Desktop */}
          <aside className="hidden lg:col-span-4 lg:sticky lg:top-28 lg:block">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    Booking summary
                  </p>
                  <h2 className="mt-1 font-heading text-lg font-bold text-[var(--color-text)]">
                    {selectedService.name}
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {selectedService.durationLabel}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[11px] text-[var(--color-text-secondary)]">Estimate</p>
                  <p className="font-heading text-base font-bold text-[var(--color-accent)]">
                    {selectedService.priceLabel}
                  </p>
                </div>
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-[var(--color-text-secondary)]">Vehicle</dt>
                  <dd className="mt-0.5 font-semibold text-[var(--color-text)]">
                    {summaryCarTitle}
                  </dd>
                  <dd className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                    {summaryCarSub}
                  </dd>
                </div>

                <div className="border-t border-[var(--color-border)] pt-3">
                  <dt className="text-xs text-[var(--color-text-secondary)]">Date &amp; slot</dt>
                  <dd className="mt-0.5 font-semibold text-[var(--color-text)] tabular-nums">
                    {step >= 2 || initialPreset?.dateISO || initialPreset?.time24
                      ? `${dateDisplay}, ${timeDisplay}`
                      : 'Choose in next step'}
                  </dd>
                  {(step >= 2 || initialPreset?.time24) && (
                    <dd className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                      Report {reportStart} – {reportEnd}
                    </dd>
                  )}
                </div>

                <div className="border-t border-[var(--color-border)] pt-3">
                  <dt className="text-xs text-[var(--color-text-secondary)]">Service bay</dt>
                  <dd className="mt-0.5 font-semibold text-[var(--color-text)] tabular-nums">
                    {selectedBayId ? `BAY 0${selectedBayId}` : 'Not selected yet'}
                  </dd>
                  {holdFormattedSummary && (
                    <dd className="mt-0.5 text-xs font-medium text-[var(--color-accent)] tabular-nums">
                      Hold active · {holdFormattedSummary}
                    </dd>
                  )}
                </div>
              </dl>

              <div className="mt-5 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-secondary)]">
                <p className="font-semibold text-[var(--color-text)]">{SITE_DATA.atelierName}</p>
                <p className="mt-0.5">{SITE_DATA.address}</p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
