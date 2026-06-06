import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/api/request";
import { checkAndTrackUsage } from "@/lib/api/usageTracker";

export type PlaceResult = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  openNow?: boolean;
};

type PlacesResponse = {
  places?: PlaceResult[];
  error?: string;
};

export async function searchPlaces(
  query: string,
  userLocation?: { latitude: number; longitude: number },
  placesType?: string | null,
  proximity?: "nearest" | "nearby" | null,
): Promise<PlaceResult[]> {
  await checkAndTrackUsage("places");

  return apiRequest("places", async () => {
    const { data, error } = await supabase.functions.invoke<PlacesResponse>(
      "search-places",
      {
        body: {
          query,
          userLocation,
          places_type: placesType ?? null,
          proximity: proximity ?? null,
        },
      },
    );

    if (error) {
      if (error instanceof FunctionsHttpError) {
        const details = await error.context.clone().json().catch(() => null);
        const message =
          typeof details?.error === "string"
            ? details.error
            : `Places search failed with HTTP ${error.context.status}.`;
        throw new Error(message);
      }
      throw new Error(error.message);
    }

    return data?.places ?? [];
  });
}
