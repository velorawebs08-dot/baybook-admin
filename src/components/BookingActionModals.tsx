import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import { CANCELLATION_REASONS } from '../services/baybookService';
import { areImagesReady, preloadImages } from '../services/imageLoader';
import { SITE_DATA } from '../siteData';
import { BookingRecord, CancellationReasonCode } from '../types';
import { IllustrationImage } from './IllustrationImage';

interface CancelBookingModalProps {
  booking: BookingRecord;
  onClose: () => void;
  onConfirmCancel: (reason: CancellationReasonCode, note?: string) => Promise<void>;
}

export function CancelBookingModal({
  booking,
  onClose,
  onConfirmCancel,
}: CancelBookingModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [reason, setReason] = useState<CancellationReasonCode | ''>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSubmitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reason) {
      setError('Please select why you are cancelling.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmCancel(reason, note.trim() || undefined);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to cancel this booking right now.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-booking-title"
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#141A3C]/40 backdrop-blur-[2px] md:items-center md:p-6"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[480px] rounded-t-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 pb-safe text-[var(--color-text)] shadow-lg md:rounded-2xl md:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close cancel confirmation"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2
          id="cancel-booking-title"
          className="mt-3 font-heading text-xl font-bold text-[var(--color-text)]"
        >
          Are you sure?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          Cancelling {booking.referenceCode} will immediately release {booking.bayCode} on{' '}
          {booking.dateDisplay} at {booking.timeDisplay} for other drivers.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-xs font-semibold text-[var(--color-text)]">
              Why are you cancelling?
            </legend>
            <div className="mt-2 space-y-1.5">
              {CANCELLATION_REASONS.map((opt) => {
                const selected = reason === opt.code;
                return (
                  <label
                    key={opt.code}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 text-sm transition-colors ${
                      selected
                        ? 'border-[var(--color-accent)] bg-[var(--color-surface)] font-semibold text-[var(--color-text)]'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:bg-[var(--color-surface)]/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancel-reason"
                      value={opt.code}
                      checked={selected}
                      onChange={() => {
                        setReason(opt.code);
                        setError(null);
                      }}
                      className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {reason === 'other' && (
            <div>
              <label
                htmlFor="cancel-note"
                className="block text-xs font-medium text-[var(--color-text)]"
              >
                Note (optional)
              </label>
              <textarea
                id="cancel-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Share any details (optional)..."
                className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/60 focus:border-[var(--color-accent)] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[48px] w-full cursor-pointer rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? 'Cancelling booking...' : 'Yes, cancel booking'}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
            >
              Keep booking
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

interface NeedHelpModalProps {
  booking: BookingRecord;
  onClose: () => void;
  onSubmitHelp: (message: string) => Promise<void>;
}

export function NeedHelpModal({
  booking,
  onClose,
  onSubmitHelp,
}: NeedHelpModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageReady, setImageReady] = useState(() =>
    areImagesReady([SITE_DATA.images.help])
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSubmitting]);

  useEffect(() => {
    if (imageReady) return;
    let cancelled = false;
    void preloadImages([SITE_DATA.images.help], 8000).then(() => {
      if (!cancelled) setImageReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [imageReady]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (message.trim().length < 4) {
      setError('Please write a short note so our team can assist you.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitHelp(message.trim());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send your help request right now.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="need-help-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#141A3C]/40 p-3 pt-6 backdrop-blur-[2px] md:items-center md:p-6"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[480px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 pb-safe text-[var(--color-text)] shadow-lg md:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
            {booking.referenceCode} · {booking.carLabel}
          </span>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close help dialog"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!imageReady ? (
          <div className="flex h-36 flex-col items-center justify-center gap-2">
            <svg
              className="h-8 w-8 animate-spin text-[var(--color-accent)]"
              viewBox="0 0 44 44"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="22"
                cy="22"
                r="18"
                stroke="var(--color-border)"
                strokeWidth="3.5"
              />
              <path
                d="M22 4a18 18 0 0 1 18 18"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
            <p className="text-xs text-[var(--color-text-secondary)]">Getting things ready...</p>
          </div>
        ) : (
          <>
            <IllustrationImage
              src={SITE_DATA.images.help}
              alt="Support team ready to help"
              imgClassName="max-h-[20dvh] md:max-h-[220px]"
            />

            <h2
              id="need-help-title"
              className="mt-2 font-heading text-xl font-bold text-[var(--color-text)]"
            >
              We&apos;re here to help.
            </h2>

            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              <div>
                <label htmlFor="help-message" className="block text-xs font-medium text-[var(--color-text)]">
                  Message
                </label>
                <textarea
                  id="help-message"
                  rows={3}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. Running 10 minutes late, or request pickup..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/60 focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </p>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {isSubmitting ? 'Sending request...' : 'Send request'}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
                >
                  Close
                </button>
              </div>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
