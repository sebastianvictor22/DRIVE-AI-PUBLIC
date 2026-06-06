import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { getDirections, RouteResult } from "@/lib/api/directions";
import type { PlaceResult } from "@/lib/api/places";

const OFF_ROUTE_METERS = 40;
const OFF_ROUTE_TICKS = 3;
// Heading-away only activates when the user is already this far from the polyline.
// Keeps it silent while on the route (GPS noise, sim interpolation) and fires only
// when genuinely off it — which is exactly when heading-away is meaningful.
const HEADING_AWAY_PREQUALIFY_M = 15;
// Time-based window instead of a tick count — tick-rate agnostic.
// At 2s GPS: ~3 ticks. At 300ms sim: ~20 ticks. Same real-world duration either way.
const HEADING_AWAY_WINDOW_MS = 6_000;
const HEADING_AWAY_DELAY_MS = 3000;
const REROUTE_COOLDOWN_MS = 30_000;

const OFF_ROUTE_WINDOW_BACK = 10;
const OFF_ROUTE_WINDOW_FWD = 50;

export type RerouteState = "idle" | "heading-away" | "rerouting";

interface Options {
  route: RouteResult | null;
  userPosition: { latitude: number; longitude: number; accuracy: number | null } | null;
  navMode: boolean;
  selectedPlace: PlaceResult | null;
  userLocationRef: MutableRefObject<{ latitude: number; longitude: number } | null>;
  onReroute: (newRoute: RouteResult) => void;
  simPosition?: { latitude: number; longitude: number } | null;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Perpendicular distance from a point to the segment [A,B] (not to its endpoints).
// Flat-earth projection relative to A — accurate for the short segments in a route
// polyline. This is the correct off-route metric: a position interpolated anywhere
// along a segment reads ~0m regardless of how far apart the two nodes are. Measuring
// to the nearest node instead falsely flags mid-segment positions on long straight
// segments as off-route (the demo-mode rerouting bug).
function pointToSegmentMeters(
  plat: number, plng: number,
  alat: number, alng: number,
  blat: number, blng: number,
): number {
  const cosLat = Math.cos((alat * Math.PI) / 180);
  const bx = (blng - alng) * cosLat * 111_320;
  const by = (blat - alat) * 111_320;
  const px = (plng - alng) * cosLat * 111_320;
  const py = (plat - alat) * 111_320;
  const lenSq = bx * bx + by * by;
  if (lenSq === 0) return Math.sqrt(px * px + py * py);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  return Math.sqrt((px - t * bx) ** 2 + (py - t * by) ** 2);
}

export function useRerouting({
  route,
  userPosition,
  navMode,
  selectedPlace,
  userLocationRef,
  onReroute,
  simPosition,
}: Options) {
  const [rerouteState, setRerouteState] = useState<RerouteState>("idle");

  const offRouteTicksRef = useRef(0);
  // Timestamp of when consecutive heading-away movement first started; null when on-route.
  const headingAwayStartRef = useRef<number | null>(null);
  const lastDestDistRef = useRef<number | null>(null);
  const lastNearIdxRef = useRef(0);
  const isReroutingRef = useRef(false);
  const isOnCooldownRef = useRef(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headingAwayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rerouteStateRef = useRef<RerouteState>("idle");

  // Kept current each render so async callbacks never read stale values
  const simPositionRef = useRef(simPosition ?? null);
  simPositionRef.current = simPosition ?? null;
  const routeRef = useRef(route);
  routeRef.current = route;
  const selectedPlaceRef = useRef(selectedPlace);
  selectedPlaceRef.current = selectedPlace;
  const onRerouteRef = useRef(onReroute);
  onRerouteRef.current = onReroute;
  const navModeRef = useRef(navMode);
  navModeRef.current = navMode;

  function setState(s: RerouteState) {
    rerouteStateRef.current = s;
    setRerouteState(s);
  }

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      if (headingAwayTimerRef.current) clearTimeout(headingAwayTimerRef.current);
    };
  }, []);

  // Reset state when a new route lands (after reroute or fresh navigation start)
  useEffect(() => {
    offRouteTicksRef.current = 0;
    headingAwayStartRef.current = null;
    lastDestDistRef.current = null;
    lastNearIdxRef.current = 0;
    if (headingAwayTimerRef.current) {
      clearTimeout(headingAwayTimerRef.current);
      headingAwayTimerRef.current = null;
    }
  }, [route]);

  // Clean up if user exits nav mode while a reroute is pending or in flight
  useEffect(() => {
    if (navMode) return;
    if (headingAwayTimerRef.current) {
      clearTimeout(headingAwayTimerRef.current);
      headingAwayTimerRef.current = null;
    }
    offRouteTicksRef.current = 0;
    headingAwayStartRef.current = null;
    lastDestDistRef.current = null;
    if (rerouteStateRef.current !== "idle") setState("idle");
  }, [navMode]);

  async function doReroute() {
    // Prefer simulated position as origin so demo reroutes start from the sim location
    const origin = simPositionRef.current ?? userLocationRef.current;
    const dest = selectedPlaceRef.current;
    if (!origin || !dest) {
      setState("idle");
      isReroutingRef.current = false;
      return;
    }
    try {
      const result = await getDirections(origin, {
        latitude: dest.latitude,
        longitude: dest.longitude,
      });
      if (navModeRef.current) {
        onRerouteRef.current(result);
      }
    } catch {
      // Silent fail — banner disappears, user continues on old polyline
    } finally {
      setState("idle");
      isReroutingRef.current = false;
      offRouteTicksRef.current = 0;
      headingAwayStartRef.current = null;
      lastDestDistRef.current = null;
      // Skip the cooldown during demo simulation so the off-route button can be
      // spammed back-to-back. Real GPS keeps the cooldown to avoid reroute storms.
      if (!simPositionRef.current) {
        isOnCooldownRef.current = true;
        if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = setTimeout(() => {
          isOnCooldownRef.current = false;
        }, REROUTE_COOLDOWN_MS);
      }
    }
  }

  function triggerOffRouteReroute() {
    offRouteTicksRef.current = 0;
    headingAwayStartRef.current = null;
    if (headingAwayTimerRef.current) {
      clearTimeout(headingAwayTimerRef.current);
      headingAwayTimerRef.current = null;
    }
    isReroutingRef.current = true;
    setState("rerouting");
    doReroute();
  }

  function triggerHeadingAway() {
    headingAwayStartRef.current = null;
    setState("heading-away");
    headingAwayTimerRef.current = setTimeout(() => {
      if (!isReroutingRef.current) {
        isReroutingRef.current = true;
        setState("rerouting");
        doReroute();
      }
    }, HEADING_AWAY_DELAY_MS);
  }

  function cancelReroute() {
    if (headingAwayTimerRef.current) {
      clearTimeout(headingAwayTimerRef.current);
      headingAwayTimerRef.current = null;
    }
    headingAwayStartRef.current = null;
    lastDestDistRef.current = null;
    setState("idle");
  }

  // GPS-tick detection — runs on every position update while in nav mode
  useEffect(() => {
    const currentRoute = routeRef.current;
    const currentPlace = selectedPlaceRef.current;

    if (!navMode || !currentRoute || !userPosition || !currentPlace) {
      offRouteTicksRef.current = 0;
      headingAwayStartRef.current = null;
      return;
    }
    if (isReroutingRef.current || isOnCooldownRef.current) return;
    if (rerouteStateRef.current !== "idle") return;

    // ── 1. Off-route check (wins over heading-away) ──
    // Windowed nearest-point search around the previous closest segment instead
    // of scanning the whole polyline every tick. Confirm with a full scan
    // before ever declaring off-route (a stale window can overestimate the
    // distance), so a shortcut or fast progress never triggers a false reroute.
    // Distance is measured to each SEGMENT (not node) so a position interpolated
    // mid-segment on a long straight stretch reads ~0m instead of being flagged off-route.
    const poly = currentRoute.polyline;
    const lastSeg = poly.length - 2; // index of the last segment's start node
    if (lastSeg < 0) {
      offRouteTicksRef.current = 0;
      headingAwayStartRef.current = null;
      return;
    }
    const winStart = Math.max(0, lastNearIdxRef.current - OFF_ROUTE_WINDOW_BACK);
    const winEnd = Math.min(lastSeg, lastNearIdxRef.current + OFF_ROUTE_WINDOW_FWD);
    let minDist = Infinity;
    let nearIdx = winStart;
    for (let i = winStart; i <= winEnd; i++) {
      const d = pointToSegmentMeters(
        userPosition.latitude, userPosition.longitude,
        poly[i].latitude, poly[i].longitude,
        poly[i + 1].latitude, poly[i + 1].longitude,
      );
      if (d < minDist) { minDist = d; nearIdx = i; }
    }
    if (
      minDist > OFF_ROUTE_METERS ||
      (nearIdx === winEnd && winEnd < lastSeg) ||
      (nearIdx === winStart && winStart > 0)
    ) {
      minDist = Infinity;
      for (let i = 0; i <= lastSeg; i++) {
        const d = pointToSegmentMeters(
          userPosition.latitude, userPosition.longitude,
          poly[i].latitude, poly[i].longitude,
          poly[i + 1].latitude, poly[i + 1].longitude,
        );
        if (d < minDist) { minDist = d; nearIdx = i; }
      }
    }
    lastNearIdxRef.current = nearIdx;

    if (minDist > OFF_ROUTE_METERS) {
      offRouteTicksRef.current++;
    } else {
      offRouteTicksRef.current = 0;
    }

    if (offRouteTicksRef.current >= OFF_ROUTE_TICKS) {
      triggerOffRouteReroute();
      return;
    }

    // ── 2. Heading-away check ──
    // Only meaningful when the user is already off the polyline — on-route positions
    // (simulation interpolation or real GPS with normal accuracy) have minDist ≈ 0
    // and should never trigger a reroute just because the route bends away from the
    // destination. Uses a time window rather than a tick count so the threshold is
    // tick-rate agnostic.
    const destDist = haversineMeters(
      userPosition.latitude, userPosition.longitude,
      currentPlace.latitude, currentPlace.longitude,
    );
    if (minDist > HEADING_AWAY_PREQUALIFY_M) {
      if (lastDestDistRef.current !== null && destDist > lastDestDistRef.current) {
        if (headingAwayStartRef.current === null) {
          headingAwayStartRef.current = Date.now();
        } else if (Date.now() - headingAwayStartRef.current >= HEADING_AWAY_WINDOW_MS) {
          triggerHeadingAway();
          headingAwayStartRef.current = null;
        }
      } else {
        headingAwayStartRef.current = null;
      }
    } else {
      headingAwayStartRef.current = null;
    }
    lastDestDistRef.current = destDist;
  }, [userPosition, navMode]);

  return { rerouteState, cancelReroute };
}
