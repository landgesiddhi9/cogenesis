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
  body: "Linen is an honest fabric. It is breathable and comfortable in the heat, and it softens with every wash.",
  pull: "It is a luxury that rewards patience.",
};

const FABRICS = {
  heading: "The fabrics",
  intro: "Our first collection is cut from four fabrics. The finer the yarn, the lighter the cloth.",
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
  body: [
    "COGENESIS was founded in 2025 in Navi Mumbai to make quiet luxury accessible: premium fabrics, clean cuts and honest pricing.",
    "We are a small team focused on doing a few things exceptionally well.",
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

// ── Building blocks ──────────────────────────────────────────────────────────
// Surface #F7F5F0, ink #1C1917, hairlines #1C1917 at 12% opacity.

const Band = ({
  id,
  children,
  className = "",
  labelledBy,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  labelledBy?: string;
}) => (
  <section
    id={id}
    aria-labelledby={labelledBy}
    className={`border-t border-[#1C1917]/12 scroll-mt-24 ${className}`}
  >
    <div className="max-w-[1240px] mx-auto px-6 md:px-12 lg:px-16 py-12 md:py-16 lg:py-20">
      {children}
    </div>
  </section>
);

const Eyebrow = ({ children, id }: { children: ReactNode; id?: string }) => (
  <p id={id} className="font-sans text-[11px] md:text-[12px] font-medium uppercase tracking-[0.24em] text-[#1C1917]/60">
    {children}
  </p>
);

const Heading = ({ children, id }: { children: ReactNode; id?: string }) => (
  <h2
    id={id}
    className="font-display text-[2rem] md:text-[2.5rem] lg:text-[2.85rem] font-normal leading-[1.08] tracking-[0.01em] text-[#1C1917]"
  >
    {children}
  </h2>
);

const Body = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p className={`font-sans text-[15px] md:text-[16px] leading-[1.8] text-[#1C1917]/75 ${className}`}>
    {children}
  </p>
);

const Ctas = ({ center = false }: { center?: boolean }) => (
  <div className={`flex flex-col sm:flex-row gap-3 sm:gap-4 ${center ? "sm:justify-center" : ""}`}>
    <Link
      to="/men/view-all"
      className="inline-flex items-center justify-center h-[52px] px-9 bg-[#1C1917] text-[#F7F5F0] font-sans text-[11px] md:text-[12px] font-semibold uppercase tracking-[0.22em] hover:bg-[#3a332e] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C1917]"
    >
      Shop the Collection
    </Link>
    <Link
      to="/women"
      className="inline-flex items-center justify-center h-[52px] px-9 border border-[#1C1917] text-[#1C1917] font-sans text-[11px] md:text-[12px] font-semibold uppercase tracking-[0.22em] hover:bg-[#1C1917] hover:text-[#F7F5F0] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C1917]"
    >
      Join the Waitlist
    </Link>
  </div>
);

const pad = (n: number) => String(n + 1).padStart(2, "0");

// ── Page ─────────────────────────────────────────────────────────────────────
const AboutPage = () => {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <main className="bg-[#F7F5F0] text-[#1C1917] font-sans">
      {/* 1 ── Hero ─────────────────────────────────────────────────────── */}
      <section aria-labelledby="about-title">
        <div className="max-w-[1240px] mx-auto px-6 md:px-12 lg:px-16 pt-6 pb-12 md:pt-10 md:pb-14 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-14 lg:gap-16 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <Eyebrow>{INTRO.eyebrow}</Eyebrow>
              <h1
                id="about-title"
                className="mt-5 md:mt-6 font-display text-[2.6rem] md:text-[3.6rem] lg:text-[4.2rem] font-normal leading-[1.02] tracking-[0.005em] text-[#1C1917]"
              >
                {INTRO.title}
              </h1>
              <Body className="mt-7 md:mt-8 max-w-[34rem]">{INTRO.body}</Body>
              <div className="mt-8 md:mt-9">
                <Ctas />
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

      {/* 2 ── Why linen ────────────────────────────────────────────────── */}
      <Band id="why-linen" labelledBy="why-linen-h">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-14 lg:gap-20 items-center">
          <figure className="md:col-span-5 m-0">
            <div className="aspect-[4/5] md:aspect-auto md:h-[clamp(380px,calc(100svh-64px-10rem-2px),620px)] overflow-hidden bg-[#E9E3D8]">
              <img
                src="/images/fabric and care guide.jpg"
                alt="Undyed linen shirts hanging on wooden hangers"
                className="w-full h-full object-cover object-top"
                loading="lazy"
              />
            </div>
          </figure>
          <div className="md:col-span-7">
            <Heading id="why-linen-h">{WHY_LINEN.heading}</Heading>
            <Body className="mt-6 max-w-[36rem]">{WHY_LINEN.body}</Body>
            <blockquote className="mt-8 md:mt-10 pl-6 border-l border-[#1C1917]/25">
              <p className="font-display italic text-[1.9rem] md:text-[2.4rem] lg:text-[2.7rem] leading-[1.15] text-[#1C1917]">
                {WHY_LINEN.pull}
              </p>
            </blockquote>
          </div>
        </div>
      </Band>

      {/* 3 ── The fabrics ──────────────────────────────────────────────── */}
      <Band id="the-fabrics" labelledBy="fabrics-h" className="bg-[#F1ECE3]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="lg:col-span-4">
            <Heading id="fabrics-h">{FABRICS.heading}</Heading>
            <Body className="mt-5 max-w-[26rem]">{FABRICS.intro}</Body>
          </div>
          <div className="lg:col-span-8">
            <ol className="grid grid-cols-1 sm:grid-cols-2 border-t border-[#1C1917]/12">
              {FABRICS.items.map((f, i) => (
                <li
                  key={f.name}
                  className="py-6 md:py-7 border-b border-[#1C1917]/12 sm:odd:pr-8 sm:even:pl-8 sm:even:border-l"
                >
                  <span className="font-sans text-[11px] tracking-[0.2em] text-[#1C1917]/45 tabular-nums">{pad(i)}</span>
                  <h3 className="mt-3 font-display text-[1.45rem] md:text-[1.6rem] leading-tight text-[#1C1917]">
                    {f.name}
                  </h3>
                  <p className="mt-2 font-sans text-[14px] md:text-[15px] leading-relaxed text-[#1C1917]/70">
                    {f.description}
                  </p>
                </li>
              ))}
            </ol>
            <p className="mt-8 font-sans text-[14px] md:text-[15px] leading-relaxed text-[#1C1917]/70 max-w-[40rem]">
              {FABRICS.closing}
            </p>
          </div>
        </div>
      </Band>

      {/* 4 ── What we stand for ────────────────────────────────────────── */}
      <Band id="what-we-stand-for" labelledBy="values-h">
        <Heading id="values-h">{VALUES.heading}</Heading>
        <ul className="mt-8 md:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-10">
          {VALUES.items.map((v, i) => (
            <li key={v.name} className="pt-6 border-t border-[#1C1917]/20">
              <span className="font-sans text-[11px] tracking-[0.2em] text-[#1C1917]/45 tabular-nums">{pad(i)}</span>
              <h3 className="mt-4 font-display text-[1.6rem] md:text-[1.75rem] leading-tight text-[#1C1917]">{v.name}</h3>
              <p className="mt-3 font-sans text-[14px] md:text-[15px] leading-relaxed text-[#1C1917]/70">{v.description}</p>
            </li>
          ))}
        </ul>
      </Band>

      {/* 5 ── Our story + full-bleed image ─────────────────────────────── */}
      <section id="our-story" aria-labelledby="story-h" className="border-t border-[#1C1917]/12 scroll-mt-24">
        <div className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-[clamp(260px,calc(100svh-64px-17rem),560px)] overflow-hidden bg-[#E9E3D8]">
          <img
            src="/images/section5image.jpg"
            alt="A man in a blush linen shirt against a wooden wall"
            className="w-full h-full object-cover object-[42%_top] sm:object-top"
            loading="lazy"
          />
        </div>
        <div className="max-w-[1240px] mx-auto px-6 md:px-12 lg:px-16 py-12 md:py-14 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16">
            <div className="lg:col-span-4">
              <Heading id="story-h">{STORY.heading}</Heading>
            </div>
            <div className="lg:col-span-7 lg:col-start-6 space-y-5">
              {STORY.body.map((p) => (
                <Body key={p}>{p}</Body>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6 ── Why "Cogenesis"? ─────────────────────────────────────────── */}
      <Band id="why-cogenesis" labelledBy="name-h" className="bg-[#1C1917] border-[#1C1917]">
        <div className="max-w-[46rem] mx-auto text-center">
          <p id="name-h" className="font-sans text-[11px] md:text-[12px] font-medium uppercase tracking-[0.24em] text-[#F7F5F0]/60">
            {NAME.heading}
          </p>
          <p className="mt-7 font-display text-[2.4rem] md:text-[3.4rem] lg:text-[3.9rem] leading-[1.05] text-[#F7F5F0]">
            {NAME.lead}
          </p>
          <p className="mt-7 font-sans text-[15px] md:text-[16px] leading-[1.8] text-[#F7F5F0]/75">{NAME.body}</p>
        </div>
      </Band>

      {/* 7 ── What's next ──────────────────────────────────────────────── */}
      <Band id="whats-next" labelledBy="next-h">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16">
          <div className="lg:col-span-4">
            <Heading id="next-h">{NEXT.heading}</Heading>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <Body>{NEXT.body}</Body>
          </div>
        </div>
      </Band>

      {/* 8 ── Sign-off ─────────────────────────────────────────────────── */}
      <section aria-label="Shop COGENESIS" className="border-t border-[#1C1917]/12">
        <div className="max-w-[1240px] mx-auto px-6 md:px-12 lg:px-16 py-12 md:py-16 lg:py-20 text-center">
          <img
            src="/images/Monogram.png"
            alt="COGENESIS monogram"
            className="mx-auto h-24 md:h-28 w-auto mix-blend-multiply"
            loading="lazy"
          />
          <p className="mt-6 md:mt-8 font-display text-[2rem] md:text-[2.75rem] leading-tight text-[#1C1917]">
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
