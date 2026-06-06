import {
  Pressable,
  Text,
  ActivityIndicator,
} from "react-native";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

type ButtonVariant = "primary" | "secondary";

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
};

export default function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
}: Props) {
  const { isDark } = useThemeContext();
  const isDisabled = disabled || loading;

  const baseClasses = "h-14 rounded-pill items-center justify-center px-6";

  const variantClasses =
    variant === "primary"
      ? `bg-accent ${isDisabled ? "opacity-50" : "active:bg-accent-hover"}`
      : `border ${isDark ? "border-dark-border" : "border-light-border"} ${
          isDisabled ? "opacity-50" : ""
        }`;

  const textClasses =
    variant === "primary"
      ? "text-white font-semibold text-base"
      : `font-semibold text-base ${isDark ? "text-dark-text" : "text-light-text"}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`${baseClasses} ${variantClasses}`}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? "#FFFFFF" : "#8B5CF6"}
        />
      ) : (
        <Text className={textClasses}>{label}</Text>
      )}
    </Pressable>
  );
}
