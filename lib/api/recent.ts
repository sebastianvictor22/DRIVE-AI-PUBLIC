import { supabase } from "@/lib/supabase";
import type { PlaceResult } from "@/lib/api/places";

export type RecentDestination = {
  id: string;
  place_id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  driven_at: string;
};

export async function getRecentDestinations(): Promise<RecentDestination[]> {
  const { data, error } = await supabase
    .from("recent_destinations")
    .select("id, place_id, name, address, latitude, longitude, driven_at")
    .order("driven_at", { ascending: false })
    .limit(2);

  if (error || !data) return [];
  return data as RecentDestination[];
}

export async function upsertRecentDestination(place: PlaceResult): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("recent_destinations").upsert(
    {
      user_id: user.id,
      place_id: place.id,
      name: place.name,
      address: place.address,
      latitude: place.latitude,
      longitude: place.longitude,
      driven_at: new Date().toISOString(),
    },
    { onConflict: "user_id,place_id" },
  );
}

export async function clearRecentDestinations(): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("recent_destinations").delete().eq("user_id", user.id);
}
