import { memo, useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  destinationName: string;
  insetTop: number;
  onDismiss: () => void;
}

export const ArrivalBanner = memo(function ArrivalBanner({ destinationName, insetTop, onDismiss }: Props) {
  const styles = useThemedStyles(makeStyles);
  const slideAnim = useRef(new Animated.Value(-120)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 14,
    }).start();

    const t = setTimeout(onDismiss, 3500);
    return () => clearTimeout(t);
  }, []);

  return (
    <Animated.View
      style={[
        styles.arrivalBannerWrapper,
        { top: insetTop + 10, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.arrivalBanner}>
        <View style={styles.arrivalIconBg}>
          <Ionicons name="checkmark" size={22} color="#fff" />
        </View>
        <View style={styles.arrivalTextCol}>
          <Text style={styles.arrivalTitle}>You have arrived!</Text>
          {destinationName ? (
            <Text style={styles.arrivalSub} numberOfLines={1}>{destinationName}</Text>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
});
