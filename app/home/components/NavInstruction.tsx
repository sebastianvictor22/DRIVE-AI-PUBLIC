import { memo, useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import type { NavStep } from "@/lib/api/directions";
import { formatStepDistance } from "../hooks/useNavTracking";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

const MANEUVER_ICONS: Record<string, string> = {
  "turn-left":        "arrow-back",
  "ramp-left":        "arrow-back",
  "fork-left":        "arrow-back",
  "turn-right":       "arrow-forward",
  "ramp-right":       "arrow-forward",
  "fork-right":       "arrow-forward",
  "uturn-left":       "return-down-back",
  "uturn-right":      "return-down-forward",
  "roundabout-left":  "refresh-outline",
  "roundabout-right": "refresh-outline",
  "straight":         "arrow-up",
  "keep-straight":    "arrow-up",
  "merge":            "arrow-up",
};

function maneuverIcon(maneuver: string): string {
  return MANEUVER_ICONS[maneuver] ?? "arrow-up";
}

interface Props {
  step: NavStep;
  distanceMeters: number;
  insetTop: number;
  afterNextStep: NavStep | null;
  showAfterNext: boolean;
}

export const NavInstruction = memo(function NavInstruction({ step, distanceMeters, insetTop, afterNextStep, showAfterNext }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();
  const secondaryAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(secondaryAnim, {
      toValue: showAfterNext ? 1 : 0,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start();
  }, [showAfterNext]);

  const secondaryOpacity = secondaryAnim;
  const secondaryTranslateY = secondaryAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 0],
  });

  return (
    <View style={[styles.navInstructionWrapper, { top: insetTop + 10 }]}>
      <BlurView intensity={30} tint={theme.blurTint} style={styles.navInstructionCard}>
        <View style={styles.navInstructionIcon}>
          <Ionicons
            name={maneuverIcon(step.maneuver) as any}
            size={28}
            color={theme.text}
          />
        </View>
        <View style={styles.navInstructionText}>
          <Text style={styles.navInstructionDistance}>
            {formatStepDistance(distanceMeters)}
          </Text>
          <Text style={styles.navInstructionLabel} numberOfLines={2}>
            {step.instruction}
          </Text>
        </View>
      </BlurView>

      <Animated.View
        style={[
          styles.navSecondaryCard,
          { opacity: secondaryOpacity, transform: [{ translateY: secondaryTranslateY }] },
        ]}
        pointerEvents="none"
      >
        <Text style={styles.navSecondaryThen}>then</Text>
        {afterNextStep ? (
          <Ionicons
            name={maneuverIcon(afterNextStep.maneuver) as any}
            size={14}
            color={theme.sub}
          />
        ) : null}
        {afterNextStep ? (
          <Text style={styles.navSecondaryLabel} numberOfLines={1}>
            {afterNextStep.instruction}
          </Text>
        ) : null}
      </Animated.View>
    </View>
  );
});
