import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  findBrandSuggestions,
  findModelSuggestions,
  normalizeCarToken,
  resolveBrand,
  resolveModel,
  UNKNOWN_BRAND_ERROR,
  UNKNOWN_MODEL_ERROR,
  validateAndFormatRegistration,
} from '../carData';

export interface CarFormValue {
  brand: string;
  model: string;
  registrationNumber: string;
  needsVerification: boolean;
}

export function validateCarFormInput(value: CarFormValue): {
  valid: boolean;
  error?: string;
  cleaned?: CarFormValue;
} {
  const matchedBrand = resolveBrand(value.brand);
  if (!matchedBrand) {
    return { valid: false, error: UNKNOWN_BRAND_ERROR };
  }

  if (value.needsVerification) {
    if (value.model.trim().length < 1) {
      return { valid: false, error: 'Please enter your car model.' };
    }
  } else {
    const matchedModel = resolveModel(matchedBrand, value.model);
    if (!matchedModel) {
      return { valid: false, error: UNKNOWN_MODEL_ERROR };
    }
  }

  const regResult = validateAndFormatRegistration(value.registrationNumber);
  if (!regResult.valid) {
    return { valid: false, error: regResult.error };
  }

  const finalModel = value.needsVerification
    ? value.model.trim()
    : resolveModel(matchedBrand, value.model)!;

  return {
    valid: true,
    cleaned: {
      brand: matchedBrand.brand,
      model: finalModel,
      registrationNumber: regResult.formatted,
      needsVerification: value.needsVerification,
    },
  };
}

interface CarFormFieldsProps {
  value: CarFormValue;
  onChange: (next: CarFormValue) => void;
  idPrefix: string;
}

export function CarFormFields({ value, onChange, idPrefix }: CarFormFieldsProps) {
  const [brandOpen, setBrandOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [brandTouched, setBrandTouched] = useState(false);
  const [modelTouched, setModelTouched] = useState(false);
  const [brandActiveIdx, setBrandActiveIdx] = useState(-1);
  const [modelActiveIdx, setModelActiveIdx] = useState(-1);

  const brandContainerRef = useRef<HTMLDivElement | null>(null);
  const modelContainerRef = useRef<HTMLDivElement | null>(null);
  const brandOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const modelOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const matchedBrand = useMemo(() => resolveBrand(value.brand), [value.brand]);
  const brandSuggestions = useMemo(
    () => findBrandSuggestions(value.brand),
    [value.brand]
  );

  const modelSuggestions = useMemo(
    () => findModelSuggestions(matchedBrand, value.model),
    [matchedBrand, value.model]
  );

  const matchedModel = useMemo(
    () => resolveModel(matchedBrand, value.model),
    [matchedBrand, value.model]
  );

  useEffect(() => {
    if (brandActiveIdx >= 0 && brandOptionRefs.current[brandActiveIdx]) {
      brandOptionRefs.current[brandActiveIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [brandActiveIdx]);

  useEffect(() => {
    if (modelActiveIdx >= 0 && modelOptionRefs.current[modelActiveIdx]) {
      modelOptionRefs.current[modelActiveIdx]?.scrollIntoView({ block: 'nearest' });
    }
  }, [modelActiveIdx]);

  const showBrandMismatch =
    brandTouched && !brandOpen && value.brand.trim().length > 0 && !matchedBrand;
  const showModelMismatch =
    modelTouched &&
    !modelOpen &&
    Boolean(matchedBrand) &&
    !value.needsVerification &&
    value.model.trim().length > 0 &&
    !matchedModel;

  const handleBrandInput = (nextBrand: string) => {
    const nextResolved = resolveBrand(nextBrand);
    const prevBrandName = matchedBrand?.brand ?? '';
    const nextBrandName = nextResolved?.brand ?? '';

    const brandChanged =
      normalizeCarToken(value.brand) !== normalizeCarToken(nextBrand) &&
      prevBrandName !== nextBrandName;

    onChange({
      ...value,
      brand: nextBrand,
      model: brandChanged ? '' : value.model,
      needsVerification: brandChanged ? false : value.needsVerification,
    });
    setBrandOpen(true);
    setBrandActiveIdx(0);
    setModelTouched(false);
  };

  const handlePickBrand = (canonicalBrand: string) => {
    const changed = matchedBrand?.brand !== canonicalBrand;
    onChange({
      ...value,
      brand: canonicalBrand,
      model: changed ? '' : value.model,
      needsVerification: changed ? false : value.needsVerification,
    });
    setBrandOpen(false);
    setBrandActiveIdx(-1);
    setBrandTouched(true);
    setModelTouched(false);
  };

  const handlePickModel = (canonicalModel: string) => {
    onChange({
      ...value,
      model: canonicalModel,
      needsVerification: false,
    });
    setModelOpen(false);
    setModelActiveIdx(-1);
    setModelTouched(true);
  };

  const handleBrandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setBrandOpen(false);
      setBrandActiveIdx(-1);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!brandOpen) {
        setBrandOpen(true);
        setBrandActiveIdx(0);
      } else if (brandSuggestions.length > 0) {
        setBrandActiveIdx((idx) => (idx + 1) % brandSuggestions.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!brandOpen) {
        setBrandOpen(true);
        setBrandActiveIdx(Math.max(0, brandSuggestions.length - 1));
      } else if (brandSuggestions.length > 0) {
        setBrandActiveIdx(
          (idx) => (idx - 1 + brandSuggestions.length) % brandSuggestions.length
        );
      }
      return;
    }

    if (e.key === 'Enter' && brandOpen && brandSuggestions.length > 0) {
      e.preventDefault();
      const target =
        brandActiveIdx >= 0 && brandActiveIdx < brandSuggestions.length
          ? brandSuggestions[brandActiveIdx]
          : brandSuggestions[0];
      handlePickBrand(target.brand);
    }
  };

  const handleModelKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (value.needsVerification) return;

    if (e.key === 'Escape') {
      setModelOpen(false);
      setModelActiveIdx(-1);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!modelOpen) {
        setModelOpen(true);
        setModelActiveIdx(0);
      } else if (modelSuggestions.length > 0) {
        setModelActiveIdx((idx) => (idx + 1) % modelSuggestions.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!modelOpen) {
        setModelOpen(true);
        setModelActiveIdx(Math.max(0, modelSuggestions.length - 1));
      } else if (modelSuggestions.length > 0) {
        setModelActiveIdx(
          (idx) => (idx - 1 + modelSuggestions.length) % modelSuggestions.length
        );
      }
      return;
    }

    if (e.key === 'Enter' && modelOpen && modelSuggestions.length > 0) {
      e.preventDefault();
      const target =
        modelActiveIdx >= 0 && modelActiveIdx < modelSuggestions.length
          ? modelSuggestions[modelActiveIdx]
          : modelSuggestions[0];
      handlePickModel(target);
    }
  };

  const scrollIntoViewSafely = (el: HTMLElement | null) => {
    window.setTimeout(() => {
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 120);
  };

  return (
    <div className="w-full max-w-[480px] space-y-3.5">
      {/* Brand Field */}
      <div ref={brandContainerRef} className="relative">
        <label
          htmlFor={`${idPrefix}-brand`}
          className="block text-xs font-medium text-[var(--color-text)]"
        >
          Brand
        </label>
        <div className="relative mt-1.5">
          <input
            id={`${idPrefix}-brand`}
            type="text"
            role="combobox"
            aria-expanded={brandOpen}
            aria-autocomplete="list"
            autoComplete="off"
            value={value.brand}
            onFocus={() => {
              setBrandOpen(true);
              setBrandActiveIdx(0);
              scrollIntoViewSafely(brandContainerRef.current);
            }}
            onBlur={() => {
              window.setTimeout(() => {
                setBrandOpen(false);
                setBrandTouched(true);
              }, 160);
            }}
            onKeyDown={handleBrandKeyDown}
            onChange={(e) => handleBrandInput(e.target.value)}
            placeholder="Search brand (e.g. Hyundai, Maruti)"
            className="min-h-[48px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] pl-3.5 pr-10 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/65 focus:border-[var(--color-accent)] focus:outline-none"
          />
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
          />
        </div>

        {brandOpen && (
          <div
            role="listbox"
            aria-label="Brand suggestions"
            className="mt-1.5 max-h-40 overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-sm lg:max-h-52"
          >
            {brandSuggestions.length > 0 ? (
              brandSuggestions.map((entry, idx) => {
                const isSelected = matchedBrand?.brand === entry.brand;
                const isHighlighted = idx === brandActiveIdx;
                return (
                  <button
                    key={entry.brand}
                    ref={(el) => {
                      brandOptionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setBrandActiveIdx(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePickBrand(entry.brand);
                    }}
                    className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-sm transition-colors ${
                      isHighlighted || isSelected
                        ? 'bg-[var(--color-surface)] font-semibold text-[var(--color-accent)]'
                        : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]'
                    }`}
                  >
                    <span>{entry.brand}</span>
                    {isSelected && <Check className="h-4 w-4 text-[var(--color-accent)]" />}
                  </button>
                );
              })
            ) : (
              <p className="px-3.5 py-3 text-xs text-rose-700">{UNKNOWN_BRAND_ERROR}</p>
            )}
          </div>
        )}

        {showBrandMismatch && (
          <p className="mt-1.5 text-xs font-medium text-rose-700">{UNKNOWN_BRAND_ERROR}</p>
        )}
      </div>

      {/* Model Field */}
      <div ref={modelContainerRef} className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`${idPrefix}-model`}
            className="block text-xs font-medium text-[var(--color-text)]"
          >
            Model
          </label>
          {matchedBrand && (
            <button
              type="button"
              onClick={() => {
                const nextUnlisted = !value.needsVerification;
                onChange({
                  ...value,
                  model: '',
                  needsVerification: nextUnlisted,
                });
                setModelOpen(false);
                setModelActiveIdx(-1);
                setModelTouched(false);
              }}
              className="min-h-[32px] cursor-pointer text-xs font-semibold text-[var(--color-accent)] hover:underline"
            >
              {value.needsVerification ? 'Choose from listed models' : "My model isn't listed"}
            </button>
          )}
        </div>

        <div className="relative mt-1">
          <input
            id={`${idPrefix}-model`}
            type="text"
            role="combobox"
            aria-expanded={modelOpen}
            aria-autocomplete="list"
            autoComplete="off"
            disabled={!matchedBrand}
            value={value.model}
            onFocus={() => {
              if (matchedBrand && !value.needsVerification) {
                setModelOpen(true);
                setModelActiveIdx(0);
                scrollIntoViewSafely(modelContainerRef.current);
              }
            }}
            onBlur={() => {
              window.setTimeout(() => {
                setModelOpen(false);
                setModelTouched(true);
              }, 160);
            }}
            onKeyDown={handleModelKeyDown}
            onChange={(e) => {
              onChange({ ...value, model: e.target.value });
              if (!value.needsVerification) {
                setModelOpen(true);
                setModelActiveIdx(0);
              }
            }}
            placeholder={
              !matchedBrand
                ? 'Choose a valid brand first'
                : value.needsVerification
                  ? 'Type your model name'
                  : `Search ${matchedBrand.brand} models`
            }
            className={`min-h-[48px] w-full rounded-xl border px-3.5 text-base focus:outline-none ${
              !matchedBrand
                ? 'cursor-not-allowed border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                : 'border-[var(--color-border)] bg-[var(--color-bg)] pr-10 text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/65 focus:border-[var(--color-accent)]'
            }`}
          />
          {matchedBrand && !value.needsVerification && (
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
            />
          )}
        </div>

        {matchedBrand && value.needsVerification && (
          <p className="mt-1.5 text-xs font-medium text-[var(--color-accent)]">
            Garage will verify this model during check-in.
          </p>
        )}

        {matchedBrand && !value.needsVerification && modelOpen && (
          <div
            role="listbox"
            aria-label="Model suggestions"
            className="mt-1.5 max-h-40 overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-sm lg:max-h-52"
          >
            {modelSuggestions.length > 0 ? (
              modelSuggestions.map((modelName, idx) => {
                const isSelected =
                  normalizeCarToken(value.model) === normalizeCarToken(modelName);
                const isHighlighted = idx === modelActiveIdx;
                return (
                  <button
                    key={modelName}
                    ref={(el) => {
                      modelOptionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setModelActiveIdx(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePickModel(modelName);
                    }}
                    className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between px-3.5 py-2 text-left text-sm transition-colors ${
                      isHighlighted || isSelected
                        ? 'bg-[var(--color-surface)] font-semibold text-[var(--color-accent)]'
                        : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]'
                    }`}
                  >
                    <span>{modelName}</span>
                    {isSelected && <Check className="h-4 w-4 text-[var(--color-accent)]" />}
                  </button>
                );
              })
            ) : (
              <p className="px-3.5 py-3 text-xs text-rose-700">{UNKNOWN_MODEL_ERROR}</p>
            )}
          </div>
        )}

        {showModelMismatch && (
          <p className="mt-1.5 text-xs font-medium text-rose-700">{UNKNOWN_MODEL_ERROR}</p>
        )}
      </div>

      {/* Registration Number */}
      <div>
        <label
          htmlFor={`${idPrefix}-reg`}
          className="block text-xs font-medium text-[var(--color-text)]"
        >
          Registration number
        </label>
        <input
          id={`${idPrefix}-reg`}
          type="text"
          value={value.registrationNumber}
          onChange={(e) =>
            onChange({
              ...value,
              registrationNumber: e.target.value.toUpperCase(),
            })
          }
          placeholder="e.g. MH 10 AB 1234 or 22 BH 1234 AA"
          className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-base uppercase tracking-wider text-[var(--color-text)] placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--color-text-secondary)]/65 focus:border-[var(--color-accent)] focus:outline-none"
        />
      </div>
    </div>
  );
}
