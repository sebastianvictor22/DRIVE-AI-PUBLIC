import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Keyboard, View } from "react-native";
import MapView from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/lib/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { useVoiceRecorder } from "@/lib/voice";
import { getHomeLocation, getWorkLocation, getProfileName, HomeLocation } from "@/lib/api/profile";
import { getFavourites, FavouritePlace } from "@/lib/api/favourites";
import { getRecentDestinations, clearRecentDestinations, RecentDestination } from "@/lib/api/recent";
import { saveTripHistory, resolveOriginName } from "@/lib/api/tripHistory";
import { useLocationTracking } from "./hooks/useLocationTracking";
import { useSheetController } from "./hooks/useSheetController";
import { useMapMode } from "./hooks/useMapMode";
import { useNavMode } from "./hooks/useNavMode";
import { useNavTracking } from "./hooks/useNavTracking";
import { useConversation } from "./hooks/useConversation";
import { useSidebar } from "./hooks/useSidebar";
import { useBreathingHalos } from "./hooks/useBreathingHalos";
import { useRotatingSuggestion } from "./hooks/useRotatingSuggestion";
import { useMicPulse } from "./hooks/useMicPulse";
import { useClock } from "./hooks/useClock";
import { MapLayer } from "./components/MapLayer";
import { Overlay } from "./components/Overlay";
import { HeroText } from "./components/HeroText";
import { HeaderBar } from "./components/HeaderBar";
import { PlaceCard } from "./components/PlaceCard";
import { LocationWarning } from "./components/LocationWarning";
import { Badges } from "./components/Badges";
import { BottomSheet } from "./components/BottomSheet";
import { Sidebar } from "./components/Sidebar";
import { HamburgerMenu } from "./components/HamburgerMenu";
import { NavInstruction } from "./components/NavInstruction";
import { ArrivalBanner } from "./components/ArrivalBanner";
import { RerouteBanner } from "./components/RerouteBanner";
import { useRerouting } from "./hooks/useRerouting";
import { useDemoGps } from "./hooks/useDemoGps";
import { DemoControls } from "./components/DemoControls";
import { COLLAPSED_SHEET_VISIBLE, COLLAPSED_SHEET_VISIBLE_NAV } from "./constants";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "./styles";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

const NAV_AHEAD_OFFSET = 0.001; // ~111 m ahead
const DEMO_MODE_KEY = "@driveai/demo_mode";

export default function Home() {
  const { theme, isDark } = useThemeContext();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();

  const [homeLocation, setHomeLocation] = useState<HomeLocation | null>(null);
  const [workLocation, setWorkLocation] = useState<HomeLocation | null>(null);
  const [favourites, setFavourites] = useState<FavouritePlace[]>([]);
  const [recent, setRecent] = useState<RecentDestination[]>([]);
  const [userName, setUserName] = useState("there");
  const [userFullName, setUserFullName] = useState("");
  const [hamburgerMenuOpen, setHamburgerMenuOpen] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [pendingSimulation, setPendingSimulation] = useState(false);
  const { session } = useAuth();
  const overlayAnim = useRef(new Animated.Value(1)).current;
  const planModeHeaderAnim = useRef(new Animated.Value(1)).current;

  // Bridging refs — shared between useSheetController and useMapMode
  const mapModeRef = useRef(false);
  const exitMapModeRef = useRef<() => void>(() => {});
  const handleSheetHandlePressRef = useRef<() => void>(() => {});
  const hasInteractedRef = useRef(false);
  const inactivityRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const conversationInputRef = useRef<(text: string, source: "voice" | "text") => void>(() => {});

  // Stable callback refs — updated each render so useCallback wrappers stay stable forever
  const recordAndExitNavModeRef = useRef<() => void>(() => {});
  const handleClearConversationRef = useRef<() => void>(() => {});
  const handleOverlayPressRef = useRef<() => void>(() => {});
  const handleRecenterRef = useRef<() => void>(() => {});
  const handleUserGestureRef = useRef<() => void>(() => {});

  const mapRef = useRef<MapView>(null);
  const navStartedAtRef = useRef<Date | null>(null);
  // When set, the next route fetch skips the zoom-to-whole-route camera fit.
  // Used for the demo Simulate path, where we want to lock onto the dot immediately
  // instead of fighting the overview animation.
  const skipFitRef = useRef(false);
  // Guards against our own animateCamera calls triggering freeLook
  const isProgrammaticMoveRef = useRef(false);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { state, errorMessage, handleMicPress } = useVoiceRecorder((text) => {
    conversationInputRef.current(text, "voice");
  });
  const { breatheAnim, breatheSoftAnim } = useBreathingHalos();
  const { suggestionIdx, suggestionOpacity } = useRotatingSuggestion();
  const { pulseAnim } = useMicPulse(state);
  const { currentTime } = useClock();
  const { userLocationRef, userPosition, currentSpeed, gpsHeading, currentTemp, locationWarning, setLocationWarning } = useLocationTracking(mapRef);
  const {
    snapSheetTo, openConversationInput, sheetProgress, sheetProgressValue,
    sheetTranslateY, panResponder, inputRef, keyboardVisibleRef,
    inputHeight, inputOpacity, micSectionHeight, micSectionOpacity,
    idleContentHeight, idleContentOpacity, conversationContentHeight,
    conversationContentOpacity,
  } = useSheetController({ exitMapModeRef, handleSheetHandlePressRef, mapModeRef, hasInteractedRef, inactivityRef, insetsBottom: insets.bottom });
  const { mapMode, enterMapMode, exitMapMode, resetInactivityTimer } = useMapMode({ snapSheetTo, mapModeRef, hasInteractedRef, inactivityRef, overlayAnim });
  const { navMode, enterNavMode, exitNavMode, cameraState, enterFreeLook, returnToFollow } = useNavMode({ snapSheetTo, hasInteractedRef });

  const collapsedVisible = navMode ? COLLAPSED_SHEET_VISIBLE_NAV : COLLAPSED_SHEET_VISIBLE;
  const badgesBottom = useMemo(() => sheetProgress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [
      insets.bottom + collapsedVisible + (navMode ? 8 : 18),
      insets.bottom + 230,
      insets.bottom + 290,
    ],
  }), [navMode, insets.bottom]);
  const {
    transcript, chatInput, setChatInput, isAnalyzingPrompt, parsedIntent,
    intentError, placesError, placeResults, selectedPlace, route, routeError,
    isGettingDirections, handleConversationalInput, handleChatSubmit,
    handleDriveThere, clearConversation, driveToHome, driveToWork,
    selectPlace, dismissPlace, startRouteToPlace, applyReroute,
  } = useConversation({ snapSheetTo, userLocationRef, hasInteractedRef, mapRef, homeLocation, workLocation, skipFitRef });

  const {
    simPosition, isSimulating, isPlaying, simSpeed,
    startSimulation, demoControls,
  } = useDemoGps(route, isDemoMode, navMode);

  // When simulation is active, override the position fed to nav tracking and camera.
  // Memoised so hooks with object deps (useNavTracking, useRerouting) don't see a new
  // reference on every render — that would cause their effects to fire in a tight loop.
  // userLocationRef stays on real GPS (trip origin resolution, search bias).
  const activePosition = useMemo(() => {
    if (!simPosition) return userPosition;
    return { latitude: simPosition.latitude, longitude: simPosition.longitude, accuracy: null as null };
  }, [simPosition, userPosition]);
  const activeHeading = simPosition ? simPosition.heading : gpsHeading;

  // Refs so camera effect reads the latest values without stale-closure risk
  const activePositionRef = useRef(activePosition);
  activePositionRef.current = activePosition;
  const activeHeadingRef = useRef(activeHeading);
  activeHeadingRef.current = activeHeading;

  const {
    upcomingStep, afterNextStep, showAfterNext,
    distanceToStep, arrived, remainingPolyline,
    etaTime, remainingTimeText, remainingDistanceText,
  } = useNavTracking({ route, userPosition: activePosition, navMode });

  const { rerouteState, cancelReroute } = useRerouting({
    route,
    userPosition: activePosition,
    navMode,
    selectedPlace,
    userLocationRef,
    onReroute: applyReroute,
    simPosition,
  });

  const {
    sidebarOpen, sidebarMode, sidebarQuery, sidebarSuggestions, isSidebarSearching,
    sidebarSearchError, isSavingHome, isSavingWork, isSavingFavourite,
    pendingFavouritePlace, favouriteName, setFavouriteName, favNameInputRef,
    sidebarInputRef, sidebarTranslateX, headerOpacity, openSidebar, closeSidebar,
    enterSetHomeMode, exitSetHomeMode, enterSetWorkMode, exitSetWorkMode,
    enterSetFavouriteMode, exitSetFavouriteMode, exitNameFavouriteMode,
    handleSidebarQueryChange, handleSuggestionSelect, handleSaveFavourite,
    handleSidebarDriveHome, handleSidebarDriveWork, handleSidebarDriveToFavourite,
    handleRemoveFavourite, handleRemoveHome, handleRemoveWork,
    editingFavourite, enterEditFavouriteMode, exitEditFavouriteMode,
  } = useSidebar({
    resetInactivityTimer, clearConversation, driveToHome, driveToWork,
    startRouteToPlace, hasInteractedRef, userLocationRef,
    homeLocation, setHomeLocation, workLocation, setWorkLocation,
    favourites, setFavourites,
  });

  // In-render ref wiring — PanResponder and voice recorder are created once,
  // these refs let them always call the latest closure without recreating.
  exitMapModeRef.current = exitMapMode;
  handleSheetHandlePressRef.current = handleSheetHandlePress;
  conversationInputRef.current = handleConversationalInput;
  recordAndExitNavModeRef.current = recordAndExitNavMode;
  handleClearConversationRef.current = handleClearConversation;
  handleOverlayPressRef.current = handleOverlayPress;
  handleRecenterRef.current = handleRecenter;
  handleUserGestureRef.current = handleUserGesture;

  // Stable wrappers — [] deps because they only ever call into the latest ref
  const recordAndExitNavModeStable = useCallback(() => recordAndExitNavModeRef.current(), []);
  const handleClearConversationStable = useCallback(() => handleClearConversationRef.current(), []);
  const handleOverlayPressStable = useCallback(() => handleOverlayPressRef.current(), []);
  const handleRecenterStable = useCallback(() => handleRecenterRef.current(), []);
  const handleUserGestureStable = useCallback(() => handleUserGestureRef.current(), []);
  const openHamburgerMenu = useCallback(() => setHamburgerMenuOpen(true), []);
  const closeHamburgerMenu = useCallback(() => setHamburgerMenuOpen(false), []);

  // Persist the demo-mode toggle so it survives app reloads
  const handleSetDemoMode = useCallback((v: boolean) => {
    setIsDemoMode(v);
    AsyncStorage.setItem(DEMO_MODE_KEY, v ? "true" : "false").catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (inactivityRef.current) clearTimeout(inactivityRef.current);
    };
  }, []);

  // Restore the persisted demo-mode preference on mount
  useEffect(() => {
    AsyncStorage.getItem(DEMO_MODE_KEY)
      .then((v) => { if (v === "true") setIsDemoMode(true); })
      .catch(() => {});
  }, []);

  // Hard-lock the nav camera onto the simulated dot the instant a simulation begins.
  // The follow-loop also fires on the first simPosition, but doing it explicitly here
  // guarantees the lock even if the route-arrival camera is still settling.
  const wasSimulatingRef = useRef(false);
  useEffect(() => {
    if (!isSimulating) { wasSimulatingRef.current = false; return; }
    if (wasSimulatingRef.current) return;
    wasSimulatingRef.current = true;
    returnToFollow();
    const pos = activePositionRef.current;
    if (!pos) return;
    const heading = activeHeadingRef.current;
    const headingRad = (heading * Math.PI) / 180;
    const cosLat = Math.cos((pos.latitude * Math.PI) / 180);
    isProgrammaticMoveRef.current = true;
    if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
    mapRef.current?.animateCamera(
      {
        center: {
          latitude: pos.latitude + NAV_AHEAD_OFFSET * Math.cos(headingRad),
          longitude: pos.longitude + (NAV_AHEAD_OFFSET * Math.sin(headingRad)) / cosLat,
        },
        pitch: 60,
        heading,
        altitude: 300,
      },
      { duration: 500 },
    );
    programmaticTimerRef.current = setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, 800);
  }, [isSimulating]);

  // Auto-enter nav mode whenever a route becomes available.
  // Capture departure time only on initial entry (not on reroute while already in nav).
  useEffect(() => {
    if (route) {
      if (!navMode) navStartedAtRef.current = new Date();
      enterNavMode();
    }
  }, [route]);

  // Once nav mode is live and a simulation was requested, start it
  useEffect(() => {
    if (navMode && pendingSimulation && route) {
      startSimulation(route);
      setPendingSimulation(false);
    }
  }, [navMode, pendingSimulation, route]);

  // Refresh recent whenever the sidebar opens so it reflects the latest drive
  useEffect(() => {
    if (sidebarOpen) {
      getRecentDestinations().then(setRecent).catch(() => {});
    }
  }, [sidebarOpen]);

  // Snap to 0.5 the moment the user starts typing, regardless of current sheet position
  useEffect(() => {
    if (chatInput.length === 1) snapSheetTo(0.5);
  }, [chatInput]);

  // Fade overlay out in nav mode, map mode, or when results/place are active
  useEffect(() => {
    if (mapMode) return;
    const shouldFade = navMode || placeResults.length > 0 || selectedPlace !== null;
    Animated.timing(overlayAnim, {
      toValue: shouldFade ? 0 : 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [placeResults.length, selectedPlace, mapMode, navMode]);

  // Hide header during any active navigation context
  useEffect(() => {
    const inPlanMode =
      isGettingDirections ||
      selectedPlace !== null ||
      (!route && placeResults.length > 0);
    Animated.timing(planModeHeaderAnim, {
      toValue: inPlanMode ? 0 : 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [placeResults.length, route, isGettingDirections, selectedPlace]);

  // Camera follow-loop: fires on real or simulated position change.
  // Reads from refs so the closure never goes stale without recreating.
  useEffect(() => {
    if (!navMode || cameraState !== "following") return;
    const pos = activePositionRef.current;
    if (!pos) return;
    const heading = activeHeadingRef.current;
    const headingRad = (heading * Math.PI) / 180;
    const cosLat = Math.cos((pos.latitude * Math.PI) / 180);
    const center = {
      latitude: pos.latitude + NAV_AHEAD_OFFSET * Math.cos(headingRad),
      longitude: pos.longitude + (NAV_AHEAD_OFFSET * Math.sin(headingRad)) / cosLat,
    };
    isProgrammaticMoveRef.current = true;
    if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
    mapRef.current?.animateCamera(
      { center, pitch: 60, heading, altitude: 300 },
      { duration: 500 },
    );
    programmaticTimerRef.current = setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, 800);
  }, [userPosition, simPosition, navMode, cameraState]);

  // Reset map to normal top-down view when nav mode is cancelled
  const prevNavModeRef = useRef(false);
  useEffect(() => {
    const wasNavMode = prevNavModeRef.current;
    prevNavModeRef.current = navMode;
    if (wasNavMode && !navMode) {
      const loc = userLocationRef.current;
      if (loc) {
        mapRef.current?.animateCamera(
          { center: loc, pitch: 0, heading: 0, altitude: 1500 },
          { duration: 700 },
        );
      }
    }
  }, [navMode]);

  // Keep the screen awake while navigating so iOS doesn't auto-lock and suspend
  // the foreground location watcher mid-drive.
  useEffect(() => {
    if (!navMode) return;
    activateKeepAwakeAsync().catch(() => {});
    return () => {
      deactivateKeepAwake().catch(() => {});
    };
  }, [navMode]);

  // When nav mode starts, fitToCoordinates (fired by useConversation when the route
  // arrived) may still be animating. Mark the move as programmatic immediately so
  // its onRegionChange events don't flip cameraState to freeLook before the
  // follow-loop takes over.
  useEffect(() => {
    if (!navMode) return;
    isProgrammaticMoveRef.current = true;
    if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
    programmaticTimerRef.current = setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, 1500);
  }, [navMode]);

  useEffect(() => {
    getHomeLocation()
      .then((loc) => setHomeLocation(loc))
      .catch(() => {});
    getWorkLocation()
      .then((loc) => setWorkLocation(loc))
      .catch(() => {});
    getFavourites()
      .then((favs) => setFavourites(favs))
      .catch(() => {});
    getRecentDestinations()
      .then((r) => setRecent(r))
      .catch(() => {});
    getProfileName()
      .then((name) => {
        if (name) {
          setUserName(name.split(" ")[0]);
          setUserFullName(name);
        }
      })
      .catch(() => {});
  }, []);

  // Warm up Edge Functions on mount so first real calls are instant.
  useEffect(() => {
    supabase.functions.invoke("search-places", { body: {} }).catch(() => {});
    supabase.functions.invoke("get-directions", { body: {} }).catch(() => {});
  }, []);

  // Records the completed trip to trip_history then exits nav mode.
  // Fire-and-forget: recording is async but exitNavMode() runs immediately.
  function recordAndExitNavMode() {
    if (selectedPlace && route && navStartedAtRef.current && userLocationRef.current) {
      const originCoords = { latitude: userLocationRef.current.latitude, longitude: userLocationRef.current.longitude };
      const startedAt = navStartedAtRef.current;
      const place = selectedPlace;
      const durationSeconds = route.durationSeconds;
      const distanceMeters = route.distanceMeters;
      resolveOriginName(originCoords, homeLocation, workLocation, favourites)
        .then((originName) =>
          saveTripHistory({
            origin_name: originName,
            destination_name: place.name,
            destination_address: place.address,
            destination_lat: place.latitude,
            destination_lng: place.longitude,
            duration_seconds: durationSeconds,
            distance_meters: distanceMeters,
            started_at: startedAt.toISOString(),
          }),
        )
        .catch(() => {});
    }
    navStartedAtRef.current = null;
    exitNavMode();
  }

  function handleUserGesture() {
    if (!isProgrammaticMoveRef.current) enterFreeLook();
  }

  function handleClearConversation() {
    recordAndExitNavMode();
    clearConversation();
  }

  function handleSimulate() {
    skipFitRef.current = true; // lock onto the dot, don't zoom to the whole route
    setPendingSimulation(true);
    handleDriveThere();
  }

  function handleSidebarDriveToRecent(r: RecentDestination) {
    hasInteractedRef.current = true;
    clearConversation();
    closeSidebar();
    startRouteToPlace({
      id: r.place_id,
      name: r.name,
      address: r.address,
      latitude: r.latitude,
      longitude: r.longitude,
    });
  }

  async function handleClearRecent() {
    await clearRecentDestinations();
    setRecent([]);
  }

  function handleSheetHandlePress() {
    if (mapModeRef.current) {
      exitMapMode(false);
      return;
    }
    if (sheetProgressValue.current < 0.75) {
      snapSheetTo(1, false);
    }
  }

  function handleOverlayPress() {
    if (keyboardVisibleRef.current) {
      Keyboard.dismiss();
      return;
    }
    enterMapMode();
  }

  function handleRecenter() {
    resetInactivityTimer();
    if (!userLocationRef.current) {
      setLocationWarning("Location unavailable — check your permissions.");
      return;
    }
    const loc = userLocationRef.current;
    if (navMode) {
      // In freeLook, recenter re-activates the follow-loop which handles camera.
      if (cameraState === "freeLook") {
        returnToFollow();
        return;
      }
      const headingRad = (gpsHeading * Math.PI) / 180;
      const center = {
        latitude: loc.latitude + NAV_AHEAD_OFFSET * Math.cos(headingRad),
        longitude: loc.longitude + NAV_AHEAD_OFFSET * Math.sin(headingRad),
      };
      isProgrammaticMoveRef.current = true;
      if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
      mapRef.current?.animateCamera(
        { center, pitch: 60, heading: gpsHeading, altitude: 300 },
        { duration: 600 },
      );
      programmaticTimerRef.current = setTimeout(() => {
        isProgrammaticMoveRef.current = false;
      }, 700);
    } else {
      mapRef.current?.animateToRegion(
        { latitude: loc.latitude, longitude: loc.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        600,
      );
    }
  }

  const micBg =
    state === "recording" ? theme.accent
    : state === "error" ? theme.danger
    : isDark ? theme.input : theme.accent;

  const overlayBlocking = mapMode || navMode || placeResults.length > 0 || selectedPlace !== null;
  const headerBlocking = sidebarOpen || isGettingDirections || selectedPlace !== null || (!route && placeResults.length > 0);

  return (
    <View style={styles.container}>
      <MapLayer
        mapRef={mapRef}
        userPosition={userPosition}
        simPosition={simPosition}
        placeResults={placeResults}
        route={route}
        remainingPolyline={remainingPolyline}
        selectPlace={selectPlace}
        resetInactivityTimer={resetInactivityTimer}
        navMode={navMode}
        onUserGesture={handleUserGestureStable}
      />
      <Overlay
        overlayAnim={overlayAnim}
        overlayBlocking={overlayBlocking}
        handleOverlayPress={handleOverlayPressStable}
      />
      {!transcript && !navMode ? (
        <HeroText
          userName={userName}
          overlayAnim={overlayAnim}
          insetTop={insets.top}
        />
      ) : null}
      <HeaderBar
        insetTop={insets.top}
        headerBlocking={headerBlocking}
        headerOpacity={headerOpacity}
        planModeHeaderAnim={planModeHeaderAnim}
        openSidebar={openSidebar}
        onHamburgerPress={openHamburgerMenu}
        currentTime={currentTime}
        currentTemp={currentTemp}
        navMode={navMode}
      />
      <HamburgerMenu
        open={hamburgerMenuOpen}
        onClose={closeHamburgerMenu}
        insetTop={insets.top}
        navMode={navMode}
        enterNavMode={enterNavMode}
        exitNavMode={recordAndExitNavModeStable}
        fullName={userFullName}
        email={session?.user?.email ?? ""}
        homeLocation={homeLocation}
        workLocation={workLocation}
        favourites={favourites}
        openSidebar={openSidebar}
        startRouteToPlace={startRouteToPlace}
        isDemoMode={isDemoMode}
        setDemoMode={handleSetDemoMode}
      />
      {navMode && upcomingStep && distanceToStep !== null && !arrived ? (
        <NavInstruction
          step={upcomingStep}
          distanceMeters={distanceToStep}
          insetTop={insets.top}
          afterNextStep={afterNextStep}
          showAfterNext={showAfterNext}
        />
      ) : null}
      {arrived ? (
        <ArrivalBanner
          destinationName={selectedPlace?.name ?? ""}
          insetTop={insets.top}
          onDismiss={handleClearConversationStable}
        />
      ) : null}
      {rerouteState !== "idle" && !arrived ? (
        <RerouteBanner
          rerouteState={rerouteState}
          destinationName={selectedPlace?.name ?? ""}
          cancelReroute={cancelReroute}
          insetTop={insets.top}
        />
      ) : null}
      {selectedPlace && !navMode ? (
        <PlaceCard
          insetTop={insets.top}
          selectedPlace={selectedPlace}
          route={route}
          routeError={routeError}
          isGettingDirections={isGettingDirections}
          dismissPlace={dismissPlace}
          handleDriveThere={handleDriveThere}
          isDemoMode={isDemoMode}
          onSimulate={handleSimulate}
        />
      ) : null}
      <LocationWarning locationWarning={locationWarning} insetTop={insets.top} />
      <Badges
        currentSpeed={currentSpeed}
        badgesBottom={badgesBottom}
        handleRecenter={handleRecenterStable}
        navMode={navMode}
        onExitDrive={handleClearConversationStable}
      />
      {navMode && isDemoMode && isSimulating ? (
        <DemoControls
          badgesBottom={badgesBottom}
          isPlaying={isPlaying}
          simSpeed={simSpeed}
          controls={demoControls}
        />
      ) : null}
      <BottomSheet
        insetsBottom={insets.bottom}
        sheetTranslateY={sheetTranslateY}
        navMode={navMode}
        etaTime={etaTime}
        remainingTimeText={remainingTimeText}
        remainingDistanceText={remainingDistanceText}
        sheetProgress={sheetProgress}
        panResponder={panResponder}
        inputHeight={inputHeight}
        inputOpacity={inputOpacity}
        inputRef={inputRef}
        chatInput={chatInput}
        setChatInput={setChatInput}
        isAnalyzingPrompt={isAnalyzingPrompt}
        handleChatSubmit={handleChatSubmit}
        transcript={transcript}
        parsedIntent={parsedIntent}
        idleContentHeight={idleContentHeight}
        idleContentOpacity={idleContentOpacity}
        suggestionIdx={suggestionIdx}
        suggestionOpacity={suggestionOpacity}
        openConversationInput={openConversationInput}
        conversationContentHeight={conversationContentHeight}
        conversationContentOpacity={conversationContentOpacity}
        intentError={intentError}
        placesError={placesError}
        placeResults={placeResults}
        userLocationRef={userLocationRef}
        selectPlace={selectPlace}
        clearConversation={handleClearConversationStable}
        micSectionHeight={micSectionHeight}
        micSectionOpacity={micSectionOpacity}
        state={state}
        errorMessage={errorMessage}
        handleMicPress={handleMicPress}
        mapMode={mapMode}
        exitMapMode={exitMapMode}
        breatheAnim={breatheAnim}
        breatheSoftAnim={breatheSoftAnim}
        pulseAnim={pulseAnim}
        micBg={micBg}
      />
      <Sidebar
        insetTop={insets.top}
        sidebarOpen={sidebarOpen}
        sidebarMode={sidebarMode}
        sidebarQuery={sidebarQuery}
        sidebarSuggestions={sidebarSuggestions}
        isSidebarSearching={isSidebarSearching}
        sidebarSearchError={sidebarSearchError}
        isSavingHome={isSavingHome}
        isSavingWork={isSavingWork}
        isSavingFavourite={isSavingFavourite}
        sidebarInputRef={sidebarInputRef}
        sidebarTranslateX={sidebarTranslateX}
        homeLocation={homeLocation}
        workLocation={workLocation}
        favourites={favourites}
        recent={recent}
        navMode={navMode}
        closeSidebar={closeSidebar}
        enterSetHomeMode={enterSetHomeMode}
        exitSetHomeMode={exitSetHomeMode}
        enterSetWorkMode={enterSetWorkMode}
        exitSetWorkMode={exitSetWorkMode}
        enterSetFavouriteMode={enterSetFavouriteMode}
        exitSetFavouriteMode={exitSetFavouriteMode}
        exitNameFavouriteMode={exitNameFavouriteMode}
        pendingFavouritePlace={pendingFavouritePlace}
        favouriteName={favouriteName}
        setFavouriteName={setFavouriteName}
        favNameInputRef={favNameInputRef}
        handleSaveFavourite={handleSaveFavourite}
        handleSidebarQueryChange={handleSidebarQueryChange}
        handleSuggestionSelect={handleSuggestionSelect}
        handleSidebarDriveHome={handleSidebarDriveHome}
        handleSidebarDriveWork={handleSidebarDriveWork}
        handleSidebarDriveToFavourite={handleSidebarDriveToFavourite}
        handleSidebarDriveToRecent={handleSidebarDriveToRecent}
        handleClearRecent={handleClearRecent}
        handleRemoveFavourite={handleRemoveFavourite}
        handleRemoveHome={handleRemoveHome}
        handleRemoveWork={handleRemoveWork}
        editingFavourite={editingFavourite}
        enterEditFavouriteMode={enterEditFavouriteMode}
        exitEditFavouriteMode={exitEditFavouriteMode}
      />
    </View>
  );
}
