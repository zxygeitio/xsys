/**
 * DisplayConfig - 显示配置常量
 */
export const DisplayConfig = Object.freeze({
  // 逻辑分辨率（基准）
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,

  // 像素精度
  PIXEL_SIZE: 1,

  // 性能
  TARGET_FPS: 60,
  MIN_FPS: 30,

  // 调色板
  COLORS: {
    BLACK_DEEP: '#0a0a14',
    PURPLE_DARK: '#1a0a2e',
    PURPLE_SHADOW: '#2d1b4e',
    GRAY_STEEL: '#3a3a52',
    GRAY_LIGHT: '#5a5a72',
    GRAY_SILVER: '#8a8aa2',
    PINK_NEON: '#ff2a6d',
    PURPLE_NEON: '#d300c5',
    CYAN_NEON: '#05d9e8',
    GREEN_NEON: '#39ff14',
    YELLOW_WARN: '#f9f871',
    WHITE: '#ffffff',
  },

  // 字体
  FONT_FAMILY: "'Courier New', 'Consolas', monospace",

  // 字号
  FONT_SIZES: {
    SMALL: 12,
    NORMAL: 14,
    LARGE: 18,
    XLARGE: 24,
    TITLE: 32,
  },
});
