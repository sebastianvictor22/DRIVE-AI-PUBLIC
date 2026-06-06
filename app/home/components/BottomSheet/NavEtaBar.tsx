import { Animated, Text, View } from "react-native";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  etaTime: string;
  remainingTimeText: string;
  remainingDistanceText: string;
  sheetProgress: Animated.Value;
}

export function NavEtaBar({ etaTime, remainingTimeText, remainingDistanceText, sheetProgress }: Props) {
  const styles = useThemedStyles(makeStyles);
  const opacity = sheetProgress.interpolate({
    inputRange: [0, 0.12],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <Animated.View style={[styles.navEtaBar, { opacity }]}>
      <View style={styles.navEtaSection}>
        <Text style={styles.navEtaValue}>{remainingTimeText}</Text>
        <Text style={styles.navEtaLabel}>remaining</Text>
      </View>
      <View style={styles.navEtaDivider} />
      <View style={styles.navEtaSection}>
        <Text style={styles.navEtaValueLarge}>{etaTime}</Text>
        <Text style={styles.navEtaLabel}>arrival</Text>
      </View>
      <View style={styles.navEtaDivider} />
      <View style={styles.navEtaSection}>
        <Text style={styles.navEtaValue}>{remainingDistanceText}</Text>
        <Text style={styles.navEtaLabel}>left</Text>
      </View>
    </Animated.View>
  );
}
