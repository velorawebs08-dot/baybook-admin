import { Check } from 'lucide-react';
import { SITE_DATA } from '../siteData';
import { BookingStatusStage } from '../types';

interface StatusTrackerProps {
  currentStage: BookingStatusStage;
}

export function StatusTracker({ currentStage }: StatusTrackerProps) {
  const stages = SITE_DATA.bookingStages;
  const activeIdx = Math.max(0, stages.indexOf(currentStage));

  return (
    <div aria-label="Service status tracker" className="w-full">
      <div className="relative flex items-start justify-between">
        {/* Track background */}
        <div
          aria-hidden="true"
          className="absolute left-3 right-3 top-3 h-[2px] bg-[var(--color-border)]"
        />
        {/* Active progress */}
        <div
          aria-hidden="true"
          className="absolute left-3 top-3 h-[2px] bg-[var(--color-accent)] transition-all duration-300"
          style={{
            width:
              stages.length > 1
                ? `calc(${(activeIdx / (stages.length - 1)) * 100}% - 12px)`
                : '0%',
          }}
        />

        {stages.map((stage, idx) => {
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx;

          return (
            <div
              key={stage}
              className="relative z-10 flex flex-1 flex-col items-center text-center"
            >
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors ${
                  isCompleted
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                    : isCurrent
                      ? 'border-[var(--color-accent)] bg-[var(--color-bg)] text-[var(--color-accent)]'
                      : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-secondary)]'
                }`}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </div>
              <span
                className={`mt-1.5 text-[11px] font-medium leading-tight ${
                  isCurrent || isCompleted
                    ? 'text-[var(--color-text)]'
                    : 'text-[var(--color-text-secondary)]'
                }`}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
