/**
 * CoGenesis Official Size Guide & Size Recommendation Engine
 * Single source of truth used by SizeGuideDrawer, SizeRecommenderModal, and the AI Concierge.
 */

export const SIZE_GUIDE_CHARTS = {
  "classic-full-sleeve": {
    key: "classic-full-sleeve",
    name: "Classic Collar Full Sleeve Shirt",
    garmentCategory: "shirt",
    sizes: [
      {
        size: "S",
        label: "S-38",
        in: { collar: 15.5, shoulder: 19, chest: 35.5, waist: 31, frontLength: 27.5, sleeveLength: 23.5 },
        cm: { collar: 39.4, shoulder: 48.3, chest: 90, waist: 78.7, frontLength: 69.9, sleeveLength: 59.7 },
      },
      {
        size: "M",
        label: "M-40",
        in: { collar: 16, shoulder: 19.5, chest: 38.5, waist: 34, frontLength: 28.5, sleeveLength: 24 },
        cm: { collar: 40.7, shoulder: 49.5, chest: 97.8, waist: 86.4, frontLength: 72.4, sleeveLength: 61 },
      },
      {
        size: "L",
        label: "L-42",
        in: { collar: 16.5, shoulder: 20.5, chest: 42, waist: 37, frontLength: 29.5, sleeveLength: 24.5 },
        cm: { collar: 41.9, shoulder: 52, chest: 106.7, waist: 94, frontLength: 74.9, sleeveLength: 62.2 },
      },
      {
        size: "XL",
        label: "XL-44",
        in: { collar: 17, shoulder: 21, chest: 45, waist: 41, frontLength: 30.5, sleeveLength: 25 },
        cm: { collar: 43.2, shoulder: 53.4, chest: 114.3, waist: 104, frontLength: 77.5, sleeveLength: 63.5 },
      },
    ],
  },
  "double-pocket": {
    key: "double-pocket",
    name: "Classic Collar Double Pocket Shirt",
    garmentCategory: "shirt",
    sizes: [
      {
        size: "S",
        label: "S-38",
        in: { collar: 15.5, shoulder: 19, chest: 35.5, waist: 31, frontLength: 27, sleeveLength: 23.5 },
        cm: { collar: 39.4, shoulder: 48.3, chest: 90, waist: 78.7, frontLength: 68.6, sleeveLength: 59.7 },
      },
      {
        size: "M",
        label: "M-40",
        in: { collar: 16, shoulder: 19.5, chest: 38.5, waist: 34, frontLength: 27.5, sleeveLength: 24 },
        cm: { collar: 40.7, shoulder: 49.5, chest: 97.8, waist: 86.4, frontLength: 69.9, sleeveLength: 61 },
      },
      {
        size: "L",
        label: "L-42",
        in: { collar: 16.5, shoulder: 20.5, chest: 42, waist: 37, frontLength: 28.5, sleeveLength: 24.5 },
        cm: { collar: 41.9, shoulder: 52, chest: 106.7, waist: 94, frontLength: 72.4, sleeveLength: 62.2 },
      },
      {
        size: "XL",
        label: "XL-44",
        in: { collar: 17, shoulder: 21, chest: 45, waist: 41, frontLength: 29.5, sleeveLength: 25 },
        cm: { collar: 43.2, shoulder: 53.4, chest: 114.3, waist: 104, frontLength: 74.9, sleeveLength: 63.5 },
      },
    ],
  },
  "cuban-collar": {
    key: "cuban-collar",
    name: "Cuban Collar Shirt",
    garmentCategory: "shirt",
    sizes: [
      {
        size: "S",
        label: "S-38",
        in: { collar: 15.5, shoulder: 19, chest: 36, waist: 31, frontLength: 27, sleeveLength: 10.5 },
        cm: { collar: 39.4, shoulder: 48.3, chest: 91.4, waist: 78.7, frontLength: 68.6, sleeveLength: 26.7 },
      },
      {
        size: "M",
        label: "M-40",
        in: { collar: 16, shoulder: 19.5, chest: 38.5, waist: 34, frontLength: 27.5, sleeveLength: 11 },
        cm: { collar: 40.7, shoulder: 49.5, chest: 97.8, waist: 86.4, frontLength: 69.9, sleeveLength: 28 },
      },
      {
        size: "L",
        label: "L-42",
        in: { collar: 16.5, shoulder: 20.5, chest: 42, waist: 37, frontLength: 28.5, sleeveLength: 11.5 },
        cm: { collar: 41.9, shoulder: 52, chest: 106.7, waist: 94, frontLength: 72.4, sleeveLength: 29.2 },
      },
      {
        size: "XL",
        label: "XL-44",
        in: { collar: 17, shoulder: 21, chest: 45, waist: 41, frontLength: 29.5, sleeveLength: 12 },
        cm: { collar: 43.2, shoulder: 53.4, chest: 114.3, waist: 104, frontLength: 74.9, sleeveLength: 30.5 },
      },
    ],
  },
  "pleated-trouser": {
    key: "pleated-trouser",
    name: "Pleated Trouser",
    garmentCategory: "trouser",
    sizes: [
      {
        size: "S",
        label: "S-30",
        in: { waist: 30, hip: 36, bottomRound: 14, length: 38.5, inseamLength: 30 },
        cm: { waist: 76.2, hip: 91.4, bottomRound: 35.5, length: 97.8, inseamLength: 76.2 },
      },
      {
        size: "M",
        label: "M-33",
        in: { waist: 33, hip: 37.5, bottomRound: 15, length: 39, inseamLength: 31 },
        cm: { waist: 83.8, hip: 95.2, bottomRound: 38.1, length: 99, inseamLength: 78.7 },
      },
      {
        size: "L",
        label: "L-36",
        in: { waist: 36, hip: 39, bottomRound: 16, length: 39.5, inseamLength: 32 },
        cm: { waist: 91.4, hip: 99, bottomRound: 40.6, length: 100.3, inseamLength: 81.3 },
      },
      {
        size: "XL",
        label: "XL-38",
        in: { waist: 38, hip: 40, bottomRound: 17, length: 40, inseamLength: 33 },
        cm: { waist: 96.5, hip: 101.6, bottomRound: 43.2, length: 101.6, inseamLength: 83.8 },
      },
    ],
  },
};

/**
 * The charts above are GARMENT measurements, but shoppers enter BODY
 * measurements. A garment has to be a little bigger than the body it fits
 * ("ease"), so each body measurement is raised by this much (inches) before it
 * is compared with the chart. Lengths (sleeve, inseam) need no ease.
 */
export const BODY_TO_GARMENT_EASE_IN = {
  shirt: { shoulder: 0, chest: 2, waist: 2 },
  trouser: { waist: 1, hip: 2 },
};

/** Ease for one measurement, in the unit the shopper is using. */
export function getEase(garmentCategory, key, unit = "in") {
  const inches = BODY_TO_GARMENT_EASE_IN[garmentCategory]?.[key] ?? 0;
  return unit === "cm" ? Math.round(inches * 2.54 * 10) / 10 : inches;
}

/**
 * Body-measurement range the chart covers for one key: the smallest and
 * largest garment value minus the ease. Used for the "Guide:" hints.
 */
export function getBodyGuideRange(chartKey, key, unit = "in") {
  const chart = SIZE_GUIDE_CHARTS[chartKey] || SIZE_GUIDE_CHARTS["classic-full-sleeve"];
  const measureUnit = unit === "cm" ? "cm" : "in";
  const ease = getEase(chart.garmentCategory, key, measureUnit);
  const values = chart.sizes.map((r) => r[measureUnit][key]);
  const round = (n) => Math.round(n * 10) / 10;
  return { min: round(values[0] - ease), max: round(values[values.length - 1] - ease) };
}

/**
 * Resolves the matching CoGenesis size chart key for a Shopify product.
 */
export function resolveChartKeyForProduct(product) {
  const type = (product?.productType || "").toLowerCase();
  const title = (product?.title || "").toLowerCase();
  const handle = (product?.handle || "").toLowerCase();
  const combined = `${type} ${title} ${handle}`;

  if (
    type.includes("trouser") ||
    type.includes("pant") ||
    title.includes("trouser") ||
    handle.includes("trouser")
  ) {
    return "pleated-trouser";
  }

  if (combined.includes("cuban")) {
    return "cuban-collar";
  }

  if (combined.includes("double pocket") || combined.includes("double-pocket")) {
    return "double-pocket";
  }

  return "classic-full-sleeve";
}

/**
 * Maps a measurement value onto a continuous 0..(N-1) size scale by piecewise linear interpolation.
 */
function interpolateScale(value, scaleValues) {
  if (value <= scaleValues[0]) {
    const step = scaleValues[1] - scaleValues[0] || 1;
    return Math.max(-0.5, (value - scaleValues[0]) / step);
  }
  const lastIdx = scaleValues.length - 1;
  if (value >= scaleValues[lastIdx]) {
    const step = scaleValues[lastIdx] - scaleValues[lastIdx - 1] || 1;
    return Math.min(lastIdx + 0.5, lastIdx + (value - scaleValues[lastIdx]) / step);
  }
  for (let i = 0; i < lastIdx; i++) {
    if (value >= scaleValues[i] && value <= scaleValues[i + 1]) {
      const span = scaleValues[i + 1] - scaleValues[i] || 1;
      return i + (value - scaleValues[i]) / span;
    }
  }
  return 1;
}

/**
 * Recommends a CoGenesis size strictly from the official Size Guide charts.
 * Inputs (all measurements may be supplied in `unit`: "in" | "cm", plus `heightCm`).
 */
export function recommendSizeFromGuide({
  chartKey = "classic-full-sleeve",
  unit = "in",
  fitPreference = "regular",
  heightCm = undefined,
  shoulder = undefined,
  chest = undefined,
  waist = undefined,
  hip = undefined,
  sleeveLength = undefined,
  inseamLength = undefined,
}) {
  const chart = SIZE_GUIDE_CHARTS[chartKey] || SIZE_GUIDE_CHARTS["classic-full-sleeve"];
  const rows = chart.sizes;
  const measureUnit = unit === "cm" ? "cm" : "in";
  const unitSuffix = measureUnit === "cm" ? "cm" : '"';

  const dimensions = [];

  if (chart.garmentCategory === "shirt") {
    if (typeof shoulder === "number" && Number.isFinite(shoulder) && shoulder > 0) {
      dimensions.push({
        key: "shoulder",
        label: "Shoulder",
        userValue: shoulder,
        scale: rows.map((r) => r[measureUnit].shoulder),
        weight: 1.0,
        score: interpolateScale(shoulder + getEase(chart.garmentCategory, "shoulder", measureUnit), rows.map((r) => r[measureUnit].shoulder)),
      });
    }
    if (typeof chest === "number" && Number.isFinite(chest) && chest > 0) {
      dimensions.push({
        key: "chest",
        label: "Chest",
        userValue: chest,
        scale: rows.map((r) => r[measureUnit].chest),
        weight: 1.0,
        score: interpolateScale(chest + getEase(chart.garmentCategory, "chest", measureUnit), rows.map((r) => r[measureUnit].chest)),
      });
    }
    if (typeof waist === "number" && Number.isFinite(waist) && waist > 0) {
      dimensions.push({
        key: "waist",
        label: "Waist",
        userValue: waist,
        scale: rows.map((r) => r[measureUnit].waist),
        weight: 0.85,
        score: interpolateScale(waist + getEase(chart.garmentCategory, "waist", measureUnit), rows.map((r) => r[measureUnit].waist)),
      });
    }
    if (typeof sleeveLength === "number" && Number.isFinite(sleeveLength) && sleeveLength > 0) {
      dimensions.push({
        key: "sleeveLength",
        label: "Sleeve Length",
        userValue: sleeveLength,
        scale: rows.map((r) => r[measureUnit].sleeveLength),
        weight: 0.5,
        score: interpolateScale(sleeveLength, rows.map((r) => r[measureUnit].sleeveLength)),
      });
    }
  } else {
    if (typeof waist === "number" && Number.isFinite(waist) && waist > 0) {
      dimensions.push({
        key: "waist",
        label: "Waist",
        userValue: waist,
        scale: rows.map((r) => r[measureUnit].waist),
        weight: 1.0,
        score: interpolateScale(waist + getEase(chart.garmentCategory, "waist", measureUnit), rows.map((r) => r[measureUnit].waist)),
      });
    }
    if (typeof hip === "number" && Number.isFinite(hip) && hip > 0) {
      dimensions.push({
        key: "hip",
        label: "Hip",
        userValue: hip,
        scale: rows.map((r) => r[measureUnit].hip),
        weight: 0.9,
        score: interpolateScale(hip + getEase(chart.garmentCategory, "hip", measureUnit), rows.map((r) => r[measureUnit].hip)),
      });
    }
    if (typeof inseamLength === "number" && Number.isFinite(inseamLength) && inseamLength > 0) {
      dimensions.push({
        key: "inseamLength",
        label: "Inseam",
        userValue: inseamLength,
        scale: rows.map((r) => r[measureUnit].inseamLength),
        weight: 0.45,
        score: interpolateScale(inseamLength, rows.map((r) => r[measureUnit].inseamLength)),
      });
    }
  }

  let baseScore = 1.0; // Default to M if only height is given
  if (dimensions.length > 0) {
    const primaryScores = dimensions.filter((d) => d.weight >= 0.85).map((d) => d.score);
    const maxPrimary = primaryScores.length > 0 ? Math.max(...primaryScores) : dimensions[0].score;
    const weightedAvg =
      dimensions.reduce((sum, d) => sum + d.score * d.weight, 0) /
      dimensions.reduce((sum, d) => sum + d.weight, 0);
    // Prioritize the constraining dimension so garments are never tight, tempered slightly by average
    baseScore = maxPrimary * 0.7 + weightedAvg * 0.3;
  } else if (typeof heightCm === "number" && Number.isFinite(heightCm) && heightCm > 0) {
    // Fallback heuristic if only height was entered
    baseScore = interpolateScale(heightCm, [168, 175, 182, 189]);
  }

  // Fit preference adjustment
  let fitOffset = 0;
  if (fitPreference === "tailored") fitOffset = -0.18;
  if (fitPreference === "relaxed") fitOffset = 0.35;

  const adjustedScore = baseScore + fitOffset;
  const clampedIndex = Math.max(0, Math.min(rows.length - 1, Math.round(adjustedScore)));
  const recommendedRow = rows[clampedIndex];
  const alternateIndex =
    adjustedScore > clampedIndex && clampedIndex < rows.length - 1
      ? clampedIndex + 1
      : adjustedScore < clampedIndex && clampedIndex > 0
        ? clampedIndex - 1
        : null;
  const alternateRow = alternateIndex !== null ? rows[alternateIndex] : null;

  // Build concise, grounded explanations referencing exact Size Guide numbers
  const notes = [];
  const comparisons = dimensions.map((d) => {
    const specVal = recommendedRow[measureUnit][d.key];
    const ease = getEase(chart.garmentCategory, d.key, measureUnit);
    const needs = Math.round((d.userValue + ease) * 10) / 10;
    return ease > 0
      ? `${d.label}: your ${d.userValue}${unitSuffix} body fits a garment of about ${needs}${unitSuffix}; ${recommendedRow.label} measures ${specVal}${unitSuffix}`
      : `${d.label}: yours ${d.userValue}${unitSuffix} vs ${recommendedRow.label} garment ${specVal}${unitSuffix}`;
  });

  if (typeof heightCm === "number" && Number.isFinite(heightCm) && heightCm > 0) {
    if (chart.garmentCategory === "shirt") {
      const len = recommendedRow[measureUnit].frontLength;
      const slv = recommendedRow[measureUnit].sleeveLength;
      if (heightCm >= 183 && clampedIndex < rows.length - 1) {
        const nextRow = rows[clampedIndex + 1];
        notes.push(
          `At ${Math.round(heightCm)} cm height, ${recommendedRow.label} provides a ${len}${unitSuffix} front length and ${slv}${unitSuffix} sleeve. If you prefer extra torso/sleeve coverage, consider ${nextRow.label} (${nextRow[measureUnit].frontLength}${unitSuffix} length).`
        );
      } else {
        notes.push(
          `For ${Math.round(heightCm)} cm height, ${recommendedRow.label} pairs with a ${len}${unitSuffix} front length and ${slv}${unitSuffix} sleeve length.`
        );
      }
    } else {
      const inseam = recommendedRow[measureUnit].inseamLength;
      const outseam = recommendedRow[measureUnit].length;
      if (heightCm < 170) {
        notes.push(
          `At ${Math.round(heightCm)} cm height, ${recommendedRow.label} features a ${inseam}${unitSuffix} inseam (${outseam}${unitSuffix} full length), which allows room for tailoring if you prefer a cropped break.`
        );
      } else if (heightCm >= 185 && clampedIndex < rows.length - 1) {
        notes.push(
          `At ${Math.round(heightCm)} cm height, ${recommendedRow.label} has a ${inseam}${unitSuffix} inseam and ${outseam}${unitSuffix} length.`
        );
      } else {
        notes.push(
          `For ${Math.round(heightCm)} cm height, ${recommendedRow.label} offers a ${inseam}${unitSuffix} inseam and ${outseam}${unitSuffix} total length.`
        );
      }
    }
  }

  if (fitPreference === "relaxed" && alternateRow === null && clampedIndex < rows.length - 1) {
    notes.push(`For an intentionally oversized drape, you may also size up to ${rows[clampedIndex + 1].label}.`);
  }

  return {
    chartName: chart.name,
    chartKey: chart.key,
    garmentCategory: chart.garmentCategory,
    size: recommendedRow.size,
    label: recommendedRow.label,
    specs: recommendedRow[measureUnit],
    unit: measureUnit,
    comparisons,
    notes,
    alternateLabel: alternateRow ? alternateRow.label : null,
    alternateSize: alternateRow ? alternateRow.size : null,
  };
}

/**
 * Formats all 4 official CoGenesis size charts as compact structured text for the AI Concierge prompt.
 */
export function formatSizeGuideForPrompt() {
  const sections = Object.values(SIZE_GUIDE_CHARTS).map((chart) => {
    if (chart.garmentCategory === "shirt") {
      const rows = chart.sizes
        .map(
          (r) =>
            `  - ${r.label} (${r.size}): Shoulder ${r.in.shoulder}" (${r.cm.shoulder}cm) | Chest ${r.in.chest}" (${r.cm.chest}cm) | Collar ${r.in.collar}" (${r.cm.collar}cm) | Waist ${r.in.waist}" (${r.cm.waist}cm) | Front Length ${r.in.frontLength}" (${r.cm.frontLength}cm) | Sleeve ${r.in.sleeveLength}" (${r.cm.sleeveLength}cm)`
        )
        .join("\n");
      return `${chart.name}:\n${rows}`;
    }

    const rows = chart.sizes
      .map(
        (r) =>
          `  - ${r.label} (${r.size}): Waist ${r.in.waist}" (${r.cm.waist}cm) | Hip ${r.in.hip}" (${r.cm.hip}cm) | Bottom Round ${r.in.bottomRound}" (${r.cm.bottomRound}cm) | Length ${r.in.length}" (${r.cm.length}cm) | Inseam ${r.in.inseamLength}" (${r.cm.inseamLength}cm)`
      )
      .join("\n");
    return `${chart.name}:\n${rows}`;
  });

  const easeNote =
    "These are GARMENT measurements. Shoppers usually give BODY measurements: " +
    `a garment should be about ${BODY_TO_GARMENT_EASE_IN.shirt.chest}" larger at the chest and ${BODY_TO_GARMENT_EASE_IN.shirt.waist}" at the waist for shirts, ` +
    `and ${BODY_TO_GARMENT_EASE_IN.trouser.waist}" at the waist and ${BODY_TO_GARMENT_EASE_IN.trouser.hip}" at the hip for trousers. ` +
    "Use the recommend_size tool rather than comparing body numbers to the chart directly.";

  return `${easeNote}\n\n${sections.join("\n\n")}`;
}
