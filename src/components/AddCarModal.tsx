import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { CarFormFields, CarFormValue, validateCarFormInput } from './CarFormFields';

interface AddCarModalProps {
  onClose: () => void;
  onSave: (car: {
    brand: string;
    model: string;
    registrationNumber: string;
    needsVerification: boolean;
  }) => Promise<void>;
}

export function AddCarModal({ onClose, onSave }: AddCarModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [formValue, setFormValue] = useState<CarFormValue>({
    brand: '',
    model: '',
    registrationNumber: '',
    needsVerification: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isSaving]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validateCarFormInput(formValue);
    if (!validation.valid || !validation.cleaned) {
      setError(validation.error ?? 'Please check your vehicle details.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(validation.cleaned);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save this vehicle right now.'
      );
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-car-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#141A3C]/40 p-3 pt-6 backdrop-blur-[2px] md:items-center md:p-6"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[480px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 pb-safe text-[var(--color-text)] shadow-lg md:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="add-car-title" className="font-heading text-xl font-bold text-[var(--color-text)]">
            Add a vehicle
          </h2>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close add car dialog"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Search your brand and model for faster bookings.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <CarFormFields
            idPrefix="modal-car"
            value={formValue}
            onChange={(next) => {
              setFormValue(next);
              setError(null);
            }}
          />

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSaving ? 'Saving vehicle...' : 'Save vehicle'}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
            >
              Cancel
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
