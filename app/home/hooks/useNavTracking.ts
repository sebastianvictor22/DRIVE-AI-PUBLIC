import { useEffect, useRef, useState } from "react";
import type { RouteResult, NavStep } from "@/lib/api/directions";

// Nearest-point search window: how many polyline points to scan behind/ahead
// of the previous closest index each GPS tick before falling back to a full scan.
const NAV_WINDOW_BACK = 10;
const NAV_WINDOW_FWD = 50;

interface Options {
  route: RouteResult | null;
  userPosition: { latitude: number; longitude: number; accuracy: number | null } | null;
  navMode: boolean;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatStepDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 10) * 10} m`;
}

function formatEtaTime(date: Date): string {
  return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
}

function formatRemainingTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
}

function formatRemainingDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 100) * 100} m`;
}

export function useNavTracking({ route, userPosition, navMode }: Options) {
  const [stepIndex, setStepIndex] = useState(0);
  const stepIndexRef = useRef(0);
  const [distanceToStep, setDistanceToStep] = useState<number | null>(null);
  const [arrived, setArrived] = useState(false);
  const [remainingPolyline, setRemainingPolyline] = useState<
    Array<{ latitude: number; longitude: number }>
  >([]);
  const [etaTime, setEtaTime] = useState("");
  const [remainingTimeText, setRemainingTimeText] = useState("");
  const [remainingDistanceText, setRemainingDistanceText] = useState("");

  // For each step, the index into route.polyline nearest to that step's endpoint.
  // Precomputed on route change so GPS ticks stay O(steps) not O(steps * polyline).
  const stepPolylineIndicesRef = useRef<number[]>([]);

  // Previous closest polyline index — centers the windowed nearest-point search.
  const lastClosestIdxRef = useRef(0);

  useEffect(() => {
    setStepIndex(0);
    stepIndexRef.current = 0;
    lastClosestIdxRef.current = 0;
    setDistanceToStep(null);
    setArrived(false);
    setRemainingPolyline([]);
    setEtaTime("");
    setRemainingTimeText("");
    setRemainingDistanceText("");

    if (route?.steps?.length && route.polyline?.length) {
      stepPolylineIndicesRef.current = route.steps.map((step) => {
        let minD = Infinity;
        let polyIdx = 0;
        for (let i = 0; i < route.polyline.length; i++) {
          const d = haversineMeters(
            step.endLat, step.endLng,
            route.polyline[i].latitude, route.polyline[i].longitude,
          );
          if (d < minD) { minD = d; polyIdx = i; }
        }
        return polyIdx;
      });
    } else {
      stepPolylineIndicesRef.current = [];
    }
  }, [route]);

  useEffect(() => {
    if (!navMode || !userPosition) {
      setRemainingPolyline([]);
      return;
    }

    if (!route?.polyline?.length) return;

    // ── Polyline trimming ──
    // Windowed nearest-point search: scan a band around the previous closest
    // index instead of the whole polyline every tick. Fall back to a full scan
    // only when the best match lands on a moving window edge (user jumped ahead
    // via a shortcut, or backward via a U-turn/GPS glitch), so closestIdx stays
    // globally accurate — the step fast-forward below depends on it.
    const poly = route.polyline;
    const winStart = Math.max(0, lastClosestIdxRef.current - NAV_WINDOW_BACK);
    const winEnd = Math.min(poly.length - 1, lastClosestIdxRef.current + NAV_WINDOW_FWD);
    let minDist = Infinity;
    let closestIdx = winStart;
    for (let i = winStart; i <= winEnd; i++) {
      const d = haversineMeters(
        userPosition.latitude, userPosition.longitude,
        poly[i].latitude, poly[i].longitude,
      );
      if (d < minDist) { minDist = d; closestIdx = i; }
    }
    if ((closestIdx === winEnd && winEnd < poly.length - 1) || (closestIdx === winStart && winStart > 0)) {
      for (let i = 0; i < poly.length; i++) {
        const d = haversineMeters(
          userPosition.latitude, userPosition.longitude,
          poly[i].latitude, poly[i].longitude,
        );
        if (d < minDist) { minDist = d; closestIdx = i; }
      }
    }
    lastClosestIdxRef.current = closestIdx;
    const trimmed = poly.slice(Math.max(0, closestIdx - 1));
    setRemainingPolyline(trimmed);

    // ── Remaining distance + ETA ──
    let remainingMeters = 0;
    for (let i = 1; i < trimmed.length; i++) {
      remainingMeters += haversineMeters(
        trimmed[i - 1].latitude, trimmed[i - 1].longitude,
        trimmed[i].latitude, trimmed[i].longitude,
      );
    }
    if (route.durationSeconds > 0 && route.distanceMeters > 0) {
      const avgSpeedMs = route.distanceMeters / route.durationSeconds;
      const remainingSecs = remainingMeters / avgSpeedMs;
      setEtaTime(formatEtaTime(new Date(Date.now() + remainingSecs * 1000)));
      setRemainingTimeText(formatRemainingTime(remainingSecs));
      setRemainingDistanceText(formatRemainingDistance(remainingMeters));
    }

    if (!route.steps?.length || arrived) return;

    // ── Step advancement via polyline position ──
    // Advance stepIndex past any steps whose endpoint the user has already passed
    // on the polyline. This handles shortcuts where the user jumps ahead multiple
    // steps without passing through each step's 25m arrival radius.
    const indices = stepPolylineIndicesRef.current;
    let idx = stepIndexRef.current;
    if (indices.length === route.steps.length) {
      while (idx < route.steps.length - 1 && indices[idx] <= closestIdx) {
        idx++;
      }
      if (idx !== stepIndexRef.current) {
        stepIndexRef.current = idx;
        setStepIndex(idx);
      }
    }

    // ── Arrival: direct check against final destination ──
    // Independent of stepIndex so shortcuts that skip the last steps still fire.
    const lastStep = route.steps[route.steps.length - 1];
    const distToFinal = haversineMeters(
      userPosition.latitude, userPosition.longitude,
      lastStep.endLat, lastStep.endLng,
    );
    if (distToFinal < 25) {
      stepIndexRef.current = route.steps.length;
      setArrived(true);
      return;
    }

    // ── Normal per-step proximity check ──
    if (idx >= route.steps.length) { setArrived(true); return; }
    const step = route.steps[idx];
    const dist = haversineMeters(
      userPosition.latitude, userPosition.longitude,
      step.endLat, step.endLng,
    );
    setDistanceToStep(dist);

    if (dist < 25) {
      const next = idx + 1;
      stepIndexRef.current = next;
      if (next >= route.steps.length) setArrived(true);
      else setStepIndex(next);
    }
  }, [userPosition, navMode, arrived, route]);

  const steps = route?.steps;
  const stepIdx = stepIndex;

  // Lookahead: show next maneuver while approaching current step's endpoint
  const upcomingStep: NavStep | null = steps
    ? (steps[stepIdx + 1] ?? steps[stepIdx] ?? null)
    : null;

  // Secondary "then" step: shown when within 200m of the upcoming maneuver
  const afterNextStep: NavStep | null = steps ? (steps[stepIdx + 2] ?? null) : null;
  const showAfterNext = distanceToStep !== null && distanceToStep <= 200 && afterNextStep !== null;

  return {
    upcomingStep,
    afterNextStep,
    showAfterNext,
    distanceToStep,
    arrived,
    remainingPolyline,
    etaTime,
    remainingTimeText,
    remainingDistanceText,
  };
}
