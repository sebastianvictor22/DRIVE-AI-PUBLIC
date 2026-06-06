import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/api/request";
import { checkAndTrackUsage } from "@/lib/api/usageTracker";

export type NavStep = {
  maneuver: string;
  instruction: string;
  distanceText: string;
  distanceMeters: number;
  endLat: number;
  endLng: number;
};

export type RouteResult = {
  polyline: Array<{ latitude: number; longitude: number }>;
  distance: string;
  distanceMeters: number;
  duration: string;
  durationSeconds: number;
  steps: NavStep[];
};

type DirectionsResponse = {
  route?: RouteResult;
  error?: string;
};

export async function getDirections(
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
): Promise<RouteResult> {
  await checkAndTrackUsage("directions");

  return apiRequest("directions", async () => {
    const { data, error } = await supabase.functions.invoke<DirectionsResponse>(
      "get-directions",
      { body: { origin, destination } },
    );

    if (error) {
      if (error instanceof FunctionsHttpError) {
        const details = await error.context.clone().json().catch(() => null);
        const message =
          typeof details?.error === "string"
            ? details.error
            : `Directions failed with HTTP ${error.context.status}.`;
        throw new Error(message);
      }
      throw new Error(error.message);
    }

    if (!data?.route) {
      throw new Error(data?.error ?? "No route returned.");
    }

    return data.route;
  });
}
