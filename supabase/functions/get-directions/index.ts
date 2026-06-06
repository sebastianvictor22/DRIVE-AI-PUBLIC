import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface NavStep {
  maneuver: string;
  instruction: string;
  distanceText: string;
  distanceMeters: number;
  endLat: number;
  endLng: number;
}

interface RouteResult {
  polyline: Array<{ latitude: number; longitude: number }>;
  distance: string;
  distanceMeters: number;
  duration: string;
  durationSeconds: number;
  steps: NavStep[];
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Standard Google encoded polyline decoder
function decodePolyline(
  encoded: string,
): Array<{ latitude: number; longitude: number }> {
  const points: Array<{ latitude: number; longitude: number }> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return points;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  if (Deno.env.get("DIRECTIONS_ENABLED") !== "true") {
    return jsonResponse({ error: "Directions is disabled." }, 403);
  }

  const directionsKey = Deno.env.get("GOOGLE_DIRECTIONS_API_KEY");
  if (!directionsKey) {
    return jsonResponse({ error: "Missing GOOGLE_DIRECTIONS_API_KEY." }, 500);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Missing authorization." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const userToken = authHeader.replace("Bearer ", "");
  const {
    data: { user },
    error: authError,
  } = await adminClient.auth.getUser(userToken);
  if (authError || !user) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }

  let body: { origin?: unknown; destination?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const { origin, destination } = body;

  if (
    origin === null ||
    typeof origin !== "object" ||
    !("latitude" in (origin as object)) ||
    !("longitude" in (origin as object))
  ) {
    return jsonResponse(
      { error: "origin with latitude and longitude is required." },
      400,
    );
  }

  if (
    destination === null ||
    typeof destination !== "object" ||
    !("latitude" in (destination as object)) ||
    !("longitude" in (destination as object))
  ) {
    return jsonResponse(
      { error: "destination with latitude and longitude is required." },
      400,
    );
  }

  const orig = origin as { latitude: number; longitude: number };
  const dest = destination as { latitude: number; longitude: number };

  const url =
    `https://maps.googleapis.com/maps/api/directions/json` +
    `?origin=${orig.latitude},${orig.longitude}` +
    `&destination=${dest.latitude},${dest.longitude}` +
    `&mode=driving` +
    `&key=${directionsKey}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  let directionsRes: Response;
  try {
    directionsRes = await fetch(url, { signal: controller.signal });
  } catch (err: unknown) {
    clearTimeout(timeout);
    const aborted = err instanceof Error && err.name === "AbortError";
    return jsonResponse(
      {
        error: aborted
          ? "Directions request timed out."
          : "Network error reaching Directions API.",
      },
      504,
    );
  }
  clearTimeout(timeout);

  const data = await directionsRes.json();

  if (!directionsRes.ok) {
    return jsonResponse(
      { error: `Directions API returned HTTP ${directionsRes.status}.` },
      500,
    );
  }

  if (data.status !== "OK") {
    const notFound =
      data.status === "ZERO_RESULTS" || data.status === "NOT_FOUND";
    return jsonResponse(
      {
        error:
          data.error_message ??
          `No route found (${data.status ?? "unknown"}).`,
      },
      notFound ? 404 : 500,
    );
  }

  const route = data.routes[0];
  const leg = route.legs?.[0];
  const polyline = decodePolyline(route.overview_polyline?.points ?? "");

  // deno-lint-ignore no-explicit-any
  const steps: NavStep[] = (leg?.steps ?? []).map((s: any) => ({
    maneuver: (s.maneuver as string) ?? "straight",
    instruction: stripHtml((s.html_instructions as string) ?? ""),
    distanceText: s.distance?.text ?? "",
    distanceMeters: s.distance?.value ?? 0,
    endLat: s.end_location?.lat ?? 0,
    endLng: s.end_location?.lng ?? 0,
  }));

  const result: RouteResult = {
    polyline,
    distance: leg?.distance?.text ?? "",
    distanceMeters: leg?.distance?.value ?? 0,
    duration: leg?.duration?.text ?? "",
    durationSeconds: leg?.duration?.value ?? 0,
    steps,
  };

  return jsonResponse({ route: result });
});
