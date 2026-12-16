import { Link } from "react-router-dom";

const NotFoundPage = () => (
  <div className="bg-ivory min-h-[100svh] flex flex-col items-center px-6 py-24 md:py-32 text-center">
    <div className="max-w-md">
      <h1 className="font-serif text-[15px] font-bold uppercase tracking-[0.22em] text-[#111] mb-8">
        Page Not Found
      </h1>
      <p className="font-sans text-[14px] text-[#777] tracking-[0.02em] mb-12 max-w-sm mx-auto">
        The page you were looking for doesn't exist or has moved.
      </p>
      <Link
        to="/men/view-all"
        className="inline-flex items-center justify-center w-full max-w-[460px] h-[52px] bg-[#111] text-white font-sans text-[12px] font-semibold uppercase tracking-[0.2em] hover:bg-[#2a2a2a] transition-colors duration-200"
      >
        Shop the Collection
      </Link>
      <Link
        to="/"
        className="mt-6 inline-block font-sans text-[11px] uppercase tracking-[0.2em] text-[#111] border-b border-[#111] pb-0.5 hover:opacity-70 transition-opacity"
      >
        Back to Home
      </Link>
    </div>
  </div>
);

export default NotFoundPage;
