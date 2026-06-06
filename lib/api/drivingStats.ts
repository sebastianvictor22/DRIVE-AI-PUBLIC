import type { TripHistoryEntry } from "./tripHistory";

export type Period = "week" | "month" | "year";

export interface DayBar {
  dayLabel: string;
  km: number;
  isPeak?: boolean;
}

export interface OverviewStats {
  periodLabel: string;
  barSectionLabel: string;
  totalKm: number;
  totalDrives: number;
  totalSeconds: number;
  deltaPercent: number;
  weekBars: DayBar[];
  avgKm: number;
  avgMinutes: number;
  topRoute: {
    from: string;
    to: string;
    count: number;
    avgKm: number;
    avgMinutes: number;
  } | null;
}

export interface DrivingInsights {
  totalKm: number;
  totalSeconds: number;
  totalDrives: number;
  weekTrend: number[];
  weekDeltaPercent: number;
  peakDayLabel: string;
  peakSlotLabel: string;
  peakTripsAvg: number;
  peakDurationLabel: string;
  longestKm: number;
  longestDestination: string;
  longestWhenLabel: string;
  longestDurationLabel: string;
  heatmapData: number[][];
  heatmapPeakRow: number;
  heatmapPeakCol: number;
  topDestination: {
    name: string;
    visits: number;
    fromLabel: string;
    avgMinutes: number;
  };
}

function startOfDay(d: Date) {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

function startOfWeekMonday(d: Date) {
  const out = startOfDay(d);
  const day = (out.getDay() + 6) % 7;
  out.setDate(out.getDate() - day);
  return out;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function startOfYear(d: Date) {
  return new Date(d.getFullYear(), 0, 1);
}

export function computeOverview(
  trips: TripHistoryEntry[],
  period: Period = "month",
  now = new Date(),
): OverviewStats {
  let periodStart: Date;
  let prevPeriodStart: Date;
  let prevPeriodEnd: Date;
  let periodLabel: string;
  let barSectionLabel: string;

  if (period === "week") {
    periodStart = startOfWeekMonday(now);
    prevPeriodStart = new Date(periodStart);
    prevPeriodStart.setDate(prevPeriodStart.getDate() - 7);
    prevPeriodEnd = periodStart;
    periodLabel = "this week";
    barSectionLabel = "This week";
  } else if (period === "month") {
    periodStart = startOfMonth(now);
    prevPeriodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    prevPeriodEnd = periodStart;
    periodLabel = "this month";
    barSectionLabel = "This month";
  } else {
    periodStart = startOfYear(now);
    prevPeriodStart = new Date(now.getFullYear() - 1, 0, 1);
    prevPeriodEnd = periodStart;
    periodLabel = "this year";
    barSectionLabel = "This year";
  }

  const thisPeriod = trips.filter((t) => new Date(t.started_at) >= periodStart);
  const prevPeriod = trips.filter((t) => {
    const d = new Date(t.started_at);
    return d >= prevPeriodStart && d < prevPeriodEnd;
  });

  const sumMeters = (xs: TripHistoryEntry[]) =>
    xs.reduce((acc, t) => acc + (t.distance_meters ?? 0), 0);
  const sumSeconds = (xs: TripHistoryEntry[]) =>
    xs.reduce((acc, t) => acc + (t.duration_seconds ?? 0), 0);

  const totalKm = Math.round(sumMeters(thisPeriod) / 1000);
  const prevKm = Math.round(sumMeters(prevPeriod) / 1000);
  const totalSeconds = sumSeconds(thisPeriod);
  const totalDrives = thisPeriod.length;
  const deltaPercent =
    prevKm > 0 ? Math.round(((totalKm - prevKm) / prevKm) * 100) : 0;

  // ── Bar chart: adapts to period ──
  let weekBars: DayBar[];

  if (period === "week") {
    const buckets = Array.from({ length: 7 }, () => 0);
    for (const t of thisPeriod) {
      const idx = (new Date(t.started_at).getDay() + 6) % 7;
      buckets[idx] += (t.distance_meters ?? 0) / 1000;
    }
    const peakIdx = buckets.indexOf(Math.max(...buckets));
    weekBars = buckets.map((km, i) => ({
      dayLabel: ["M", "T", "W", "T", "F", "S", "S"][i],
      km: Math.round(km),
      isPeak: i === peakIdx && km > 0,
    }));
  } else if (period === "month") {
    // 5 weekly buckets for current month (W1–W5)
    const buckets = Array.from({ length: 5 }, () => 0);
    for (const t of thisPeriod) {
      const dayOfMonth = new Date(t.started_at).getDate() - 1;
      const weekIdx = Math.min(Math.floor(dayOfMonth / 7), 4);
      buckets[weekIdx] += (t.distance_meters ?? 0) / 1000;
    }
    const peakIdx = buckets.indexOf(Math.max(...buckets));
    weekBars = buckets.map((km, i) => ({
      dayLabel: `Week ${i + 1}`,
      km: Math.round(km),
      isPeak: i === peakIdx && km > 0,
    }));
  } else {
    // 12 monthly buckets for current year
    const buckets = Array.from({ length: 12 }, () => 0);
    for (const t of trips) {
      const d = new Date(t.started_at);
      if (d.getFullYear() !== now.getFullYear()) continue;
      buckets[d.getMonth()] += (t.distance_meters ?? 0) / 1000;
    }
    const peakIdx = buckets.indexOf(Math.max(...buckets));
    weekBars = buckets.map((km, i) => ({
      dayLabel: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][i],
      km: Math.round(km),
      isPeak: i === peakIdx && km > 0,
    }));
  }

  // ── Top route ──
  const routeBuckets = new Map<
    string,
    { from: string; to: string; trips: TripHistoryEntry[] }
  >();
  for (const t of thisPeriod) {
    const key = `${t.origin_name}→${t.destination_name}`;
    if (!routeBuckets.has(key)) {
      routeBuckets.set(key, {
        from: t.origin_name,
        to: t.destination_name,
        trips: [],
      });
    }
    routeBuckets.get(key)!.trips.push(t);
  }
  const top = [...routeBuckets.values()].sort(
    (a, b) => b.trips.length - a.trips.length,
  )[0];
  const topRoute = top
    ? {
        from: top.from,
        to: top.to,
        count: top.trips.length,
        avgKm: Math.round(
          top.trips.reduce((a, t) => a + (t.distance_meters ?? 0), 0) /
            top.trips.length /
            1000,
        ),
        avgMinutes: Math.round(
          top.trips.reduce((a, t) => a + (t.duration_seconds ?? 0), 0) /
            top.trips.length /
            60,
        ),
      }
    : null;

  return {
    periodLabel,
    barSectionLabel,
    totalKm,
    totalDrives,
    totalSeconds,
    deltaPercent,
    weekBars,
    avgKm: totalDrives ? Math.round(totalKm / totalDrives) : 0,
    avgMinutes: totalDrives
      ? Math.round(totalSeconds / totalDrives / 60)
      : 0,
    topRoute,
  };
}

export function computeInsights(
  trips: TripHistoryEntry[],
  now = new Date(),
): DrivingInsights {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth = trips.filter(
    (t) => new Date(t.started_at) >= monthStart,
  );

  // ── Last 7 days sparkline ──
  const sevenDayBuckets = Array.from({ length: 7 }, () => 0);
  const today = startOfDay(now);
  for (const t of trips) {
    const d = startOfDay(new Date(t.started_at));
    const diff = Math.round(
      (today.getTime() - d.getTime()) / 86_400_000,
    );
    if (diff >= 0 && diff < 7)
      sevenDayBuckets[6 - diff] += (t.distance_meters ?? 0) / 1000;
  }

  // ── Week-over-week delta ──
  const prevSevenBuckets = Array.from({ length: 7 }, () => 0);
  for (const t of trips) {
    const d = startOfDay(new Date(t.started_at));
    const diff = Math.round(
      (today.getTime() - d.getTime()) / 86_400_000,
    );
    if (diff >= 7 && diff < 14)
      prevSevenBuckets[diff - 7] += (t.distance_meters ?? 0) / 1000;
  }
  const wk = sevenDayBuckets.reduce((a, b) => a + b, 0);
  const wkPrev = prevSevenBuckets.reduce((a, b) => a + b, 0);
  const weekDeltaPercent =
    wkPrev > 0 ? Math.round(((wk - wkPrev) / wkPrev) * 100) : 0;

  // ── Dynamic heatmap: 5 time-slots × 7 days (Mon=0) ──
  // Slots: 0=0-5h (late night), 1=5-10h (morning), 2=10-15h (midday),
  //        3=15-20h (afternoon), 4=20-24h (evening)
  const heatCounts: number[][] = Array.from({ length: 5 }, () =>
    Array(7).fill(0),
  );
  for (const t of thisMonth) {
    const d = new Date(t.started_at);
    const dayIdx = (d.getDay() + 6) % 7;
    const slotIdx = Math.min(Math.floor(d.getHours() / 5), 4);
    heatCounts[slotIdx][dayIdx]++;
  }

  let maxCount = 1;
  for (const row of heatCounts)
    for (const v of row) if (v > maxCount) maxCount = v;

  let heatmapPeakRow = 0;
  let heatmapPeakCol = 0;
  let heatmapPeakVal = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 7; c++) {
      if (heatCounts[r][c] > heatmapPeakVal) {
        heatmapPeakVal = heatCounts[r][c];
        heatmapPeakRow = r;
        heatmapPeakCol = c;
      }
    }
  }

  const heatmapData = heatCounts.map((row) =>
    row.map((v) =>
      v === 0 ? 0 : Math.max(1, Math.round((v / maxCount) * 4)),
    ),
  );

  // ── Peak day / slot labels ──
  const DAY_NAMES = [
    "Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday",
  ];
  const SLOT_NAMES = ["late night","mornings","middays","afternoons","evenings"];
  const peakDayLabel =
    heatmapPeakVal > 0 ? DAY_NAMES[heatmapPeakCol] : "—";
  const peakSlotLabel =
    heatmapPeakVal > 0 ? SLOT_NAMES[heatmapPeakRow] : "—";

  const dayBuckets = new Map<number, { count: number; durSec: number }>();
  for (const t of thisMonth) {
    const key = (new Date(t.started_at).getDay() + 6) % 7;
    const prev = dayBuckets.get(key) ?? { count: 0, durSec: 0 };
    dayBuckets.set(key, {
      count: prev.count + 1,
      durSec: prev.durSec + (t.duration_seconds ?? 0),
    });
  }
  const peakDay = dayBuckets.get(heatmapPeakCol);
  const peakTripsAvg = peakDay
    ? Math.max(1, Math.round(peakDay.count / 4))
    : 0;
  const peakDur = peakDay
    ? peakDay.durSec / Math.max(1, peakDay.count)
    : 0;
  const peakDurationLabel = (() => {
    const m = Math.round(peakDur / 60);
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
  })();

  // ── Longest drive ──
  const longest = thisMonth.reduce<TripHistoryEntry | null>(
    (acc, t) =>
      !acc || (t.distance_meters ?? 0) > (acc.distance_meters ?? 0)
        ? t
        : acc,
    null,
  );
  const longestKm = longest
    ? Math.round((longest.distance_meters ?? 0) / 1000)
    : 0;
  const longestDestination = longest?.destination_name ?? "—";
  const longestDurationLabel = longest
    ? (() => {
        const m = Math.round((longest.duration_seconds ?? 0) / 60);
        return m < 60
          ? `${m} min`
          : `${Math.floor(m / 60)}h ${m % 60}m`;
      })()
    : "—";
  const longestWhenLabel = longest
    ? new Date(longest.started_at).toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "short",
      })
    : "—";

  // ── Top destination ──
  const destBuckets = new Map<
    string,
    { name: string; from: string; trips: TripHistoryEntry[] }
  >();
  for (const t of thisMonth) {
    const cur = destBuckets.get(t.destination_name);
    if (cur) cur.trips.push(t);
    else
      destBuckets.set(t.destination_name, {
        name: t.destination_name,
        from: t.origin_name,
        trips: [t],
      });
  }
  const topDest = [...destBuckets.values()].sort(
    (a, b) => b.trips.length - a.trips.length,
  )[0];

  return {
    totalKm: Math.round(
      thisMonth.reduce((a, t) => a + (t.distance_meters ?? 0), 0) / 1000,
    ),
    totalSeconds: thisMonth.reduce(
      (a, t) => a + (t.duration_seconds ?? 0),
      0,
    ),
    totalDrives: thisMonth.length,
    weekTrend: sevenDayBuckets.map((n) => Math.round(n)),
    weekDeltaPercent,
    peakDayLabel,
    peakSlotLabel,
    peakTripsAvg,
    peakDurationLabel,
    longestKm,
    longestDestination,
    longestWhenLabel,
    longestDurationLabel,
    heatmapData,
    heatmapPeakRow,
    heatmapPeakCol,
    topDestination: topDest
      ? {
          name: topDest.name,
          visits: topDest.trips.length,
          fromLabel: topDest.from,
          avgMinutes: Math.round(
            topDest.trips.reduce(
              (a, t) => a + (t.duration_seconds ?? 0),
              0,
            ) /
              topDest.trips.length /
              60,
          ),
        }
      : { name: "—", visits: 0, fromLabel: "—", avgMinutes: 0 },
  };
}
