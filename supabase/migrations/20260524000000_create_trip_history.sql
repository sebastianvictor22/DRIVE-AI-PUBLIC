 CREATE TABLE public.trip_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
  origin_name TEXT NOT NULL,
  destination_name TEXT NOT NULL,
  destination_address TEXT,
  destination_lat DOUBLE PRECISION NOT NULL,
  destination_lng DOUBLE PRECISION NOT NULL,
  duration_seconds INTEGER,
  distance_meters INTEGER,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.trip_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own trip history"
  ON public.trip_history
  FOR ALL
  USING (auth.uid() = user_id);

CREATE INDEX trip_history_user_started_at_idx
  ON public.trip_history (user_id, started_at DESC);
