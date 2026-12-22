"use client";

import { useState } from "react";

/**
 * Accessible −/+ passenger counter with a typable field.
 *
 * `type="number"` with a clamped controlled value cannot be edited on mobile:
 * clearing the box produces "" → 0 → clamped straight back to the minimum, so the
 * existing digit can never be replaced, only appended to. The field therefore keeps
 * its own draft string while focused and only clamps on blur, and the buttons give
 * a reliable touch target that never needs the keyboard at all.
 */
export function QuantityStepper({
  name,
  value,
  onChange,
  min = 1,
  max = 50,
  id,
  ariaLabel,
  describedBy,
  invalid,
  unitLabel = "passenger",
}: {
  name: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  id?: string;
  ariaLabel?: string;
  describedBy?: string;
  invalid?: boolean;
  unitLabel?: string;
}) {
  // While the box is being typed in, `draft` holds the raw text; null means
  // "show the real value", so changes from elsewhere appear without an effect.
  const [draft, setDraft] = useState<string | null>(null);

  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  const commit = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    const next = Number.isFinite(parsed) ? clamp(parsed) : min;
    setDraft(null);
    if (next !== value) onChange(next);
  };

  const step = (delta: number) => {
    const next = clamp(value + delta);
    setDraft(null);
    if (next !== value) onChange(next);
  };

  const buttonCls =
    "grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-greyblue/40 bg-white text-xl font-semibold leading-none text-navy transition-colors hover:border-accent hover:bg-tint-soft focus:outline-none focus:ring-2 focus:ring-accent/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100";

  return (
    <div className="mt-1 flex items-center gap-2">
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={value <= min}
        aria-label={`Remove one ${unitLabel}`}
        className={buttonCls}
      >
        −
      </button>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={draft ?? String(value)}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          const raw = event.target.value.replace(/[^0-9]/g, "").slice(0, 3);
          setDraft(raw);
          const parsed = Number.parseInt(raw, 10);
          // Report usable in-range values as they are typed; "" and out-of-range
          // drafts wait for blur so the box stays editable.
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max && parsed !== value) onChange(parsed);
        }}
        onBlur={(event) => commit(event.target.value)}
        onFocus={(event) => event.target.select()}
        className="h-11 w-16 rounded-lg border border-greyblue/40 bg-white text-center text-base font-semibold text-navy transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
      <button
        type="button"
        onClick={() => step(1)}
        disabled={value >= max}
        aria-label={`Add one ${unitLabel}`}
        className={buttonCls}
      >
        +
      </button>
    </div>
  );
}
