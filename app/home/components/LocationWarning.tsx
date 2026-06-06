import { memo } from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  locationWarning: string | null;
  insetTop: number;
}

export const LocationWarning = memo(function LocationWarning({ locationWarning, insetTop }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();
  if (!locationWarning) return null;
  return (
    <View style={[styles.locationWarningBanner, { top: insetTop + 48 }]}>
      <Ionicons name="location-outline" size={13} color={theme.muted} />
      <Text style={styles.locationWarningText}>{locationWarning}</Text>
    </View>
  );
});
