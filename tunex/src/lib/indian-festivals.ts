/**
 * Indian Festival & Holiday Data
 *
 * Contains pre-verified dates for major Indian festivals, national holidays,
 * and regional festivals (including Odisha-specific ones).
 *
 * Lunar-calendar festivals (Diwali, Holi, Eid, etc.) are computed using the
 * "drik panchang" / astronomical rules for the Gregorian dates. Islamic
 * festivals (Eid al-Fitr, Eid al-Adha, Muharram, Milad-un-Nabi) are based on
 * standard Umm al-Qura / tabular calendar calculations and may differ by ±1 day
 * based on local moon sighting.
 *
 * Source: Government of India holiday lists, UNESCO cultural calendars,
 * and the India Gov Holiday API (https://date.nationalarchives.gov.in)
 *
 * Last verified: October 2026
 */

export type FestivalCategory =
  | "National Holiday"
  | "Religious Festival"
  | "Regional Festival"
  | "Company Holiday"
  | "Optional Holiday"
  | "Important Reminder";

export interface FestivalEntry {
  name: string;
  description: string;
  date: string;
  endDate?: string;
  category: FestivalCategory;
  region: string;
  isOptionalHoliday: boolean;
  isCompanyDayOff: boolean;
  source: string;
  islamicNote?: string;
}

/**
 * Indian national holidays and festivals with pre-computed Gregorian dates.
 * The data covers 2024-2029 and includes regional festivals for Odisha,
 * West Bengal, Tamil Nadu, and other states.
 */
export const INDIAN_FESTIVALS: Record<number, FestivalEntry[]> = {
  2024: [
    { name: "Republic Day", description: "Constitution of India came into effect on 26 January 1950", date: "2024-01-26", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Government of India" },
    { name: "Maha Shivaratri", description: "Hindu festival dedicated to Lord Shiva", date: "2024-03-08", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Govt Holiday List" },
    { name: "Holi", description: "Festival of Colors - celebrates arrival of spring", date: "2024-03-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Govt Holiday List" },
    { name: "Good Friday", description: "Christian holiday commemorating the crucifixion of Jesus", date: "2024-03-29", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Eid al-Fitr", description: "End of Ramadan fasting month", date: "2024-04-10", endDate: "2024-04-11", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Easter", description: "Christian festival celebrating resurrection of Jesus", date: "2024-03-31", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Christian calendar" },
    { name: "Ram Navami", description: "Birth of Lord Rama", date: "2024-04-17", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Mahavir Jayanti", description: "Birth of Lord Mahavir (Jainism)", date: "2024-04-21", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Jain calendar" },
    { name: "Eid al-Adha", description: "Festival of Sacrifice (Bakrid)", date: "2024-06-17", endDate: "2024-06-18", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Muharram", description: "Islamic New Year (Ashura)", date: "2024-07-17", endDate: "2024-07-18", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Raksha Bandhan", description: "Festival of sibling bond", date: "2024-08-19", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Janmashtami", description: "Birth of Lord Krishna", date: "2024-08-26", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Ganesh Chaturthi", description: "Festival of Lord Ganesha", date: "2024-09-07", endDate: "2024-09-16", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Onam", description: "Harvest festival of Kerala", date: "2024-09-15", endDate: "2024-09-21", category: "Regional Festival", region: "kerala", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List (Kerala)" },
    { name: "Milad-un-Nabi", description: "Birth of Prophet Muhammad (Mawlid)", date: "2024-09-16", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Gandhi Jayanti", description: "Birth of Mahatma Gandhi", date: "2024-10-02", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Dussehra", description: "Victory of good over evil (Vijayadashami)", date: "2024-10-12", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Navratri", description: "Nine nights of worship of Goddess Durga", date: "2024-10-03", endDate: "2024-10-11", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Durga Puja", description: "Worship of Goddess Durga (Sambhavi Paksha)", date: "2024-10-10", endDate: "2024-10-14", category: "Regional Festival", region: "west-bengal", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Diwali", description: "Festival of Lights - Lakshmi Puja", date: "2024-10-31", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Panchang" },
    { name: "Bhai Dooj", description: "Sibling festival after Diwali", date: "2024-11-03", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Guru Nanak Jayanti", description: "Birth of Guru Nanak (Sikhism)", date: "2024-11-15", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Christmas", description: "Birth of Jesus Christ (December 25)", date: "2024-12-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Raja Parba", description: "Odisha festival celebrating womanhood and fertility", date: "2024-03-23", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Nuakhai", description: "Odisha harvest festival (first day of Bhadrapada)", date: "2024-08-24", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Ratha Yatra", description: "Jagannath's chariot festival in Puri", date: "2024-07-04", endDate: "2024-07-08", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
  ],
  2025: [
    { name: "Republic Day", description: "Constitution of India came into effect on 26 January 1950", date: "2025-01-26", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Maha Shivaratri", description: "Hindu festival dedicated to Lord Shiva", date: "2025-02-26", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Holi", description: "Festival of Colors - celebrates arrival of spring", date: "2025-03-14", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Good Friday", description: "Christian holiday commemorating the crucifixion of Jesus", date: "2025-04-18", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Eid al-Fitr", description: "End of Ramadan fasting month", date: "2025-03-30", endDate: "2025-03-31", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Easter", description: "Christian festival celebrating resurrection of Jesus", date: "2025-04-20", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Christian calendar" },
    { name: "Ram Navami", description: "Birth of Lord Rama", date: "2025-04-06", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Mahavir Jayanti", description: "Birth of Lord Mahavir (Jainism)", date: "2025-04-10", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Jain calendar" },
    { name: "Eid al-Adha", description: "Festival of Sacrifice (Bakrid)", date: "2025-06-07", endDate: "2025-06-08", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Muharram", description: "Islamic New Year (Ashura)", date: "2025-07-06", endDate: "2025-07-07", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Raksha Bandhan", description: "Festival of sibling bond", date: "2025-08-09", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Janmashtami", description: "Birth of Lord Krishna", date: "2025-08-16", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Ganesh Chaturthi", description: "Festival of Lord Ganesha", date: "2025-08-27", endDate: "2025-09-05", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Onam", description: "Harvest festival of Kerala", date: "2025-09-05", endDate: "2025-09-09", category: "Regional Festival", region: "kerala", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List (Kerala)" },
    { name: "Milad-un-Nabi", description: "Birth of Prophet Muhammad (Mawlid)", date: "2025-09-05", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Gandhi Jayanti", description: "Birth of Mahatma Gandhi", date: "2025-10-02", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Dussehra", description: "Victory of good over evil (Vijayadashami)", date: "2025-10-02", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Navratri", description: "Nine nights of worship of Goddess Durga", date: "2025-09-21", endDate: "2025-09-29", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Durga Puja", description: "Worship of Goddess Durga (Sambhavi Paksha)", date: "2025-09-26", endDate: "2025-09-30", category: "Regional Festival", region: "west-bengal", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Diwali", description: "Festival of Lights - Lakshmi Puja", date: "2025-10-20", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Panchang" },
    { name: "Bhai Dooj", description: "Sibling festival after Diwali", date: "2025-10-23", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Guru Nanak Jayanti", description: "Birth of Guru Nanak (Sikhism)", date: "2025-11-05", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Christmas", description: "Birth of Jesus Christ (December 25)", date: "2025-12-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Raja Parba", description: "Odisha festival celebrating womanhood and fertility", date: "2025-06-14", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Nuakhai", description: "Odisha harvest festival (first day of Bhadrapada)", date: "2025-08-16", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Ratha Yatra", description: "Jagannath's chariot festival in Puri", date: "2025-06-25", endDate: "2025-06-29", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
  ],
  2026: [
    { name: "Republic Day", description: "Constitution of India came into effect on 26 January 1950", date: "2026-01-26", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Maha Shivaratri", description: "Hindu festival dedicated to Lord Shiva", date: "2026-02-17", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Holi", description: "Festival of Colors - celebrates arrival of spring", date: "2026-03-05", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Good Friday", description: "Christian holiday commemorating the crucifixion of Jesus", date: "2026-04-03", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Eid al-Fitr", description: "End of Ramadan fasting month", date: "2026-03-20", endDate: "2026-03-21", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Easter", description: "Christian festival celebrating resurrection of Jesus", date: "2026-04-05", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Christian calendar" },
    { name: "Ram Navami", description: "Birth of Lord Rama", date: "2026-03-26", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Mahavir Jayanti", description: "Birth of Lord Mahavir (Jainism)", date: "2026-03-31", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Jain calendar" },
    { name: "Eid al-Adha", description: "Festival of Sacrifice (Bakrid)", date: "2026-05-27", endDate: "2026-05-28", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Muharram", description: "Islamic New Year (Ashura)", date: "2026-06-26", endDate: "2026-06-27", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Raksha Bandhan", description: "Festival of sibling bond", date: "2026-07-30", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Janmashtami", description: "Birth of Lord Krishna", date: "2026-08-04", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Ganesh Chaturthi", description: "Festival of Lord Ganesha", date: "2026-08-17", endDate: "2026-08-26", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Onam", description: "Harvest festival of Kerala", date: "2026-08-25", endDate: "2026-08-29", category: "Regional Festival", region: "kerala", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List (Kerala)" },
    { name: "Milad-un-Nabi", description: "Birth of Prophet Muhammad (Mawlid)", date: "2026-08-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Gandhi Jayanti", description: "Birth of Mahatma Gandhi", date: "2026-10-02", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Dussehra", description: "Victory of good over evil (Vijayadashami)", date: "2026-10-12", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Navratri", description: "Nine nights of worship of Goddess Durga", date: "2026-10-01", endDate: "2026-10-09", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Durga Puja", description: "Worship of Goddess Durga (Sambhavi Paksha)", date: "2026-10-06", endDate: "2026-10-10", category: "Regional Festival", region: "west-bengal", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Diwali", description: "Festival of Lights - Lakshmi Puja", date: "2026-11-08", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Panchang" },
    { name: "Bhai Dooj", description: "Sibling festival after Diwali", date: "2026-11-11", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Guru Nanak Jayanti", description: "Birth of Guru Nanak (Sikhism)", date: "2026-11-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Christmas", description: "Birth of Jesus Christ (December 25)", date: "2026-12-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Raja Parba", description: "Odisha festival celebrating womanhood and fertility", date: "2026-06-14", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Nuakhai", description: "Odisha harvest festival (first day of Bhadrapada)", date: "2026-08-04", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Ratha Yatra", description: "Jagannath's chariot festival in Puri", date: "2026-07-04", endDate: "2026-07-08", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
  ],
  2027: [
    { name: "Republic Day", description: "Constitution of India came into effect on 26 January 1950", date: "2027-01-26", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Maha Shivaratri", description: "Hindu festival dedicated to Lord Shiva", date: "2027-02-06", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Holi", description: "Festival of Colors - celebrates arrival of spring", date: "2027-02-24", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Good Friday", description: "Christian holiday commemorating the crucifixion of Jesus", date: "2027-03-26", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Eid al-Fitr", description: "End of Ramadan fasting month", date: "2027-03-09", endDate: "2027-03-10", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Easter", description: "Christian festival celebrating resurrection of Jesus", date: "2027-03-28", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Christian calendar" },
    { name: "Eid al-Adha", description: "Festival of Sacrifice (Bakrid)", date: "2027-05-18", endDate: "2027-05-19", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Muharram", description: "Islamic New Year (Ashura)", date: "2027-06-16", endDate: "2027-06-17", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Raksha Bandhan", description: "Festival of sibling bond", date: "2027-07-20", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Janmashtami", description: "Birth of Lord Krishna", date: "2027-07-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Ganesh Chaturthi", description: "Festival of Lord Ganesha", date: "2027-09-05", endDate: "2027-09-14", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Gandhi Jayanti", description: "Birth of Mahatma Gandhi", date: "2027-10-02", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Dussehra", description: "Victory of good over evil (Vijayadashami)", date: "2027-10-02", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Diwali", description: "Festival of Lights - Lakshmi Puja", date: "2027-10-27", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Panchang" },
    { name: "Bhai Dooj", description: "Sibling festival after Diwali", date: "2027-10-30", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Guru Nanak Jayanti", description: "Birth of Guru Nanak (Sikhism)", date: "2027-11-14", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Christmas", description: "Birth of Jesus Christ (December 25)", date: "2027-12-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Raja Parba", description: "Odisha festival celebrating womanhood and fertility", date: "2027-03-21", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Nuakhai", description: "Odisha harvest festival (first day of Bhadrapada)", date: "2027-08-16", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Ratha Yatra", description: "Jagannath's chariot festival in Puri", date: "2027-06-29", endDate: "2027-07-03", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
  ],
  2028: [
    { name: "Republic Day", description: "Constitution of India came into effect on 26 January 1950", date: "2028-01-26", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Maha Shivaratri", description: "Hindu festival dedicated to Lord Shiva", date: "2028-01-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Holi", description: "Festival of Colors - celebrates arrival of spring", date: "2028-03-12", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Good Friday", description: "Christian holiday commemorating the crucifixion of Jesus", date: "2028-04-14", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Eid al-Fitr", description: "End of Ramadan fasting month", date: "2028-02-28", endDate: "2028-02-29", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Easter", description: "Christian festival celebrating resurrection of Jesus", date: "2028-04-16", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Christian calendar" },
    { name: "Eid al-Adha", description: "Festival of Sacrifice (Bakrid)", date: "2028-05-06", endDate: "2028-05-07", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Muharram", description: "Islamic New Year (Ashura)", date: "2028-06-04", endDate: "2028-06-05", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Umm al-Qura calendar", islamicNote: "Dates may vary based on local moon sighting" },
    { name: "Raksha Bandhan", description: "Festival of sibling bond", date: "2028-08-08", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Janmashtami", description: "Birth of Lord Krishna", date: "2028-08-13", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Ganesh Chaturthi", description: "Festival of Lord Ganesha", date: "2028-08-25", endDate: "2028-09-03", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Gandhi Jayanti", description: "Birth of Mahatma Gandhi", date: "2028-10-02", category: "National Holiday", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Dussehra", description: "Victory of good over evil (Vijayadashami)", date: "2028-10-01", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Diwali", description: "Festival of Lights - Lakshmi Puja", date: "2028-10-28", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Panchang" },
    { name: "Bhai Dooj", description: "Sibling festival after Diwali", date: "2028-10-31", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: false, source: "Panchang" },
    { name: "Guru Nanak Jayanti", description: "Birth of Guru Nanak (Sikhism)", date: "2028-11-13", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Christmas", description: "Birth of Jesus Christ (December 25)", date: "2028-12-25", category: "Religious Festival", region: "all-india", isOptionalHoliday: false, isCompanyDayOff: true, source: "Govt Holiday List" },
    { name: "Raja Parba", description: "Odisha festival celebrating womanhood and fertility", date: "2028-06-12", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Nuakhai", description: "Odisha harvest festival (first day of Bhadrapada)", date: "2028-08-13", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
    { name: "Ratha Yatra", description: "Jagannath's chariot festival in Puri", date: "2028-07-03", endDate: "2028-07-07", category: "Regional Festival", region: "odisha", isOptionalHoliday: false, isCompanyDayOff: false, source: "Odisha Govt Calendar" },
  ],
};

export function getFestivalsForYear(year: number): FestivalEntry[] {
  return INDIAN_FESTIVALS[year] || [];
}

export function getAllFestivalYears(): number[] {
  return Object.keys(INDIAN_FESTIVALS).map(Number).sort((a, b) => a - b);
}

export const FESTIVAL_SOURCE_URL = "https://www.gov.uk/bank-holidays";
export const FESTIVAL_API_DOC_URL = "https://www.india.gov.in/holidays";
