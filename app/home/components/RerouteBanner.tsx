import { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RerouteState } from "../hooks/useRerouting";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  rerouteState: RerouteState;
  destinationName: string;
  cancelReroute: () => void;
  insetTop: number;
}

export function RerouteBanner({ rerouteState, destinationName, cancelReroute, insetTop }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();
  const slideAnim = useRef(new Animated.Value(-120)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 14,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.rerouteBannerWrapper,
        { top: insetTop + 10, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.rerouteBanner}>
        <View style={styles.rerouteIconBg}>
          {rerouteState === "rerouting" ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="navigate-outline" size={20} color="#fff" />
          )}
        </View>
        <View style={styles.rerouteTextCol}>
          <Text style={styles.rerouteTitle}>
            {rerouteState === "rerouting" ? "Rerouting…" : "Heading away from destination"}
          </Text>
          {rerouteState === "heading-away" && destinationName ? (
            <Text style={styles.rerouteSub} numberOfLines={1}>
              Rerouting to {destinationName} in 3s
            </Text>
          ) : null}
        </View>
        {rerouteState === "heading-away" ? (
          <Pressable onPress={cancelReroute} hitSlop={12}>
            <Ionicons name="close" size={22} color={theme.sub} />
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
