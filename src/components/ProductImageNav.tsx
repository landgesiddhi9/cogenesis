interface ProductImageNavProps {
  total: number;
  onPrevious: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onNext: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const ProductImageNav = ({ total, onPrevious, onNext }: ProductImageNavProps) => {
  if (total <= 1) return null;

  const buttonClass =
    "absolute top-1/2 z-20 flex h-12 w-7 -translate-y-1/2 items-center justify-center bg-transparent text-[20px] font-light leading-none text-charcoal/40 drop-shadow-[0_1px_2px_rgba(250,248,245,0.35)] focus:outline-none";

  return (
    <>
      <button
        type="button"
        className={`${buttonClass} left-1 justify-start`}
        onClick={onPrevious}
        aria-label="Previous product image"
      >
        &lt;
      </button>
      <button
        type="button"
        className={`${buttonClass} right-1 justify-end`}
        onClick={onNext}
        aria-label="Next product image"
      >
        &gt;
      </button>
    </>
  );
};

export default ProductImageNav;
