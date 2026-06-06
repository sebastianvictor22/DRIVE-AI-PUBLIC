import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import type { MutableRefObject, RefObject } from "react";
import MapView from "react-native-maps";
import { parseIntent, ParsedIntent } from "@/lib/api/intent";
import { searchPlaces, PlaceResult } from "@/lib/api/places";
import { getDirections, RouteResult } from "@/lib/api/directions";
import { upsertRecentDestination } from "@/lib/api/recent";
import type { HomeLocation } from "@/lib/api/profile";

interface Options {
  snapSheetTo: (progress: 0 | 0.5 | 1, focusInput?: boolean) => void;
  userLocationRef: MutableRefObject<{ latitude: number; longitude: number } | null>;
  hasInteractedRef: MutableRefObject<boolean>;
  mapRef: RefObject<MapView | null>;
  homeLocation: HomeLocation | null;
  workLocation: HomeLocation | null;
  // When true at fetch time, skip the zoom-to-whole-route camera fit (one-shot, auto-reset).
  skipFitRef?: MutableRefObject<boolean>;
}

export function useConversation({
  snapSheetTo,
  userLocationRef,
  hasInteractedRef,
  mapRef,
  homeLocation,
  workLocation,
  skipFitRef,
}: Options) {
  const [transcript, setTranscript] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [isAnalyzingPrompt, setIsAnalyzingPrompt] = useState(false);
  const [parsedIntent, setParsedIntent] = useState<ParsedIntent | null>(null);
  const [intentError, setIntentError] = useState<string | null>(null);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [placeResults, setPlaceResults] = useState<PlaceResult[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceResult | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isGettingDirections, setIsGettingDirections] = useState(false);

  const errorClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (errorClearRef.current) clearTimeout(errorClearRef.current);
    };
  }, []);

  async function getRouteToPlace(place: PlaceResult) {
    // Consume the one-shot fit-skip flag up front so it can't leak to a later drive
    const skipFit = skipFitRef?.current ?? false;
    if (skipFitRef) skipFitRef.current = false;
    const origin = userLocationRef.current;
    if (!origin) {
      setRouteError("Enable location access to get directions.");
      return;
    }
    setRouteError(null);
    setRoute(null);
    setIsGettingDirections(true);
    try {
      const result = await getDirections(origin, {
        latitude: place.latitude,
        longitude: place.longitude,
      });
      setRoute(result);
      // Demo Simulate locks onto the dot immediately, so skip the route-overview fit
      if (!skipFit) {
        mapRef.current?.fitToCoordinates(result.polyline, {
          edgePadding: { top: 120, right: 40, bottom: 320, left: 40 },
          animated: true,
        });
      }
      upsertRecentDestination(place).catch(() => {});
    } catch (err) {
      setRouteError(
        err instanceof Error ? err.message : "Could not get directions.",
      );
    } finally {
      setIsGettingDirections(false);
    }
  }

  function handleDriveThere() {
    if (selectedPlace) getRouteToPlace(selectedPlace);
  }

  function clearConversation() {
    setTranscript("");
    setParsedIntent(null);
    setPlaceResults([]);
    setSelectedPlace(null);
    setIntentError(null);
    setPlacesError(null);
    setRoute(null);
    setRouteError(null);
    hasInteractedRef.current = false;
  }

  // Collapses the sheet and marks the place as selected — for place row taps in the sheet.
  function selectPlace(place: PlaceResult) {
    setSelectedPlace(place);
    snapSheetTo(0);
  }

  // Clears the floating place card without wiping the full conversation — for the card X button.
  function dismissPlace() {
    setSelectedPlace(null);
    setRoute(null);
    setRouteError(null);
    hasInteractedRef.current = false;
  }

  // Clears stale conversation state and starts a direct route — for sidebar suggestion select.
  // Does NOT touch hasInteractedRef; the caller (handleSuggestionSelect) sets it.
  function startRouteToPlace(place: PlaceResult) {
    setTranscript("");
    setParsedIntent(null);
    setPlaceResults([]);
    setIntentError(null);
    setPlacesError(null);
    setRoute(null);
    setRouteError(null);
    setSelectedPlace(place);
    getRouteToPlace(place);
  }

  function applyReroute(newRoute: RouteResult) {
    setRoute(newRoute);
    setRouteError(null);
  }

  function driveToHome() {
    hasInteractedRef.current = true;
    if (!homeLocation) {
      setIntentError("No home address saved. Open the sidebar to set one.");
      return;
    }
    const homeAsPlace: PlaceResult = {
      id: "home",
      name: homeLocation.name,
      address: homeLocation.address,
      latitude: homeLocation.latitude,
      longitude: homeLocation.longitude,
    };
    setSelectedPlace(homeAsPlace);
    getRouteToPlace(homeAsPlace);
  }

  function driveToWork() {
    hasInteractedRef.current = true;
    if (!workLocation) {
      setIntentError("No work address saved. Open the sidebar to set one.");
      return;
    }
    const workAsPlace: PlaceResult = {
      id: "work",
      name: workLocation.name,
      address: workLocation.address,
      latitude: workLocation.latitude,
      longitude: workLocation.longitude,
    };
    setSelectedPlace(workAsPlace);
    getRouteToPlace(workAsPlace);
  }

  async function handleConversationalInput(text: string, source: "voice" | "text") {
    if (!text.trim()) return;
    hasInteractedRef.current = true;
    snapSheetTo(0.5);
    setTranscript(text);
    setParsedIntent(null);
    setPlaceResults([]);
    setSelectedPlace(null);
    setPlacesError(null);
    setIntentError(null);
    setRoute(null);
    setRouteError(null);
    setIsAnalyzingPrompt(true);
    try {
      const intent = await parseIntent(text, source);
      setParsedIntent(intent);
      if (intent.action === "navigate_home") {
        driveToHome();
      }
      if (intent.action === "navigate_address") {
        searchPlaces(intent.query ?? text, userLocationRef.current ?? undefined)
          .then((results) => {
            if (results.length === 0) {
              setPlacesError("Couldn't find that address.");
              return;
            }
            selectPlace(results[0]);
          })
          .catch((err: unknown) => {
            setPlacesError(
              err instanceof Error ? err.message : "Address lookup failed.",
            );
          });
      }
      if (intent.action === "search_place" || intent.action === "find_category") {
        searchPlaces(
          intent.query ?? text,
          userLocationRef.current ?? undefined,
          intent.places_type ?? undefined,
          intent.proximity ?? undefined,
        )
          .then((results) => {
            setPlaceResults(results);
            if (results.length > 0) {
              snapSheetTo(0.5);
              const coords = results.map((p) => ({
                latitude: p.latitude,
                longitude: p.longitude,
              }));
              if (userLocationRef.current) coords.unshift(userLocationRef.current);
              mapRef.current?.fitToCoordinates(coords, {
                edgePadding: { top: 80, right: 40, bottom: 320, left: 40 },
                animated: true,
              });
            }
          })
          .catch((err: unknown) => {
            setPlacesError(
              err instanceof Error ? err.message : "Place search failed.",
            );
          });
      }
    } catch (err) {
      setIntentError(err instanceof Error ? err.message : "Intent parsing failed.");
      if (errorClearRef.current) clearTimeout(errorClearRef.current);
      errorClearRef.current = setTimeout(() => {
        setTranscript("");
        setIntentError(null);
      }, 4000);
    } finally {
      setIsAnalyzingPrompt(false);
    }
  }

  function handleChatSubmit() {
    const text = chatInput.trim();
    if (!text) return;
    handleConversationalInput(text, "text");
    setChatInput("");
    Keyboard.dismiss();
  }

  return {
    transcript,
    chatInput,
    setChatInput,
    isAnalyzingPrompt,
    parsedIntent,
    intentError,
    placesError,
    placeResults,
    selectedPlace,
    route,
    routeError,
    isGettingDirections,
    handleConversationalInput,
    handleChatSubmit,
    handleDriveThere,
    clearConversation,
    driveToHome,
    driveToWork,
    getRouteToPlace,
    selectPlace,
    dismissPlace,
    startRouteToPlace,
    applyReroute,
  };
}
