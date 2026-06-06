import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { OverviewStats, Period } from "@/lib/api/drivingStats";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";
import { makeDrivingStatsStyles } from "../../styles/drivingStats";

interface Props {
  stats: OverviewStats;
  period: Period;
  onPeriodChange: (p: Period) => void;
}

const PERIODS: { key: Period; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

function fmtHrsMins(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 60) return { big: `${m}`, unit: "min" };
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return { big: `${h}h`, unit: `${rem}m` };
}

export function StatsPage({ stats, period, onPeriodChange }: Props) {
  const { theme } = useThemeContext();
  const styles = useThemedStyles(makeStyles);
  const s = useThemedStyles(makeDrivingStatsStyles);

  const max = Math.max(...stats.weekBars.map((b) => b.km), 1);
  const time = fmtHrsMins(stats.totalSeconds);
  const delta = stats.deltaPercent;

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={s.pageContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Period toggle */}
      <View style={s.periodToggle}>
        {PERIODS.map(({ key, label }) => {
          const sel = key === period;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => onPeriodChange(key)}
              activeOpacity={0.75}
              style={[s.periodPill, sel && s.periodPillSelected]}
            >
              <Text style={[s.periodLabel, sel && s.periodLabelSelected]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Hero metric */}
      <View style={[s.card, { marginTop: 14, padding: 22 }]}>
        <View style={s.rowBetween}>
          <Text style={s.kicker}>Distance · {stats.periodLabel}</Text>
          {delta !== 0 ? (
            <View style={[s.deltaPill, delta < 0 && s.deltaPillNeg]}>
              <Ionicons
                name={delta >= 0 ? "trending-up" : "trending-down"}
                size={10}
                color={delta >= 0 ? theme.success : theme.danger}
              />
              <Text style={[s.deltaText, delta < 0 && s.deltaTextNeg]}>
                {Math.abs(delta)}%
              </Text>
            </View>
          ) : null}
        </View>
        <View style={s.heroNumRow}>
          <Text style={s.heroNum}>{stats.totalKm}</Text>
          <Text style={s.heroUnit}>km</Text>
        </View>
        <Text style={s.heroSub}>
          Across {stats.totalDrives} drives · {time.big} {time.unit} on the road
        </Text>
      </View>

      {/* Bar chart */}
      <Text style={s.sectionLabel}>{stats.barSectionLabel}</Text>
      <View style={[s.card, { padding: 18, paddingBottom: 14 }]}>
        <View style={s.barsRow}>
          {stats.weekBars.map((b, i) => {
            const h = Math.max(4, (b.km / max) * 110);
            return (
              <View key={i} style={s.barCol}>
                {b.isPeak ? (
                  <Text style={s.barPeakLabel}>{b.km}km</Text>
                ) : null}
                <View
                  style={[s.bar, { height: h }, b.isPeak ? s.barPeak : s.barIdle]}
                />
              </View>
            );
          })}
        </View>
        <View style={s.barLabelsRow}>
          {stats.weekBars.map((b, i) => (
            <Text
              key={i}
              style={[s.barDayLabel, b.isPeak && s.barDayLabelPeak]}
            >
              {b.dayLabel}
            </Text>
          ))}
        </View>
      </View>

      {/* Breakdown grid */}
      <Text style={s.sectionLabel}>Breakdown</Text>
      <View style={s.statsGrid}>
        <StatCell icon="car-outline" label="Drives" big={`${stats.totalDrives}`} unit="" />
        <StatCell icon="time-outline" label="Time on road" big={time.big} unit={time.unit} />
        <StatCell icon="navigate-outline" label="Avg distance" big={`${stats.avgKm}`} unit="km" />
        <StatCell icon="flash-outline" label="Avg duration" big={`${stats.avgMinutes}`} unit="min" />
      </View>

      {/* Top route */}
      {stats.topRoute ? (
        <>
          <Text style={s.sectionLabel}>Top route</Text>
          <View style={[s.card, s.topRouteRow]}>
            <View style={styles.hamburgerIconBox}>
              <Ionicons name="navigate-outline" size={18} color={theme.accent} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.topRouteName} numberOfLines={1}>
                {stats.topRoute.from} → {stats.topRoute.to}
              </Text>
              <Text style={s.topRouteMeta}>
                {stats.topRoute.count} drives · avg {stats.topRoute.avgKm} km · {stats.topRoute.avgMinutes} min
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.faint} />
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

function StatCell({
  icon,
  label,
  big,
  unit,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  big: string;
  unit: string;
}) {
  const { theme } = useThemeContext();
  const s = useThemedStyles(makeDrivingStatsStyles);
  return (
    <View style={[s.card, s.statCell]}>
      <View style={s.statCellHeader}>
        <View style={s.statCellIcon}>
          <Ionicons name={icon} size={16} color={theme.accent} />
        </View>
        <Text style={s.statCellLabel}>{label}</Text>
      </View>
      <View style={s.statCellNumRow}>
        <Text style={s.statCellNum}>{big}</Text>
        {unit ? <Text style={s.statCellUnit}>{unit}</Text> : null}
      </View>
    </View>
  );
}
