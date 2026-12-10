import React, { useEffect, useState } from 'react';
import {
  Car as CarIcon,
  Check,
  Clock,
  LogOut,
  MapPin,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  extractMobileInputDigits,
  formatMobileForDisplay,
  validateAndFormatIndianMobile,
} from '../services/baybookService';
import { SITE_DATA } from '../siteData';
import { Car, UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  onAddCar: () => void;
  onRemoveCar: (carId: string) => Promise<void>;
  onUpdateProfile: (updates: {
    fullName: string;
    mobile: string | null;
    whatsappConsent: boolean;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function ProfileView({
  user,
  onAddCar,
  onRemoveCar,
  onUpdateProfile,
  onLogout,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [mobileDigits, setMobileDigits] = useState(() =>
    extractMobileInputDigits(user.mobile)
  );
  const [whatsappConsent, setWhatsappConsent] = useState(user.whatsappConsent);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  const [removingCarId, setRemovingCarId] = useState<string | null>(null);
  const [carError, setCarError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setFullName(user.fullName);
    setMobileDigits(extractMobileInputDigits(user.mobile));
    setWhatsappConsent(user.whatsappConsent);
  }, [user.fullName, user.mobile, user.whatsappConsent]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);

    if (fullName.trim().length < 2) {
      setProfileError('Please enter your full name.');
      return;
    }

    let formattedMobile: string | null = null;
    if (mobileDigits.trim().length > 0) {
      const mobileValidation = validateAndFormatIndianMobile(mobileDigits);
      if (!mobileValidation.valid || !mobileValidation.formatted) {
        setProfileError(
          mobileValidation.error ?? 'Please enter a valid 10-digit mobile number.'
        );
        return;
      }
      formattedMobile = mobileValidation.formatted;
    }

    setSavingProfile(true);
    try {
      await onUpdateProfile({
        fullName: fullName.trim(),
        mobile: formattedMobile,
        whatsappConsent,
      });
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Unable to save profile changes.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteCar = async (carId: string) => {
    setCarError(null);
    setRemovingCarId(carId);
    try {
      await onRemoveCar(carId);
    } catch (err) {
      setCarError(
        err instanceof Error
          ? err.message
          : 'This vehicle cannot be removed right now.'
      );
    } finally {
      setRemovingCarId(null);
    }
  };

  const handleLogoutClick = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="space-y-6 pb-6 md:mx-auto md:max-w-[720px]">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
          Profile
        </h1>
        <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
          Account details and saved vehicles
        </p>
      </div>

      {/* Member Details (full_name, mobile, whatsapp_consent) */}
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-xs sm:p-5">
        <div className="border-b border-[var(--color-border)] pb-3">
          <p className="text-xs font-medium text-[var(--color-text-secondary)]">Signed in as</p>
          <p className="mt-0.5 break-all text-sm font-medium text-[var(--color-text)]">
            {user.email}
          </p>
          {user.mobile && (
            <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] tabular-nums">
              Mobile: {formatMobileForDisplay(user.mobile)}
            </p>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="mt-4 max-w-[480px] space-y-3.5">
          <div>
            <label
              htmlFor="profile-fullname"
              className="block text-xs font-medium text-[var(--color-text)]"
            >
              Full name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setProfileError(null);
                setProfileSaved(false);
              }}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-base text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-mobile"
              className="block text-xs font-medium text-[var(--color-text)]"
            >
              Mobile number
            </label>
            <div className="mt-1.5 flex min-h-[48px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] focus-within:border-[var(--color-accent)]">
              <span className="flex items-center border-r border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-text)] tabular-nums">
                +91
              </span>
              <input
                id="profile-mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobileDigits}
                onChange={(e) => {
                  setMobileDigits(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setProfileError(null);
                  setProfileSaved(false);
                }}
                placeholder="10-digit mobile number"
                className="min-h-[48px] w-full bg-transparent px-3.5 text-base text-[var(--color-text)] tabular-nums placeholder:text-[var(--color-text-secondary)]/60 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-[var(--color-text)]">
            <input
              type="checkbox"
              checked={whatsappConsent}
              onChange={(e) => {
                setWhatsappConsent(e.target.checked);
                setProfileSaved(false);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[var(--color-border)] accent-[var(--color-accent)]"
            />
            <span>Send me booking updates on WhatsApp</span>
          </label>

          {profileError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {profileError}
            </p>
          )}

          {profileSaved && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]"
            >
              <Check className="h-4 w-4" />
              <span>Profile updated</span>
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-65 md:w-auto md:min-w-[180px]"
            >
              {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>

      {/* Saved Vehicles */}
      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-[var(--color-text)]">
            Saved vehicles
          </h2>
          <button
            type="button"
            onClick={onAddCar}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-surface)] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add car</span>
          </button>
        </div>

        {carError && (
          <p
            role="alert"
            className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {carError}
          </p>
        )}

        <div className="mt-2 divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-xs">
          {user.cars.length > 0 ? (
            user.cars.map((car: Car) => (
              <div
                key={car.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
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
                  disabled={removingCarId === car.id}
                  onClick={() => handleDeleteCar(car.id)}
                  aria-label={`Remove ${car.brand} ${car.model}`}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="p-4 text-sm text-[var(--color-text-secondary)]">
              No vehicles saved yet. Tap &ldquo;Add car&rdquo; to register your vehicle.
            </p>
          )}
        </div>
      </section>

      {/* Service Centre Info */}
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
        <p className="text-xs font-medium text-[var(--color-text-secondary)]">Service centre</p>
        <h2 className="mt-0.5 font-heading text-lg font-bold text-[var(--color-text)]">
          {SITE_DATA.atelierName}
        </h2>
        <div className="mt-3 space-y-2.5 text-sm text-[var(--color-text)]">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
            <span>{SITE_DATA.address}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
            <span>{SITE_DATA.hoursLabel}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
            <span className="tabular-nums">{SITE_DATA.conciergePhone}</span>
          </div>
        </div>
      </section>

      {/* Log Out */}
      <button
        type="button"
        disabled={loggingOut}
        onClick={handleLogoutClick}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-6 text-sm font-semibold text-[var(--color-accent)] shadow-xs transition-colors hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-65 md:w-auto md:min-w-[220px]"
      >
        <LogOut className="h-4 w-4" />
        <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
      </button>
    </div>
  );
}
