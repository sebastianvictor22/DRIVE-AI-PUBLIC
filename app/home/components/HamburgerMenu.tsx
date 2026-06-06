import { ComponentProps, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, Platform, Pressable, ScrollView, Switch, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { signOut } from "@/lib/auth";
import { deleteAccount } from "@/lib/api/account";
import { getTripHistory, clearTripHistory, TripHistoryEntry, TRIP_PAGE_SIZE } from "@/lib/api/tripHistory";
import type { PlaceResult } from "@/lib/api/places";
import type { HomeLocation } from "@/lib/api/profile";
import type { FavouritePlace } from "@/lib/api/favourites";
import { SCREEN_WIDTH } from "../constants";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

const DRAWER_WIDTH = Math.round(SCREEN_WIDTH * 0.87);

type IoniconName = ComponentProps<typeof Ionicons>["name"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return "DR";
}

function haversineM(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6_371_000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLng = ((b.longitude - a.longitude) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
      Math.cos((b.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function getTripIcon(
  lat: number,
  lng: number,
  homeLocation: HomeLocation | null,
  workLocation: HomeLocation | null,
  favourites: FavouritePlace[],
): IoniconName {
  const pt = { latitude: lat, longitude: lng };
  if (homeLocation && haversineM(pt, homeLocation) < 300) return "home-outline";
  if (workLocation && haversineM(pt, workLocation) < 300) return "briefcase-outline";
  for (const fav of favourites) {
    if (haversineM(pt, { latitude: fav.latitude, longitude: fav.longitude }) < 300)
      return "bookmark-outline";
  }
  return "location-outline";
}

function formatTripTime(isoString: string): string {
  const d = new Date(isoString);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

function formatTripDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`;
}

function groupTrips(trips: TripHistoryEntry[]): Array<{ label: string; items: TripHistoryEntry[] }> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const groups: Array<{ label: string; items: TripHistoryEntry[] }> = [];
  const labelMap = new Map<string, TripHistoryEntry[]>();

  for (const trip of trips) {
    const d = new Date(trip.started_at);
    const dayStart = new Date(d);
    dayStart.setHours(0, 0, 0, 0);

    let label: string;
    if (dayStart.getTime() === today.getTime()) label = "Today";
    else if (dayStart.getTime() === yesterday.getTime()) label = "Yesterday";
    else label = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

    if (!labelMap.has(label)) {
      const items: TripHistoryEntry[] = [];
      labelMap.set(label, items);
      groups.push({ label, items });
    }
    labelMap.get(label)!.push(trip);
  }
  return groups;
}

interface Props {
  open: boolean;
  onClose: () => void;
  insetTop: number;
  navMode: boolean;
  enterNavMode: () => void;
  exitNavMode: () => void;
  fullName: string;
  email: string;
  homeLocation: HomeLocation | null;
  workLocation: HomeLocation | null;
  favourites: FavouritePlace[];
  openSidebar: () => void;
  startRouteToPlace: (place: PlaceResult) => void;
  isDemoMode: boolean;
  setDemoMode: (v: boolean) => void;
}

export function HamburgerMenu({
  open, onClose, insetTop, navMode, enterNavMode, exitNavMode,
  fullName, email, homeLocation, workLocation, favourites, openSidebar,
  startRouteToPlace, isDemoMode, setDemoMode,
}: Props) {
  const { theme, isDark, setPreference } = useThemeContext();
  const styles = useThemedStyles(makeStyles);

  const menuAnim = useRef(new Animated.Value(0)).current;
  const tripHistoryAnim = useRef(new Animated.Value(0)).current;
  const [isDeleting, setIsDeleting] = useState(false);
  const [tripHistoryOpen, setTripHistoryOpen] = useState(false);
  const [trips, setTrips] = useState<TripHistoryEntry[]>([]);
  const [isLoadingTrips, setIsLoadingTrips] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreTrips, setHasMoreTrips] = useState(true);
  const tripOffsetRef = useRef(0);

  useEffect(() => {
    Animated.spring(menuAnim, {
      toValue: open ? 1 : 0,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start();
    if (!open) {
      tripHistoryAnim.setValue(0);
      setTripHistoryOpen(false);
    }
  }, [open]);

  const translateX = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [DRAWER_WIDTH, 0],
  });
  const backdropOpacity = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.6],
  });
  const tripPanelTranslateX = tripHistoryAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [DRAWER_WIDTH, 0],
  });

  const initials = getInitials(fullName);
  const displayName = fullName || "Driver";
  const savedCount = favourites.length + (homeLocation ? 1 : 0) + (workLocation ? 1 : 0);

  function openTripHistory() {
    setTripHistoryOpen(true);
    setTrips([]);
    setHasMoreTrips(true);
    tripOffsetRef.current = 0;
    Animated.spring(tripHistoryAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start();
    fetchTrips(0);
  }

  function closeTripHistory() {
    Animated.spring(tripHistoryAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start(() => setTripHistoryOpen(false));
  }

  async function fetchTrips(offset: number) {
    if (offset === 0) setIsLoadingTrips(true);
    else setIsLoadingMore(true);
    try {
      const result = await getTripHistory(offset);
      if (offset === 0) setTrips(result);
      else setTrips((prev) => [...prev, ...result]);
      setHasMoreTrips(result.length === TRIP_PAGE_SIZE);
      tripOffsetRef.current = offset + result.length;
    } catch {}
    if (offset === 0) setIsLoadingTrips(false);
    else setIsLoadingMore(false);
  }

  function loadMoreTrips() {
    if (!isLoadingMore && hasMoreTrips) fetchTrips(tripOffsetRef.current);
  }

  function handleTripScroll(event: {
    nativeEvent: {
      layoutMeasurement: { height: number };
      contentOffset: { y: number };
      contentSize: { height: number };
    };
  }) {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 80) {
      loadMoreTrips();
    }
  }

  function handleTripRowPress(trip: TripHistoryEntry) {
    onClose();
    startRouteToPlace({
      id: trip.id,
      name: trip.destination_name,
      address: trip.destination_address ?? "",
      latitude: trip.destination_lat,
      longitude: trip.destination_lng,
    });
  }

  function handleClearHistory() {
    Alert.alert(
      "Clear trip history",
      "All trips will be permanently removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await clearTripHistory();
              setTrips([]);
              setHasMoreTrips(false);
            } catch {}
          },
        },
      ],
    );
  }

  function handleNavToggle() {
    onClose();
    if (navMode) exitNavMode();
    else enterNavMode();
  }

  function handleSavedPlaces() {
    onClose();
    openSidebar();
  }

  function handleSignOut() {
    onClose();
    signOut();
  }

  function handleDeleteAccount() {
    Alert.alert(
      "Delete Account",
      "Do you really want to delete your account?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: () => {
            if (Platform.OS === "ios") {
              Alert.prompt(
                "Confirm Deletion",
                'Type "delete" to permanently remove your account and all data. This cannot be undone.',
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: async (input: string | undefined) => {
                      if (input?.toLowerCase() !== "delete") {
                        Alert.alert("Incorrect", 'You must type "delete" to confirm.');
                        return;
                      }
                      setIsDeleting(true);
                      try {
                        await deleteAccount();
                        await signOut();
                      } catch (err) {
                        setIsDeleting(false);
                        Alert.alert(
                          "Error",
                          err instanceof Error ? err.message : "Failed to delete account.",
                        );
                      }
                    },
                  },
                ],
                "plain-text",
              );
            }
          },
        },
      ],
    );
  }

  const grouped = groupTrips(trips);

  return (
    <>
      {/* Backdrop */}
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[styles.hamburgerBackdrop, { opacity: backdropOpacity }]}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>

      {/* Main drawer */}
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[styles.hamburgerDrawer, { width: DRAWER_WIDTH, transform: [{ translateX }] }]}
      >
        <ScrollView
          contentContainerStyle={[styles.hamburgerScrollContent, { paddingTop: insetTop + 12 }]}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={onClose} style={styles.hamburgerBackBtn} activeOpacity={0.75}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => { onClose(); router.push("/driving-stats"); }}
            activeOpacity={0.75}
            style={styles.hamburgerProfileChip}
          >
            <View style={styles.hamburgerInitialsBadge}>
              <Text style={styles.hamburgerInitialsText}>{initials}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.hamburgerProfileName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.hamburgerProfileEmail} numberOfLines={1}>View your driving</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.faint} />
          </TouchableOpacity>

          {/* ── NAVIGATION ── */}
          <Text style={styles.hamburgerSectionLabel}>Navigation</Text>
          <View style={styles.hamburgerCard}>
            <TouchableOpacity onPress={handleNavToggle} activeOpacity={0.75} style={styles.hamburgerItem}>
              <View style={[
                styles.hamburgerIconBox,
                navMode ? styles.hamburgerIconBoxDangerSoft : styles.hamburgerIconBoxAccent,
              ]}>
                <Ionicons
                  name={navMode ? "stop-circle-outline" : "navigate"}
                  size={18}
                  color={navMode ? theme.danger : theme.accentInk}
                />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={[styles.hamburgerItemLabel, navMode && styles.hamburgerItemLabelDanger]}>
                  {navMode ? "Exit navigation" : "Start navigation"}
                </Text>
                <Text style={styles.hamburgerItemSub}>
                  {navMode ? "Currently navigating" : "Ready to drive"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.faint} />
            </TouchableOpacity>

            <View style={styles.hamburgerHair} />

            <TouchableOpacity onPress={openTripHistory} activeOpacity={0.75} style={styles.hamburgerItem}>
              <View style={styles.hamburgerIconBox}>
                <Ionicons name="time-outline" size={18} color={theme.accent} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={styles.hamburgerItemLabel}>Trip history</Text>
                <Text style={styles.hamburgerItemSub}>View all drives</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.faint} />
            </TouchableOpacity>

            <View style={styles.hamburgerHair} />

            <TouchableOpacity onPress={handleSavedPlaces} activeOpacity={0.75} style={styles.hamburgerItem}>
              <View style={styles.hamburgerIconBox}>
                <Ionicons name="bookmark-outline" size={18} color={theme.accent} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={styles.hamburgerItemLabel}>Saved places</Text>
                <Text style={styles.hamburgerItemSub}>{savedCount} of 6 saved</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.faint} />
            </TouchableOpacity>
          </View>

          {/* ── PREFERENCES ── */}
          <Text style={styles.hamburgerSectionLabel}>Preferences</Text>
          <View style={styles.hamburgerCard}>
            <View style={styles.hamburgerItem}>
              <View style={styles.hamburgerIconBox}>
                <Ionicons name="moon-outline" size={18} color={theme.accent} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={styles.hamburgerItemLabel}>Night mode</Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={(v) => setPreference(v ? "dark" : "light")}
                trackColor={{ false: theme.border, true: theme.accent }}
                thumbColor={theme.text}
                ios_backgroundColor={theme.border}
              />
            </View>

            <View style={styles.hamburgerHair} />

            <View style={styles.hamburgerItem}>
              <View style={styles.hamburgerIconBox}>
                <Ionicons name="flask-outline" size={18} color={theme.accent} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={styles.hamburgerItemLabel}>Demo mode</Text>
                <Text style={styles.hamburgerItemSub}>Shows Simulate button</Text>
              </View>
              <Switch
                value={isDemoMode}
                onValueChange={setDemoMode}
                trackColor={{ false: theme.border, true: theme.accent }}
                thumbColor={theme.text}
                ios_backgroundColor={theme.border}
              />
            </View>

            <View style={styles.hamburgerHair} />

            <TouchableOpacity
              onPress={() => { onClose(); router.push("/safety-privacy"); }}
              activeOpacity={0.75}
              style={styles.hamburgerItem}
            >
              <View style={styles.hamburgerIconBox}>
                <Ionicons name="shield-checkmark-outline" size={18} color={theme.accent} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={styles.hamburgerItemLabel}>Safety & privacy</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.faint} />
            </TouchableOpacity>
          </View>

          {/* ── ACCOUNT ── */}
          <Text style={styles.hamburgerSectionLabel}>Account</Text>
          <View style={styles.hamburgerCard}>
            <TouchableOpacity onPress={handleSignOut} activeOpacity={0.75} style={styles.hamburgerItem}>
              <View style={styles.hamburgerIconBox}>
                <Ionicons name="log-out-outline" size={18} color={theme.accent} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={styles.hamburgerItemLabel}>Sign out</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.faint} />
            </TouchableOpacity>

            <View style={styles.hamburgerHair} />

            <TouchableOpacity
              onPress={handleDeleteAccount}
              activeOpacity={0.75}
              style={styles.hamburgerItem}
              disabled={isDeleting}
            >
              <View style={[styles.hamburgerIconBox, styles.hamburgerIconBoxDangerSoft]}>
                <Ionicons name="trash-outline" size={18} color={theme.danger} />
              </View>
              <View style={styles.hamburgerItemBody}>
                <Text style={[styles.hamburgerItemLabel, styles.hamburgerItemLabelDanger]}>
                  {isDeleting ? "Deleting…" : "Delete account"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <Text style={styles.hamburgerVersion}>DriveAI · A bachelor thesis</Text>
        </ScrollView>
      </Animated.View>

      {/* Trip history panel — slides in over the main drawer */}
      <Animated.View
        pointerEvents={tripHistoryOpen ? "auto" : "none"}
        style={[styles.tripHistoryPanel, { width: DRAWER_WIDTH, transform: [{ translateX: tripPanelTranslateX }] }]}
      >
        {/* Fixed header */}
        <View style={[styles.tripHistoryHeader, { paddingTop: insetTop + 12 }]}>
          <TouchableOpacity onPress={closeTripHistory} style={styles.hamburgerBackBtn} activeOpacity={0.75}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
          </TouchableOpacity>
          <Text style={styles.tripHistoryTitle}>Trip history</Text>
        </View>

        {/* Scrollable trip list */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.tripHistoryContent}
          scrollEventThrottle={16}
          onScroll={handleTripScroll}
          showsVerticalScrollIndicator={false}
        >
          {isLoadingTrips ? (
            <ActivityIndicator style={{ marginTop: 48 }} color={theme.accent} size="large" />
          ) : trips.length === 0 ? (
            <View style={styles.tripHistoryEmpty}>
              <Ionicons name="car-outline" size={44} color={theme.faint} />
              <Text style={styles.tripHistoryEmptyText}>No trips yet</Text>
              <Text style={styles.tripHistoryEmptySub}>Your drives will appear here</Text>
            </View>
          ) : (
            <>
              {grouped.map(({ label, items }) => (
                <View key={label}>
                  <View style={styles.tripSectionRow}>
                    <Text style={styles.tripSectionLabel}>{label}</Text>
                    <Text style={styles.tripSectionCount}>
                      {items.length} {items.length === 1 ? "trip" : "trips"}
                    </Text>
                  </View>
                  <View style={styles.hamburgerCard}>
                    {items.map((trip, i) => (
                      <View key={trip.id}>
                        {i > 0 ? <View style={styles.hamburgerHair} /> : null}
                        <TouchableOpacity
                          onPress={() => handleTripRowPress(trip)}
                          activeOpacity={0.75}
                          style={styles.tripRow}
                        >
                          <View style={styles.hamburgerIconBox}>
                            <Ionicons
                              name={getTripIcon(
                                trip.destination_lat,
                                trip.destination_lng,
                                homeLocation,
                                workLocation,
                                favourites,
                              )}
                              size={18}
                              color={theme.accent}
                            />
                          </View>
                          <View style={styles.hamburgerItemBody}>
                            <Text style={styles.tripRouteText} numberOfLines={1}>
                              {trip.origin_name} → {trip.destination_name}
                            </Text>
                            <Text style={styles.tripMetaText}>
                              {formatTripTime(trip.started_at)}
                              {trip.duration_seconds ? ` · ${formatDuration(trip.duration_seconds)}` : ""}
                              {trip.distance_meters ? ` · ${formatTripDistance(trip.distance_meters)}` : ""}
                            </Text>
                          </View>
                          <Ionicons name="chevron-forward" size={16} color={theme.faint} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </View>
              ))}

              {isLoadingMore ? (
                <ActivityIndicator style={{ marginTop: 16 }} color={theme.accent} />
              ) : null}

              <TouchableOpacity
                onPress={handleClearHistory}
                activeOpacity={0.75}
                style={styles.tripClearPill}
              >
                <Ionicons name="trash-outline" size={15} color={theme.danger} />
                <Text style={styles.tripClearText}>Clear trip history</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </Animated.View>
    </>
  );
}
