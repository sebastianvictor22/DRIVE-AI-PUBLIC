import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { SUGGESTIONS } from "../constants";

export function useRotatingSuggestion() {
  const [suggestionIdx, setSuggestionIdx] = useState(0);
  const suggestionOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const id = setInterval(() => {
      Animated.timing(suggestionOpacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setSuggestionIdx((i) => (i + 1) % SUGGESTIONS.length);
        Animated.timing(suggestionOpacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 3000);
    return () => clearInterval(id);
  }, []);

  return { suggestionIdx, suggestionOpacity };
}
