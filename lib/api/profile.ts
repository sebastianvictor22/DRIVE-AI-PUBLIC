import { supabase } from "@/lib/supabase";

export type HomeLocation = {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export type WorkLocation = HomeLocation;

export async function getHomeLocation(): Promise<HomeLocation | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("home_name, home_address, home_latitude, home_longitude")
    .maybeSingle();

  if (error || !data || !data.home_address) return null;

  return {
    name: data.home_name ?? data.home_address,
    address: data.home_address,
    latitude: data.home_latitude,
    longitude: data.home_longitude,
  };
}

export async function getProfileName(): Promise<string | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .maybeSingle();
  if (error || !data?.full_name) return null;
  return data.full_name as string;
}

export async function saveProfileName(fullName: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: fullName,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function saveHomeLocation(place: HomeLocation): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    home_name: place.name,
    home_address: place.address,
    home_latitude: place.latitude,
    home_longitude: place.longitude,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
}

export async function getWorkLocation(): Promise<WorkLocation | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("work_name, work_address, work_latitude, work_longitude")
    .maybeSingle();

  if (error || !data || !data.work_address) return null;

  return {
    name: data.work_name ?? data.work_address,
    address: data.work_address,
    latitude: data.work_latitude,
    longitude: data.work_longitude,
  };
}

export async function saveWorkLocation(place: WorkLocation): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    work_name: place.name,
    work_address: place.address,
    work_latitude: place.latitude,
    work_longitude: place.longitude,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
}

export async function clearHomeLocation(): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { error } = await supabase
    .from("profiles")
    .update({ home_name: null, home_address: null, home_latitude: null, home_longitude: null, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) throw new Error(error.message);
}

export async function clearWorkLocation(): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { error } = await supabase
    .from("profiles")
    .update({ work_name: null, work_address: null, work_latitude: null, work_longitude: null, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) throw new Error(error.message);
}
