export {};

declare global {
  interface Intl {
    supportedValuesOf(key: "timeZone"): string[];
  }
}
