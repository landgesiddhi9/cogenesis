import { useInView } from "../hooks/useInView";
import HomepageProductLink from "./HomepageProductLink";

const sectionImages = [
  { src: "/images/section3image1.jpg", alt: "Editorial look 1 – COGENESIS collection" },
  { src: "/images/section3image2.jpg", alt: "Editorial look 2 – COGENESIS collection" },
  { src: "/images/section3image3.jpg", alt: "Editorial look 3 – COGENESIS collection" },
];

const ProductStrip = () => {
  const { ref, isInView } = useInView({ threshold: 0.1 });

  return (
    <section
      ref={ref}
      id="product-collection"
      className="homepage-mobile-section homepage-section3 w-full bg-ivory py-16 border-t border-[#431C1C]/10"
      style={{ paddingLeft: 0, paddingRight: 0 }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 w-full gap-0 p-4 md:px-8 md:py-5 lg:px-[1.5in] lg:py-6">
        {sectionImages.map((img, i) => (
          <HomepageProductLink
            key={img.src}
            productKey="section3"
          >
            <div
              className={`aspect-[1150/1724] w-full overflow-hidden transition-all duration-1000 ease-out ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              }`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <img
                src={img.src}
                alt={img.alt}
                className="block w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </HomepageProductLink>
        ))}
      </div>
    </section>
  );
};

export default ProductStrip;
