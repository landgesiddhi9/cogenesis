import { type ReactNode } from "react";
import { Link } from "react-router-dom";

const INTRO = {
  title: "Quiet luxury, made accessible.",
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
  body: "We are a small team focused on doing a few things exceptionally well.",
  facts: [
    { label: "Founded", value: "2025" },
    { label: "Based in", value: "Navi Mumbai" },
    { label: "Starting with", value: "Linen" },
  ],
};

const NEXT = {
  heading: "What’s next",
  body: "We are starting with linen. Our women’s collection is coming soon, made to the same standard.",
};

const SIGN_OFF = "Less noise. Better things.";

const BrandMark = () => (
  <img
    src="/images/cogenesis-logo-full.svg"
    alt="Cogenesis"
    className="object-contain"
    style={{
      display: "block",
      height: "1em",
      width: "auto",
      maxWidth: "none",
    }}
  />
);

const SectionHeading = ({ children }: { children: ReactNode }) => (
  <h2 className="text-center font-sans text-[13px] font-medium uppercase tracking-[0.16em] text-[#431C1C]">
    {children}
  </h2>
);

const Ctas = ({
  onWaitlistClick,
}: {
  onWaitlistClick?: () => void;
}) => (
  <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
    <Link
      to="/men/view-all"
      className="border-b border-[#431C1C]/50 pb-1 font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-[#431C1C] transition-colors hover:border-[#261317] hover:text-[#261317] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#431C1C]"
    >
      Shop the Collection
    </Link>
    {onWaitlistClick ? (
      <button
        type="button"
        onClick={onWaitlistClick}
        className="border-b border-[#431C1C]/50 pb-1 font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-[#431C1C] transition-colors hover:border-[#261317] hover:text-[#261317] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#431C1C]"
      >
        Join the Waitlist
      </button>
    ) : (
      <Link
        to="/women"
        className="border-b border-[#431C1C]/50 pb-1 font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-[#431C1C] transition-colors hover:border-[#261317] hover:text-[#261317] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#431C1C]"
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

const AboutPage = () => {
  return (
    <main className="bg-ivory font-sans text-[#261317]">
      <div className="mx-auto max-w-[800px] px-6">
        <section
          aria-labelledby="about-title"
          className="py-10 text-center md:py-14"
        >
          <figure className="mx-auto max-w-[520px]">
            <img
              src="/images/S4image1.jpg"
              alt="A man in a COGENESIS brown linen cuban-collar shirt"
              className="mx-auto block h-auto max-h-[520px] max-w-full w-auto object-contain"
              fetchPriority="high"
            />
          </figure>

          <div className="mx-auto mt-10 max-w-[680px] text-center md:mt-14">
            <p className="text-center font-sans text-[13px] font-medium uppercase tracking-[0.16em] text-[#431C1C]">
              <span className="mr-2">About</span>Cogenesis
            </p>
            <h1
              id="about-title"
              className="mt-4 font-display text-[32px] font-normal leading-[1.08] text-[#261317] md:text-[44px]"
            >
              {INTRO.title}
            </h1>
            <p className="mx-auto mt-6 max-w-[620px] text-center font-sans text-[16px] leading-[1.8] text-[#261317]/80 md:text-[17px]">
              Quiet luxury is in the details you feel before you see: the weight
              of the fabric, the line of a collar, the way a garment ages with
              you. Every Cogenesis piece is
              considered, designed with restraint and made to last.
            </p>
            <div className="mt-7 flex justify-center">
              <Ctas onWaitlistClick={scrollToFooterNewsletter} />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="our-story-heading"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <SectionHeading>
            <span id="our-story-heading">{STORY.heading}</span>
          </SectionHeading>
          <p className="mx-auto mt-5 max-w-[680px] text-center font-display text-[24px] leading-[1.3] text-[#261317] md:text-[30px]">
            Cogenesis was founded in 2025
            in Navi Mumbai to make quiet luxury accessible: premium fabrics,
            clean cuts and honest pricing.
          </p>
          <p className="mx-auto mt-5 max-w-[560px] text-center text-[16px] leading-[1.8] text-[#261317]/80 md:text-[17px]">
            {STORY.body}
          </p>
          <dl className="mx-auto mt-9 grid w-full grid-cols-1 gap-y-5 border-t border-[#431C1C]/15 pt-5 text-center sm:grid-cols-3 sm:gap-y-0">
            {STORY.facts.map((fact) => (
              <div key={fact.label} className="text-center">
                <dt className="font-sans text-[13px] uppercase tracking-[0.16em] text-[#431C1C]/75">
                  {fact.label}
                </dt>
                <dd className="mt-2 font-display text-[20px] text-[#261317] md:text-[22px]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          id="why-linen"
          aria-labelledby="why-linen-heading"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <SectionHeading>
            <span id="why-linen-heading">{WHY_LINEN.heading}</span>
          </SectionHeading>
          <p className="mx-auto mt-5 max-w-[680px] text-center font-display text-[24px] leading-[1.3] text-[#261317] md:text-[30px]">
            {WHY_LINEN.lead}
          </p>
          <p className="mx-auto mt-4 max-w-[560px] text-center text-[16px] leading-[1.8] text-[#261317]/80 md:text-[17px]">
            {WHY_LINEN.body}
          </p>
          <blockquote className="mx-auto mt-7 max-w-[560px] text-center font-display text-[20px] italic leading-[1.5] text-[#431C1C] md:text-[22px]">
            {WHY_LINEN.pull}
          </blockquote>
        </section>

        <section
          id="the-fabrics"
          aria-labelledby="fabrics-heading"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <SectionHeading>
            <span id="fabrics-heading">{FABRICS.heading}</span>
          </SectionHeading>
          <p className="mx-auto mt-5 max-w-[680px] text-center font-display text-[24px] leading-[1.3] text-[#261317] md:text-[30px]">
            {FABRICS.lead}
          </p>
          <p className="mx-auto mt-3 max-w-[560px] text-center text-[16px] leading-[1.8] text-[#261317]/80 md:text-[17px]">
            {FABRICS.body}
          </p>
          <ul className="mx-auto mt-7 border-t border-[#431C1C]/15">
            {FABRICS.items.map((fabric) => (
              <li
                key={fabric.name}
                className="flex flex-col items-center gap-1 border-b border-[#431C1C]/15 py-4 text-center"
              >
                <h3 className="font-display text-[20px] text-[#261317] md:text-[22px]">
                  {fabric.name}
                </h3>
                <p className="text-[16px] leading-[1.7] text-[#261317]/75 md:text-[17px]">
                  {fabric.description}
                </p>
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-5 max-w-[560px] text-center text-[16px] leading-[1.7] text-[#261317]/75 md:text-[17px]">
            {FABRICS.closing}
          </p>
        </section>

        <section
          aria-labelledby="values-heading"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <SectionHeading>
            <span id="values-heading">{VALUES.heading}</span>
          </SectionHeading>
          <ul className="mx-auto mt-7 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.items.map((value) => (
              <li key={value.name} className="border-t border-[#431C1C]/20 pt-4 text-center">
                <h3 className="font-display text-[16px] text-[#261317]">
                  {value.name}
                </h3>
                <p className="mx-auto mt-2 text-[16px] leading-[1.7] text-[#261317]/75 md:text-[17px]">
                  {value.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="why-cogenesis-heading"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <SectionHeading>
            <span id="why-cogenesis-heading">
              Why Cogenesis?
            </span>
          </SectionHeading>
          <p className="mx-auto mt-5 max-w-[680px] text-center font-display text-[24px] leading-[1.3] text-[#261317] md:text-[30px]">
            It’s your new origin.
          </p>
          <p className="mx-auto mt-4 max-w-[560px] text-center text-[16px] leading-[1.8] text-[#261317]/80 md:text-[17px]">
            Two origins at the same moment: the brand, and the person wearing
            it. Cogenesis grows alongside the
            people who wear it.
          </p>
        </section>

        <section
          aria-labelledby="whats-next-heading"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <SectionHeading>
            <span id="whats-next-heading">{NEXT.heading}</span>
          </SectionHeading>
          <p className="mx-auto mt-5 max-w-[560px] text-center text-[16px] leading-[1.8] text-[#261317]/80 md:text-[17px]">
            {NEXT.body}
          </p>
        </section>

        <section
          aria-label="Shop COGENESIS"
          className="border-t border-[#431C1C]/15 py-10 text-center md:py-14"
        >
          <div className="flex justify-center font-display text-[24px] leading-none md:text-[30px]">
            <BrandMark />
          </div>
          <p className="mx-auto mt-3 max-w-[680px] text-center font-display text-[24px] leading-[1.3] text-[#261317] md:text-[30px]">
            {SIGN_OFF}
          </p>
          <div className="mt-5 flex justify-center">
            <Ctas onWaitlistClick={scrollToFooterNewsletter} />
          </div>
        </section>
      </div>
    </main>
  );
};

export default AboutPage;
