import { Animated, Pressable, Text } from "react-native";
import type { ParsedIntent } from "@/lib/api/intent";
import { SUGGESTIONS } from "../../constants";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  transcript: string;
  parsedIntent: ParsedIntent | null;
  isAnalyzingPrompt: boolean;
  idleContentHeight: Animated.AnimatedInterpolation<string | number>;
  idleContentOpacity: Animated.AnimatedInterpolation<string | number>;
  suggestionIdx: number;
  suggestionOpacity: Animated.Value;
  openConversationInput: () => void;
}

export function IdleContent({ transcript, parsedIntent, isAnalyzingPrompt, idleContentHeight, idleContentOpacity, suggestionIdx, suggestionOpacity, openConversationInput }: Props) {
  const styles = useThemedStyles(makeStyles);
  if (transcript || parsedIntent || isAnalyzingPrompt) return null;
  return (
    <Animated.View style={{ height: idleContentHeight, opacity: idleContentOpacity, overflow: "hidden", width: "100%", alignItems: "center", gap: 8 }}>
      <Animated.View style={{ opacity: suggestionOpacity }}>
        <Pressable style={styles.chipPill} onPress={openConversationInput}>
          <Text style={styles.chipQuote}>"</Text>
          <Text style={styles.chipText}>{SUGGESTIONS[suggestionIdx]}</Text>
          <Text style={styles.chipQuote}>"</Text>
        </Pressable>
      </Animated.View>
      <Text style={styles.tapToSpeak}>TAP TO SPEAK · OR JUST START</Text>
    </Animated.View>
  );
}
