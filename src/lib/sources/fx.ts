import "server-only";
import { cached, fetchJson } from "../http";

/** Exchange rates from the European Central Bank via the Frankfurter API. */
export type FxRates = { base: "USD"; date: string; rates: Record<string, number>; fetchedAt: string };

export async function getFxRates(): Promise<FxRates | null> {
  return cached("fx:usd", 6 * 3600, async () => {
    const d = await fetchJson<{ base: string; date: string; rates: Record<string, number> }>(
      "https://api.frankfurter.dev/v1/latest?base=USD",
      { timeoutMs: 8000 },
    );
    return { base: "USD" as const, date: d.date, rates: { USD: 1, ...d.rates }, fetchedAt: new Date().toISOString() };
  });
}

export const FX_SOURCE = { name: "European Central Bank reference rates (via Frankfurter)", url: "https://www.frankfurter.app" };

/** Currencies offered in the selector (ECB publishes all of these). */
export const CURRENCIES: { code: string; label: string }[] = [
  { code: "USD", label: "US Dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "JPY", label: "Japanese Yen" },
  { code: "CHF", label: "Swiss Franc" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "NZD", label: "New Zealand Dollar" },
  { code: "CNY", label: "Chinese Yuan" },
  { code: "HKD", label: "Hong Kong Dollar" },
  { code: "SGD", label: "Singapore Dollar" },
  { code: "INR", label: "Indian Rupee" },
  { code: "KRW", label: "South Korean Won" },
  { code: "SEK", label: "Swedish Krona" },
  { code: "NOK", label: "Norwegian Krone" },
  { code: "DKK", label: "Danish Krone" },
  { code: "PLN", label: "Polish Złoty" },
  { code: "CZK", label: "Czech Koruna" },
  { code: "HUF", label: "Hungarian Forint" },
  { code: "TRY", label: "Turkish Lira" },
  { code: "BRL", label: "Brazilian Real" },
  { code: "MXN", label: "Mexican Peso" },
  { code: "ZAR", label: "South African Rand" },
  { code: "ILS", label: "Israeli Shekel" },
  { code: "THB", label: "Thai Baht" },
  { code: "MYR", label: "Malaysian Ringgit" },
  { code: "IDR", label: "Indonesian Rupiah" },
  { code: "PHP", label: "Philippine Peso" },
];

export const CURRENCY_CODES = new Set(CURRENCIES.map((c) => c.code));
