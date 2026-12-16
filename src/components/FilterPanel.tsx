import { useEffect, useState } from "react";
import {
  EMPTY_FILTERS,
  type FilterOptions,
  type ProductFilterState,
} from "../utils/productFilters";

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** Values to choose from, built from the products on the page. */
  options: FilterOptions;
  /** Filters currently applied to the page. */
  applied: ProductFilterState;
  onApply: (filters: ProductFilterState) => void;
}

const FilterAccordion = ({
  title,
  children,
  defaultOpen = false,
  count = 0,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  count?: number;
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-stone/10">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-stone/5 transition-colors"
      >
        <span className="text-sm font-medium text-charcoal tracking-wide">
          {title}
          {count > 0 && <span className="ml-2 text-warm-brown/70">({count})</span>}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
        >
          <polyline points="5 6 8 9 11 6" />
        </svg>
      </button>

      {isOpen && <div className="px-6 py-4 bg-stone/2">{children}</div>}
    </div>
  );
};

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const FilterPanel = ({ isOpen, onClose, options, applied, onApply }: FilterPanelProps) => {
  const [draft, setDraft] = useState<ProductFilterState>(applied);
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Each time the panel opens, start from what is applied on the page.
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setDraft(applied);
  }

  // Escape closes the panel without applying the draft.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const [lo, hi] = options.priceBounds;
  const price = draft.price ?? [lo, hi];
  const showPrice = hi > lo;

  const setPrice = (next: [number, number]) => {
    setDraft((d) => ({
      ...d,
      price: next[0] <= lo && next[1] >= hi ? null : next,
    }));
  };

  const apply = (filters: ProductFilterState) => {
    onApply(filters);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Filter Panel */}
      <div
        role="dialog"
        aria-label="Filters"
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 h-full bg-ivory border-l border-stone/10 shadow-xl transition-all duration-300 z-50 flex flex-col ${isOpen ? "w-full md:w-[400px]" : "w-0 invisible"
          } overflow-hidden`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone/10">
          <h2 className="text-lg font-medium text-charcoal">Filters</h2>
          <button
            onClick={onClose}
            aria-label="Close filters"
            className="p-2 hover:bg-stone/5 rounded-full transition-colors"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Filters */}
        <div className="flex-1 overflow-y-auto">
          {options.sizes.length > 0 && (
            <FilterAccordion title="Size" count={draft.sizes.length}>
              <div className="space-y-3">
                {options.sizes.map((size) => (
                  <label key={size} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.sizes.includes(size)}
                      onChange={() => setDraft((d) => ({ ...d, sizes: toggle(d.sizes, size) }))}
                      className="w-4 h-4 rounded border-stone/20 accent-warm-brown"
                    />
                    <span className="text-sm text-charcoal">{size}</span>
                  </label>
                ))}
              </div>
            </FilterAccordion>
          )}

          {options.materials.length > 0 && (
            <FilterAccordion title="Material" count={draft.materials.length}>
              <div className="space-y-3">
                {options.materials.map((mat) => (
                  <label key={mat} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.materials.includes(mat)}
                      onChange={() => setDraft((d) => ({ ...d, materials: toggle(d.materials, mat) }))}
                      className="w-4 h-4 rounded border-stone/20 accent-warm-brown"
                    />
                    <span className="text-sm text-charcoal">{mat}</span>
                  </label>
                ))}
              </div>
            </FilterAccordion>
          )}

          {options.colors.length > 0 && (
            <FilterAccordion title="Color" count={draft.colors.length}>
              <div className="grid grid-cols-4 gap-x-2 gap-y-4">
                {options.colors.map((color) => {
                  const selected = draft.colors.includes(color.name);
                  return (
                    <button
                      key={color.name}
                      aria-pressed={selected}
                      onClick={() => setDraft((d) => ({ ...d, colors: toggle(d.colors, color.name) }))}
                      className="flex flex-col items-center gap-2 group"
                    >
                      <div
                        className={`w-8 h-8 rounded-full border transition-colors ${selected
                          ? "border-[#431C1C]"
                          : "border-stone/20 group-hover:border-stone/40"
                          }`}
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="text-xs text-charcoal/70 text-center leading-tight">{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </FilterAccordion>
          )}

          {showPrice && (
            <FilterAccordion title="Price Range" count={draft.price ? 1 : 0}>
              <div className="space-y-4">
                <input
                  type="range"
                  aria-label="Minimum price"
                  min={lo}
                  max={hi}
                  step={100}
                  value={price[0]}
                  onChange={(e) => setPrice([Math.min(Number(e.target.value), price[1]), price[1]])}
                  className="w-full h-1 bg-stone/10 rounded accent-warm-brown"
                />
                <input
                  type="range"
                  aria-label="Maximum price"
                  min={lo}
                  max={hi}
                  step={100}
                  value={price[1]}
                  onChange={(e) => setPrice([price[0], Math.max(Number(e.target.value), price[0])])}
                  className="w-full h-1 bg-stone/10 rounded accent-warm-brown"
                />
                <div className="font-sans text-[12px] text-[#888] tracking-[0.02em] tabular-nums space-y-1">
                  <div>Min: {formatINR(price[0])}</div>
                  <div>Max: {formatINR(price[1])}</div>
                </div>
              </div>
            </FilterAccordion>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="border-t border-stone/10 p-6 pr-20 md:pr-16 flex gap-3 bg-stone/2">
          <button
            onClick={() => apply(EMPTY_FILTERS)}
            className="flex-1 py-3 text-sm font-medium text-charcoal border border-stone/20 rounded-lg hover:bg-stone/5 transition-colors tracking-wide"
          >
            Clear All
          </button>
          <button
            onClick={() => apply(draft)}
            className="flex-1 py-3 text-sm font-medium rounded-lg tracking-wide text-white bg-warm-brown border border-warm-brown/80 hover:bg-warm-brown/90 transition-colors"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </>
  );
};

export default FilterPanel;
