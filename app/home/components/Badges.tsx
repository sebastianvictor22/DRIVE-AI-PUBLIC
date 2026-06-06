import { memo, useRef } from "react";
import { Animated, Image, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  currentSpeed: number | null;
  badgesBottom: Animated.AnimatedInterpolation<string | number>;
  handleRecenter: () => void;
  navMode: boolean;
  onExitDrive: () => void;
}

export const Badges = memo(function Badges({ currentSpeed, badgesBottom, handleRecenter, navMode, onExitDrive }: Props) {
  const styles = useThemedStyles(makeStyles);
  const exitOffset = useRef(new Animated.Value(64)).current;
  const exitBottom = Animated.add(badgesBottom, exitOffset);

  return (
    <>
      {currentSpeed !== null ? (
        <Animated.View style={[styles.speedBadge, { bottom: badgesBottom }]}>
          <Text style={styles.speedValue}>{currentSpeed}</Text>
          <Text style={styles.speedUnit}>km/h</Text>
        </Animated.View>
      ) : null}
      {navMode ? (
        <Animated.View style={[styles.recenterButton, { bottom: exitBottom, shadowColor: "#EF4444", shadowOpacity: 0.4 }]}>
          <TouchableOpacity onPress={onExitDrive} activeOpacity={0.75} style={styles.recenterInner}>
            <Ionicons name="stop-circle" size={26} color="#EF4444" />
          </TouchableOpacity>
        </Animated.View>
      ) : null}
      <Animated.View style={[styles.recenterButton, { bottom: badgesBottom }]}>
        <TouchableOpacity onPress={handleRecenter} activeOpacity={0.75} style={styles.recenterInner}>
          {navMode ? (
            <Image
              source={require("../../../assets/recenter_icon.png")}
              style={{ width: 28, height: 28, tintColor: "#A78BFA" }}
              resizeMode="contain"
            />
          ) : (
            <Ionicons name="navigate" size={24} color="#A78BFA" />
          )}
        </TouchableOpacity>
      </Animated.View>
    </>
  );
});
