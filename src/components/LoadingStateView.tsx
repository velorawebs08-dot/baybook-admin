interface LoadingStateViewProps {
  subtext?: string;
}

/**
 * Pure CSS/SVG blue loader on white background (no remote images).
 */
export function LoadingStateView({
  subtext = 'Preparing your screen...',
}: LoadingStateViewProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[100dvh] flex-col items-center justify-center bg-[var(--color-bg)] px-4 py-8 text-center"
    >
      <div className="flex flex-col items-center gap-4">
        <svg
          className="h-11 w-11 animate-spin text-[var(--color-accent)]"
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

        <div>
          <p className="font-heading text-lg font-semibold text-[var(--color-text)]">
            Getting things ready...
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{subtext}</p>
        </div>
      </div>
    </div>
  );
}
