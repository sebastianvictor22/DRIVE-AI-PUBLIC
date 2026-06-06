type LatLng = { latitude: number; longitude: number };

export type SimSpeed = 1 | 2 | 4;

export interface SimPosition {
  latitude: number;
  longitude: number;
  heading: number;
}

// Metres advanced per tick at each speed (tick = 300ms)
// 1× ≈ 48 km/h (city), 2× ≈ 84 km/h, 4× ≈ 180 km/h
const METERS_PER_TICK: Record<SimSpeed, number> = { 1: 4, 2: 7, 4: 15 };
const TICK_MS = 300;

const OFF_ROUTE_METERS = 65;
// Safety cap: if a reroute never lands (cooldown active, network failure) we stop
// holding the dot off-route after this many ticks and resume the original route.
// 40 × 300ms = 12s — comfortably longer than any Directions round-trip.
const OFF_ROUTE_MAX_HOLD_TICKS = 40;

// Heading-away drift: the dot creeps backward along the route (so distance to the
// destination grows every tick — what useRerouting's heading-away check looks for)
// while sitting a fixed distance perpendicular to the road. The perpendicular offset
// is deliberately between useRerouting's HEADING_AWAY_PREQUALIFY_M (15m) and
// OFF_ROUTE_METERS (40m there) so it trips heading-away, not the off-route reroute.
const HEADING_AWAY_PERP_M = 22;
const HEADING_AWAY_BACK_PER_TICK = 6;
// Same safety cap rationale as off-route, but longer: heading-away needs ~6s to arm
// plus a 3s countdown before the reroute fires (≈9s), so 40 ticks (~12s) covers it.
const HEADING_AWAY_MAX_HOLD_TICKS = 40;

function haversineM(a: LatLng, b: LatLng): number {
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

function compassBearing(a: LatLng, b: LatLng): number {
  const dLat = b.latitude - a.latitude;
  const dLng = b.longitude - a.longitude;
  return ((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360;
}

function offsetPoint(from: LatLng, bearingDeg: number, meters: number): LatLng {
  const R = 6_371_000;
  const d = meters / R;
  const br = (bearingDeg * Math.PI) / 180;
  const lat = (from.latitude * Math.PI) / 180;
  const lng = (from.longitude * Math.PI) / 180;
  const newLat = Math.asin(
    Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(br),
  );
  const newLng =
    lng +
    Math.atan2(
      Math.sin(br) * Math.sin(d) * Math.cos(lat),
      Math.cos(d) - Math.sin(lat) * Math.sin(newLat),
    );
  return {
    latitude: (newLat * 180) / Math.PI,
    longitude: (newLng * 180) / Math.PI,
  };
}

export interface DemoDriver {
  pause: () => void;
  resume: () => void;
  setSpeed: (s: SimSpeed) => void;
  skip250m: () => void;
  goOffRoute: () => void;
  goHeadingAway: () => void;
  reset: () => void;
  updatePolyline: (poly: LatLng[]) => void;
  stop: () => void;
}

export function createDemoDriver(
  initialPolyline: LatLng[],
  onPosition: (pos: SimPosition) => void,
  onFinished: () => void,
): DemoDriver {
  let polyline = initialPolyline.length > 0 ? initialPolyline : [{ latitude: 0, longitude: 0 }];
  // Sub-segment position: which segment we're on + how far (metres) into that segment
  let segIdx = 0;
  let segOffset = 0;
  let playing = true;
  let speed: SimSpeed = 1;
  // When off-route is forced, the dot is held at this position every tick until the
  // reroute lands (updatePolyline clears it) — never snapping back to the old route.
  let offRouteHold: SimPosition | null = null;
  let offRouteHoldTicks = 0;
  // Heading-away drift state: a separate anchor that walks backward along the polyline
  // each tick, leaving segIdx/segOffset untouched so normal playback can resume cleanly.
  let headingAwayActive = false;
  let headingAwayTicks = 0;
  let headingAwayAnchorSeg = 0;
  let headingAwayAnchorOffset = 0;
  let intervalId: ReturnType<typeof setInterval> | null = null;

  // Interpolate exact lat/lng/heading within the current segment
  function interpolatedPosition(): SimPosition {
    if (polyline.length === 1) {
      return { latitude: polyline[0].latitude, longitude: polyline[0].longitude, heading: 0 };
    }
    const i = Math.min(segIdx, polyline.length - 2);
    const a = polyline[i];
    const b = polyline[i + 1];
    const segLen = haversineM(a, b);
    const t = segLen > 0 ? Math.min(segOffset / segLen, 1) : 0;
    return {
      latitude: a.latitude + t * (b.latitude - a.latitude),
      longitude: a.longitude + t * (b.longitude - a.longitude),
      heading: compassBearing(a, b),
    };
  }

  // Walk forward `meters` along the polyline from current segIdx/segOffset.
  // Returns true if the end was reached.
  function advance(meters: number): boolean {
    let remaining = meters;
    while (remaining > 0) {
      if (segIdx >= polyline.length - 1) return true;
      const segLen = haversineM(polyline[segIdx], polyline[segIdx + 1]);
      const distToEnd = segLen - segOffset;
      if (remaining < distToEnd) {
        segOffset += remaining;
        return false;
      }
      remaining -= distToEnd;
      segOffset = 0;
      segIdx++;
    }
    return segIdx >= polyline.length - 1;
  }

  // Walk the heading-away anchor backward `meters` along the polyline (toward the start).
  function walkBack(meters: number): void {
    let remaining = meters;
    while (remaining > 0) {
      if (remaining <= headingAwayAnchorOffset) {
        headingAwayAnchorOffset -= remaining;
        return;
      }
      if (headingAwayAnchorSeg <= 0) {
        // Reached the start of the route — can't drift back any further.
        headingAwayAnchorOffset = 0;
        return;
      }
      remaining -= headingAwayAnchorOffset;
      headingAwayAnchorSeg -= 1;
      headingAwayAnchorOffset = haversineM(
        polyline[headingAwayAnchorSeg],
        polyline[headingAwayAnchorSeg + 1],
      );
    }
  }

  // The drifted dot: HEADING_AWAY_PERP_M perpendicular to the anchor's segment,
  // facing back down the road so it visibly looks like a wrong turn.
  function headingAwayPosition(): SimPosition {
    const i = Math.min(headingAwayAnchorSeg, polyline.length - 2);
    const a = polyline[i];
    const b = polyline[i + 1];
    const segLen = haversineM(a, b);
    const t = segLen > 0 ? Math.min(headingAwayAnchorOffset / segLen, 1) : 0;
    const onRoad = {
      latitude: a.latitude + t * (b.latitude - a.latitude),
      longitude: a.longitude + t * (b.longitude - a.longitude),
    };
    const segHeading = compassBearing(a, b);
    const off = offsetPoint(onRoad, (segHeading + 90) % 360, HEADING_AWAY_PERP_M);
    return { latitude: off.latitude, longitude: off.longitude, heading: (segHeading + 180) % 360 };
  }

  function tick(): void {
    if (!playing) return;

    // Hold the dot at the forced off-route point until the reroute resolves
    // (updatePolyline clears the hold) or the safety cap expires.
    if (offRouteHold) {
      if (offRouteHoldTicks < OFF_ROUTE_MAX_HOLD_TICKS) {
        offRouteHoldTicks++;
        onPosition(offRouteHold);
        return;
      }
      // Reroute never came — resume normal playback on the existing route.
      offRouteHold = null;
      offRouteHoldTicks = 0;
    }

    // Drift backward+perpendicular every tick so distance-to-destination keeps growing
    // until the heading-away reroute lands (updatePolyline clears it) or the cap expires.
    if (headingAwayActive) {
      if (headingAwayTicks < HEADING_AWAY_MAX_HOLD_TICKS) {
        headingAwayTicks++;
        walkBack(HEADING_AWAY_BACK_PER_TICK);
        onPosition(headingAwayPosition());
        return;
      }
      // Reroute never came — resume normal playback on the existing route.
      headingAwayActive = false;
      headingAwayTicks = 0;
    }

    if (segIdx >= polyline.length - 1) {
      onFinished();
      return;
    }

    if (advance(METERS_PER_TICK[speed])) {
      onFinished();
      return;
    }
    onPosition(interpolatedPosition());
  }

  onPosition(interpolatedPosition());
  intervalId = setInterval(tick, TICK_MS);

  return {
    pause: () => { playing = false; },
    resume: () => { playing = true; },
    setSpeed: (s) => { speed = s; },

    skip250m() {
      if (segIdx >= polyline.length - 1) return;
      advance(250);
      // Don't land exactly at the end — prevents premature arrival
      if (segIdx >= polyline.length - 1) {
        segIdx = polyline.length - 2;
        const segLen = haversineM(polyline[segIdx], polyline[segIdx + 1]);
        segOffset = segLen * 0.5;
      }
      onPosition(interpolatedPosition());
    },

    goOffRoute() {
      if (segIdx >= polyline.length - 1) return;
      headingAwayActive = false; // mutually exclusive with the heading-away drift
      headingAwayTicks = 0;
      const pos = interpolatedPosition();
      const perpBearing = (pos.heading + 90) % 360;
      const offPt = offsetPoint(
        { latitude: pos.latitude, longitude: pos.longitude },
        perpBearing,
        OFF_ROUTE_METERS,
      );
      offRouteHold = { latitude: offPt.latitude, longitude: offPt.longitude, heading: pos.heading };
      offRouteHoldTicks = 0;
      onPosition(offRouteHold); // teleport instantly, don't wait for the next tick
    },

    goHeadingAway() {
      if (segIdx >= polyline.length - 1) return;
      offRouteHold = null; // mutually exclusive with the off-route hold
      offRouteHoldTicks = 0;
      headingAwayActive = true;
      headingAwayTicks = 1;
      headingAwayAnchorSeg = segIdx;
      headingAwayAnchorOffset = segOffset;
      walkBack(HEADING_AWAY_BACK_PER_TICK);
      onPosition(headingAwayPosition()); // start drifting instantly, don't wait for the next tick
    },

    reset() {
      segIdx = 0;
      segOffset = 0;
      offRouteHold = null;
      offRouteHoldTicks = 0;
      headingAwayActive = false;
      headingAwayTicks = 0;
      playing = true;
      onPosition(interpolatedPosition());
    },

    updatePolyline(poly) {
      polyline = poly.length > 0 ? poly : polyline;
      segIdx = 0;
      segOffset = 0;
      offRouteHold = null;
      offRouteHoldTicks = 0;
      headingAwayActive = false;
      headingAwayTicks = 0;
      onPosition(interpolatedPosition()); // snap onto the new road-matched route start
    },

    stop() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    },
  };
}
