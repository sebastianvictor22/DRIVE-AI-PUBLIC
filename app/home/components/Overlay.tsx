import { memo } from "react";
import { Animated, Pressable, StyleSheet } from "react-native";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  overlayAnim: Animated.Value;
  overlayBlocking: boolean;
  handleOverlayPress: () => void;
}

export const Overlay = memo(function Overlay({ overlayAnim, overlayBlocking, handleOverlayPress }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Animated.View
      style={[StyleSheet.absoluteFillObject, styles.overlay, { opacity: overlayAnim }]}
      pointerEvents={overlayBlocking ? "none" : "box-none"}
    >
      <Pressable style={StyleSheet.absoluteFillObject} onPress={handleOverlayPress} />
    </Animated.View>
  );
});
