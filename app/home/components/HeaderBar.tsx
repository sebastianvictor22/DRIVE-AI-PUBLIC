import { Animated, Image, Pressable, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  insetTop: number;
  headerBlocking: boolean;
  headerOpacity: Animated.AnimatedInterpolation<string | number>;
  planModeHeaderAnim: Animated.Value;
  openSidebar: () => void;
  onHamburgerPress: () => void;
  currentTime: string;
  currentTemp: number | null;
  navMode: boolean;
}

export function HeaderBar({ insetTop, headerBlocking, headerOpacity, planModeHeaderAnim, openSidebar, onHamburgerPress, currentTime, currentTemp, navMode }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();

  return (
    <Animated.View
      pointerEvents={headerBlocking ? "none" : "auto"}
      style={[styles.headerRow, { top: insetTop + 10, opacity: Animated.multiply(headerOpacity, planModeHeaderAnim) }]}
    >
      {!navMode ? (
        <Pressable onPress={openSidebar} hitSlop={8}>
          <BlurView intensity={28} tint={theme.blurTint} style={styles.brandPill}>
            <Image
              source={require("../../../assets/logo.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.brandName}>DriveAI</Text>
          </BlurView>
        </Pressable>
      ) : (
        <View style={{ height: 42 }} />
      )}
      <View style={styles.headerRight}>
        <Pressable onPress={onHamburgerPress} hitSlop={8}>
          <BlurView intensity={28} tint={theme.blurTint} style={styles.iconPill}>
            <Ionicons name="menu" size={18} color={theme.sub} />
          </BlurView>
        </Pressable>
        <BlurView intensity={28} tint={theme.blurTint} style={styles.weatherPillNew}>
          <View style={styles.mintDot} />
          <Text style={styles.weatherTextNew}>
            {currentTime}{currentTemp !== null ? ` · ${currentTemp}°` : ""}
          </Text>
        </BlurView>
      </View>
    </Animated.View>
  );
}
