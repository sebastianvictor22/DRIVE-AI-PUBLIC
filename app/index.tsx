import { View, Text, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Button from "@/components/Button";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

export default function Welcome() {
  const { isDark } = useThemeContext();
  const router = useRouter();

  return (
    <SafeAreaView className={`flex-1 ${isDark ? "bg-dark-bg" : "bg-light-bg"}`}>
      <View className="flex-1 px-6 justify-between py-8">
        <View className="items-center mt-16">
          <View className="items-center justify-center mb-6">
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: isDark ? "#08080A" : "rgba(139,92,246,0.10)",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "rgba(139,92,246,0.25)",
                shadowColor: "#8B5CF6",
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.75,
                shadowRadius: 28,
              }}
            >
              <Image
                source={require("../assets/logo.png")}
                style={{ width: 56, height: 56 }}
                resizeMode="contain"
              />
            </View>
          </View>

          <Text
            className={`text-4xl font-semibold ${
              isDark ? "text-dark-text" : "text-light-text"
            }`}
          >
            DriveAI
          </Text>
          <Text
            className={`mt-3 text-base text-center ${
              isDark ? "text-dark-muted" : "text-light-muted"
            }`}
          >
            Your AI-powered driving companion.{"\n"}Just speak — we'll handle
            the rest.
          </Text>
        </View>

        <View className="gap-3">
          <Button
            label="Sign In"
            onPress={() => router.push("/login")}
            variant="primary"
          />
          <Button
            label="Create Account"
            onPress={() => router.push("/signup")}
            variant="secondary"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
