import { Animated, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RecordingState } from "@/lib/voice";
import { STATUS_LABEL } from "../../constants";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  micSectionHeight: Animated.AnimatedInterpolation<string | number>;
  micSectionOpacity: Animated.AnimatedInterpolation<string | number>;
  state: RecordingState;
  errorMessage: string | null;
  handleMicPress: () => void;
  isAnalyzingPrompt: boolean;
  mapMode: boolean;
  exitMapMode: (focusInput?: boolean) => void;
  breatheAnim: Animated.Value;
  breatheSoftAnim: Animated.Value;
  pulseAnim: Animated.Value;
  micBg: string;
}

export function MicSection({
  micSectionHeight, micSectionOpacity, state, errorMessage, handleMicPress,
  isAnalyzingPrompt, mapMode, exitMapMode, breatheAnim, breatheSoftAnim, pulseAnim, micBg,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Animated.View style={{ height: micSectionHeight, opacity: micSectionOpacity, overflow: "hidden", alignItems: "center", width: "100%" }}>
      <Text style={styles.statusLabel}>{STATUS_LABEL[state]}</Text>
      {state === "error" && errorMessage ? (
        <View style={styles.voiceErrorBar}>
          <Ionicons name="warning" size={15} color="#EF4444" />
          <Text style={styles.voiceErrorText}>{errorMessage}</Text>
        </View>
      ) : null}
      <View style={styles.micStage}>
        <Animated.View
          style={[
            styles.micHaloLg,
            {
              transform: [{ scale: (state === "recording" ? pulseAnim : breatheAnim).interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }],
              opacity: breatheAnim.interpolate({ inputRange: [0, 1], outputRange: [0.38, 0] }),
            },
          ]}
        />
        <Animated.View
          style={[
            styles.micHaloSm,
            {
              transform: [{ scale: breatheSoftAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }],
              opacity: breatheSoftAnim.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0] }),
            },
          ]}
        />
        <Pressable
          onPress={() => { if (mapMode) exitMapMode(); handleMicPress(); }}
          disabled={state === "processing" || isAnalyzingPrompt}
          style={[styles.micButton, { backgroundColor: micBg }]}
        >
          <Ionicons name={state === "recording" ? "stop" : "mic"} size={28} color="white" />
        </Pressable>
      </View>
    </Animated.View>
  );
}
