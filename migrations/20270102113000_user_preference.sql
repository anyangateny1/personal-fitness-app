-- Milestone 1: Create user_preference table with single-user Row-Level Security (RLS)

CREATE TABLE public.user_preference (
  user_id TEXT PRIMARY KEY DEFAULT auth.uid() REFERENCES auth."user"(id) ON DELETE CASCADE,
  weight_unit TEXT NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb')),
  distance_unit TEXT NOT NULL DEFAULT 'km' CHECK (distance_unit IN ('km', 'mi')),
  effort_scale TEXT NOT NULL DEFAULT 'rpe' CHECK (effort_scale IN ('rpe', 'rir')),
  default_rest_seconds INTEGER NOT NULL DEFAULT 120 CHECK (default_rest_seconds >= 0),
  barbell_weight_kg NUMERIC NOT NULL DEFAULT 20 CHECK (barbell_weight_kg > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_preference ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_preference_select_own"
  ON public.user_preference
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "user_preference_insert_own"
  ON public.user_preference
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "user_preference_update_own"
  ON public.user_preference
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "user_preference_delete_own"
  ON public.user_preference
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preference TO authenticated;
