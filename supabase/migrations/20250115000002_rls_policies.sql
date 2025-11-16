-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;

-- Users table policies
-- Users can read their own data
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- Police can view all users
CREATE POLICY "Police can view all users"
  ON public.users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );

-- Locations table policies
-- Users can view locations they have access to
CREATE POLICY "Users can view assigned locations"
  ON public.locations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_locations
      WHERE user_id = auth.uid() AND location_id = locations.id
    )
    OR
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );

-- Police can view all locations
CREATE POLICY "Police can view all locations"
  ON public.locations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );

-- User_locations table policies
-- Users can view their own location assignments
CREATE POLICY "Users can view own location assignments"
  ON public.user_locations FOR SELECT
  USING (auth.uid() = user_id);

-- Police can view all location assignments
CREATE POLICY "Police can view all location assignments"
  ON public.user_locations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );

-- Recordings table policies
-- Users can view recordings for their assigned locations
CREATE POLICY "Users can view recordings for assigned locations"
  ON public.recordings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_locations
      WHERE user_id = auth.uid() AND location_id = recordings.location_id
    )
    OR
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );

-- Users can update recordings for their assigned locations
CREATE POLICY "Users can update recordings for assigned locations"
  ON public.recordings FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_locations
      WHERE user_id = auth.uid() AND location_id = recordings.location_id
    )
    OR
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );

-- Users can delete recordings they reviewed (when marked as OK)
CREATE POLICY "Users can delete reviewed recordings"
  ON public.recordings FOR DELETE
  USING (
    status = 'dismissed'
    AND
    (
      EXISTS (
        SELECT 1 FROM public.user_locations
        WHERE user_id = auth.uid() AND location_id = recordings.location_id
      )
      OR
      EXISTS (
        SELECT 1 FROM public.users
        WHERE id = auth.uid() AND role = 'police'
      )
    )
  );

-- n8n can insert recordings (using service role key)
CREATE POLICY "Service role can insert recordings"
  ON public.recordings FOR INSERT
  WITH CHECK (true);

-- Analytics table policies
-- Users can view their own analytics
CREATE POLICY "Users can view own analytics"
  ON public.analytics FOR SELECT
  USING (auth.uid() = user_id);

-- Users can update their own analytics
CREATE POLICY "Users can update own analytics"
  ON public.analytics FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can insert their own analytics
CREATE POLICY "Users can insert own analytics"
  ON public.analytics FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Police can view all analytics
CREATE POLICY "Police can view all analytics"
  ON public.analytics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'police'
    )
  );
