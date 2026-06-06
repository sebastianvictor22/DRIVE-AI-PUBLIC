import { memo } from "react";
import { Animated, Text } from "react-native";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  userName: string;
  overlayAnim: Animated.Value;
  insetTop: number;
}

export const HeroText = memo(function HeroText({ userName, overlayAnim, insetTop }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.heroArea, { top: insetTop + 76, opacity: overlayAnim }]}
    >
      <Text style={styles.heroCaption}>READY WHEN YOU ARE</Text>
      <Text style={styles.heroTitle}>Where to,</Text>
      <Text style={styles.heroName}>{userName}?</Text>
    </Animated.View>
  );
});
