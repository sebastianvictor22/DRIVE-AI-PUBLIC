import { ScrollView, Text, View } from "react-native";
import Svg, { Circle, Path, Polyline } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { DrivingInsights } from "@/lib/api/drivingStats";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeDrivingStatsStyles } from "../../styles/drivingStats";

interface Props {
  insights: DrivingInsights;
}

function fmtHrsMins(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 60) return { big: `${m}`, unit: "min" };
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return { big: `${h}h`, unit: `${rem}m` };
}

export function InsightsPage({ insights }: Props) {
  const { theme } = useThemeContext();
  const s = useThemedStyles(makeDrivingStatsStyles);
  const time = fmtHrsMins(insights.totalSeconds);

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={s.pageContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top stat strip */}
      <View style={s.insightStrip}>
        <StripCell value={`${insights.totalKm}`} unit="km" />
        <StripCell value={time.big} unit={time.unit} />
        <StripCell value={`${insights.totalDrives}`} unit="drives" />
      </View>

      <Text style={s.sectionLabel}>Insights for you</Text>

      <InsightCard
        kickerIcon="trending-up"
        kicker="On the rise"
        headline={
          insights.weekDeltaPercent !== 0
            ? `You're driving ${Math.abs(insights.weekDeltaPercent)}% ${insights.weekDeltaPercent > 0 ? "more" : "less"} this week`
            : "Consistent week of driving"
        }
        sub="Compared to last week"
        viz={<Sparkline data={insights.weekTrend} color={theme.accent} />}
      />

      <InsightCard
        kickerIcon="time-outline"
        kicker="Your peak"
        headline={`${insights.peakDayLabel} ${insights.peakSlotLabel} are your busiest`}
        sub={`${insights.peakTripsAvg} trips on average · ${insights.peakDurationLabel} on road`}
        viz={
          <MicroHeatmap
            data={insights.heatmapData}
            peakRow={insights.heatmapPeakRow}
            peakCol={insights.heatmapPeakCol}
            accent={theme.accent}
            idle={theme.input}
            text={theme.text}
          />
        }
      />

      <InsightCard
        kickerIcon="flash-outline"
        kicker="Longest drive"
        headline={`${insights.longestKm} km to ${insights.longestDestination}`}
        sub={`${insights.longestWhenLabel} · ${insights.longestDurationLabel}`}
        viz={<RouteViz accent={theme.accent} text={theme.text} />}
      />

      <InsightCard
        kickerIcon="location-outline"
        kicker="Top destination"
        headline={`${insights.topDestination.name} · ${insights.topDestination.visits} visits`}
        sub={`From ${insights.topDestination.fromLabel} · avg ${insights.topDestination.avgMinutes} min`}
        viz={<HomeToWork />}
      />
    </ScrollView>
  );
}

function StripCell({ value, unit }: { value: string; unit: string }) {
  const s = useThemedStyles(makeDrivingStatsStyles);
  return (
    <View style={s.stripCell}>
      <Text style={s.stripCellValue}>{value}</Text>
      <Text style={s.stripCellUnit}>{unit}</Text>
    </View>
  );
}

function InsightCard({
  kickerIcon,
  kicker,
  headline,
  sub,
  viz,
}: {
  kickerIcon: ComponentProps<typeof Ionicons>["name"];
  kicker: string;
  headline: string;
  sub?: string;
  viz: React.ReactNode;
}) {
  const { theme } = useThemeContext();
  const s = useThemedStyles(makeDrivingStatsStyles);
  return (
    <View style={[s.card, s.insightCard]}>
      <View style={s.insightKickerRow}>
        <Ionicons name={kickerIcon} size={11} color={theme.accent} />
        <Text style={s.insightKicker}>{kicker}</Text>
      </View>
      <View style={s.insightBody}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.insightHeadline}>{headline}</Text>
          {sub ? <Text style={s.insightSub}>{sub}</Text> : null}
        </View>
        <View style={{ flexShrink: 0 }}>{viz}</View>
      </View>
    </View>
  );
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const w = 80;
  const h = 28;
  const pad = 2;
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const range = Math.max(1, max - min);
  const pts = data
    .map((v, i) => {
      const x = pad + (i / (data.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const lastX = pad + (w - pad * 2);
  const lastY =
    h - pad - ((data[data.length - 1] - min) / range) * (h - pad * 2);
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={lastX} cy={lastY} r={2.6} fill={color} />
    </Svg>
  );
}

function MicroHeatmap({
  data,
  peakRow,
  peakCol,
  accent,
  idle,
  text,
}: {
  data: number[][];
  peakRow: number;
  peakCol: number;
  accent: string;
  idle: string;
  text: string;
}) {
  const lvl = (n: number) => {
    if (n === 0) return idle;
    if (n === 1) return "rgba(139,92,246,0.22)";
    if (n === 2) return "rgba(139,92,246,0.42)";
    if (n === 3) return "rgba(139,92,246,0.68)";
    return accent;
  };
  return (
    <View style={{ flexDirection: "column", gap: 3 }}>
      {data.map((row, ri) => (
        <View key={ri} style={{ flexDirection: "row", gap: 3 }}>
          {row.map((n, ci) => {
            const isPeak = ri === peakRow && ci === peakCol;
            return (
              <View
                key={ci}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  backgroundColor: lvl(n),
                  borderWidth: isPeak ? 1 : 0,
                  borderColor: text,
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

function RouteViz({ accent, text }: { accent: string; text: string }) {
  return (
    <Svg width={92} height={56} viewBox="0 0 92 56">
      <Path
        d="M6 48 C 20 42, 24 22, 38 22 S 60 38, 72 22 S 88 8, 88 8"
        fill="none"
        stroke={accent}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Circle cx={6} cy={48} r={3.5} fill={accent} />
      <Circle cx={88} cy={8} r={3.5} fill={text} />
      <Circle
        cx={88}
        cy={8}
        r={6}
        fill="none"
        stroke={text}
        strokeOpacity={0.3}
        strokeWidth={1}
      />
    </Svg>
  );
}

function HomeToWork() {
  const { theme } = useThemeContext();
  const s = useThemedStyles(makeDrivingStatsStyles);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={s.endpointSoft}>
        <Ionicons name="home-outline" size={13} color={theme.accent} />
      </View>
      <Text style={{ color: theme.faint, fontSize: 12 }}>→</Text>
      <View style={s.endpointSolid}>
        <Ionicons name="briefcase-outline" size={13} color={theme.accentInk} />
      </View>
    </View>
  );
}
