import { TextInput, View, Text } from "react-native";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "email-address";
  error?: string;
};

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  autoCapitalize = "sentences",
  keyboardType = "default",
  error,
}: Props) {
  const { isDark } = useThemeContext();

  return (
    <View className="gap-2">
      <Text
        className={`font-medium text-sm ${
          isDark ? "text-dark-muted" : "text-light-muted"
        }`}
      >
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        placeholderTextColor={isDark ? "#5A5A60" : "#A0A0A5"}
        className={`h-14 rounded-card px-4 font-sans text-base border ${
          isDark
            ? "bg-dark-surface border-dark-border text-dark-text"
            : "bg-light-surface border-light-border text-light-text"
        } ${error ? "border-error" : ""}`}
      />
      {error ? (
        <Text className="text-error text-sm font-medium">{error}</Text>
      ) : null}
    </View>
  );
}
