interface ProductImageNavProps {
  total: number;
  onPrevious: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onNext: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const ProductImageNav = ({ total, onPrevious, onNext }: ProductImageNavProps) => {
  if (total <= 1) return null;

  const buttonClass =
    "absolute top-1/2 z-20 flex h-12 w-7 md:h-14 md:w-9 -translate-y-1/2 items-center justify-center bg-transparent text-[20px] md:text-[30px] font-light leading-none text-charcoal/40 md:text-charcoal/75 drop-shadow-[0_1px_2px_rgba(250,248,245,0.35)] md:drop-shadow-[0_1px_3px_rgba(250,248,245,0.72)] md:transition-[color,opacity,transform] md:duration-500 md:ease-[cubic-bezier(0.22,1,0.36,1)] md:hover:text-charcoal focus:outline-none md:opacity-0 md:group-hover/image:opacity-100";

  return (
    <>
      <button
        type="button"
        className={`${buttonClass} left-1 justify-start md:left-1 md:justify-center md:hover:-translate-x-0.5`}
        onClick={onPrevious}
        aria-label="Previous product image"
      >
        &lt;
      </button>
      <button
        type="button"
        className={`${buttonClass} right-1 justify-end md:right-1 md:justify-center md:hover:translate-x-0.5`}
        onClick={onNext}
        aria-label="Next product image"
      >
        &gt;
      </button>
    </>
  );
};

export default ProductImageNav;
