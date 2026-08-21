import en from "./locales/en";
import ta from "./locales/ta";
import te from "./locales/te";
import ml from "./locales/ml";
import hi from "./locales/hi";

export const translations = {
  en,
  ta,
  te,
  ml,
  hi,
} as const;

export type LanguageCode = keyof typeof translations;

export type TranslationKey = keyof typeof translations.en;

export { en, ta, te, ml, hi };