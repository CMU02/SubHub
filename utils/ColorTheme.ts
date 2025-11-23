import { Colors } from "../types/Theme";

// Light Mode Colors
export const lightColors: Colors = {
  // Background & Surface
  bg: "#FFF",
  surface: "#F7F8FA",
  border: "#E6E8EC",

  // Text Colors (4.5:1 contrast ratio)
  text: "#0F172A",
  textSecondary: "#475569",
  muted: "#94A3B8",

  // Brand Colors
  primary: "#1FD1A7",
  primaryFg: "#062B25",
  secondary: "#19376D",
  secondaryFg: "#E6E8EC",

  // Status Colors
  success: "#16A34A",
  warning: "#F59E0B",
  error: "#EF4444",

  // Charts Colors (6 colors for categories)
  chart: [
    "#1FD1A7", // Primary mint
    "#576CBC", // Indigo
    "#F59E0B", // Amber
    "#0EA5E9", // Sky blue
    "#EF4444", // Red
    "#16A34A", // Green
  ],
};

// Dark Mode Colors
export const darkColors: Colors = {
  // Background & Surface
  bg: "#0F1115",
  surface: "#161A1F",
  border: "#242B33",

  // Text Colors (4.5:1 contrast ratio)
  text: "#E6E8EC",
  textSecondary: "#A8B0B9",
  muted: "#6B7280",

  // Brand Colors (same primary, adjusted for dark mode)
  primary: "#1FD1A7",
  primaryFg: "#062B25",
  secondary: "#19376D",
  secondaryFg: "#E6E8EC",

  // Status Colors
  success: "#16A34A",
  warning: "#F59E0B",
  error: "#EF4444",

  // Chart Colors (adjusted for dark mode visibility)
  chart: [
    "#1FD1A7", // Primary mint
    "#8DA2FB", // Lighter indigo for dark mode
    "#F59E0B", // Amber
    "#38BDF8", // Lighter sky blue
    "#F87171", // Lighter red
    "#22C55E", // Lighter green
  ],
};

const ColorTheme = (isDark: boolean): Colors =>
  isDark ? darkColors : lightColors;
export default ColorTheme;
