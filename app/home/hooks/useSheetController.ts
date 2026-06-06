import { useCallback, useEffect, useRef, type MutableRefObject } from "react";
import { Animated, Easing, Keyboard, PanResponder, TextInput } from "react-native";
import { INPUT_EXPANDED_HEIGHT, SHEET_DRAG_DISTANCE } from "../constants";

interface Options {
  exitMapModeRef: MutableRefObject<() => void>;
  handleSheetHandlePressRef: MutableRefObject<() => void>;
  mapModeRef: MutableRefObject<boolean>;
  hasInteractedRef: MutableRefObject<boolean>;
  inactivityRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  insetsBottom: number;
}

export function useSheetController({
  exitMapModeRef,
  handleSheetHandlePressRef,
  mapModeRef,
  hasInteractedRef,
  inactivityRef,
  insetsBottom,
}: Options) {
  const sheetProgress = useRef(new Animated.Value(1)).current;
  const sheetProgressValue = useRef(0);
  const dragStartProgress = useRef(0);
  const sheetTranslateY = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);
  const keyboardVisibleRef = useRef(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", (e) => {
      keyboardVisibleRef.current = true;
      Animated.spring(sheetTranslateY, {
        toValue: -e.endCoordinates.height,
        useNativeDriver: true,
        tension: 100,
        friction: 12,
      }).start();
    });
    const hide = Keyboard.addListener("keyboardWillHide", () => {
      keyboardVisibleRef.current = false;
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    });
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    const listener = sheetProgress.addListener(({ value }) => {
      sheetProgressValue.current = value;
    });
    return () => sheetProgress.removeListener(listener);
  }, [sheetProgress]);

  const snapSheetTo = useCallback((nextProgress: 0 | 0.5 | 1, focusInput = false) => {
    if (nextProgress === 0) Keyboard.dismiss();
    sheetProgress.stopAnimation();
    Animated.timing(sheetProgress, {
      toValue: nextProgress,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      if (focusInput) inputRef.current?.focus();
    });
  }, []);

  const openConversationInput = useCallback(() => {
    snapSheetTo(0.5, true);
  }, [snapSheetTo]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        if (mapModeRef.current && !hasInteractedRef.current) {
          if (inactivityRef.current) clearTimeout(inactivityRef.current);
          inactivityRef.current = setTimeout(() => exitMapModeRef.current(), 10000);
        }
        sheetProgress.stopAnimation((value) => {
          sheetProgressValue.current = value;
          dragStartProgress.current = value;
        });
      },
      onPanResponderMove: (_, { dy }) => {
        const nextProgress = dragStartProgress.current - dy / SHEET_DRAG_DISTANCE;
        const clamped = Math.max(0, Math.min(1, nextProgress));
        sheetProgress.setValue(clamped);
        if (clamped < 0.05) Keyboard.dismiss();
      },
      onPanResponderRelease: (_, { vy, dy }) => {
        const cur = sheetProgressValue.current;
        if (Math.abs(dy) < 6 && Math.abs(vy) < 0.5) {
          handleSheetHandlePressRef.current();
          return;
        }
        let target: 0 | 0.5 | 1;
        if (vy < -0.4) {
          target = cur > 0.4 ? 1 : 0.5;
        } else if (vy > 0.4) {
          target = cur > 0.6 ? 0.5 : 0;
        } else {
          if (cur >= 0.75) target = 1;
          else if (cur >= 0.25) target = 0.5;
          else target = 0;
        }
        if (mapModeRef.current && target > 0) {
          exitMapModeRef.current();
          return;
        }
        snapSheetTo(target);
      },
    })
  ).current;

  const inputHeight = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.35, 0.5],
    outputRange: [0, 0, INPUT_EXPANDED_HEIGHT],
    extrapolate: "clamp",
  })).current;
  const inputOpacity = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.35, 0.5],
    outputRange: [0, 0, 1],
    extrapolate: "clamp",
  })).current;
  const micSectionOpacity = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.5, 0.75, 1],
    outputRange: [0, 0, 0.6, 1],
    extrapolate: "clamp",
  })).current;
  const micSectionHeight = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.5, 0.75, 1],
    outputRange: [0, 0, 120, 140],
    extrapolate: "clamp",
  })).current;
  const idleContentOpacity = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.3, 0.65, 1],
    outputRange: [0, 0, 1, 1],
    extrapolate: "clamp",
  })).current;
  const idleContentHeight = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.3, 0.65, 1],
    outputRange: [0, 0, 80, 80],
    extrapolate: "clamp",
  })).current;
  const conversationContentHeight = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.15, 0.5, 1],
    outputRange: [0, 0, 300, 420],
    extrapolate: "clamp",
  })).current;
  const conversationContentOpacity = useRef(sheetProgress.interpolate({
    inputRange: [0, 0.15, 0.35, 1],
    outputRange: [0, 0, 1, 1],
    extrapolate: "clamp",
  })).current;

  return {
    snapSheetTo,
    openConversationInput,
    sheetProgress,
    sheetProgressValue,
    sheetTranslateY,
    panResponder,
    inputRef,
    keyboardVisibleRef,
    inputHeight,
    inputOpacity,
    micSectionHeight,
    micSectionOpacity,
    idleContentHeight,
    idleContentOpacity,
    conversationContentHeight,
    conversationContentOpacity,
  };
}
