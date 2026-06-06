import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface PlaceResult {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  openNow?: boolean;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  if (Deno.env.get("PLACES_ENABLED") !== "true") {
    return jsonResponse({ error: "Places search is disabled." }, 403);
  }

  const placesKey = Deno.env.get("GOOGLE_PLACES_API_KEY");
  if (!placesKey) {
    return jsonResponse({ error: "Missing GOOGLE_PLACES_API_KEY." }, 500);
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

  let body: {
    query?: unknown;
    userLocation?: unknown;
    places_type?: unknown;
    proximity?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const { query, userLocation, places_type, proximity } = body;

  if (typeof query !== "string" || !query.trim()) {
    return jsonResponse({ error: "query is required." }, 400);
  }

  // Validate and narrow proximity
  const proximityValue =
    proximity === "nearest" || proximity === "nearby" ? proximity : null;

  // Parse location
  let parsedLocation: { latitude: number; longitude: number } | null = null;
  if (
    userLocation !== null &&
    typeof userLocation === "object" &&
    "latitude" in (userLocation as object) &&
    "longitude" in (userLocation as object)
  ) {
    const loc = userLocation as { latitude: number; longitude: number };
    parsedLocation = { latitude: loc.latitude, longitude: loc.longitude };
  }

  // Narrow places_type to a non-empty string
  const placesTypeStr =
    typeof places_type === "string" && places_type.trim()
      ? places_type.trim()
      : null;

  // Radius based on proximity signal
  const radius =
    proximityValue === "nearest"
      ? 5000
      : proximityValue === "nearby"
        ? 6000
        : 10000;

  // Use searchNearby for pure category searches with a known location
  const useNearby = placesTypeStr !== null && parsedLocation !== null;

  // Fetch more results for "nearest" so the distance filter has enough to work with
  const maxCount = proximityValue === "nearest" ? 10 : useNearby ? 15 : 8;

  const endpoint = useNearby
    ? "https://places.googleapis.com/v1/places:searchNearby"
    : "https://places.googleapis.com/v1/places:searchText";

  const fieldMask =
    "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.regularOpeningHours.openNow";

  let requestBody: Record<string, unknown>;
  if (useNearby) {
    requestBody = {
      includedPrimaryTypes: [placesTypeStr],
      maxResultCount: maxCount,
      locationRestriction: {
        circle: {
          center: {
            latitude: parsedLocation!.latitude,
            longitude: parsedLocation!.longitude,
          },
          radius,
        },
      },
    };
  } else {
    requestBody = {
      textQuery: query.trim(),
      maxResultCount: maxCount,
    };
    if (parsedLocation) {
      requestBody.locationBias = {
        circle: {
          center: {
            latitude: parsedLocation.latitude,
            longitude: parsedLocation.longitude,
          },
          radius,
        },
      };
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  let placesRes: Response;
  try {
    placesRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": placesKey,
        "X-Goog-FieldMask": fieldMask,
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
  } catch (err: unknown) {
    clearTimeout(timeout);
    const aborted = err instanceof Error && err.name === "AbortError";
    return jsonResponse(
      {
        error: aborted
          ? "Places request timed out."
          : "Network error reaching Places API.",
      },
      504,
    );
  }
  clearTimeout(timeout);

  const data = await placesRes.json();

  if (!placesRes.ok) {
    return jsonResponse(
      { error: data?.error?.message ?? "Google Places request failed." },
      placesRes.status,
    );
  }

  // deno-lint-ignore no-explicit-any
  let places: PlaceResult[] = (data?.places ?? []).map((p: any) => {
    const result: PlaceResult = {
      id: p.id,
      name: p.displayName?.text ?? "Unknown",
      address: p.formattedAddress ?? "",
      latitude: p.location?.latitude ?? 0,
      longitude: p.location?.longitude ?? 0,
    };
    if (typeof p.rating === "number") result.rating = p.rating;
    if (typeof p.regularOpeningHours?.openNow === "boolean") {
      result.openNow = p.regularOpeningHours.openNow;
    }
    return result;
  });

  // "nearest" mode: sort by distance, keep within 1km of the closest result, cap at 5
  if (proximityValue === "nearest" && parsedLocation && places.length > 0) {
    const loc = parsedLocation;
    places.sort(
      (a, b) =>
        haversineMeters(loc.latitude, loc.longitude, a.latitude, a.longitude) -
        haversineMeters(loc.latitude, loc.longitude, b.latitude, b.longitude),
    );
    const nearestDist = haversineMeters(
      loc.latitude,
      loc.longitude,
      places[0].latitude,
      places[0].longitude,
    );
    places = places
      .filter(
        (p) =>
          haversineMeters(
            loc.latitude,
            loc.longitude,
            p.latitude,
            p.longitude,
          ) <=
          nearestDist + 1000,
      )
      .slice(0, 5);
  }

  return jsonResponse({ places });
});
