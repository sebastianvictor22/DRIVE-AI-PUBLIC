import { useRef, useState } from "react";
import { Animated } from "react-native";
import type { MutableRefObject } from "react";

interface Options {
  snapSheetTo: (progress: 0 | 0.5 | 1, focusInput?: boolean) => void;
  mapModeRef: MutableRefObject<boolean>;
  hasInteractedRef: MutableRefObject<boolean>;
  inactivityRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  overlayAnim: Animated.Value;
}

export function useMapMode({
  snapSheetTo,
  mapModeRef,
  hasInteractedRef,
  inactivityRef,
  overlayAnim,
}: Options) {
  const [mapMode, setMapMode] = useState(false);
  // Stable ref so the inactivity timeout always calls the latest exitMapMode closure
  const exitRef = useRef<(focusInput?: boolean) => void>(() => {});
  exitRef.current = exitMapMode;

  function resetInactivityTimer() {
    if (!mapModeRef.current || hasInteractedRef.current) return;
    if (inactivityRef.current) clearTimeout(inactivityRef.current);
    inactivityRef.current = setTimeout(() => exitRef.current(), 10000);
  }

  function enterMapMode() {
    mapModeRef.current = true;
    setMapMode(true);
    snapSheetTo(0);
    Animated.timing(overlayAnim, { toValue: 0, duration: 280, useNativeDriver: true }).start();
    resetInactivityTimer();
  }

  function exitMapMode(focusInput = false) {
    if (inactivityRef.current) {
      clearTimeout(inactivityRef.current);
      inactivityRef.current = null;
    }
    mapModeRef.current = false;
    setMapMode(false);
    snapSheetTo(1, focusInput);
    Animated.timing(overlayAnim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  }

  return { mapMode, enterMapMode, exitMapMode, resetInactivityTimer };
}
