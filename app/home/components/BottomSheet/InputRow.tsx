import { Animated, Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RefObject } from "react";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  inputHeight: Animated.AnimatedInterpolation<string | number>;
  inputOpacity: Animated.AnimatedInterpolation<string | number>;
  inputRef: RefObject<TextInput | null>;
  chatInput: string;
  setChatInput: (text: string) => void;
  isAnalyzingPrompt: boolean;
  handleChatSubmit: () => void;
}

export function InputRow({ inputHeight, inputOpacity, inputRef, chatInput, setChatInput, isAnalyzingPrompt, handleChatSubmit }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();

  return (
    <Animated.View style={{ height: inputHeight, opacity: inputOpacity, overflow: "hidden", width: "100%" }}>
      <View style={styles.inputRow}>
        <TextInput
          ref={inputRef}
          style={styles.textInput}
          placeholder="Where do you want to go?"
          placeholderTextColor={theme.muted}
          value={chatInput}
          onChangeText={setChatInput}
          returnKeyType="send"
          onSubmitEditing={handleChatSubmit}
        />
        <Pressable onPress={handleChatSubmit} disabled={!chatInput.trim() || isAnalyzingPrompt} hitSlop={8}>
          <Ionicons
            name="arrow-up-circle"
            size={32}
            color={chatInput.trim() ? theme.accent : theme.accentBorder}
          />
        </Pressable>
      </View>
    </Animated.View>
  );
}
