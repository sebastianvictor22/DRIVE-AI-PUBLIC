import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@driveai/daily_usage";

// Adjust these freely during development
export const USAGE_LIMITS = {
  transcription: { session: 90, daily: 180 },
  intent: { session: 90, daily: 180 },
  places: { session: 90, daily: 180 },
  directions: { session: 60, daily: 120 },
} as const;

type UsageKey = keyof typeof USAGE_LIMITS;
type DayRecord = { date: string; counts: Record<string, number> };

const sessionCounts: Record<string, number> = {};

async function getDayRecord(): Promise<DayRecord> {
  const today = new Date().toISOString().split("T")[0];
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const rec: DayRecord = JSON.parse(raw);
      if (rec.date === today) return rec;
    }
  } catch {}
  return { date: today, counts: {} };
}

async function saveDayRecord(rec: DayRecord): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
  } catch {}
}

export async function checkAndTrackUsage(key: UsageKey): Promise<void> {
  const limits = USAGE_LIMITS[key];
  const sessionCount = sessionCounts[key] ?? 0;

  if (sessionCount >= limits.session) {
    throw new Error(
      `Session limit reached (${limits.session} ${key} calls). Restart the app to reset.`,
    );
  }

  const rec = await getDayRecord();
  const dayCount = rec.counts[key] ?? 0;

  if (dayCount >= limits.daily) {
    throw new Error(
      `Daily limit reached (${limits.daily} ${key} calls). Try again tomorrow.`,
    );
  }

  sessionCounts[key] = sessionCount + 1;
  rec.counts[key] = dayCount + 1;
  await saveDayRecord(rec);
}
