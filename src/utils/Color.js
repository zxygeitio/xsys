/**
 * Color - 颜色工具
 */

export const PALETTE = Object.freeze({
  BLACK_DEEP:    '#0a0a14',
  PURPLE_DARK:   '#1a0a2e',
  PURPLE_SHADOW: '#2d1b4e',
  GRAY_STEEL:    '#3a3a52',
  GRAY_LIGHT:    '#5a5a72',
  GRAY_SILVER:   '#8a8aa2',
  PINK_NEON:     '#ff2a6d',
  PURPLE_NEON:   '#d300c5',
  CYAN_NEON:     '#05d9e8',
  GREEN_NEON:    '#39ff14',
  YELLOW_WARN:   '#f9f871',
  WHITE:         '#ffffff',
});

/**
 * HEX 转 RGB
 * @param {string} hex
 * @returns {{r: number, g: number, b: number} | null}
 */
export function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

/**
 * RGB 转 HEX
 * @param {number} r 0-255
 * @param {number} g 0-255
 * @param {number} b 0-255
 * @returns {string}
 */
export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((x) => {
    const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

/**
 * 混合两种颜色
 * @param {string} color1
 * @param {string} color2
 * @param {number} ratio 0-1
 * @returns {string}
 */
export function mixColors(color1, color2, ratio = 0.5) {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  if (!c1 || !c2) return color1;
  return rgbToHex(
    c1.r * (1 - ratio) + c2.r * ratio,
    c1.g * (1 - ratio) + c2.g * ratio,
    c1.b * (1 - ratio) + c2.b * ratio,
  );
}

/**
 * 加深颜色
 * @param {string} color
 * @param {number} amount 0-1
 * @returns {string}
 */
export function darken(color, amount = 0.2) {
  const c = hexToRgb(color);
  if (!c) return color;
  return rgbToHex(c.r * (1 - amount), c.g * (1 - amount), c.b * (1 - amount));
}

/**
 * 提亮颜色
 * @param {string} color
 * @param {number} amount 0-1
 * @returns {string}
 */
export function lighten(color, amount = 0.2) {
  return mixColors(color, PALETTE.WHITE, amount);
}
