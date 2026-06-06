import { useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { signOut } from "@/lib/auth";

const PURPLE_BORDER = "rgba(139,92,246,0.3)";

export default function Search() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState("");
  const [submittedText, setSubmittedText] = useState("");

  function handleSubmit() {
    const text = query.trim();
    if (!text) return;

    setSubmittedText(text);
    setQuery("");
    // Session f/g: manual destination search, not the Claude conversation path.
  }

  function handleDriveHome() {
    Alert.alert("Home address not set yet.");
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: isDark ? "#0A0A0B" : "#FFFFFF" }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              style={[
                styles.iconButton,
                {
                  backgroundColor: isDark ? "#1A1525" : "#F5F5F7",
                  borderColor: isDark ? "#2D2640" : "#E5E5EA",
                },
              ]}
            >
              <Ionicons
                name="close"
                size={22}
                color={isDark ? "#F5F5F7" : "#0A0A0B"}
              />
            </Pressable>

            <Pressable onPress={signOut} hitSlop={12} style={styles.signOutButton}>
              <Text style={styles.signOut}>Sign out</Text>
            </Pressable>
          </View>

          <View style={styles.content}>
            <Text style={[styles.title, { color: isDark ? "#F5F5F7" : "#0A0A0B" }]}>
              Where do you want to go?
            </Text>

            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: isDark ? "#1A1525" : "#F5F5F7",
                  borderColor: PURPLE_BORDER,
                },
              ]}
            >
              <Ionicons name="search" size={20} color="#8B5CF6" />
              <TextInput
                ref={inputRef}
                autoFocus
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={handleSubmit}
                returnKeyType="search"
                placeholder="Where do you want to go?"
                placeholderTextColor={isDark ? "#8E8E93" : "#6B6B70"}
                style={[styles.input, { color: isDark ? "#F5F5F7" : "#0A0A0B" }]}
              />
              <Pressable onPress={handleSubmit} disabled={!query.trim()} hitSlop={8}>
                <Ionicons
                  name="arrow-up-circle"
                  size={32}
                  color={query.trim() ? "#8B5CF6" : "rgba(139,92,246,0.25)"}
                />
              </Pressable>
            </View>

            <Pressable
              onPress={handleDriveHome}
              style={[
                styles.homeButton,
                {
                  backgroundColor: isDark ? "#1A1525" : "#F5F5F7",
                  borderColor: isDark ? "#2D2640" : "#E5E5EA",
                },
              ]}
            >
              <View style={styles.homeIcon}>
                <Ionicons name="home" size={20} color="#FFFFFF" />
              </View>
              <Text style={[styles.homeLabel, { color: isDark ? "#F5F5F7" : "#0A0A0B" }]}>
                Drive home
              </Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={isDark ? "#8E8E93" : "#6B6B70"}
              />
            </Pressable>

            {submittedText ? (
              <View style={[styles.pendingCard, { borderColor: PURPLE_BORDER }]}>
                <Text style={styles.pendingLabel}>Manual destination</Text>
                <Text
                  style={[
                    styles.pendingText,
                    { color: isDark ? "#F5F5F7" : "#0A0A0B" },
                  ]}
                >
                  {submittedText}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  signOutButton: {
    minHeight: 44,
    justifyContent: "center",
  },
  signOut: {
    color: "#8B5CF6",
    fontSize: 14,
    fontWeight: "500",
  },
  content: {
    flex: 1,
    paddingTop: 44,
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "600",
  },
  searchBox: {
    minHeight: 58,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  homeButton: {
    minHeight: 58,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  homeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#8B5CF6",
  },
  homeLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
  },
  pendingCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    backgroundColor: "rgba(139,92,246,0.1)",
  },
  pendingLabel: {
    color: "#8B5CF6",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  pendingText: {
    fontSize: 15,
  },
});
