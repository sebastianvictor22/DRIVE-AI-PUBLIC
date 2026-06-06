import { useRef } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";
import type { SimSpeed } from "@/lib/demo/demoDriver";

interface DemoControlsAPI {
  pause: () => void;
  resumePlay: () => void;
  setSpeed: (s: SimSpeed) => void;
  skip250m: () => void;
  goOffRoute: () => void;
  goHeadingAway: () => void;
  reset: () => void;
}

interface Props {
  badgesBottom: Animated.AnimatedInterpolation<string | number>;
  isPlaying: boolean;
  simSpeed: SimSpeed;
  controls: DemoControlsAPI;
}

export function DemoControls({ badgesBottom, isPlaying, simSpeed, controls }: Props) {
  const { theme } = useThemeContext();
  const styles = useThemedStyles(makeStyles);
  // Same vertical offset as exit-drive button in Badges — aligns them left/right
  const bottomAnim = useRef(Animated.add(badgesBottom, new Animated.Value(64))).current;

  return (
    <Animated.View style={[styles.demoCard, { bottom: bottomAnim }]}>
      {/* Row 1 — Playback */}
      <View style={styles.demoBtnRow}>
        <Pressable
          onPress={isPlaying ? controls.pause : controls.resumePlay}
          style={styles.demoBtn}
          hitSlop={8}
        >
          <Ionicons name={isPlaying ? "pause" : "play"} size={17} color={theme.text} />
        </Pressable>

        <Pressable
          onPress={() => controls.setSpeed(simSpeed === 2 ? 1 : 2)}
          style={[styles.demoBtn, simSpeed === 2 && styles.demoBtnActive]}
          hitSlop={8}
        >
          <Text style={[styles.demoBtnText, simSpeed === 2 && styles.demoBtnTextActive]}>
            2×
          </Text>
        </Pressable>

        <Pressable
          onPress={() => controls.setSpeed(simSpeed === 4 ? 1 : 4)}
          style={[styles.demoBtn, simSpeed === 4 && styles.demoBtnActive]}
          hitSlop={8}
        >
          <Text style={[styles.demoBtnText, simSpeed === 4 && styles.demoBtnTextActive]}>
            4×
          </Text>
        </Pressable>
      </View>

      {/* Row 2 — Actions */}
      <View style={styles.demoBtnRow}>
        <Pressable onPress={controls.skip250m} style={styles.demoBtn} hitSlop={8}>
          <Ionicons name="play-skip-forward" size={17} color={theme.text} />
        </Pressable>

        <Pressable onPress={controls.goOffRoute} style={styles.demoBtn} hitSlop={8}>
          <Ionicons name="git-branch-outline" size={17} color={theme.danger} />
        </Pressable>

        <Pressable onPress={controls.goHeadingAway} style={styles.demoBtn} hitSlop={8}>
          <Ionicons name="arrow-down-outline" size={17} color={theme.danger} />
        </Pressable>

        <Pressable onPress={controls.reset} style={styles.demoBtn} hitSlop={8}>
          <Ionicons name="refresh-outline" size={17} color={theme.text} />
        </Pressable>
      </View>
    </Animated.View>
  );
}
