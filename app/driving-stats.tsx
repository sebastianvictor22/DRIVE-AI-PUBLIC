import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  PanResponder,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/lib/contexts/AuthContext";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { getAllTripHistory, type TripHistoryEntry } from "@/lib/api/tripHistory";
import { getProfileName } from "@/lib/api/profile";
import { computeOverview, computeInsights, type Period } from "@/lib/api/drivingStats";
import { StatsPage } from "./home/components/DrivingStats/StatsPage";
import { InsightsPage } from "./home/components/DrivingStats/InsightsPage";
import { makeDrivingStatsStyles } from "./home/styles/drivingStats";
import { SCREEN_WIDTH } from "./home/constants";

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

export default function DrivingStatsScreen() {
  const { theme } = useThemeContext();
  const s = useThemedStyles(makeDrivingStatsStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();

  const [trips, setTrips] = useState<TripHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [period, setPeriod] = useState<Period>("month");
  const [pageIdx, setPageIdx] = useState(0);

  const swipeX = useRef(new Animated.Value(0)).current;
  const currentPageRef = useRef(0);

  useEffect(() => {
    Promise.all([getAllTripHistory(), getProfileName()])
      .then(([tripData, name]) => {
        setTrips(tripData);
        if (name) setFirstName(name.split(" ")[0]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => computeOverview(trips, period), [trips, period]);
  const insights = useMemo(() => computeInsights(trips), [trips]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        swipeX.stopAnimation();
      },
      onPanResponderMove: (_, g) => {
        const base = currentPageRef.current * -SCREEN_WIDTH;
        const next = base + g.dx;
        swipeX.setValue(Math.max(-SCREEN_WIDTH, Math.min(0, next)));
      },
      onPanResponderRelease: (_, g) => {
        const base = currentPageRef.current * -SCREEN_WIDTH;
        const pos = base + g.dx;
        let target: number;
        if (g.vx < -0.5) target = 1;
        else if (g.vx > 0.5) target = 0;
        else target = pos < -SCREEN_WIDTH / 2 ? 1 : 0;

        currentPageRef.current = target;
        setPageIdx(target);
        Animated.spring(swipeX, {
          toValue: target * -SCREEN_WIDTH,
          useNativeDriver: true,
          tension: 90,
          friction: 14,
        }).start();
      },
    }),
  ).current;

  const underlineTranslateX = swipeX.interpolate({
    inputRange: [-SCREEN_WIDTH, 0],
    outputRange: [SCREEN_WIDTH / 2, 0],
  });

  const handleTabPress = (idx: number) => {
    currentPageRef.current = idx;
    setPageIdx(idx);
    Animated.spring(swipeX, {
      toValue: idx * -SCREEN_WIDTH,
      useNativeDriver: true,
      tension: 90,
      friction: 14,
    }).start();
  };

  const now = new Date();
  const sinceLabel = useMemo(() => {
    if (!session?.user.created_at) return "";
    const d = new Date(session.user.created_at);
    return d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  }, [session]);

  const subtitle =
    pageIdx === 0
      ? firstName
        ? `${firstName} · since ${sinceLabel}`
        : sinceLabel
          ? `Since ${sinceLabel}`
          : ""
      : `${MONTH_NAMES[now.getMonth()]} · ${insights.totalDrives} drives`;

  return (
    <View style={[s.screen, { backgroundColor: theme.bg }]}>
      <View style={[s.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.75}
          style={s.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </TouchableOpacity>
        <View style={s.titleRow}>
          <Text style={s.title}>Your driving</Text>
          {subtitle ? <Text style={s.titleMeta}>{subtitle}</Text> : null}
        </View>
        <View style={s.tabsRow}>
          {["Overview", "Insights"].map((label, idx) => (
            <TouchableOpacity
              key={label}
              style={s.tab}
              onPress={() => handleTabPress(idx)}
              activeOpacity={0.7}
            >
              <Text style={[s.tabLabel, pageIdx === idx && s.tabLabelActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
          <Animated.View
            style={[
              s.tabUnderline,
              {
                width: SCREEN_WIDTH / 2,
                transform: [{ translateX: underlineTranslateX }],
              },
            ]}
          />
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={theme.accent} />
        </View>
      ) : (
        <View style={s.trackViewport} {...panResponder.panHandlers}>
          <Animated.View
            style={[
              s.track,
              { width: SCREEN_WIDTH * 2, transform: [{ translateX: swipeX }] },
            ]}
          >
            <View style={{ width: SCREEN_WIDTH }}>
              <StatsPage
                stats={stats}
                period={period}
                onPeriodChange={setPeriod}
              />
            </View>
            <View style={{ width: SCREEN_WIDTH }}>
              <InsightsPage insights={insights} />
            </View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}
