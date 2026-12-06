import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";

// ── Copy ─────────────────────────────────────────────────────────────────────
// All About Us text lives here so wording can change without touching layout.

const INTRO = {
  eyebrow: "About COGENESIS",
  title: "Quiet luxury, made accessible.",
  body: "Quiet luxury is in the details you feel before you see: the weight of the fabric, the line of a collar, the way a garment ages with you. Every COGENESIS piece is considered, designed with restraint and made to last.",
};

const WHY_LINEN = {
  heading: "Why linen",
  lead: "Linen is an honest fabric.",
  body: "It is breathable and comfortable in the heat, and it softens with every wash.",
  pull: "It is a luxury that rewards patience.",
};

const FABRICS = {
  heading: "The fabrics",
  lead: "Our first collection is cut from four fabrics.",
  body: "The finer the yarn, the lighter the cloth.",
  items: [
    { name: "60 lea pure linen", description: "Our finest yarn. Light and soft." },
    { name: "40 lea pure linen", description: "A heavier yarn with more body." },
    { name: "80% linen, 20% lyocell", description: "Linen with added drape and smoothness." },
    { name: "40% linen, 60% cotton", description: "Linen texture with the ease of cotton." },
  ],
  closing: "Choose pure linen for a lighter, softer feel, or a blend for more structure and easier care.",
};

const VALUES = {
  heading: "What we stand for",
  items: [
    { name: "Restraint", description: "Nothing added that does not need to be there." },
    { name: "Premium materials", description: "Fabric comes first." },
    { name: "Fair pricing", description: "Honest prices for well-made clothing." },
    { name: "Longevity", description: "Pieces made to be worn for years." },
  ],
};

const STORY = {
  heading: "Our story",
  lead: "COGENESIS was founded in 2025 in Navi Mumbai to make quiet luxury accessible: premium fabrics, clean cuts and honest pricing.",
  body: "We are a small team focused on doing a few things exceptionally well.",
  facts: [
    { label: "Founded", value: "2025" },
    { label: "Based in", value: "Navi Mumbai" },
    { label: "Starting with", value: "Linen" },
  ],
};

const NAME = {
  heading: "Why “Cogenesis”?",
  lead: "It’s your new origin.",
  body: "Two origins at the same moment: the brand, and the person wearing it. COGENESIS grows alongside the people who wear it.",
};

const NEXT = {
  heading: "What’s next",
  body: "We are starting with linen. Our women’s collection is coming soon, made to the same standard.",
};

const SIGN_OFF = "Less noise. Better things.";

// ── Design tokens ────────────────────────────────────────────────────────────
// Surface #F7F5F0 · warm band #F0EBE2 · ink #1C1917 · hairline ink at 12%.
// Every numbered band uses the same 12-column grid: a 3-column rail holding the
// section number and label, and the content in the remaining columns. That one
// shared rail is what lines the page up as you scroll.

const CONTAINER = "max-w-[1240px] mx-auto px-6 md:px-12 lg:px-16";
const HAIRLINE = "border-[#1C1917]/12";

const Band = ({
  id,
  index,
  label,
  children,
  tone = "light",
}: {
  id: string;
  index: string;
  label: string;
  children: ReactNode;
  tone?: "light" | "warm";
}) => (
  <section
    id={id}
    aria-labelledby={`${id}-label`}
    className={`border-t ${HAIRLINE} scroll-mt-24 ${tone === "warm" ? "bg-[#F0EBE2]" : ""}`}
  >
    <div className={`${CONTAINER} py-14 md:py-16 lg:py-20`}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 lg:gap-10">
        <header className="lg:col-span-3 flex lg:flex-col items-baseline lg:items-start gap-3 lg:gap-2">
          <span className="font-display text-[15px] lg:text-[17px] text-[#1C1917]/45 tabular-nums">{index}</span>
          <h2
            id={`${id}-label`}
            className="font-sans text-[11px] md:text-[12px] font-medium uppercase tracking-[0.24em] text-[#1C1917]/70"
          >
            {label}
          </h2>
        </header>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  </section>
);

/** Large serif statement that opens a band's content. */
const Lead = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p
    className={`font-display text-[1.75rem] md:text-[2.2rem] lg:text-[2.5rem] font-normal leading-[1.15] tracking-[0.005em] text-[#1C1917] max-w-[40rem] ${className}`}
  >
    {children}
  </p>
);

const Body = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p className={`font-sans text-[15px] md:text-[16px] leading-[1.8] text-[#1C1917]/72 max-w-[36rem] ${className}`}>
    {children}
  </p>
);

const BTN =
  "inline-flex items-center justify-center h-[52px] px-9 font-sans text-[11px] md:text-[12px] font-semibold uppercase tracking-[0.22em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4";

const Ctas = ({
  center = false,
  onWaitlistClick,
}: {
  center?: boolean;
  onWaitlistClick?: () => void;
}) => (
  <div className={`flex flex-col sm:flex-row gap-3 sm:gap-4 ${center ? "sm:justify-center" : ""}`}>
    <Link
      to="/men/view-all"
      className={`${BTN} bg-[#1C1917] text-[#F7F5F0] hover:bg-[#3a332e] focus-visible:outline-[#1C1917]`}
    >
      Shop the Collection
    </Link>
    {onWaitlistClick ? (
      <button
        type="button"
        onClick={onWaitlistClick}
        className={`${BTN} border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#F7F5F0] focus-visible:outline-[#1C1917]`}
      >
        Join the Waitlist
      </button>
    ) : (
      <Link
        to="/women"
        className={`${BTN} border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#F7F5F0] focus-visible:outline-[#1C1917]`}
      >
        Join the Waitlist
      </Link>
    )}
  </div>
);

const scrollToFooterNewsletter = () => {
  const target = Array.from(
    document.querySelectorAll<HTMLElement>("[data-footer-newsletter]"),
  ).find((element) => element.getClientRects().length > 0);

  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  window.location.assign("/#footer-newsletter");
};

const num = (n: number) => String(n + 1).padStart(2, "0");

// ── Page ─────────────────────────────────────────────────────────────────────
const AboutPage = () => {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <main className="bg-[#F7F5F0] text-[#1C1917] font-sans">
      {/* ── Intro: the page's one photograph ───────────────────────────── */}
      <section aria-labelledby="about-title">
        <div className={`${CONTAINER} pt-6 pb-12 md:pt-10 md:pb-14 lg:py-10`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <p className="flex items-center gap-4 font-sans text-[11px] md:text-[12px] font-medium uppercase tracking-[0.24em] text-[#1C1917]/60">
                <span aria-hidden="true" className="h-px w-10 bg-[#1C1917]/40" />
                {INTRO.eyebrow}
              </p>
              <h1
                id="about-title"
                className="mt-5 md:mt-6 font-display text-[2.6rem] md:text-[3.6rem] lg:text-[4.2rem] font-normal leading-[1.02] tracking-[0.005em] text-[#1C1917]"
              >
                {INTRO.title}
              </h1>
              <Body className="mt-7 md:mt-8 max-w-[34rem]">{INTRO.body}</Body>
              <div className="mt-8 md:mt-9">
                <Ctas onWaitlistClick={scrollToFooterNewsletter} />
              </div>
            </div>

            <figure className="lg:col-span-6 order-1 lg:order-2 m-0">
              <div className="aspect-[4/3] md:aspect-[5/4] lg:aspect-auto lg:h-[clamp(440px,calc(100svh-64px-5rem),760px)] overflow-hidden bg-[#E9E3D8]">
                <img
                  src="/images/S4image1.jpg"
                  alt="A man in a COGENESIS brown linen cuban-collar shirt"
                  className="w-full h-full object-cover object-top"
                  fetchPriority="high"
                />
              </div>
            </figure>
          </div>
        </div>
      </section>

      {/* ── 01 Why linen ───────────────────────────────────────────────── */}
      <Band id="why-linen" index="01" label={WHY_LINEN.heading}>
        <div className="grid grid-cols-1 md:grid-cols-9 gap-8 md:gap-10">
          <div className="md:col-span-5">
            <Lead>{WHY_LINEN.lead}</Lead>
            <Body className="mt-5">{WHY_LINEN.body}</Body>
          </div>
          <blockquote className={`md:col-span-4 md:self-end m-0 pt-6 md:pt-0 md:pl-8 border-t md:border-t-0 md:border-l ${HAIRLINE}`}>
            <p className="font-display italic text-[1.6rem] md:text-[1.85rem] lg:text-[2rem] leading-[1.2] text-[#1C1917]/85">
              {WHY_LINEN.pull}
            </p>
          </blockquote>
        </div>
      </Band>

      {/* ── 02 The fabrics: a quiet spec sheet ─────────────────────────── */}
      <Band id="the-fabrics" index="02" label={FABRICS.heading} tone="warm">
        <div className="grid grid-cols-1 lg:grid-cols-9 gap-8 lg:gap-10">
        <div className="lg:col-span-4">
          <Lead>{FABRICS.lead}</Lead>
          <Body className="mt-3">{FABRICS.body}</Body>
          <p className="hidden lg:block mt-8 font-sans text-[13px] leading-relaxed text-[#1C1917]/60 max-w-[22rem]">
            {FABRICS.closing}
          </p>
        </div>

        <ol className={`lg:col-span-5 border-t ${HAIRLINE}`}>
          {FABRICS.items.map((f, i) => (
            <li
              key={f.name}
              className={`grid grid-cols-[2.25rem_1fr] md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[2.25rem_1fr] gap-x-4 md:gap-x-8 gap-y-1 items-baseline py-4 md:py-5 lg:py-4 border-b ${HAIRLINE}`}
            >
              <span className="font-sans text-[11px] tracking-[0.2em] text-[#1C1917]/45 tabular-nums">{num(i)}</span>
              <h3 className="font-display text-[1.3rem] md:text-[1.5rem] leading-tight text-[#1C1917]">{f.name}</h3>
              <p className="col-start-2 md:col-start-3 lg:col-start-2 font-sans text-[14px] md:text-[15px] leading-relaxed text-[#1C1917]/70">
                {f.description}
              </p>
            </li>
          ))}
        </ol>

        <p className="lg:hidden font-sans text-[13px] md:text-[14px] leading-relaxed text-[#1C1917]/60 max-w-[38rem]">
          {FABRICS.closing}
        </p>
        </div>
      </Band>

      {/* ── 03 What we stand for ───────────────────────────────────────── */}
      <Band id="what-we-stand-for" index="03" label={VALUES.heading}>
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-8 lg:gap-x-10 gap-y-8 md:gap-y-10">
          {VALUES.items.map((v, i) => (
            <li key={v.name} className="pt-5 border-t border-[#1C1917]/25">
              <span className="font-sans text-[11px] tracking-[0.2em] text-[#1C1917]/45 tabular-nums">{num(i)}</span>
              <h3 className="mt-3 font-display text-[1.5rem] md:text-[1.7rem] leading-tight text-[#1C1917]">{v.name}</h3>
              <p className="mt-2 font-sans text-[14px] md:text-[15px] leading-relaxed text-[#1C1917]/70">{v.description}</p>
            </li>
          ))}
        </ul>
      </Band>

      {/* ── 04 Our story ───────────────────────────────────────────────── */}
      <Band id="our-story" index="04" label={STORY.heading}>
        <Lead className="max-w-[46rem]">{STORY.lead}</Lead>
        <Body className="mt-5">{STORY.body}</Body>

        <dl className={`mt-10 md:mt-12 grid grid-cols-3 border-t ${HAIRLINE}`}>
          {STORY.facts.map((f, i) => (
            <div key={f.label} className={`pt-4 ${i > 0 ? `pl-4 md:pl-8 border-l ${HAIRLINE}` : "pr-4"}`}>
              <dt className="font-sans text-[10px] md:text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50">{f.label}</dt>
              <dd className="m-0 mt-2 font-display text-[1.2rem] md:text-[1.5rem] leading-tight text-[#1C1917]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </Band>

      {/* ── Why "Cogenesis"? — the page's one dark moment ──────────────── */}
      <section id="why-cogenesis" aria-labelledby="why-cogenesis-label" className="bg-[#1C1917] scroll-mt-24">
        <div className={`${CONTAINER} py-20 md:py-24 lg:py-28`}>
          <div className="max-w-[46rem] mx-auto text-center">
            <h2
              id="why-cogenesis-label"
              className="font-sans text-[11px] md:text-[12px] font-medium uppercase tracking-[0.24em] text-[#F7F5F0]/60"
            >
              {NAME.heading}
            </h2>
            <p className="mt-7 font-display text-[2.6rem] md:text-[3.6rem] lg:text-[4.2rem] leading-[1.02] text-[#F7F5F0]">
              {NAME.lead}
            </p>
            <span aria-hidden="true" className="block mx-auto mt-8 h-px w-12 bg-[#F7F5F0]/35" />
            <p className="mt-8 font-sans text-[15px] md:text-[16px] leading-[1.8] text-[#F7F5F0]/75">{NAME.body}</p>
          </div>
        </div>
      </section>

      {/* ── 05 What's next ────────────────────────────────────────────── */}
      <Band id="whats-next" index="05" label={NEXT.heading}>
        <Lead className="max-w-[44rem]">{NEXT.body}</Lead>
      </Band>

      {/* ── Sign-off ───────────────────────────────────────────────────── */}
      <section aria-label="Shop COGENESIS" className={`border-t ${HAIRLINE}`}>
        <div className={`${CONTAINER} py-14 md:py-16 lg:py-20 text-center`}>
          <img
            src="/images/Monogram.png"
            alt="COGENESIS monogram"
            className="mx-auto h-20 md:h-24 w-auto mix-blend-multiply"
            loading="lazy"
          />
          <p className="mt-5 md:mt-6 font-display text-[2rem] md:text-[2.6rem] leading-tight text-[#1C1917]">
            {SIGN_OFF}
          </p>
          <div className="mt-8 md:mt-10">
            <Ctas center />
          </div>
        </div>
      </section>
    </main>
  );
};

export default AboutPage;
