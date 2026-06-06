import { supabase } from "@/lib/supabase";

export type FavouritePlace = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export async function getFavourites(): Promise<FavouritePlace[]> {
  const { data, error } = await supabase
    .from("favourites")
    .select("id, name, address, latitude, longitude")
    .order("created_at", { ascending: true });

  if (error || !data) return [];
  return data as FavouritePlace[];
}

export async function saveFavourite(
  place: Omit<FavouritePlace, "id">,
): Promise<FavouritePlace> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { data, error } = await supabase
    .from("favourites")
    .insert({
      user_id: user.id,
      name: place.name,
      address: place.address,
      latitude: place.latitude,
      longitude: place.longitude,
    })
    .select("id, name, address, latitude, longitude")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Failed to save favourite.");
  return data as FavouritePlace;
}

export async function updateFavourite(
  id: string,
  place: Omit<FavouritePlace, "id">,
): Promise<FavouritePlace> {
  const { data, error } = await supabase
    .from("favourites")
    .update({
      name: place.name,
      address: place.address,
      latitude: place.latitude,
      longitude: place.longitude,
    })
    .eq("id", id)
    .select("id, name, address, latitude, longitude")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Failed to update favourite.");
  return data as FavouritePlace;
}

export async function deleteFavourite(id: string): Promise<void> {
  const { error } = await supabase.from("favourites").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
