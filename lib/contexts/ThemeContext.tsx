import { createContext, useCallback, useContext, useEffect, useState, useMemo } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LIGHT, DARK, Theme } from "@/app/home/theme";

type ThemePreference = "system" | "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

// Global cache: each (Theme object, factory fn) pair is computed once per app lifetime.
// DARK and LIGHT are module-level constants so WeakMap keys are stable forever.
const STYLE_CACHE = new WeakMap<object, Map<(t: Theme) => unknown, unknown>>();

const ThemeContext = createContext<ThemeContextValue>({
  theme: DARK,
  isDark: true,
  preference: "system",
  setPreference: () => {},
});

const STORAGE_KEY = "@driveai/theme_preference";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((val) => {
        if (val === "light" || val === "dark") setPreferenceState(val);
      })
      .catch(() => {});
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p);
    if (p === "system") {
      AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    } else {
      AsyncStorage.setItem(STORAGE_KEY, p).catch(() => {});
    }
  }, []);

  const isDark = useMemo(() => {
    if (preference === "light") return false;
    if (preference === "dark") return true;
    return systemScheme === "dark";
  }, [preference, systemScheme]);

  const theme = isDark ? DARK : LIGHT;

  const value = useMemo(
    () => ({ theme, isDark, preference, setPreference }),
    [isDark, preference, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  return useContext(ThemeContext);
}

export function useThemedStyles<T>(factory: (t: Theme) => T): T {
  const { theme } = useThemeContext();
  let factoryMap = STYLE_CACHE.get(theme) as Map<(t: Theme) => T, T> | undefined;
  if (!factoryMap) {
    factoryMap = new Map();
    STYLE_CACHE.set(theme, factoryMap as Map<(t: Theme) => unknown, unknown>);
  }
  if (!factoryMap.has(factory)) {
    factoryMap.set(factory, factory(theme));
  }
  return factoryMap.get(factory) as T;
}
