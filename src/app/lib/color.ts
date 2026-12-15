import { RGBColor } from "@/app/types/types";

const WCAG_AA_CONTRAST_RATIO = 4.5; // Minimum contrast for normal text in the WCAG AA guidelines

/**
 * Convert a color from hexCode to an RGB array
 *
 * @param {string} hexCode - hex code, such as "#ff8800"
 * @returns {RGBColor} - Array of rgb values
 */
export const hexToRGB = (hexCode: string): RGBColor => {
  hexCode = hexCode.replace("#", "");
  const r = parseInt(hexCode.substring(0, 2), 16);
  const g = parseInt(hexCode.substring(2, 4), 16);
  const b = parseInt(hexCode.substring(4, 6), 16);
  return [r, g, b];
};

/**
 * Convert an RGB array to a hex code
 *
 * @param {RGBColor} rgb - Array of rgb values
 * @returns {string} - hex code, such as "#ff8800"
 */
export const rgbToHex = (rgb: RGBColor): string =>
  `#${rgb.map((val) => val.toString(16).padStart(2, "0")).join("")}`;

/**
 * Calculate the relative luminance of an RGB color
 *
 * @param {RGBColor} rgb - The color whose luminance to calculate
 * @returns {number} - The luminance of the color
 */
export const rgbToLuminance = (rgb: RGBColor): number => {
  const [r, g, b] = rgb.map((val) => val / 255);
  const rLinear = r <= 0.04045 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const gLinear = g <= 0.04045 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const bLinear = b <= 0.04045 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);
  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
};

/**
 * Calculate the contrast ratio between two colors
 *
 * @param {RGBColor} color1
 * @param {RGBColor} color2
 * @returns {number} - The contrast ratio, from 1 (no contrast) to 21 (black on white)
 */
export const contrastRatio = (color1: RGBColor, color2: RGBColor): number => {
  const luminance1 = rgbToLuminance(color1);
  const luminance2 = rgbToLuminance(color2);
  const brighter = Math.max(luminance1, luminance2);
  const darker = Math.min(luminance1, luminance2);
  return (brighter + 0.05) / (darker + 0.05);
};

/**
 * Brighten a color until it has enough contrast against a dark background
 *
 * @param {string} hexCode - hex code of the color to adjust
 * @param {string} backgroundHexCode - hex code of the background the color is shown on
 * @param {number} minimumRatio - The contrast ratio to reach
 * @returns {string} - hex code of the adjusted color (unchanged if it already has enough contrast)
 */
export const adjustContrast = (
  hexCode: string,
  backgroundHexCode: string,
  minimumRatio = WCAG_AA_CONTRAST_RATIO
): string => {
  const background = hexToRGB(backgroundHexCode);
  const color = hexToRGB(hexCode);

  if (contrastRatio(color, background) >= minimumRatio) {
    return hexCode; // Color already has adequate contrast
  }

  // Increase brightness of the color until contrast is met, stopping at white
  const adjustedColor: RGBColor = [...color];
  while (
    contrastRatio(adjustedColor, background) < minimumRatio &&
    adjustedColor.some((val) => val < 255)
  ) {
    for (let i = 0; i < 3; i++) {
      adjustedColor[i] = Math.min(255, adjustedColor[i] + 10);
    }
  }

  return rgbToHex(adjustedColor);
};
