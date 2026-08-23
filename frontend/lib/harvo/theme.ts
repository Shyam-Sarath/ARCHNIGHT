export const BRAND_NAME = "Harvo";

export const colors = {
  background: "#F7F0DF",
  surface: "#FFFDF8",
  brandPrimary: "#667449",
  brandPrimaryDark: "#3F4B2D",
  brandAccent: "#D99C1E",
  brandAccentSoft: "#F3DFA8",
  textPrimary: "#302D25",
  textSecondary: "#6D685C",
  muted: "#969080",
  border: "#DED7C7",
  success: "#567A58",
  warning: "#D99C1E",
  danger: "#B95243",
  white: "#FFFFFF",
  black: "#000000"
} as const;

export const spacing = {
  xs: 4, sm: 8, md: 12, base: 16, lg: 20, xl: 24,
  "2xl": 32, "3xl": 40, "4xl": 48, "5xl": 64,
  "6xl": 80, "7xl": 96
} as const;

export const radius = {
  sm: 10, md: 16, card: 24, sheet: 28, pill: 999
} as const;

export const typography = {
  display: { fontSize: 42, lineHeight: 48, fontWeight: "400" },
  h1: { fontSize: 30, lineHeight: 38, fontWeight: "700" },
  h2: { fontSize: 24, lineHeight: 31, fontWeight: "700" },
  h3: { fontSize: 19, lineHeight: 26, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 24, fontWeight: "400" },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: "500" },
  label: { fontSize: 13, lineHeight: 18, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  button: { fontSize: 15, lineHeight: 20, fontWeight: "700" }
} as const;
