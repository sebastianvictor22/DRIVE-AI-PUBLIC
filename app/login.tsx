import { useState } from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { signInWithEmail } from "@/lib/auth";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

export default function Login() {
  const { isDark } = useThemeContext();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setError(null);

    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    const { error: authError } = await signInWithEmail(email, password);
    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }
    // Auth gate in _layout will redirect to /home
  }

  return (
    <SafeAreaView className={`flex-1 ${isDark ? "bg-dark-bg" : "bg-light-bg"}`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 px-6 py-8 justify-between">
          {/* Top: header */}
          <View className="mt-8">
            <Pressable onPress={() => router.back()} className="mb-8">
              <Text
                className={`text-base font-medium ${
                  isDark ? "text-dark-muted" : "text-light-muted"
                }`}
              >
                ← Back
              </Text>
            </Pressable>

            <Text
              className={`text-3xl font-semibold mb-2 ${
                isDark ? "text-dark-text" : "text-light-text"
              }`}
            >
              Welcome back
            </Text>
            <Text
              className={`text-base ${
                isDark ? "text-dark-muted" : "text-light-muted"
              }`}
            >
              Sign in to continue to DriveAI.
            </Text>

            <View className="mt-10 gap-4">
              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry
                autoCapitalize="none"
              />
              {error ? (
                <Text className="text-error text-sm font-medium">{error}</Text>
              ) : null}
            </View>
          </View>

          {/* Bottom: action */}
          <View className="gap-4">
            <Button label="Sign In" onPress={handleLogin} loading={loading} />
            <Pressable onPress={() => router.replace("/signup")}>
              <Text
                className={`text-center text-sm ${
                  isDark ? "text-dark-muted" : "text-light-muted"
                }`}
              >
                Don't have an account?{" "}
                <Text className="text-accent font-medium">Create one</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
