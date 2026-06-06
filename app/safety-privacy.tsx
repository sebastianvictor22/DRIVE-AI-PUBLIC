import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

export default function SafetyPrivacy() {
  const insets = useSafeAreaInsets();
  const { theme: t } = useThemeContext();

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: t.hairline }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: t.text }]}>Safety & Privacy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: t.text }]}>About</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          DriveAI is a prototype developed as part of a bachelor's thesis by student{" "}
          <Text style={[styles.emphasis, { color: t.text }]}>Capraru Victor Sebastian</Text> at the{" "}
          <Text style={[styles.emphasis, { color: t.text }]}>Bucharest University of Economic Studies</Text>.
          This application is intended for research and demonstration purposes and is not a commercial product.
        </Text>

        <View style={[styles.divider, { backgroundColor: t.hairline }]} />

        <Text style={[styles.sectionTitle, { color: t.text }]}>Safety</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          DriveAI is designed to be operated by voice, keeping your hands on the wheel and your eyes on the road.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Use voice, not touch.</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Always interact with DriveAI using voice commands while driving. Do not touch or operate the screen when the vehicle is in motion.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>GPS accuracy.</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Navigation is powered by GPS and may not reflect real-time traffic, road closures, or changing conditions. Always verify your route and use your own judgement on the road.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Not for emergencies.</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          DriveAI is not intended for emergency navigation. In an emergency, contact the relevant emergency services directly.
        </Text>

        <View style={[styles.divider, { backgroundColor: t.hairline }]} />

        <Text style={[styles.sectionTitle, { color: t.text }]}>Privacy</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          DriveAI collects only what is necessary to provide its navigation features. Your data is stored securely and associated with your account.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Location</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Your GPS position is used in-session to display your location, calculate routes, and provide turn-by-turn navigation. Raw location data is not stored beyond what is recorded in your trip history.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Voice & audio</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          When you use the microphone, your audio is sent to Google's Speech-to-Text service for transcription. Audio recordings are not retained after processing — only the resulting text is used by the app.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Trip history</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Completed navigations (origin, destination, duration, distance) are stored in your account. You can view or permanently delete your trip history at any time from this menu.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Saved places</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Your home address, work address, and favourite locations are stored in your account and used only to provide navigation shortcuts.
        </Text>

        <Text style={[styles.label, { color: t.text }]}>Account deletion</Text>
        <Text style={[styles.body, { color: t.muted }]}>
          Deleting your account permanently removes all associated data, including saved places, trip history, and profile information.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Onest_700Bold",
    fontSize: 17,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  sectionTitle: {
    fontFamily: "Onest_700Bold",
    fontSize: 18,
    marginBottom: 10,
  },
  label: {
    fontFamily: "Onest_600SemiBold",
    fontSize: 14,
    marginTop: 18,
    marginBottom: 5,
  },
  body: {
    fontFamily: "Onest_500Medium",
    fontSize: 14,
    lineHeight: 22,
  },
  emphasis: {
    fontFamily: "Onest_600SemiBold",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 28,
  },
});
