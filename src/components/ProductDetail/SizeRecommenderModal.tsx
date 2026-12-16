import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ShopifyProduct } from "../../types";
import { resolveProductVariant } from "../../utils/variant";
import {
  SIZE_GUIDE_CHARTS,
  getBodyGuideRange,
  recommendSizeFromGuide,
  resolveChartKeyForProduct,
  type FitPreference,
  type MeasurementUnit,
  type ShirtMeasurements,
  type SizeRecommendationResult,
  type TrouserMeasurements,
} from "../../utils/sizeGuide";

interface SizeRecommenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: ShopifyProduct;
  selectedColor?: string;
  onSelectSize?: (size: string) => void;
}

const FIT_OPTIONS: Array<{
  value: FitPreference;
  title: string;
  description: string;
}> = [
  {
    value: "tailored",
    title: "Tailored Fit",
    description: "Closer through the shoulders and torso with a crisp line.",
  },
  {
    value: "regular",
    title: "Regular Fit",
    description: "Balanced atelier proportion matching the Size Guide directly.",
  },
  {
    value: "relaxed",
    title: "Relaxed Fit",
    description: "Additional room and effortless drape; sizes up when borderline.",
  },
];

const STEP_TITLES: Record<1 | 2 | 3 | 4, string> = {
  1: "Step 1 of 3 — Measurements",
  2: "Step 2 of 3 — Height & Length",
  3: "Step 3 of 3 — Preferred Fit",
  4: "Your Recommended Size",
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const parseOptionalNumber = (value: string): number | undefined => {
  const num = parseFloat(value.trim());
  return Number.isFinite(num) && num > 0 ? num : undefined;
};

/** Converts an entered numeric string cleanly between inches and centimeters. */
function convertMeasurementValue(
  raw: string,
  from: MeasurementUnit,
  to: MeasurementUnit,
): string {
  if (from === to) return raw;
  const parsed = parseOptionalNumber(raw);
  if (parsed === undefined) return raw;
  const converted = from === "in" ? parsed * 2.54 : parsed / 2.54;
  return (Math.round(converted * 10) / 10).toString();
}

/** Hard validation for physically implausible numbers only. */
function validateHardRange(
  raw: string,
  label: string,
  unit: MeasurementUnit,
  minIn: number,
  maxIn: number,
): string | null {
  if (!raw.trim()) return null;
  const num = parseFloat(raw.trim());
  if (!Number.isFinite(num) || num <= 0) {
    return `${label} must be positive.`;
  }
  const min = unit === "cm" ? Math.round(minIn * 2.54) : minIn;
  const max = unit === "cm" ? Math.round(maxIn * 2.54) : maxIn;
  const suffix = unit === "cm" ? " cm" : '"';
  if (num < min || num > max) {
    return `Enter ${min}${suffix}–${max}${suffix}.`;
  }
  return null;
}

/** Non-blocking guide warning when a plausible measurement sits outside S–XL chart bounds. */
function getGuideRangeNotice(
  raw: string,
  unit: MeasurementUnit,
  guideMin: number,
  guideMax: number,
  minSizeLabel: string,
  maxSizeLabel: string,
): string | null {
  const num = parseOptionalNumber(raw);
  if (num === undefined) return null;
  const suffix = unit === "cm" ? " cm" : '"';
  if (num < guideMin) {
    return `Below ${guideMin}${suffix} guide min — closest match is ${minSizeLabel}.`;
  }
  if (num > guideMax) {
    return `Above ${guideMax}${suffix} guide max — closest match is ${maxSizeLabel}.`;
  }
  return null;
}

interface MeasurementFieldProps {
  id: string;
  label: string;
  unit: MeasurementUnit;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  rangeText: string;
  optional?: boolean;
  error?: string | null;
  notice?: string | null;
}

const MeasurementField = ({
  id,
  label,
  unit,
  value,
  onChange,
  placeholder,
  rangeText,
  optional = false,
  error,
  notice,
}: MeasurementFieldProps) => (
  <div>
    <div className="flex items-baseline justify-between gap-2 mb-1.5">
      <label
        htmlFor={id}
        className="font-sans text-[11px] uppercase tracking-[0.11em] text-charcoal whitespace-nowrap"
      >
        {label}
        {optional && (
          <span className="ml-1 normal-case tracking-normal text-stone/70">
            (opt.)
          </span>
        )}
      </label>
      <span className="font-sans text-[10px] text-stone/80 uppercase tracking-wider shrink-0">
        {unit}
      </span>
    </div>
    <input
      id={id}
      type="number"
      inputMode="decimal"
      step="any"
      min="0"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-invalid={Boolean(error)}
      className={`no-spinner w-full border bg-white px-3 py-2 font-sans text-[14px] text-charcoal placeholder:text-warm-gray focus:outline-none transition-colors ${
        error
          ? "border-[#8B2635] focus:border-[#8B2635]"
          : notice
            ? "border-earth/60 focus:border-charcoal"
            : "border-stone/25 focus:border-charcoal"
      }`}
    />
    {error ? (
      <p className="mt-1 font-sans text-[11px] text-[#8B2635] leading-snug">
        {error}
      </p>
    ) : notice ? (
      <p className="mt-1 font-sans text-[11px] text-earth leading-snug">
        {notice}
      </p>
    ) : (
      <p className="mt-1 font-sans text-[11px] text-stone/75 leading-snug">
        Guide: {rangeText}
      </p>
    )}
  </div>
);

const HowToMeasureGuide = ({ isTrouser }: { isTrouser: boolean }) => (
  <div className="border border-stone/20 bg-cream/60 p-3 flex flex-col sm:flex-row items-center gap-3.5">
    <svg
      viewBox="0 0 120 120"
      className="w-16 h-16 shrink-0"
      aria-hidden="true"
    >
      <rect width="120" height="120" fill="#FAFAFA" stroke="#e8e0d8" />
      {isTrouser ? (
        <>
          <path
            d="M 38 18 L 82 18 L 86 105 L 65 105 L 60 52 L 55 105 L 34 105 Z"
            fill="#f5f0eb"
            stroke="#5c5347"
            strokeWidth="1.2"
          />
          <line
            x1="38"
            y1="21"
            x2="82"
            y2="21"
            stroke="#261317"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <line
            x1="36"
            y1="40"
            x2="84"
            y2="40"
            stroke="#6b5f55"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <text x="60" y="14" textAnchor="middle" fontSize="8" fill="#261317">
            A
          </text>
          <text x="93" y="42" textAnchor="middle" fontSize="8" fill="#6b5f55">
            B
          </text>
        </>
      ) : (
        <>
          <path
            d="M 45 18 L 60 24 L 75 18 L 95 28 L 88 46 L 80 43 L 80 102 L 40 102 L 40 43 L 32 46 L 25 28 Z"
            fill="#f5f0eb"
            stroke="#5c5347"
            strokeWidth="1.2"
          />
          <line
            x1="28"
            y1="26"
            x2="92"
            y2="26"
            stroke="#261317"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <line
            x1="40"
            y1="48"
            x2="80"
            y2="48"
            stroke="#6b5f55"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <text x="60" y="14" textAnchor="middle" fontSize="8" fill="#261317">
            A
          </text>
          <text x="89" y="51" textAnchor="middle" fontSize="8" fill="#6b5f55">
            B
          </text>
        </>
      )}
    </svg>
    <div className="space-y-1 font-sans text-[11.5px] leading-relaxed text-espresso">
      {isTrouser ? (
        <>
          <p>
            <strong className="font-medium text-charcoal">A — Waist:</strong>{" "}
            Measure comfortably around your natural waistline.
          </p>
          <p>
            <strong className="font-medium text-charcoal">B — Hip:</strong>{" "}
            Measure horizontally around the fullest part of your seat.
          </p>
        </>
      ) : (
        <>
          <p>
            <strong className="font-medium text-charcoal">A — Shoulder:</strong>{" "}
            Measure across the upper back from shoulder bone to shoulder bone.
          </p>
          <p>
            <strong className="font-medium text-charcoal">B — Chest:</strong>{" "}
            Measure horizontally around the fullest part of your chest under the
            arms.
          </p>
        </>
      )}
    </div>
  </div>
);

const SizeRecommenderModal = ({
  isOpen,
  onClose,
  product,
  selectedColor = "",
  onSelectSize,
}: SizeRecommenderModalProps) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [unit, setUnit] = useState<MeasurementUnit>("in");
  const [heightMode, setHeightMode] = useState<"cm" | "ft">("cm");
  const [showHowToMeasure, setShowHowToMeasure] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  // Step 1 inputs
  const [shoulder, setShoulder] = useState("");
  const [chest, setChest] = useState("");
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");

  // Step 2 inputs
  const [heightCmInput, setHeightCmInput] = useState("");
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const [sleeveLength, setSleeveLength] = useState("");
  const [inseamLength, setInseamLength] = useState("");

  // Step 3 input
  const [fitPreference, setFitPreference] = useState<FitPreference>("regular");
  const [formError, setFormError] = useState("");

  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const calcTimerRef = useRef<number | null>(null);

  // Focus trap, body scroll lock, Escape dismissal, and focus restoration
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into dialog cleanly on open
    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const firstInput = container.querySelector<HTMLElement>(
        "input:not([disabled]), button:not([disabled])",
      );
      (firstInput || container).focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      if (calcTimerRef.current !== null) {
        window.clearTimeout(calcTimerRef.current);
      }
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const chartKey = resolveChartKeyForProduct(product);
  const chart = SIZE_GUIDE_CHARTS[chartKey];
  const isTrouser = chart.garmentCategory === "trouser";
  const unitSuffix = unit === "in" ? '"' : " cm";

  const firstSpec = chart.sizes[0][unit];
  const midSpec = chart.sizes[1][unit]; // M spec used for accurate dynamic placeholders
  const lastSpec = chart.sizes[chart.sizes.length - 1][unit];
  // The chart is garment measurements; shoppers enter body measurements, so
  // hints and placeholders show the body range (garment minus ease).
  const bodyRange = (key: "shoulder" | "chest" | "waist" | "hip") =>
    getBodyGuideRange(chartKey, key, unit);
  const bodyExample = (key: "shoulder" | "chest" | "waist" | "hip", garmentMid: number) => {
    const { min } = bodyRange(key);
    const garmentMin = (firstSpec as unknown as Record<string, number>)[key];
    return Math.round((garmentMid - (garmentMin - min)) * 10) / 10;
  };
  const bodyRangeText = (key: "shoulder" | "chest" | "waist" | "hip") => {
    const { min, max } = bodyRange(key);
    return `${min}${unitSuffix} – ${max}${unitSuffix}`;
  };
  const minLabel = chart.sizes[0].label;
  const maxLabel = chart.sizes[chart.sizes.length - 1].label;

  // Convert entered values cleanly when toggling IN / CM
  const handleUnitChange = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;
    setShoulder((v) => convertMeasurementValue(v, unit, nextUnit));
    setChest((v) => convertMeasurementValue(v, unit, nextUnit));
    setWaist((v) => convertMeasurementValue(v, unit, nextUnit));
    setHip((v) => convertMeasurementValue(v, unit, nextUnit));
    setSleeveLength((v) => convertMeasurementValue(v, unit, nextUnit));
    setInseamLength((v) => convertMeasurementValue(v, unit, nextUnit));
    setUnit(nextUnit);
    setFormError("");
  };

  // Hard bounds block impossible numbers; soft notices inform about outside-chart values
  const shoulderError = validateHardRange(shoulder, "Shoulder", unit, 12, 32);
  const chestError = validateHardRange(chest, "Chest", unit, 24, 66);
  const waistError = validateHardRange(waist, "Waist", unit, 20, 60);
  const hipError = validateHardRange(hip, "Hip", unit, 26, 66);
  const sleeveError = validateHardRange(sleeveLength, "Sleeve", unit, 6, 36);
  const inseamError = validateHardRange(inseamLength, "Inseam", unit, 20, 42);

  const shoulderNotice =
    !shoulderError && !isTrouser
      ? getGuideRangeNotice(
          shoulder,
          unit,
          bodyRange("shoulder").min,
          bodyRange("shoulder").max,
          minLabel,
          maxLabel,
        )
      : null;

  const chestNotice =
    !chestError && !isTrouser
      ? getGuideRangeNotice(
          chest,
          unit,
          bodyRange("chest").min,
          bodyRange("chest").max,
          minLabel,
          maxLabel,
        )
      : null;

  const waistNotice = !waistError
    ? getGuideRangeNotice(
        waist,
        unit,
        bodyRange("waist").min,
        bodyRange("waist").max,
        minLabel,
        maxLabel,
      )
    : null;

  const hipNotice =
    !hipError && isTrouser
      ? getGuideRangeNotice(
          hip,
          unit,
          bodyRange("hip").min,
          bodyRange("hip").max,
          minLabel,
          maxLabel,
        )
      : null;

  const computeHeightCm = (): number | undefined => {
    if (heightMode === "cm") {
      return parseOptionalNumber(heightCmInput);
    }
    const ft = parseFloat(heightFeet);
    const inches = parseFloat(heightInches || "0");
    if (!Number.isFinite(ft) || ft <= 0) return undefined;
    const safeInches = Number.isFinite(inches) && inches >= 0 ? inches : 0;
    return Math.round((ft * 12 + safeInches) * 2.54 * 10) / 10;
  };

  const getHeightError = (): string | null => {
    if (heightMode === "cm") {
      if (!heightCmInput.trim()) return null;
      const val = parseFloat(heightCmInput);
      if (!Number.isFinite(val) || val < 120 || val > 235) {
        return "Enter a height between 120 cm and 235 cm.";
      }
      return null;
    }
    if (!heightFeet.trim() && !heightInches.trim()) return null;
    const ft = parseFloat(heightFeet);
    const inc = parseFloat(heightInches || "0");
    if (!Number.isFinite(ft) || ft < 4 || ft > 7 || inc < 0 || inc >= 12) {
      return "Enter feet (4–7) and inches (0–11).";
    }
    return null;
  };

  const heightError = getHeightError();

  const canContinueStep1 = isTrouser
    ? (Boolean(parseOptionalNumber(waist)) || Boolean(parseOptionalNumber(hip))) &&
      !waistError &&
      !hipError
    : (Boolean(parseOptionalNumber(shoulder)) ||
        Boolean(parseOptionalNumber(chest))) &&
      !shoulderError &&
      !chestError &&
      !waistError;

  const canContinueStep2 =
    Boolean(computeHeightCm()) &&
    !heightError &&
    !sleeveError &&
    !inseamError;

  const handleNextFromStep1 = () => {
    if (!canContinueStep1) {
      setFormError(
        isTrouser
          ? "Please enter a valid waist or hip measurement to continue."
          : "Please enter a valid shoulder width or chest measurement to continue.",
      );
      return;
    }
    setFormError("");
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (!canContinueStep2) {
      setFormError("Please enter a valid height to continue.");
      return;
    }
    setFormError("");
    setStep(3);
  };

  const handleCalculateResult = () => {
    if (isCalculating) return;
    setIsCalculating(true);
    calcTimerRef.current = window.setTimeout(() => {
      calcTimerRef.current = null;
      setIsCalculating(false);
      setStep(4);
    }, 240);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (step === 1) handleNextFromStep1();
    else if (step === 2) handleNextFromStep2();
    else if (step === 3) handleCalculateResult();
  };

  const recommendation: SizeRecommendationResult | null =
    step === 4
      ? recommendSizeFromGuide({
          chartKey,
          unit,
          fitPreference,
          heightCm: computeHeightCm(),
          shoulder: parseOptionalNumber(shoulder),
          chest: parseOptionalNumber(chest),
          waist: parseOptionalNumber(waist),
          hip: parseOptionalNumber(hip),
          sleeveLength: parseOptionalNumber(sleeveLength),
          inseamLength: parseOptionalNumber(inseamLength),
        })
      : null;

  // Variant stock awareness for the current colorway & product
  const matchedVariant =
    recommendation && product
      ? resolveProductVariant(product, recommendation.size, selectedColor)
      : null;
  const isRecommendedInStock = matchedVariant
    ? matchedVariant.availableForSale
    : true;

  const alternateInStock =
    recommendation?.alternateSize && product
      ? Boolean(
          resolveProductVariant(
            product,
            recommendation.alternateSize,
            selectedColor,
          )?.availableForSale,
        )
      : false;

  const otherAvailableColors =
    recommendation && product && !isRecommendedInStock
      ? Array.from(
          new Set(
            product.variants
              .filter(
                (v) =>
                  v.availableForSale &&
                  Boolean(
                    v.selectedOptions?.some(
                      (o) =>
                        o.name.toLowerCase() === "size" &&
                        o.value.toUpperCase() === recommendation.size,
                    ),
                  ),
              )
              .map(
                (v) =>
                  v.selectedOptions?.find(
                    (o) => o.name.toLowerCase() === "color",
                  )?.value,
              )
              .filter((c): c is string => Boolean(c) && c !== selectedColor),
          ),
        )
      : [];

  const anyVariantInStock = product
    ? product.variants.some((v) => v.availableForSale)
    : true;

  const handleApplySize = (sizeToApply: string) => {
    if (onSelectSize) {
      onSelectSize(sizeToApply);
    }
    onClose();
  };

  const formId = "size-recommender-step-form";

  return (
    <div
      className="fixed inset-0 top-[68px] md:top-16 bg-black/45 z-50 flex items-end md:items-center justify-center pt-4 md:py-6 md:px-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-recommender-title"
      aria-describedby="size-recommender-subtitle"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-ivory w-full md:w-[640px] max-w-full md:max-w-[92vw] max-h-full flex flex-col rounded-t-md md:rounded-sm border border-stone/20 shadow-2xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Header */}
        <header className="shrink-0 bg-ivory border-b border-stone/15 px-6 md:px-7 py-3.5 md:py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="size-recommender-title"
              className="font-display text-[24px] md:text-[26px] font-normal leading-tight text-charcoal"
            >
              Find My Size
            </h2>
            <p
              id="size-recommender-subtitle"
              className="font-sans text-[12px] text-stone/85 tracking-wide truncate mt-0.5"
            >
              {product?.title || chart.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 -mr-1 text-charcoal/80 hover:text-charcoal hover:bg-charcoal/5 transition-colors rounded-full shrink-0"
            aria-label="Close size recommender"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        {/* Fixed 3-Segment Progress & Unit Toggle */}
        <div className="shrink-0 bg-ivory/95 border-b border-stone/10 px-6 md:px-7 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              {([1, 2, 3] as const).map((idx) => {
                const isCompleted = step > idx;
                const isActive = step === idx;
                return (
                  <span
                    key={idx}
                    className={`rounded-full transition-colors ${
                      isCompleted
                        ? "w-6 h-1 bg-charcoal"
                        : isActive
                          ? "w-8 h-1.5 bg-charcoal"
                          : "w-5 h-1 bg-stone/20"
                    }`}
                  />
                );
              })}
            </div>
            <span
              className="font-sans text-[11px] uppercase tracking-[0.12em] text-stone leading-snug md:truncate"
              aria-live="polite"
            >
              {STEP_TITLES[step]}
            </span>
          </div>

          <div
            className="flex items-center border border-stone/25 bg-white shrink-0"
            role="group"
            aria-label="Measurement unit"
          >
            <button
              type="button"
              onClick={() => handleUnitChange("in")}
              aria-pressed={unit === "in"}
              className={`px-2.5 py-1 font-sans text-[11px] tracking-[0.12em] transition-colors ${
                unit === "in"
                  ? "bg-charcoal text-white"
                  : "text-stone hover:text-charcoal"
              }`}
            >
              IN
            </button>
            <button
              type="button"
              onClick={() => handleUnitChange("cm")}
              aria-pressed={unit === "cm"}
              className={`px-2.5 py-1 font-sans text-[11px] tracking-[0.12em] transition-colors ${
                unit === "cm"
                  ? "bg-charcoal text-white"
                  : "text-stone hover:text-charcoal"
              }`}
            >
              CM
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain min-h-0 px-6 md:px-7 py-4 md:py-5">
          <form id={formId} onSubmit={handleFormSubmit} noValidate>
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <h3 className="font-display text-[22px] font-normal text-charcoal leading-snug">
                      What are your measurements?
                    </h3>
                    <p className="font-sans text-[12.5px] text-stone mt-0.5">
                      Enter your measurements to discover your ideal CoGenesis
                      fit.{" "}
                      <span className="text-charcoal/80">
                        (Body measurements)
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHowToMeasure((prev) => !prev)}
                    aria-expanded={showHowToMeasure}
                    className="font-sans text-[12px] text-charcoal underline underline-offset-4 hover:text-stone transition-colors self-start sm:self-auto shrink-0"
                  >
                    {showHowToMeasure ? "Hide measuring tips" : "How to measure"}
                  </button>
                </div>

                {showHowToMeasure && (
                  <HowToMeasureGuide isTrouser={isTrouser} />
                )}

                {isTrouser ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MeasurementField
                      id="rec-waist"
                      label="Natural Waist"
                      unit={unit}
                      value={waist}
                      onChange={setWaist}
                      placeholder={`e.g. ${bodyExample("waist", (midSpec as TrouserMeasurements).waist)}`}
                      rangeText={bodyRangeText("waist")}
                      error={waistError}
                      notice={waistNotice}
                    />
                    <MeasurementField
                      id="rec-hip"
                      label="Hip / Seat"
                      unit={unit}
                      value={hip}
                      onChange={setHip}
                      placeholder={`e.g. ${bodyExample("hip", (midSpec as TrouserMeasurements).hip)}`}
                      rangeText={bodyRangeText("hip")}
                      optional
                      error={hipError}
                      notice={hipNotice}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <MeasurementField
                      id="rec-shoulder"
                      label="Shoulder Width"
                      unit={unit}
                      value={shoulder}
                      onChange={setShoulder}
                      placeholder={`e.g. ${bodyExample("shoulder", (midSpec as ShirtMeasurements).shoulder)}`}
                      rangeText={bodyRangeText("shoulder")}
                      error={shoulderError}
                      notice={shoulderNotice}
                    />
                    <MeasurementField
                      id="rec-chest"
                      label="Chest"
                      unit={unit}
                      value={chest}
                      onChange={setChest}
                      placeholder={`e.g. ${bodyExample("chest", (midSpec as ShirtMeasurements).chest)}`}
                      rangeText={bodyRangeText("chest")}
                      error={chestError}
                      notice={chestNotice}
                    />
                    <MeasurementField
                      id="rec-shirt-waist"
                      label="Waist"
                      unit={unit}
                      value={waist}
                      onChange={setWaist}
                      placeholder={`e.g. ${bodyExample("waist", (midSpec as ShirtMeasurements).waist)}`}
                      rangeText={bodyRangeText("waist")}
                      optional
                      error={waistError}
                      notice={waistNotice}
                    />
                  </div>
                )}

                {formError && (
                  <p
                    className="font-sans text-[12px] text-[#8B2635]"
                    aria-live="polite"
                  >
                    {formError}
                  </p>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-[22px] font-normal text-charcoal leading-snug">
                    What is your height &amp; preferred length?
                  </h3>
                  <p className="font-sans text-[12.5px] text-stone mt-0.5">
                    Used to verify{" "}
                    {isTrouser
                      ? "inseam and trouser length"
                      : "front garment length and sleeve proportion"}
                    .
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor={heightMode === "cm" ? `${formId}-height-cm` : `${formId}-height-ft`}
                        className="font-sans text-[11px] uppercase tracking-[0.11em] text-charcoal"
                      >
                        Height
                      </label>
                      <div className="flex items-center gap-2 font-sans text-[11px]">
                        <button
                          type="button"
                          onClick={() => setHeightMode("cm")}
                          className={
                            heightMode === "cm"
                              ? "text-charcoal font-medium underline underline-offset-4"
                              : "text-stone/70 hover:text-charcoal"
                          }
                        >
                          CM
                        </button>
                        <span className="text-stone/30">|</span>
                        <button
                          type="button"
                          onClick={() => setHeightMode("ft")}
                          className={
                            heightMode === "ft"
                              ? "text-charcoal font-medium underline underline-offset-4"
                              : "text-stone/70 hover:text-charcoal"
                          }
                        >
                          FT / IN
                        </button>
                      </div>
                    </div>

                    {heightMode === "cm" ? (
                      <input
                        id={`${formId}-height-cm`}
                        aria-label="Height in centimetres"
                        aria-invalid={Boolean(heightError)}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="120"
                        max="235"
                        value={heightCmInput}
                        onChange={(e) => setHeightCmInput(e.target.value)}
                        placeholder="e.g. 178"
                        className={`no-spinner w-full border bg-white px-3 py-2 font-sans text-[14px] text-charcoal placeholder:text-warm-gray focus:outline-none ${
                          heightError
                            ? "border-[#8B2635]"
                            : "border-stone/25 focus:border-charcoal"
                        }`}
                      />
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          id={`${formId}-height-ft`}
                          aria-label="Height, feet"
                          type="number"
                          inputMode="numeric"
                          min="4"
                          max="7"
                          value={heightFeet}
                          onChange={(e) => setHeightFeet(e.target.value)}
                          placeholder="ft (e.g. 5)"
                          className="no-spinner w-full border border-stone/25 bg-white px-3 py-2 font-sans text-[14px] text-charcoal placeholder:text-warm-gray focus:outline-none focus:border-charcoal"
                        />
                        <input
                          aria-label="Height, inches"
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max="11"
                          value={heightInches}
                          onChange={(e) => setHeightInches(e.target.value)}
                          placeholder="in (e.g. 10)"
                          className="no-spinner w-full border border-stone/25 bg-white px-3 py-2 font-sans text-[14px] text-charcoal placeholder:text-warm-gray focus:outline-none focus:border-charcoal"
                        />
                      </div>
                    )}

                    {heightError ? (
                      <p className="mt-1 font-sans text-[11px] text-[#8B2635]">
                        {heightError}
                      </p>
                    ) : (
                      <p className="mt-1 font-sans text-[11px] text-stone/75">
                        {heightMode === "cm"
                          ? "Accepted: 120 – 235 cm"
                          : "Enter feet (4–7) and inches"}
                      </p>
                    )}
                  </div>

                  {isTrouser ? (
                    <MeasurementField
                      id="rec-inseam"
                      label="Preferred Inseam"
                      unit={unit}
                      value={inseamLength}
                      onChange={setInseamLength}
                      placeholder={`e.g. ${(midSpec as TrouserMeasurements).inseamLength}`}
                      rangeText={`${(firstSpec as TrouserMeasurements).inseamLength}${unitSuffix} – ${(lastSpec as TrouserMeasurements).inseamLength}${unitSuffix}`}
                      optional
                      error={inseamError}
                    />
                  ) : (
                    <MeasurementField
                      id="rec-sleeve"
                      label="Sleeve Length"
                      unit={unit}
                      value={sleeveLength}
                      onChange={setSleeveLength}
                      placeholder={`e.g. ${(midSpec as ShirtMeasurements).sleeveLength}`}
                      rangeText={`${(firstSpec as ShirtMeasurements).sleeveLength}${unitSuffix} – ${(lastSpec as ShirtMeasurements).sleeveLength}${unitSuffix}`}
                      optional
                      error={sleeveError}
                    />
                  )}
                </div>

                {formError && (
                  <p
                    className="font-sans text-[12px] text-[#8B2635]"
                    aria-live="polite"
                  >
                    {formError}
                  </p>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-[22px] font-normal text-charcoal leading-snug">
                    How do you prefer this piece to fit?
                  </h3>
                  <p className="font-sans text-[12.5px] text-stone mt-0.5">
                    Select your preferred silhouette to fine-tune between sizes.
                  </p>
                </div>

                <div
                  className="grid grid-cols-1 gap-2.5"
                  role="radiogroup"
                  aria-label="Preferred fit"
                >
                  {FIT_OPTIONS.map((opt) => {
                    const selected = fitPreference === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setFitPreference(opt.value)}
                        className={`w-full text-left px-4 py-3 border transition-colors flex items-center justify-between gap-4 ${
                          selected
                            ? "border-charcoal bg-white"
                            : "border-stone/20 bg-ivory hover:border-charcoal/50"
                        }`}
                      >
                        <div>
                          <p className="font-display text-[18px] text-charcoal leading-tight">
                            {opt.title}
                          </p>
                          <p className="font-sans text-[12px] text-stone mt-0.5">
                            {opt.description}
                          </p>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            selected ? "border-charcoal" : "border-stone/40"
                          }`}
                        >
                          {selected && (
                            <span className="w-2 h-2 rounded-full bg-charcoal" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && recommendation && (
              <div className="space-y-4" aria-live="polite">
                <div className="border border-stone/20 bg-white p-4 md:p-5 text-center">
                  <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-stone">
                    Recommended Size
                  </p>
                  <p className="font-display text-[36px] leading-none text-charcoal mt-1.5">
                    {recommendation.label}
                  </p>
                  <p className="font-sans text-[12px] text-stone mt-2">
                    Matched from the official{" "}
                    <span className="text-charcoal">
                      {recommendation.chartName}
                    </span>{" "}
                    guide ({fitPreference} fit)
                  </p>

                  {product && (
                    <div className="mt-2.5 space-y-1">
                      <p
                        className={`font-sans text-[12px] ${
                          isRecommendedInStock
                            ? "text-[#2F5233]"
                            : "text-[#8B2635]"
                        }`}
                      >
                        {!anyVariantInStock
                          ? "This garment is currently sold out across all sizes."
                          : isRecommendedInStock
                            ? `Size ${recommendation.size} is in stock${selectedColor ? ` in ${selectedColor}` : ""}.`
                            : `Size ${recommendation.size} is out of stock${selectedColor ? ` in ${selectedColor}` : ""}.`}
                      </p>

                      {!isRecommendedInStock &&
                        otherAvailableColors.length > 0 && (
                          <p className="font-sans text-[11.5px] text-stone">
                            Available in {otherAvailableColors.slice(0, 3).join(", ")}
                            {otherAvailableColors.length > 3 ? " & more" : ""}.
                          </p>
                        )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="font-sans text-[11px] uppercase tracking-[0.14em] text-stone">
                    Why this size fits
                  </p>
                  {recommendation.comparisons.length > 0 && (
                    <ul className="space-y-1 border-l border-stone/25 pl-3.5">
                      {recommendation.comparisons.map((line, i) => (
                        <li
                          key={i}
                          className="font-sans text-[12.5px] text-charcoal/90 leading-relaxed"
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}

                  {recommendation.notes.map((note, i) => (
                    <p
                      key={i}
                      className="font-sans text-[12px] text-stone leading-relaxed pt-0.5"
                    >
                      {note}
                    </p>
                  ))}

                  {recommendation.alternateLabel && (
                    <p className="font-sans text-[12px] text-charcoal/80 pt-0.5">
                      Between sizes?{" "}
                      <span className="font-medium">
                        {recommendation.alternateLabel}
                      </span>{" "}
                      is your closest alternative
                      {!isRecommendedInStock && alternateInStock
                        ? " (currently in stock)"
                        : ""}
                      .
                    </p>
                  )}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Fixed Action Footer */}
        <footer className="shrink-0 border-t border-stone/15 bg-ivory px-6 md:px-7 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] flex items-center gap-3">
          {step === 1 && (
            <button
              type="submit"
              form={formId}
              disabled={!canContinueStep1}
              className="w-full py-3 bg-charcoal text-white border border-charcoal font-sans text-[12px] uppercase tracking-[0.14em] hover:bg-charcoal/90 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Continue
            </button>
          )}

          {step === 2 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setStep(1);
                }}
                className="w-1/3 py-3 border border-stone/30 font-sans text-[12px] uppercase tracking-[0.12em] text-charcoal hover:border-charcoal transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                form={formId}
                disabled={!canContinueStep2}
                className="w-2/3 py-3 bg-charcoal text-white border border-charcoal font-sans text-[12px] uppercase tracking-[0.14em] hover:bg-charcoal/90 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={isCalculating}
                className="w-1/3 py-3 border border-stone/30 font-sans text-[12px] uppercase tracking-[0.12em] text-charcoal hover:border-charcoal transition-colors disabled:opacity-45"
              >
                Back
              </button>
              <button
                type="submit"
                form={formId}
                disabled={isCalculating}
                className="w-2/3 py-3 bg-charcoal text-white border border-charcoal font-sans text-[12px] uppercase tracking-[0.14em] hover:bg-charcoal/90 transition-colors disabled:opacity-70"
              >
                {isCalculating ? "Calculating..." : "Find My Size"}
              </button>
            </>
          )}

          {step === 4 && recommendation && (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-5/12 py-3 border border-stone/30 font-sans text-[12px] uppercase tracking-[0.1em] text-charcoal hover:border-charcoal transition-colors"
              >
                Edit Measurements
              </button>
              {!isRecommendedInStock &&
              alternateInStock &&
              recommendation.alternateSize &&
              onSelectSize ? (
                <button
                  type="button"
                  onClick={() =>
                    handleApplySize(recommendation.alternateSize as string)
                  }
                  className="w-7/12 py-3 bg-charcoal text-white border border-charcoal font-sans text-[12px] uppercase tracking-[0.12em] hover:bg-charcoal/90 transition-colors"
                >
                  Select Size {recommendation.alternateSize} (In Stock)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleApplySize(recommendation.size)}
                  className="w-7/12 py-3 bg-charcoal text-white border border-charcoal font-sans text-[12px] uppercase tracking-[0.12em] hover:bg-charcoal/90 transition-colors"
                >
                  {onSelectSize
                    ? isRecommendedInStock
                      ? `Select Size ${recommendation.size}`
                      : `Select Size ${recommendation.size} (Out of Stock)`
                    : "Done"}
                </button>
              )}
            </>
          )}
        </footer>
      </div>
    </div>
  );
};

export default SizeRecommenderModal;
