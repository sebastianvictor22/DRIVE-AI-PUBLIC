import { useEffect, useRef, useState } from "react";
import { Alert, Animated, Keyboard, LayoutAnimation, TextInput } from "react-native";
import type { MutableRefObject } from "react";
import { searchPlaces, PlaceResult } from "@/lib/api/places";
import { saveHomeLocation, saveWorkLocation, clearHomeLocation, clearWorkLocation, HomeLocation } from "@/lib/api/profile";
import { deleteFavourite, saveFavourite, updateFavourite, FavouritePlace } from "@/lib/api/favourites";
import { SCREEN_WIDTH } from "../constants";

interface Options {
  resetInactivityTimer: () => void;
  clearConversation: () => void;
  driveToHome: () => void;
  driveToWork: () => void;
  startRouteToPlace: (place: PlaceResult) => void;
  hasInteractedRef: MutableRefObject<boolean>;
  userLocationRef: MutableRefObject<{ latitude: number; longitude: number } | null>;
  homeLocation: HomeLocation | null;
  setHomeLocation: (loc: HomeLocation | null) => void;
  workLocation: HomeLocation | null;
  setWorkLocation: (loc: HomeLocation | null) => void;
  favourites: FavouritePlace[];
  setFavourites: (favs: FavouritePlace[]) => void;
}

export function useSidebar({
  resetInactivityTimer,
  clearConversation,
  driveToHome,
  driveToWork,
  startRouteToPlace,
  hasInteractedRef,
  userLocationRef,
  homeLocation,
  setHomeLocation,
  workLocation,
  setWorkLocation,
  favourites,
  setFavourites,
}: Options) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<
    "search" | "set-home" | "set-work" | "set-favourite" | "name-favourite" | "edit-favourite"
  >("search");
  const [sidebarQuery, setSidebarQuery] = useState("");
  const [sidebarSuggestions, setSidebarSuggestions] = useState<PlaceResult[]>([]);
  const [isSidebarSearching, setIsSidebarSearching] = useState(false);
  const [sidebarSearchError, setSidebarSearchError] = useState<string | null>(null);
  const [isSavingHome, setIsSavingHome] = useState(false);
  const [isSavingWork, setIsSavingWork] = useState(false);
  const [isSavingFavourite, setIsSavingFavourite] = useState(false);
  // Naming flow for favourites
  const [pendingFavouritePlace, setPendingFavouritePlace] = useState<PlaceResult | null>(null);
  const [favouriteName, setFavouriteName] = useState("");
  const [editingFavourite, setEditingFavourite] = useState<FavouritePlace | null>(null);

  const sidebarAnim = useRef(new Animated.Value(0)).current;
  const sidebarInputRef = useRef<TextInput>(null);
  const favNameInputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchNonceRef = useRef(0);
  const lastSidebarQueryRef = useRef("");

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const sidebarTranslateX = sidebarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH, 0],
  });
  const headerOpacity = sidebarAnim.interpolate({
    inputRange: [0, 0.3],
    outputRange: [1, 0],
  });

  function openSidebar() {
    resetInactivityTimer();
    setSidebarOpen(true);
    Animated.spring(sidebarAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start();
  }

  function closeSidebar() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    Keyboard.dismiss();
    Animated.spring(sidebarAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 120,
      friction: 14,
    }).start(() => {
      setSidebarOpen(false);
      setSidebarMode("search");
      setSidebarQuery("");
      setSidebarSuggestions([]);
      setSidebarSearchError(null);
      setPendingFavouritePlace(null);
      setFavouriteName("");
      setEditingFavourite(null);
      lastSidebarQueryRef.current = "";
    });
  }

  function handleSidebarDriveHome() {
    closeSidebar();
    clearConversation();
    driveToHome();
  }

  function handleSidebarDriveWork() {
    closeSidebar();
    clearConversation();
    driveToWork();
  }

  function handleSidebarDriveToFavourite(fav: FavouritePlace) {
    hasInteractedRef.current = true;
    closeSidebar();
    startRouteToPlace({
      id: fav.id,
      name: fav.name,
      address: fav.address,
      latitude: fav.latitude,
      longitude: fav.longitude,
    });
  }

  function enterSetHomeMode() {
    setSidebarMode("set-home");
    handleSidebarQueryChange("");
    setTimeout(() => sidebarInputRef.current?.focus(), 50);
  }

  function exitSetHomeMode() {
    setSidebarMode("search");
    handleSidebarQueryChange("");
  }

  function enterSetWorkMode() {
    setSidebarMode("set-work");
    handleSidebarQueryChange("");
    setTimeout(() => sidebarInputRef.current?.focus(), 50);
  }

  function exitSetWorkMode() {
    setSidebarMode("search");
    handleSidebarQueryChange("");
  }

  function enterSetFavouriteMode() {
    setSidebarMode("set-favourite");
    handleSidebarQueryChange("");
    setTimeout(() => sidebarInputRef.current?.focus(), 50);
  }

  function exitSetFavouriteMode() {
    setSidebarMode("search");
    handleSidebarQueryChange("");
  }

  function enterEditFavouriteMode(fav: FavouritePlace) {
    setEditingFavourite(fav);
    setSidebarMode("edit-favourite");
    handleSidebarQueryChange("");
    setTimeout(() => sidebarInputRef.current?.focus(), 50);
  }

  function exitEditFavouriteMode() {
    setEditingFavourite(null);
    setSidebarMode("set-favourite");
    handleSidebarQueryChange("");
  }

  // Called when a place is chosen in set-favourite mode — move to the naming step
  function enterNameFavouriteMode(place: PlaceResult) {
    setPendingFavouritePlace(place);
    setFavouriteName("");
    setSidebarMode("name-favourite");
    setTimeout(() => favNameInputRef.current?.focus(), 50);
  }

  // Back from naming step — return to edit-favourite if editing, otherwise set-favourite
  function exitNameFavouriteMode() {
    setSidebarMode(editingFavourite ? "edit-favourite" : "set-favourite");
    setPendingFavouritePlace(null);
    setFavouriteName("");
    handleSidebarQueryChange("");
    setTimeout(() => sidebarInputRef.current?.focus(), 50);
  }

  async function handleSaveHome(place: PlaceResult) {
    setIsSavingHome(true);
    setSidebarSearchError(null);
    try {
      await saveHomeLocation({
        name: place.name,
        address: place.address,
        latitude: place.latitude,
        longitude: place.longitude,
      });
      setHomeLocation({
        name: place.name,
        address: place.address,
        latitude: place.latitude,
        longitude: place.longitude,
      });
      exitSetHomeMode();
    } catch (err) {
      setSidebarSearchError(
        err instanceof Error ? err.message : "Failed to save home address.",
      );
    } finally {
      setIsSavingHome(false);
    }
  }

  async function handleSaveWork(place: PlaceResult) {
    setIsSavingWork(true);
    setSidebarSearchError(null);
    try {
      await saveWorkLocation({
        name: place.name,
        address: place.address,
        latitude: place.latitude,
        longitude: place.longitude,
      });
      setWorkLocation({
        name: place.name,
        address: place.address,
        latitude: place.latitude,
        longitude: place.longitude,
      });
      exitSetWorkMode();
    } catch (err) {
      setSidebarSearchError(
        err instanceof Error ? err.message : "Failed to save work address.",
      );
    } finally {
      setIsSavingWork(false);
    }
  }

  async function handleSaveFavourite() {
    if (!pendingFavouritePlace || !favouriteName.trim()) return;
    setIsSavingFavourite(true);
    setSidebarSearchError(null);
    try {
      const payload = {
        name: favouriteName.trim(),
        address: pendingFavouritePlace.address,
        latitude: pendingFavouritePlace.latitude,
        longitude: pendingFavouritePlace.longitude,
      };
      LayoutAnimation.configureNext({
        duration: 320,
        create: { type: "spring", property: "scaleXY", springDamping: 0.75 },
        update: { type: "spring", springDamping: 0.75 },
      });
      if (editingFavourite) {
        const updated = await updateFavourite(editingFavourite.id, payload);
        setFavourites(favourites.map((f) => (f.id === updated.id ? updated : f)));
        setEditingFavourite(null);
      } else {
        const saved = await saveFavourite(payload);
        setFavourites([...favourites, saved]);
      }
      setPendingFavouritePlace(null);
      setFavouriteName("");
      setSidebarMode("search");
      handleSidebarQueryChange("");
    } catch (err) {
      setSidebarSearchError(
        err instanceof Error ? err.message : "Failed to save favourite.",
      );
    } finally {
      setIsSavingFavourite(false);
    }
  }

  function handleRemoveFavourite(fav: FavouritePlace) {
    Alert.alert(
      "Remove place",
      `Are you sure you want to remove "${fav.name}"?`,
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteFavourite(fav.id);
              LayoutAnimation.configureNext({
                duration: 320,
                create: { type: "spring", property: "scaleXY", springDamping: 0.75 },
                update: { type: "spring", springDamping: 0.75 },
              });
              setFavourites(favourites.filter((f) => f.id !== fav.id));
            } catch {
              // favourite stays in state if delete fails
            }
          },
        },
      ],
    );
  }

  function handleRemoveHome() {
    Alert.alert(
      "Remove home address",
      "Are you sure you want to remove your home address?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            try {
              await clearHomeLocation();
              LayoutAnimation.configureNext({
                duration: 320,
                create: { type: "spring", property: "scaleXY", springDamping: 0.75 },
                update: { type: "spring", springDamping: 0.75 },
              });
              setHomeLocation(null);
            } catch {
              // location stays in state if clear fails
            }
          },
        },
      ],
    );
  }

  function handleRemoveWork() {
    Alert.alert(
      "Remove work address",
      "Are you sure you want to remove your work address?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            try {
              await clearWorkLocation();
              LayoutAnimation.configureNext({
                duration: 320,
                create: { type: "spring", property: "scaleXY", springDamping: 0.75 },
                update: { type: "spring", springDamping: 0.75 },
              });
              setWorkLocation(null);
            } catch {
              // location stays in state if clear fails
            }
          },
        },
      ],
    );
  }

  function handleSidebarQueryChange(text: string) {
    setSidebarQuery(text);
    setSidebarSuggestions([]);
    setSidebarSearchError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (text.trim().length < 3) {
      lastSidebarQueryRef.current = "";
      setIsSidebarSearching(false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      performSidebarSearch(text.trim());
    }, 600);
  }

  async function performSidebarSearch(query: string) {
    if (query === lastSidebarQueryRef.current) return;
    lastSidebarQueryRef.current = query;
    const nonce = ++searchNonceRef.current;
    setIsSidebarSearching(true);
    try {
      const results = await searchPlaces(query, userLocationRef.current ?? undefined);
      if (nonce !== searchNonceRef.current) return;
      setSidebarSuggestions(results);
    } catch (err) {
      if (nonce !== searchNonceRef.current) return;
      setSidebarSearchError(
        err instanceof Error ? err.message : "Search failed.",
      );
    } finally {
      if (nonce === searchNonceRef.current) setIsSidebarSearching(false);
    }
  }

  function handleSuggestionSelect(place: PlaceResult) {
    if (sidebarMode === "set-home") {
      handleSaveHome(place);
    } else if (sidebarMode === "set-work") {
      handleSaveWork(place);
    } else if (sidebarMode === "set-favourite") {
      enterNameFavouriteMode(place);
    } else if (sidebarMode === "edit-favourite") {
      setPendingFavouritePlace(place);
      setFavouriteName(editingFavourite?.name ?? "");
      setSidebarMode("name-favourite");
      setTimeout(() => favNameInputRef.current?.focus(), 50);
    } else {
      hasInteractedRef.current = true;
      closeSidebar();
      startRouteToPlace(place);
    }
  }

  return {
    sidebarOpen,
    sidebarMode,
    sidebarQuery,
    sidebarSuggestions,
    isSidebarSearching,
    sidebarSearchError,
    isSavingHome,
    isSavingWork,
    isSavingFavourite,
    pendingFavouritePlace,
    favouriteName,
    setFavouriteName,
    favNameInputRef,
    sidebarAnim,
    sidebarInputRef,
    sidebarTranslateX,
    headerOpacity,
    openSidebar,
    closeSidebar,
    enterSetHomeMode,
    exitSetHomeMode,
    enterSetWorkMode,
    exitSetWorkMode,
    enterSetFavouriteMode,
    exitSetFavouriteMode,
    exitNameFavouriteMode,
    handleSidebarQueryChange,
    handleSuggestionSelect,
    handleSaveFavourite,
    handleSidebarDriveHome,
    handleSidebarDriveWork,
    handleSidebarDriveToFavourite,
    handleRemoveFavourite,
    handleRemoveHome,
    handleRemoveWork,
    editingFavourite,
    enterEditFavouriteMode,
    exitEditFavouriteMode,
  };
}
