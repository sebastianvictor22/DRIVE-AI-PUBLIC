import { useState } from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { signUpWithEmail } from "@/lib/auth";
import { saveProfileName } from "@/lib/api/profile";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

export default function SignUp() {
  const { isDark } = useThemeContext();
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignUp() {
    setError(null);

    if (!firstName.trim() || !lastName.trim() || !email || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    const { data, error: authError } = await signUpWithEmail(email, password);
    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    if (data.session) {
      // Save name immediately — session exists so RLS allows the upsert
      await saveProfileName(`${firstName.trim()} ${lastName.trim()}`).catch(() => {});
    } else {
      // Email confirmation required
      Alert.alert(
        "Check your email",
        "We sent you a confirmation link. Verify your email to sign in.",
        [{ text: "OK", onPress: () => router.replace("/login") }],
      );
    }
  }

  return (
    <SafeAreaView className={`flex-1 ${isDark ? "bg-dark-bg" : "bg-light-bg"}`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 px-6 py-8 justify-between">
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
              Create account
            </Text>
            <Text
              className={`text-base ${
                isDark ? "text-dark-muted" : "text-light-muted"
              }`}
            >
              Get started with DriveAI in seconds.
            </Text>

            <View className="mt-10 gap-4">
              <Input
                label="First name"
                value={firstName}
                onChangeText={setFirstName}
                placeholder="John"
                autoCapitalize="words"
              />
              <Input
                label="Last name"
                value={lastName}
                onChangeText={setLastName}
                placeholder="Doe"
                autoCapitalize="words"
              />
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
                placeholder="At least 6 characters"
                secureTextEntry
                autoCapitalize="none"
              />
              <Input
                label="Confirm password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter password"
                secureTextEntry
                autoCapitalize="none"
              />
              {error ? (
                <Text className="text-error text-sm font-medium">{error}</Text>
              ) : null}
            </View>
          </View>

          <View className="gap-4">
            <Button
              label="Create Account"
              onPress={handleSignUp}
              loading={loading}
            />
            <Pressable onPress={() => router.replace("/login")}>
              <Text
                className={`text-center text-sm ${
                  isDark ? "text-dark-muted" : "text-light-muted"
                }`}
              >
                Already have an account?{" "}
                <Text className="text-accent font-medium">Sign in</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
