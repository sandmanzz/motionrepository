/*
 * Particle Relief Hero — concept variants.
 * Same engine, same sampling, birth and hover maths. By role:
 *   the relief      gold bird bas-relief (image)  → the city by night (aerial photo) → a trench coat, unpicked (photo)
 *   the red accent  red crest                     → the delivery route                   → the thread that holds the seams
 *   palette         gold on night blue            → bun gold on grill brown              → linen on indigo
 * All sources are photos turned into luminance on black (brighter = denser particles), pure #ff0000 = accent particles.
 *
 * window.ParticleHeroVariants = [{ id, label, concept, business, theme, copy, options, small? }]   small = options under 768px
 */
(function (global) {
  "use strict";

  global.ParticleHeroVariants = [
    {
      id: "original",
      label: "Original",
      concept: "Gold bird relief, red crest",
      business: "Luxury lacquer & gold atelier",
      theme: { "--ph-bg": "#070a1a", "--ph-bg-glow": "#171c3d", "--ph-ink": "#f4eadb", "--ph-gold": "#e2bd6e",
        "--ph-serif": "\"Bodoni Moda\", \"Bodoni 72\", Didot, Georgia, serif", "--ph-sans": "\"Space Grotesk\", Helvetica, Arial, sans-serif" },
      vsBg: "rgba(7,10,26,.84)",
      copy: { nav: ["Collection", "Atelier", "Enquire"], eyebrow: "Lacquer &amp; Gold", title: "GRUS", sub: "Stillness, in full flight.", hint: "Move to polish the gold" },
      options: { image: "assets/relief.webp" }
    },
    {
      id: "food",
      label: "Food",
      concept: "A flight over the city by night in particles: the route and both addresses are the accent",
      business: "Patty Club — smash-burger delivery + weekly club",
      theme: { "--ph-bg": "#160b07", "--ph-bg-glow": "#3d1a0e", "--ph-ink": "#fff3df", "--ph-gold": "#f2b705",
        "--ph-serif": "\"Archivo Black\", \"Arial Black\", sans-serif", "--ph-sans": "Archivo, 'Helvetica Neue', Arial, sans-serif" },
      vsBg: "rgba(43,22,16,.88)",
      copy: { nav: ["Menu", "Zones", "Order"], eyebrow: "Patty Club · Delivery check", title: "25 MIN", sub: "Kemang kitchen → your door. You are inside the zone.", hint: "Light up the streets" },
      options: { image: "assets/city-relief.webp", count: 340000, countMobile: 110000, sampleWidth: 1400, threshold: 0.05, gamma: 1.15, tone: 1, size: 1.6, drift: 0.16, titleDim: 0.85, brush: 0.11,
        fitWidth: 1, fitHeight: 1.04, offsetX: 0.17, offsetY: 0.045, colors: { base: "#e8913a", highlight: "#fff0d2", accent: "#e3281c" } },
      small: { fitWidth: 1.6, fitHeight: 0.8, offsetX: 0.03, offsetY: -0.125, size: 2 }
    },
    {
      id: "fashion",
      label: "Fashion",
      concept: "A trench coat hangs unpicked at its seams: the thread that holds it is the accent",
      business: "Second Seam — circular fashion: buy, mend, resell",
      theme: { "--ph-bg": "#11172a", "--ph-bg-glow": "#2a3858", "--ph-ink": "#f3eee4", "--ph-gold": "#d9b8a3",
        "--ph-serif": "\"Instrument Serif\", Georgia, serif", "--ph-sans": "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" },
      vsBg: "rgba(17,23,42,.86)",
      copy: { nav: ["Patterns", "Repairs", "Sell"], eyebrow: "Second Seam · Pattern Nº 07", title: "Field Trench", sub: "The 1987 original, unpicked at the shoulders and the waist, ready to be sewn to your size.", hint: "Feel the cloth" },
      options: { image: "assets/coat-relief.webp", count: 300000, countMobile: 120000, sampleWidth: 1240, threshold: 0.05, gamma: 1.25, tone: 0.85, size: 1.5, drift: 0.16, titleDim: 0.85, brush: 0.12,
        fitWidth: 0.66, fitHeight: 0.98, offsetX: 0.19, offsetY: 0.028, colors: { base: "#c9b594", highlight: "#fffaf0", accent: "#e0653a" } },
      small: { image: "assets/coat-relief-phone.webp", fitWidth: 1, fitHeight: 0.66, offsetX: 0, offsetY: -0.115, size: 2 }
    }
  ];
})(window);
