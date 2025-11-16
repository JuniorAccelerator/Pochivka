-- Add latitude and longitude columns to locations table
ALTER TABLE public.locations
  ADD COLUMN latitude DOUBLE PRECISION,
  ADD COLUMN longitude DOUBLE PRECISION;

-- Add index for faster geospatial queries (if needed in the future)
CREATE INDEX idx_locations_coordinates ON public.locations(latitude, longitude);

-- Add comment for documentation
COMMENT ON COLUMN public.locations.latitude IS 'Latitude coordinate for the location (decimal degrees)';
COMMENT ON COLUMN public.locations.longitude IS 'Longitude coordinate for the location (decimal degrees)';
