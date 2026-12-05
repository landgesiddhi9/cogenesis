import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// ── Copy ─────────────────────────────────────────────────────────────────────
// All About Us text lives here so it can be swapped for final approved copy
// without touching layout. Lines marked DRAFT were written from the content
// brief and should be replaced with the approved wording.

const INTRO = {
  title: "About COGENESIS",
  tagline: "Quiet luxury, made accessible.",
  // DRAFT
  body: "Quiet luxury is in the details you feel before you see: the weight of the fabric, the line of a collar, the way a garment ages with you. Every COGENESIS piece is considered, designed with restraint and made to last.",
};

const WHY_LINEN = {
  heading: "Why linen",
  // DRAFT
  body: [
    "Linen is an honest fabric. It is breathable and comfortable in the heat, and it softens with every wash.",
    "It is a luxury that rewards patience.",
  ],
};

const FABRICS = {
  heading: "The fabrics",
  intro:
    "Our first collection is cut from four fabrics. The finer the yarn, the lighter the cloth.",
  items: [
    // DRAFT descriptions
    { name: "60 lea pure linen", description: "Our finest yarn. Light and soft." },
    { name: "40 lea pure linen", description: "A heavier yarn with more body." },
    { name: "80% linen, 20% lyocell", description: "Linen with added drape and smoothness." },
    { name: "40% linen, 60% cotton", description: "Linen texture with the ease of cotton." },
  ],
  closing:
    "Choose pure linen for a lighter, softer feel, or a blend for more structure and easier care.",
};

const VALUES = {
  heading: "What we stand for",
  items: [
    // DRAFT descriptions
    { name: "Restraint", description: "Nothing added that does not need to be there." },
    { name: "Premium materials", description: "Fabric comes first." },
    { name: "Fair pricing", description: "Honest prices for well-made clothing." },
    { name: "Longevity", description: "Pieces made to be worn for years." },
  ],
};

const STORY = {
  heading: "Our story",
  // DRAFT
  body: [
    "COGENESIS was founded in 2025 in Navi Mumbai to make quiet luxury accessible: premium fabrics, clean cuts and honest pricing.",
    "We are a small team focused on doing a few things exceptionally well.",
  ],
};

const NAME = {
  heading: "Why “Cogenesis”?",
  lead: "It’s your new origin.",
  // DRAFT
  body: [
    "Two origins at the same moment: the brand, and the person wearing it. COGENESIS grows alongside the people who wear it.",
  ],
};

const NEXT = {
  heading: "What’s next",
  // DRAFT
  body: [
    "We are starting with linen. Our women’s collection is coming soon, made to the same standard.",
  ],
  closing: "Less noise. Better things.",
};

// ── Section navigation ───────────────────────────────────────────────────────
const SECTIONS = [
  { id: "why-linen", label: WHY_LINEN.heading },
  { id: "the-fabrics", label: FABRICS.heading },
  { id: "what-we-stand-for", label: VALUES.heading },
  { id: "our-story", label: STORY.heading },
  { id: "why-cogenesis", label: NAME.heading },
  { id: "whats-next", label: NEXT.heading },
];

// Shared definition-list row, styled to sit inside .policy-prose
const TermList = ({ items }: { items: { name: string; description: string }[] }) => (
  <dl className="mb-6 border-t border-[#e2d9ce]">
    {items.map((item) => (
      <div
        key={item.name}
        className="grid grid-cols-1 sm:grid-cols-[minmax(0,14rem)_1fr] gap-1 sm:gap-6 py-4 border-b border-[#e2d9ce]"
      >
        <dt className="font-display text-[1.15rem] md:text-[1.2rem] font-medium tracking-[0.02em] text-[#261317] leading-snug">
          {item.name}
        </dt>
        <dd className="m-0">{item.description}</dd>
      </div>
    ))}
  </dl>
);

// ── Page ─────────────────────────────────────────────────────────────────────
const AboutPage = () => {
  const [activeId, setActiveId] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Highlight the section currently in view in the sidebar
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="bg-ivory min-h-[100svh] font-sans">
      {/* ── Page Header (matches PolicyPage) ─────────────────────────────── */}
      <header className="border-b border-[#ddd5c8]/70 bg-ivory">
        <div className="max-w-[1200px] mx-auto px-6 md:px-12 lg:px-20 py-4 md:py-6">
          <h1 className="font-display text-[2rem] md:text-[2.75rem] lg:text-[3.25rem] font-medium leading-[1.1] tracking-[0.02em] text-[#261317] mb-2 md:mb-3">
            {INTRO.title}
          </h1>
          <p className="font-sans text-[13px] md:text-[14px] text-[#7a7260] leading-relaxed max-w-lg">
            {INTRO.tagline}
          </p>
        </div>
      </header>

      {/* ── Layout: Section nav + Content ────────────────────────────────── */}
      <div className="max-w-[1200px] mx-auto px-6 md:px-12 lg:px-20 py-7 md:py-10 pb-20 md:pb-28">
        <div className="flex flex-col md:flex-row gap-8 md:gap-16 lg:gap-20">
          <aside className="md:w-[220px] lg:w-[240px] shrink-0 md:sticky md:top-24 md:self-start">
            <nav
              className="flex flex-row md:flex-col gap-0 overflow-x-auto md:overflow-x-visible
                         -mx-6 px-6 md:mx-0 md:px-0
                         scrollbar-hide border-b border-[#ddd5c8]/60 md:border-b-0
                         pb-5 md:pb-0 mb-8 md:mb-0"
              aria-label="About sections"
            >
              {SECTIONS.map((section) => {
                const isActive = section.id === activeId;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className={[
                      "whitespace-nowrap md:whitespace-normal text-left",
                      "font-sans text-[12px] md:text-[13px] tracking-[0.04em]",
                      "py-2 md:py-3 pr-5 md:pr-0",
                      "border-b-2 md:border-b-0 md:border-l-2",
                      "transition-colors duration-250",
                      isActive
                        ? "border-[#65220e] text-[#1a1512] font-semibold md:pl-4"
                        : "border-transparent text-[#9a9080] hover:text-[#3d3929] md:pl-4",
                    ].join(" ")}
                    aria-current={isActive ? "location" : undefined}
                  >
                    {section.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          <article className="flex-1 min-w-0 md:pt-3">
            <div className="policy-prose">
              <p>{INTRO.body}</p>

              <section id="why-linen" className="scroll-mt-28">
                <h2>{WHY_LINEN.heading}</h2>
                {WHY_LINEN.body.map((p) => <p key={p}>{p}</p>)}
              </section>

              <section id="the-fabrics" className="scroll-mt-28">
                <h2>{FABRICS.heading}</h2>
                <p>{FABRICS.intro}</p>
                <TermList items={FABRICS.items} />
                <p>{FABRICS.closing}</p>
              </section>

              <section id="what-we-stand-for" className="scroll-mt-28">
                <h2>{VALUES.heading}</h2>
                <TermList items={VALUES.items} />
              </section>

              <section id="our-story" className="scroll-mt-28">
                <h2>{STORY.heading}</h2>
                {STORY.body.map((p) => <p key={p}>{p}</p>)}
              </section>

              <section id="why-cogenesis" className="scroll-mt-28">
                <h2>{NAME.heading}</h2>
                <p className="font-display text-[1.35rem] md:text-[1.5rem] text-[#261317] leading-snug tracking-[0.02em]">
                  {NAME.lead}
                </p>
                {NAME.body.map((p) => <p key={p}>{p}</p>)}
              </section>

              <section id="whats-next" className="scroll-mt-28">
                <h2>{NEXT.heading}</h2>
                {NEXT.body.map((p) => <p key={p}>{p}</p>)}
              </section>
            </div>

            {/* ── Closing CTAs (outside .policy-prose so link styles don't apply) ── */}
            <div className="max-w-[72ch] mt-4 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Link
                to="/men/view-all"
                className="inline-flex items-center justify-center h-[52px] px-8 bg-[#111] text-white font-sans text-[12px] font-semibold uppercase tracking-[0.2em] hover:bg-[#2a2a2a] transition-colors duration-200"
              >
                Shop the Collection
              </Link>
              <Link
                to="/women"
                className="inline-flex items-center justify-center h-[52px] px-8 border border-[#111] text-[#111] font-sans text-[12px] font-semibold uppercase tracking-[0.2em] hover:bg-[#111] hover:text-white transition-colors duration-200"
              >
                Join the Waitlist
              </Link>
            </div>

            <p className="max-w-[72ch] mt-12 md:mt-16 font-display text-[1.5rem] md:text-[1.9rem] font-medium tracking-[0.02em] text-[#261317] leading-tight">
              {NEXT.closing}
            </p>
          </article>
        </div>
      </div>
    </main>
  );
};

export default AboutPage;
