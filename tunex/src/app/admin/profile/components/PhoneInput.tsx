"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { getCountryCallingCode, getCountries, isValidPhoneNumber, parsePhoneNumber, type CountryCode } from "libphonenumber-js";
import { getNames, registerLocale } from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";
import { ChevronDown, Search, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CountryData {
  code: CountryCode;
  name: string;
  callingCode: string;
  flag: string;
}

function getFlagEmoji(countryCode: string): string {
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 0x1F1E6 + char.charCodeAt(0) - 65);
  return String.fromCodePoint(...codePoints);
}

function buildCountryData(): CountryData[] {
  registerLocale(enLocale);
  const countryNames = getNames("en");
  const countries: CountryData[] = [];

  for (const code of getCountries()) {
    const upperCode = code.toUpperCase();
    const name = countryNames[upperCode];
    if (!name) continue;

    let callingCode: string | undefined;
    try {
      callingCode = getCountryCallingCode(code);
    } catch {
      continue;
    }

    countries.push({
      code: code as CountryCode,
      name,
      callingCode: `+${callingCode}`,
      flag: getFlagEmoji(code),
    });
  }

  return countries.sort((a, b) => a.name.localeCompare(b.name));
}

const BLOCKED_COUNTRY_CODES = new Set(["PK", "BD"]);

const ALL_COUNTRIES = buildCountryData().filter(
  (country) => !BLOCKED_COUNTRY_CODES.has(country.code.toUpperCase())
);

function findCountryByCode(code: string | null | undefined): CountryData | undefined {
  if (!code) return undefined;
  return ALL_COUNTRIES.find((c) => c.code === code.toUpperCase());
}

function normalizePhoneValue(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const withPlus = trimmed.startsWith("+") ? trimmed : `+${trimmed}`;

  try {
    const parsed = parsePhoneNumber(withPlus);
    if (parsed) {
      return parsed.number;
    }
  } catch {
    // fall through
  }

  return trimmed;
}

function detectCountryFromPhone(raw: string | null | undefined): CountryData | undefined {
  const normalized = normalizePhoneValue(raw);
  if (!normalized) return undefined;

  try {
    const parsed = parsePhoneNumber(normalized);
    if (parsed && parsed.country) {
      return findCountryByCode(parsed.country);
    }
  } catch {
    // ignore
  }

  return undefined;
}

function extractLocalNumber(raw: string | null | undefined, country: CountryData): string {
  const normalized = normalizePhoneValue(raw);
  if (!normalized) return "";

  try {
    const parsed = parsePhoneNumber(normalized);
    if (parsed && parsed.country === country.code) {
      const national = parsed.nationalNumber;
      if (national) return national;
    }
  } catch {
    // ignore
  }

  const cleaned = normalized.replace(new RegExp(`^\\+?${country.callingCode.replace("+", "")}`), "").trim();
  return cleaned;
}

interface PhoneInputProps {
  value: string | null;
  onChange: (value: string) => void;
  onValidationChange?: (isValid: boolean, error?: string) => void;
  disabled?: boolean;
}

export default function PhoneInput({ value, onChange, onValidationChange, disabled }: PhoneInputProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalizedValue = useMemo(() => normalizePhoneValue(value), [value]);

  const [selectedCountry, setSelectedCountry] = useState<CountryData | undefined>(() =>
    detectCountryFromPhone(value)
  );

  const localNumber = useMemo(() => {
    if (!selectedCountry) return normalizedValue.replace(/^\+/, "");
    return extractLocalNumber(value, selectedCountry);
  }, [value, selectedCountry, normalizedValue]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;

    return ALL_COUNTRIES.filter((c) => {
      const searchable = `${c.name} ${c.callingCode} ${c.code}`.toLowerCase();
      return searchable.includes(q);
    });
  }, [search]);

  const fullPhoneNumber = useMemo(() => {
    if (!selectedCountry) return localNumber;
    const digits = localNumber.replace(/\D/g, "");
    if (!digits) return "";
    return `${selectedCountry.callingCode}${digits}`;
  }, [selectedCountry, localNumber]);

  useEffect(() => {
    if (!selectedCountry) {
      onValidationChange?.(false, "Select a country code");
      return;
    }

    const digits = localNumber.replace(/\D/g, "");
    if (!digits) {
      onValidationChange?.(false, "Enter a phone number");
      return;
    }

    const candidate = `${selectedCountry.callingCode}${digits}`;
    try {
      const isValid = isValidPhoneNumber(candidate, selectedCountry.code);
      if (isValid) {
        onValidationChange?.(true);
      } else {
        onValidationChange?.(false, "Enter a valid phone number for the selected country");
      }
    } catch {
      onValidationChange?.(false, "Unable to validate phone number");
    }
  }, [selectedCountry, localNumber, onValidationChange]);

  useEffect(() => {
    if (fullPhoneNumber && selectedCountry) {
      const normalizedValue = normalizePhoneValue(value);
      if (fullPhoneNumber !== normalizedValue) {
        onChange(fullPhoneNumber);
      }
    } else if (!fullPhoneNumber && !value) {
      onChange("");
    }
  }, [fullPhoneNumber, selectedCountry, onChange, value]);

  useEffect(() => {
    if (open && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [open]);

  const handleCountrySelect = (country: CountryData) => {
    setSelectedCountry(country);
    setOpen(false);
    setSearch("");
  };

  const handleLocalNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const digits = raw.replace(/\D/g, "");
    onChange(`${selectedCountry?.callingCode ?? ""}${digits}`);
  };

  const formatDisplayValue = useCallback((): string => {
    if (!value) return "";
    if (selectedCountry) {
      return localNumber;
    }
    const normalized = normalizePhoneValue(value);
    if (!normalized) return "";
    return normalized.replace(/^\+/, "").trim();
  }, [value, selectedCountry, localNumber]);

  const displayValue = useMemo(() => {
    if (value === fullPhoneNumber) {
      return formatDisplayValue();
    }
    return localNumber;
  }, [value, fullPhoneNumber, localNumber, formatDisplayValue]);

  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "flex items-center gap-2 bg-violet-950/40 border-violet-500/20 hover:bg-violet-950/30 w-[160px] justify-between",
              !selectedCountry && "text-violet-300/50"
            )}
          >
            <span className="flex items-center gap-2 truncate">
              <span className="text-base leading-none">{selectedCountry?.flag ?? "🌍"}</span>
              <span className="text-sm truncate">
                {selectedCountry?.name ?? "Select"}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-70" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[360px] max-w-[95vw] p-0 bg-[#111A32] border-violet-500/20 overflow-hidden" align="start">
          <div className="flex items-center gap-2 p-2 border-b border-violet-500/20">
            <Search className="h-4 w-4 shrink-0 text-violet-300/70" />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search countries..."
              className="h-8 bg-transparent border-none focus-visible:ring-0 text-tx-primary placeholder:text-violet-300/50"
            />
          </div>
          <ScrollArea className="h-[320px] max-h-[400px] scrollbar-hidden overflow-y-auto">
            <div className="p-1">
              {filteredCountries.length === 0 && (
                <p className="text-sm text-violet-300/70 p-2 text-center">No countries found</p>
              )}
              {filteredCountries.map((country) => (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => handleCountrySelect(country)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors",
                    selectedCountry?.code === country.code
                      ? "bg-cyan-600/20 text-cyan-300"
                      : "text-tx-primary hover:bg-violet-500/10"
                  )}
                >
                  <span className="text-base leading-none">{country.flag}</span>
                  <span className="flex-1 text-left truncate">{country.name}</span>
                  <span className="text-xs text-violet-300/70 shrink-0">{country.callingCode}</span>
                  {selectedCountry?.code === country.code && (
                    <Check className="h-4 w-4 shrink-0 text-cyan-400" />
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>
      <Input
        type="tel"
        value={displayValue}
        onChange={handleLocalNumberChange}
        disabled={disabled || !selectedCountry}
        placeholder={selectedCountry ? "9876543210" : "Select country first"}
        className={cn(
          "bg-violet-950/40 border-violet-500/20 flex-1 text-tx-primary",
          !selectedCountry && "opacity-50"
        )}
      />
    </div>
  );
}

export { getCountryCallingCode, getCountries, isValidPhoneNumber, parsePhoneNumber, type CountryCode };
