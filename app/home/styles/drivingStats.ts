import { StyleSheet } from "react-native";
import type { Theme } from "../theme";

export const makeDrivingStatsStyles = (t: Theme) =>
  StyleSheet.create({
    // ── Screen shell ─────────────────────────────────────────────────
    screen: {
      flex: 1,
    },

    // ── Fixed header ──────────────────────────────────────────────────
    header: {
      paddingHorizontal: 22,
      paddingBottom: 0,
      backgroundColor: t.bg,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 999,
      backgroundColor: t.input,
      borderWidth: 1,
      borderColor: t.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 10,
    },
    titleRow: {
      marginTop: 2,
    },
    title: {
      fontFamily: "Onest_700Bold",
      fontSize: 28,
      letterSpacing: -0.8,
      color: t.text,
    },
    titleMeta: {
      fontFamily: "Onest_500Medium",
      fontSize: 13,
      color: t.sub,
      letterSpacing: -0.1,
      marginTop: 3,
    },

    // ── Tab strip ─────────────────────────────────────────────────────
    tabsRow: {
      flexDirection: "row",
      marginTop: 14,
      marginHorizontal: -22,
      paddingHorizontal: 22,
      borderBottomWidth: 1,
      borderBottomColor: t.hairline,
      position: "relative",
    },
    tab: {
      flex: 1,
      alignItems: "center",
      paddingTop: 12,
      paddingBottom: 14,
    },
    tabLabel: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 14,
      color: t.muted,
      letterSpacing: -0.2,
    },
    tabLabelActive: {
      color: t.text,
    },
    tabUnderline: {
      position: "absolute",
      bottom: -1,
      left: 0,
      height: 2,
      borderRadius: 999,
      backgroundColor: t.accent,
    },

    // ── Swipe track ───────────────────────────────────────────────────
    trackViewport: {
      flex: 1,
      overflow: "hidden",
    },
    track: {
      flexDirection: "row",
      flex: 1,
    },

    // ── Shared content ────────────────────────────────────────────────
    pageContent: {
      paddingHorizontal: 22,
      paddingTop: 14,
      paddingBottom: 40,
    },
    card: {
      backgroundColor: t.alt,
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 22,
      overflow: "hidden",
    },
    sectionLabel: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 11,
      letterSpacing: 1.4,
      color: t.muted,
      textTransform: "uppercase",
      marginTop: 18,
      marginBottom: 10,
      paddingHorizontal: 4,
    },
    rowBetween: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    kicker: {
      fontFamily: "Onest_500Medium",
      fontSize: 12,
      color: t.muted,
      textTransform: "uppercase",
      letterSpacing: 1.2,
    },

    // ── Overview: period toggle ───────────────────────────────────────
    periodToggle: {
      flexDirection: "row",
      gap: 4,
      padding: 4,
      backgroundColor: t.input,
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 14,
    },
    periodPill: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 9,
      borderRadius: 10,
    },
    periodPillSelected: {
      backgroundColor: t.accent,
    },
    periodLabel: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 13,
      color: t.sub,
      letterSpacing: -0.2,
    },
    periodLabelSelected: {
      color: t.accentInk,
    },

    // ── Overview: hero ────────────────────────────────────────────────
    heroNumRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 8,
      marginTop: 16,
    },
    heroNum: {
      fontFamily: "Onest_700Bold",
      fontSize: 48,
      letterSpacing: -1.4,
      color: t.text,
      lineHeight: 52,
    },
    heroUnit: {
      fontFamily: "Onest_500Medium",
      fontSize: 18,
      color: t.muted,
      letterSpacing: -0.4,
    },
    heroSub: {
      fontFamily: "Onest_500Medium",
      fontSize: 13,
      color: t.sub,
      marginTop: 4,
    },
    deltaPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: t.successSoft,
    },
    deltaPillNeg: {
      backgroundColor: t.dangerSoft,
    },
    deltaText: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 11,
      color: t.success,
    },
    deltaTextNeg: {
      color: t.danger,
    },

    // ── Overview: bar chart ───────────────────────────────────────────
    barsRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 10,
      height: 130,
    },
    barCol: {
      flex: 1,
      alignItems: "center",
      gap: 8,
    },
    bar: {
      width: "100%",
      borderRadius: 7,
    },
    barPeak: {
      backgroundColor: t.accent,
    },
    barIdle: {
      backgroundColor: t.accentSoftStrong,
      borderWidth: 1,
      borderColor: t.accentBorder,
    },
    barPeakLabel: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 10,
      color: t.accent,
      marginBottom: -2,
    },
    barLabelsRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 10,
    },
    barDayLabel: {
      flex: 1,
      textAlign: "center",
      fontFamily: "Onest_500Medium",
      fontSize: 11,
      color: t.muted,
    },
    barDayLabelPeak: {
      color: t.accent,
    },

    // ── Overview: stats grid ──────────────────────────────────────────
    statsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    statCell: {
      flexBasis: "48%",
      flexGrow: 1,
      padding: 14,
    },
    statCellHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    statCellIcon: {
      width: 26,
      height: 26,
      borderRadius: 8,
      backgroundColor: t.accentSoft,
      borderWidth: 1,
      borderColor: t.accentBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    statCellLabel: {
      fontFamily: "Onest_500Medium",
      fontSize: 11,
      color: t.muted,
      textTransform: "uppercase",
      letterSpacing: 1.1,
    },
    statCellNumRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 4,
      marginTop: 10,
    },
    statCellNum: {
      fontFamily: "Onest_700Bold",
      fontSize: 26,
      color: t.text,
      letterSpacing: -0.7,
      lineHeight: 26,
    },
    statCellUnit: {
      fontFamily: "Onest_500Medium",
      fontSize: 13,
      color: t.muted,
    },

    // ── Overview: top route ───────────────────────────────────────────
    topRouteRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    topRouteName: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 14,
      color: t.text,
      letterSpacing: -0.2,
    },
    topRouteMeta: {
      fontFamily: "Onest_500Medium",
      fontSize: 12,
      color: t.sub,
      marginTop: 2,
    },

    // ── Insights: top strip ───────────────────────────────────────────
    insightStrip: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 18,
    },
    stripCell: {
      flex: 1,
      backgroundColor: t.alt,
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 16,
      padding: 12,
    },
    stripCellValue: {
      fontFamily: "Onest_700Bold",
      fontSize: 22,
      color: t.text,
      letterSpacing: -0.6,
      lineHeight: 22,
    },
    stripCellUnit: {
      fontFamily: "Onest_500Medium",
      fontSize: 11,
      color: t.muted,
      marginTop: 5,
      letterSpacing: 0.4,
    },

    // ── Insights: cards ───────────────────────────────────────────────
    insightCard: {
      padding: 16,
      paddingHorizontal: 18,
      marginBottom: 10,
    },
    insightKickerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    insightKicker: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 10.5,
      color: t.accent,
      textTransform: "uppercase",
      letterSpacing: 1.3,
    },
    insightBody: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 14,
      marginTop: 8,
    },
    insightHeadline: {
      fontFamily: "Onest_600SemiBold",
      fontSize: 17,
      color: t.text,
      letterSpacing: -0.3,
      lineHeight: 22,
    },
    insightSub: {
      fontFamily: "Onest_500Medium",
      fontSize: 12,
      color: t.sub,
      marginTop: 4,
    },
    endpointSoft: {
      width: 26,
      height: 26,
      borderRadius: 10,
      backgroundColor: t.accentSoft,
      borderWidth: 1,
      borderColor: t.accentBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    endpointSolid: {
      width: 26,
      height: 26,
      borderRadius: 10,
      backgroundColor: t.accent,
      alignItems: "center",
      justifyContent: "center",
    },
  });
