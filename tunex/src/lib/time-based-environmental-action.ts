import {
  TimePeriod,
  EnvironmentalAction,
  getEnvironmentalActionsForPeriod,
  type EnvironmentalCategory,
} from "./environmental-content";

export type { TimePeriod, EnvironmentalAction, EnvironmentalCategory };
export { getEnvironmentalActionsForPeriod } from "./environmental-content";

export const PERIOD_ACTION_MAP = {
  morning: getEnvironmentalActionsForPeriod("morning"),
  afternoon: getEnvironmentalActionsForPeriod("afternoon"),
  evening: getEnvironmentalActionsForPeriod("evening"),
  night: getEnvironmentalActionsForPeriod("night"),
};

export function getTimePeriodFromHour(hour: number): TimePeriod {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function greetingForPeriod(period: TimePeriod): string {
  if (period === "morning") return "Good Morning";
  if (period === "afternoon") return "Good Afternoon";
  if (period === "evening") return "Good Evening";
  return "Good Night";
}

export function getActionForPeriod(period: TimePeriod, date: Date = new Date()): EnvironmentalAction {
  const actions = getEnvironmentalActionsForPeriod(period);
  if (actions.length === 0) {
    return {
      period,
      greeting: greetingForPeriod(period),
      title: "Protect the Planet",
      description: "Every small action counts toward a healthier Earth.",
      icon: "Leaf",
      accent: "green",
      category: "biodiversity",
      impact: "",
      fact: "",
    };
  }
  const daySeed = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
  const index = daySeed % actions.length;
  const template = actions[index];
  return {
    period,
    greeting: greetingForPeriod(period),
    ...template,
  };
}

export function getRandomActionForPeriod(period: TimePeriod): EnvironmentalAction {
  const actions = getEnvironmentalActionsForPeriod(period);
  if (actions.length === 0) {
    return getActionForPeriod(period);
  }
  const index = Math.floor(Math.random() * actions.length);
  const template = actions[index];
  return {
    period,
    greeting: greetingForPeriod(period),
    ...template,
  };
}

export function getDailyActionForPeriod(period: TimePeriod, date: Date = new Date()): EnvironmentalAction {
  return getActionForPeriod(period, date);
}

export function getNextBoundaryMs(hour: number): number {
  const now = new Date();
  const current = new Date(now);
  current.setSeconds(0, 0);

  let targetHour: number;
  if (hour < 5) targetHour = 5;
  else if (hour < 12) targetHour = 12;
  else if (hour < 17) targetHour = 17;
  else if (hour < 21) targetHour = 21;
  else targetHour = 5;

  const target = new Date(current);
  target.setHours(targetHour, 0, 0, 0);

  if (target <= current) {
    target.setDate(target.getDate() + 1);
    target.setHours(targetHour, 0, 0, 0);
  }

  return target.getTime() - current.getTime();
}

/**
 * Timezone-aware version: computes milliseconds until the next day-period boundary
 * for the given timezone. Uses the zoned hour to determine which boundary is next,
 * then computes the actual wall-clock time of that boundary in the target tz.
 */
export function getNextBoundaryMsForTimezone(
  hour: number,
  timezone: string,
  date: Date = new Date()
): number {
  let targetHour: number;
  if (hour < 5) targetHour = 5;
  else if (hour < 12) targetHour = 12;
  else if (hour < 17) targetHour = 17;
  else if (hour < 21) targetHour = 21;
  else targetHour = 5;

  // Build a target datetime in the user's timezone.
  // We use Intl to create a string, then parse it back.
  try {
    const nextDate = new Date(date);
    // If targetHour is today and in the future, use today; otherwise roll to tomorrow.
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(nextDate);

    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || "0");

    // Start from today's date in target tz, set target time
    const today = new Date(
      Date.UTC(get("year"), get("month") - 1, get("day"), targetHour, 0, 0)
    );

    // Convert today's target to a comparable time
    let target = today;

    // If the target is already past, schedule for tomorrow
    if (target <= date) {
      target = new Date(
        Date.UTC(get("year"), get("month") - 1, get("day") + 1, targetHour, 0, 0)
      );
    }

    return target.getTime() - date.getTime();
  } catch {
    // Fallback to simple local computation
    const current = new Date(date);
    current.setSeconds(0, 0);
    const target = new Date(current);
    target.setHours(targetHour, 0, 0, 0);
    if (target <= current) {
      target.setDate(target.getDate() + 1);
      target.setHours(targetHour, 0, 0, 0);
    }
    return target.getTime() - current.getTime();
  }
}
