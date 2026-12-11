import { Platform } from "react-native";

export const colors = {
  // Sketch Brand & Accent
  primary: "#151515",
  onPrimary: "#FFFFFF",
  haloPink: "#FC7A9B",
  haloViolet: "#B47EEE",
  haloAmber: "#F7BD2F",
  haloPeach: "#F8A57E",
  glowSun: "#FFD98C",
  labelPeach: "#F7E5C6",
  labelMint: "#B9E8DE",
  labelSky: "#DCEEFE",
  flagAmber: "#D5910C",
  success: "#16A765",
  danger: "#E54861",

  // Sketch Surfaces
  canvas: "#F5F5F5",
  canvasSoft: "#FAFAFA",
  surface: "#FFFFFF",
  surfaceMuted: "#F2F2F2",
  surfaceBlack: "#000000",
  surfaceMidnight: "#141D33",
  field: "#F9F9F9",
  chipFill: "#F0F0F0",
  mist: "#EBEBEB",
  hairline: "#E6E6E6",
  keycapLine: "#CCCCCC",
  successSoft: "#DDF8EA",
  dangerSoft: "#FCE5EA",

  // Sketch Text
  ink: "#212123",
  inkSoft: "#4A4A4A",
  inkMuted: "#5C5C5C",

  // Backward-compatible semantic aliases
  muted: "#5C5C5C",
  green: "#151515",
  pink: "#FC7A9B",
  orange: "#F7BD2F",
  purple: "#B47EEE",
  cyan: "#141D33",
  soft: "#F5F5F5",
  input: "#F9F9F9",
  border: "#E6E6E6",
  nav: "#FAFAFA",
  white: "#FFFFFF",
} as const;

export const fonts = {
  serif: Platform.select({
    ios: "Georgia",
    android: "serif",
    default: "Georgia, serif",
  }),
  sans: Platform.select({
    ios: "System",
    android: "sans-serif",
    default: "system-ui, sans-serif",
  }),
} as const;

export const radii = {
  xs: 6,
  sm: 8,
  md: 12,
  field: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  full: 9999,
} as const;
