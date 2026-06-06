import { memo, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, Image, PanResponder,
  Pressable, ScrollView, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { signOut } from "@/lib/auth";
import type { RefObject } from "react";
import type { PlaceResult } from "@/lib/api/places";
import type { HomeLocation } from "@/lib/api/profile";
import type { FavouritePlace } from "@/lib/api/favourites";
import type { RecentDestination } from "@/lib/api/recent";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";
import { SCREEN_WIDTH } from "../constants";

const SAVED_ICON = require("../../../assets/saved_icon.png");
const MAX_FAV_SLOTS = 4;
// Matches the width of a flex:1 tile in a 2-column row (sidebar padding 20+20, gap 10)
const BENTO_TILE_WIDTH = Math.floor((SCREEN_WIDTH - 50) / 2);

const SavedIconSm = memo(() => {
  const styles = useThemedStyles(makeStyles);
  return <Image source={SAVED_ICON} style={styles.removeFavIcon} />;
});

interface BentoTileProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  sub?: string;
  subIcon?: React.ComponentProps<typeof Ionicons>["name"];
  primary?: boolean;
  dashed?: boolean;
  onPress?: () => void;
  tileStyle?: object;
}

function BentoTile({ icon, label, sub, subIcon, primary, dashed, onPress, tileStyle }: BentoTileProps) {
  const { theme } = useThemeContext();
  const styles = useThemedStyles(makeStyles);
  const iconColor = primary ? theme.accentInk : theme.accent;
  const subIconColor = primary
    ? theme.accentInk
    : dashed
    ? theme.accentBorder
    : theme.muted;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={[
        styles.sidebarBentoTile,
        primary ? styles.sidebarBentoTilePrimary : null,
        dashed ? styles.sidebarBentoTileDashed : null,
        tileStyle ?? null,
      ]}
    >
      <View style={[
        styles.sidebarBentoIconBg,
        primary ? styles.sidebarBentoIconBgPrimary : null,
      ]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View>
        <Text
          style={[
            styles.sidebarBentoLabel,
            primary ? styles.sidebarBentoLabelPrimary : null,
            dashed ? styles.sidebarBentoLabelDashed : null,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {sub ? (
          <View style={styles.sidebarBentoSubRow}>
            {subIcon ? (
              <Ionicons name={subIcon} size={11} color={subIconColor} />
            ) : null}
            <Text
              style={[styles.sidebarBentoSub, primary ? styles.sidebarBentoSubPrimary : null]}
              numberOfLines={1}
            >
              {sub}
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

function FavouriteCarousel({
  favourites,
  tileWidth,
  onDrive,
}: {
  favourites: FavouritePlace[];
  tileWidth: number;
  onDrive: (fav: FavouritePlace) => void;
}) {
  const { theme } = useThemeContext();
  const styles = useThemedStyles(makeStyles);
  const [pageIdx, setPageIdx] = useState(0);
  const idxRef = useRef(0);
  const favsRef = useRef(favourites);
  favsRef.current = favourites;
  const onDriveRef = useRef(onDrive);
  onDriveRef.current = onDrive;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Clamp index when a favourite is deleted
  useEffect(() => {
    if (pageIdx >= favourites.length && favourites.length > 0) {
      const next = favourites.length - 1;
      idxRef.current = next;
      setPageIdx(next);
    }
  }, [favourites.length]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => true,
      onPanResponderRelease: (_, { dx, dy }) => {
        // Tap
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
          onDriveRef.current(favsRef.current[idxRef.current]);
          return;
        }
        // Horizontal swipe only
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
          const cur = idxRef.current;
          const total = favsRef.current.length;
          const next = dx < 0
            ? Math.min(cur + 1, total - 1)
            : Math.max(cur - 1, 0);
          if (next === cur) return;
          Animated.timing(fadeAnim, { toValue: 0, duration: 100, useNativeDriver: true }).start(() => {
            idxRef.current = next;
            setPageIdx(next);
            Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }).start();
          });
        }
      },
    })
  ).current;

  const fav = favourites[pageIdx] ?? favourites[0];
  if (!fav) return null;

  return (
    <View
      style={[styles.sidebarBentoTile, { width: tileWidth, flex: 0 }]}
      {...panResponder.panHandlers}
    >
      <Animated.View style={{ opacity: fadeAnim, flex: 1, justifyContent: "space-between" }}>
        <View style={styles.sidebarBentoIconBg}>
          <Ionicons name="bookmark" size={20} color={theme.accent} />
        </View>
        <View>
          <Text style={styles.sidebarBentoLabel} numberOfLines={1}>{fav.name}</Text>
          <View style={styles.sidebarBentoSubRow}>
            <Text style={styles.sidebarBentoSub} numberOfLines={1}>{fav.address}</Text>
          </View>
          {favourites.length > 1 ? (
            <View style={styles.sidebarCarouselDots}>
              {favourites.map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.sidebarCarouselDot,
                    i === pageIdx ? styles.sidebarCarouselDotActive : null,
                  ]}
                />
              ))}
            </View>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

interface Props {
  insetTop: number;
  sidebarOpen: boolean;
  sidebarMode: "search" | "set-home" | "set-work" | "set-favourite" | "name-favourite" | "edit-favourite";
  sidebarQuery: string;
  sidebarSuggestions: PlaceResult[];
  isSidebarSearching: boolean;
  sidebarSearchError: string | null;
  isSavingHome: boolean;
  isSavingWork: boolean;
  isSavingFavourite: boolean;
  sidebarInputRef: RefObject<TextInput | null>;
  favNameInputRef: RefObject<TextInput | null>;
  sidebarTranslateX: Animated.AnimatedInterpolation<string | number>;
  homeLocation: HomeLocation | null;
  workLocation: HomeLocation | null;
  favourites: FavouritePlace[];
  recent: RecentDestination[];
  pendingFavouritePlace: PlaceResult | null;
  favouriteName: string;
  navMode: boolean;
  closeSidebar: () => void;
  enterSetHomeMode: () => void;
  exitSetHomeMode: () => void;
  enterSetWorkMode: () => void;
  exitSetWorkMode: () => void;
  enterSetFavouriteMode: () => void;
  exitSetFavouriteMode: () => void;
  exitNameFavouriteMode: () => void;
  setFavouriteName: (name: string) => void;
  handleSaveFavourite: () => void;
  handleSidebarQueryChange: (text: string) => void;
  handleSuggestionSelect: (place: PlaceResult) => void;
  handleSidebarDriveHome: () => void;
  handleSidebarDriveWork: () => void;
  handleSidebarDriveToFavourite: (fav: FavouritePlace) => void;
  handleSidebarDriveToRecent: (r: RecentDestination) => void;
  handleClearRecent: () => void;
  handleRemoveFavourite: (fav: FavouritePlace) => void;
  handleRemoveHome: () => void;
  handleRemoveWork: () => void;
  editingFavourite: FavouritePlace | null;
  enterEditFavouriteMode: (fav: FavouritePlace) => void;
  exitEditFavouriteMode: () => void;
}

export function Sidebar({
  insetTop, sidebarOpen, sidebarMode, sidebarQuery, sidebarSuggestions,
  isSidebarSearching, sidebarSearchError, isSavingHome, isSavingWork, isSavingFavourite,
  sidebarInputRef, favNameInputRef, sidebarTranslateX,
  homeLocation, workLocation, favourites, recent, pendingFavouritePlace, favouriteName,
  navMode, closeSidebar, enterSetHomeMode, exitSetHomeMode,
  enterSetWorkMode, exitSetWorkMode, enterSetFavouriteMode, exitSetFavouriteMode,
  exitNameFavouriteMode, setFavouriteName, handleSaveFavourite,
  handleSidebarQueryChange, handleSuggestionSelect,
  handleSidebarDriveHome, handleSidebarDriveWork, handleSidebarDriveToFavourite,
  handleSidebarDriveToRecent, handleClearRecent,
  handleRemoveFavourite, handleRemoveHome, handleRemoveWork,
  editingFavourite, enterEditFavouriteMode, exitEditFavouriteMode,
}: Props) {
  const { theme } = useThemeContext();
  const styles = useThemedStyles(makeStyles);

  const prevFavCount = useRef(favourites.length);
  useEffect(() => {
    if (favourites.length !== prevFavCount.current) {
      prevFavCount.current = favourites.length;
    }
  }, [favourites.length]);

  const firstFav = favourites[0] ?? null;

  function handleBack() {
    if (sidebarMode === "set-home") return exitSetHomeMode();
    if (sidebarMode === "set-work") return exitSetWorkMode();
    if (sidebarMode === "set-favourite") return exitSetFavouriteMode();
    if (sidebarMode === "edit-favourite") return exitEditFavouriteMode();
    if (sidebarMode === "name-favourite") return exitNameFavouriteMode();
    closeSidebar();
  }

  function headerTitle() {
    if (sidebarMode === "set-home") return "Set home address";
    if (sidebarMode === "set-work") return "Set work address";
    if (sidebarMode === "set-favourite") return "Add a place";
    if (sidebarMode === "edit-favourite") return "Edit place";
    if (sidebarMode === "name-favourite") return editingFavourite ? "Edit place" : "Name this place";
    return "Where to?";
  }

  function searchPlaceholder() {
    if (sidebarMode === "set-home") return "Search home address";
    if (sidebarMode === "set-work") return "Search work address";
    if (sidebarMode === "set-favourite") return "Search for a place";
    if (sidebarMode === "edit-favourite") return "Search for a new location";
    return "Where would you like to go?";
  }

  function suggestionIcon(): React.ComponentProps<typeof Ionicons>["name"] {
    if (sidebarMode === "set-home") return "home-outline";
    if (sidebarMode === "set-work") return "briefcase-outline";
    if (sidebarMode === "set-favourite" || sidebarMode === "edit-favourite") return "star-outline";
    return "location-outline";
  }

  const isSaving = isSavingHome || isSavingWork || isSavingFavourite;
  const canSaveFav = favouriteName.trim().length > 0 && !isSavingFavourite;

  return (
    <Animated.View
      pointerEvents={sidebarOpen ? "auto" : "none"}
      style={[styles.sidebar, { transform: [{ translateX: sidebarTranslateX }] }]}
    >
      <View style={[styles.sidebarInner, { paddingTop: insetTop }]}>

        {/* ── HEADER ── two variants based on mode */}
        {sidebarMode === "search" ? (
          <>
            <View style={styles.sidebarTopRow}>
              <TouchableOpacity onPress={closeSidebar} hitSlop={12} style={styles.sidebarBackChip}>
                <Ionicons name="arrow-back" size={18} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => signOut()} activeOpacity={0.75} style={styles.sidebarSignOutChip}>
                <Text style={styles.sidebarSignOutChipText}>Sign out</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.sidebarWhereToTitle}>Where to?</Text>
          </>
        ) : (
          <View style={styles.sidebarHeader}>
            <Pressable onPress={handleBack} hitSlop={12}>
              <Ionicons name="arrow-back" size={22} color={theme.text} />
            </Pressable>
            <Text style={[styles.sidebarTitle, { flex: 1 }]}>{headerTitle()}</Text>
            {isSaving ? <ActivityIndicator size="small" color={theme.accent} /> : null}
          </View>
        )}

        {/* ── SEARCH ROW — hidden in name-favourite mode ── */}
        {sidebarMode !== "name-favourite" ? (
          <View style={styles.sidebarSearchRow}>
            <Ionicons name="search" size={18} color={theme.muted} />
            <TextInput
              ref={sidebarInputRef}
              style={styles.sidebarInput}
              value={sidebarQuery}
              onChangeText={handleSidebarQueryChange}
              placeholder={searchPlaceholder()}
              placeholderTextColor={theme.muted}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {isSidebarSearching ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : sidebarQuery.length > 0 ? (
              <Pressable onPress={() => handleSidebarQueryChange("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={theme.faint} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {sidebarSearchError ? (
          <Text style={styles.sidebarSearchError}>{sidebarSearchError}</Text>
        ) : null}

        {/* ── NAME FAVOURITE FORM ── */}
        {sidebarMode === "name-favourite" && pendingFavouritePlace ? (
          <View style={styles.nameFavWrapper}>
            <View style={styles.nameFavPlaceCard}>
              <Ionicons name="location" size={15} color="rgba(139,92,246,0.75)" />
              <View style={{ flex: 1 }}>
                <Text style={styles.nameFavPlaceName} numberOfLines={1}>
                  {pendingFavouritePlace.name}
                </Text>
                <Text style={styles.nameFavPlaceAddress} numberOfLines={2}>
                  {pendingFavouritePlace.address}
                </Text>
              </View>
            </View>
            <View style={styles.nameFavInputRow}>
              <TextInput
                ref={favNameInputRef}
                style={styles.nameFavInput}
                value={favouriteName}
                onChangeText={(t) => setFavouriteName(t.slice(0, 25))}
                placeholder="Give it a name (e.g. Gym)"
                placeholderTextColor={theme.muted}
                returnKeyType="done"
                onSubmitEditing={canSaveFav ? handleSaveFavourite : undefined}
                autoCorrect={false}
              />
              <Text style={styles.nameFavCount}>{favouriteName.length}/25</Text>
            </View>
            <TouchableOpacity
              onPress={handleSaveFavourite}
              disabled={!canSaveFav}
              activeOpacity={0.8}
              style={[styles.homePillButton, !canSaveFav && styles.pillButtonDisabled]}
            >
              {isSavingFavourite ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.homePillText}>{editingFavourite ? "Update" : "Save"}</Text>
              )}
            </TouchableOpacity>
          </View>

        ) : sidebarMode === "set-favourite" && sidebarQuery.trim().length < 3 ? (
          /* ── MANAGE PLACES LIST ── */
          <ScrollView showsVerticalScrollIndicator={false} style={styles.suggestionsList}>
            {(homeLocation || workLocation) ? (
              <View style={[styles.removeFavSection, { marginTop: 16 }]}>
                <Text style={styles.removeFavTitle}>Update addresses</Text>
                {homeLocation ? (
                  <View style={styles.removeFavItem}>
                    <TouchableOpacity
                      onPress={enterSetHomeMode}
                      activeOpacity={0.7}
                      style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}
                    >
                      <Ionicons name="home-outline" size={18} color="rgba(139,92,246,0.75)" />
                      <Text style={styles.removeFavName}>Update home address</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleRemoveHome} hitSlop={10}>
                      <Ionicons name="close-circle" size={20} color="rgba(239,68,68,0.8)" />
                    </TouchableOpacity>
                  </View>
                ) : null}
                {workLocation ? (
                  <View style={styles.removeFavItem}>
                    <TouchableOpacity
                      onPress={enterSetWorkMode}
                      activeOpacity={0.7}
                      style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}
                    >
                      <Ionicons name="briefcase-outline" size={18} color="rgba(139,92,246,0.75)" />
                      <Text style={styles.removeFavName}>Update work address</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleRemoveWork} hitSlop={10}>
                      <Ionicons name="close-circle" size={20} color="rgba(239,68,68,0.8)" />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : null}
            {favourites.length > 0 ? (
              <View style={[styles.removeFavSection, { marginTop: homeLocation || workLocation ? 4 : 16 }]}>
                <Text style={styles.removeFavTitle}>Remove / Edit a place</Text>
                {favourites.map((fav) => (
                  <View key={fav.id} style={styles.removeFavItem}>
                    <TouchableOpacity
                      onPress={() => enterEditFavouriteMode(fav)}
                      activeOpacity={0.7}
                      style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}
                    >
                      <SavedIconSm />
                      <Text style={styles.removeFavName} numberOfLines={1}>{fav.name}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleRemoveFavourite(fav)} hitSlop={10}>
                      <Ionicons name="close-circle" size={20} color="rgba(239,68,68,0.8)" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : null}
            {recent.length > 0 ? (
              <TouchableOpacity
                onPress={handleClearRecent}
                activeOpacity={0.75}
                style={styles.clearRecentPill}
              >
                <Ionicons name="trash-outline" size={14} color="rgba(239,68,68,0.8)" />
                <Text style={styles.clearRecentPillText}>Clear recent</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>

        ) : sidebarMode === "search" && sidebarQuery.trim().length < 3 ? (
          /* ── BENTO GRID + STICKY DRIVE BAR ── */
          <>
            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
              <Text style={styles.sidebarSectionLabel}>Saved</Text>
              <View style={styles.sidebarBentoGrid}>
                {/* Row 1: Home + Work */}
                <View style={styles.sidebarBentoRow}>
                  <BentoTile
                    icon={homeLocation ? "home" : "home-outline"}
                    label="Home"
                    sub={homeLocation?.address ?? "Tap to set"}
                    primary={!!homeLocation}
                    onPress={homeLocation ? handleSidebarDriveHome : enterSetHomeMode}
                  />
                  <BentoTile
                    icon={workLocation ? "briefcase" : "briefcase-outline"}
                    label="Work"
                    sub={workLocation?.address ?? "Tap to set"}
                    onPress={workLocation ? handleSidebarDriveWork : enterSetWorkMode}
                  />
                </View>
                {/* Row 2: pager carousel (left) + Manage tile (right, fixed) */}
                <View style={styles.sidebarBentoRow}>
                  {favourites.length > 0 ? (
                    <FavouriteCarousel
                      favourites={favourites}
                      tileWidth={BENTO_TILE_WIDTH}
                      onDrive={handleSidebarDriveToFavourite}
                    />
                  ) : null}
                  <BentoTile
                    icon="bookmark-outline"
                    label="Manage"
                    sub="Add a favourite place"
                    subIcon="bookmark-outline"
                    dashed
                    onPress={enterSetFavouriteMode}
                    tileStyle={favourites.length === 0 ? undefined : { width: BENTO_TILE_WIDTH, flex: 0 }}
                  />
                </View>
              </View>

              {/* Recent section */}
              {recent.length > 0 ? (
                <>
                  <Text style={[styles.sidebarSectionLabel, { marginTop: 18 }]}>Recent</Text>
                  <View style={styles.recentCard}>
                    {recent.map((r, i) => (
                      <TouchableOpacity
                        key={r.id}
                        onPress={() => handleSidebarDriveToRecent(r)}
                        activeOpacity={0.75}
                        style={[styles.recentRow, i > 0 ? styles.recentRowBorder : null]}
                      >
                        <View style={styles.sidebarBentoIconBg}>
                          <Ionicons name="location-outline" size={18} color={theme.accent} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.recentRowName} numberOfLines={1}>{r.name}</Text>
                          <Text style={styles.recentRowSub} numberOfLines={1}>{r.address}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={theme.faint} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : null}
            </ScrollView>

            {/* Sticky drive home bar */}
            {homeLocation ? (
              <TouchableOpacity
                onPress={handleSidebarDriveHome}
                activeOpacity={0.85}
                style={styles.sidebarDriveBar}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.sidebarDriveBarLabel}>Suggested</Text>
                  <Text style={styles.sidebarDriveBarText}>Drive me home</Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color={theme.accentInk} />
              </TouchableOpacity>
            ) : null}
          </>

        ) : (
          /* ── SUGGESTIONS LIST ── */
          <ScrollView
            style={styles.suggestionsList}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {sidebarSuggestions.map((place) => (
              <Pressable
                key={place.id}
                onPress={() => handleSuggestionSelect(place)}
                style={({ pressed }) => [
                  styles.suggestionItem,
                  pressed ? styles.suggestionItemPressed : null,
                ]}
              >
                <Ionicons
                  name={suggestionIcon()}
                  size={18}
                  color={theme.accent}
                />
                <View style={styles.suggestionText}>
                  <Text style={styles.suggestionName} numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Text style={styles.suggestionAddress} numberOfLines={1}>
                    {place.address}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}

      </View>
    </Animated.View>
  );
}
