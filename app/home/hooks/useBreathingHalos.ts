import { useEffect, useRef } from "react";
import { Animated } from "react-native";

export function useBreathingHalos() {
  const breatheAnim = useRef(new Animated.Value(0)).current;
  const breatheSoftAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: 1600, useNativeDriver: true, delay }),
          Animated.timing(val, { toValue: 0, duration: 1600, useNativeDriver: true, delay: 0 }),
        ])
      ).start();
    loop(breatheAnim, 0);
    loop(breatheSoftAnim, 800);
  }, []);

  return { breatheAnim, breatheSoftAnim };
}
