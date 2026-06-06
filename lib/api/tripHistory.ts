import * as Location from "expo-location";
import { supabase } from "@/lib/supabase";

export interface TripHistoryEntry {
  id: string;
  user_id: string;
  origin_name: string;
  destination_name: string;
  destination_address: string | null;
  destination_lat: number;
  destination_lng: number;
  duration_seconds: number | null;
  distance_meters: number | null;
  started_at: string;
}

export interface NewTrip {
  origin_name: string;
  destination_name: string;
  destination_address: string | null;
  destination_lat: number;
  destination_lng: number;
  duration_seconds: number | null;
  distance_meters: number | null;
  started_at: string;
}

export const TRIP_PAGE_SIZE = 30;

export async function saveTripHistory(trip: NewTrip): Promise<void> {
  await supabase.from("trip_history").insert(trip);
}

export async function getTripHistory(offset = 0): Promise<TripHistoryEntry[]> {
  const { data, error } = await supabase
    .from("trip_history")
    .select("*")
    .order("started_at", { ascending: false })
    .range(offset, offset + TRIP_PAGE_SIZE - 1);
  if (error) throw error;
  return (data ?? []) as TripHistoryEntry[];
}

export async function getAllTripHistory(): Promise<TripHistoryEntry[]> {
  const { data, error } = await supabase
    .from("trip_history")
    .select("*")
    .order("started_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as TripHistoryEntry[];
}

export async function clearTripHistory(): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.from("trip_history").delete().eq("user_id", user.id);
  if (error) throw error;
}

function haversineM(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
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

const MATCH_THRESHOLD_M = 300;

export async function resolveOriginName(
  coords: { latitude: number; longitude: number },
  homeLocation: { latitude: number; longitude: number; name: string } | null,
  workLocation: { latitude: number; longitude: number; name: string } | null,
  favourites: { latitude: number; longitude: number; name: string }[],
): Promise<string> {
  if (homeLocation && haversineM(coords, homeLocation) < MATCH_THRESHOLD_M) return "Home";
  if (workLocation && haversineM(coords, workLocation) < MATCH_THRESHOLD_M) return "Work";
  for (const fav of favourites) {
    if (haversineM(coords, { latitude: fav.latitude, longitude: fav.longitude }) < MATCH_THRESHOLD_M)
      return fav.name;
  }
  try {
    const [result] = await Location.reverseGeocodeAsync(coords);
    if (result) {
      return result.name ?? result.street ?? result.subregion ?? result.city ?? "Current location";
    }
  } catch {}
  return "Current location";
}
