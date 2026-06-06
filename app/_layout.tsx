import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import {
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  Onest_800ExtraBold,
} from "@expo-google-fonts/onest";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "@/lib/contexts/AuthContext";
import { ThemeProvider, useThemeContext } from "@/lib/contexts/ThemeContext";
import "../global.css";

function RootLayoutNav() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const isAuthScreen =
      segments[0] === "login" || segments[0] === "signup" || !segments[0];
    const isAppScreen = segments[0] === "home" || segments[0] === "search" || segments[0] === "driving-stats";

    if (session && isAuthScreen) {
      router.replace("/home");
    } else if (!session && isAppScreen) {
      router.replace("/");
    }
  }, [session, loading, segments]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

function ThemeAwareLayout() {
  const { theme } = useThemeContext();
  return (
    <AuthProvider>
      <StatusBar style={theme.statusBarStyle} />
      <RootLayoutNav />
    </AuthProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Onest_500Medium,
    Onest_600SemiBold,
    Onest_700Bold,
    Onest_800ExtraBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <ThemeAwareLayout />
    </ThemeProvider>
  );
}
