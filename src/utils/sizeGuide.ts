import {
  SIZE_GUIDE_CHARTS as RAW_CHARTS,
  resolveChartKeyForProduct as rawResolveChartKey,
  recommendSizeFromGuide as rawRecommendSize,
  getBodyGuideRange as rawGetBodyGuideRange,
} from "../../server/size-guide.js";
import type { ShopifyProduct } from "../types";

export type SizeChartKey =
  | "classic-full-sleeve"
  | "double-pocket"
  | "cuban-collar"
  | "pleated-trouser";

export type MeasurementUnit = "in" | "cm";
export type FitPreference = "tailored" | "regular" | "relaxed";

export interface ShirtMeasurements {
  collar: number;
  shoulder: number;
  chest: number;
  waist: number;
  frontLength: number;
  sleeveLength: number;
}

export interface TrouserMeasurements {
  waist: number;
  hip: number;
  bottomRound: number;
  length: number;
  inseamLength: number;
}

export interface ShirtSizeRow {
  size: "S" | "M" | "L" | "XL";
  label: string;
  in: ShirtMeasurements;
  cm: ShirtMeasurements;
}

export interface TrouserSizeRow {
  size: "S" | "M" | "L" | "XL";
  label: string;
  in: TrouserMeasurements;
  cm: TrouserMeasurements;
}

export interface ShirtSizeChart {
  key: "classic-full-sleeve" | "double-pocket" | "cuban-collar";
  name: string;
  garmentCategory: "shirt";
  sizes: ShirtSizeRow[];
}

export interface TrouserSizeChart {
  key: "pleated-trouser";
  name: string;
  garmentCategory: "trouser";
  sizes: TrouserSizeRow[];
}

export type SizeGuideChart = ShirtSizeChart | TrouserSizeChart;

export const SIZE_GUIDE_CHARTS = RAW_CHARTS as Record<
  SizeChartKey,
  SizeGuideChart
>;

export interface SizeRecommendationInput {
  chartKey: SizeChartKey;
  unit: MeasurementUnit;
  fitPreference: FitPreference;
  heightCm?: number;
  shoulder?: number;
  chest?: number;
  waist?: number;
  hip?: number;
  sleeveLength?: number;
  inseamLength?: number;
}

export interface SizeRecommendationResult {
  chartName: string;
  chartKey: SizeChartKey;
  garmentCategory: "shirt" | "trouser";
  size: "S" | "M" | "L" | "XL";
  label: string;
  specs: ShirtMeasurements | TrouserMeasurements;
  unit: MeasurementUnit;
  comparisons: string[];
  notes: string[];
  alternateLabel: string | null;
  alternateSize: "S" | "M" | "L" | "XL" | null;
}

export function resolveChartKeyForProduct(
  product?: Pick<ShopifyProduct, "productType" | "title" | "handle"> | null,
): SizeChartKey {
  return rawResolveChartKey(product) as SizeChartKey;
}

export function recommendSizeFromGuide(
  input: SizeRecommendationInput,
): SizeRecommendationResult {
  const fn = rawRecommendSize as unknown as (
    arg: SizeRecommendationInput,
  ) => SizeRecommendationResult;
  return fn(input);
}

/** Body-measurement range the chart covers (garment range minus ease). */
export function getBodyGuideRange(
  chartKey: SizeChartKey,
  key: "shoulder" | "chest" | "waist" | "hip",
  unit: MeasurementUnit,
): { min: number; max: number } {
  return (rawGetBodyGuideRange as (
    k: SizeChartKey,
    m: string,
    u: MeasurementUnit,
  ) => { min: number; max: number })(chartKey, key, unit);
}
