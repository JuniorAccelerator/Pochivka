/**
 * Script to geocode all locations in the database
 * Run with: npx tsx scripts/geocode-locations.ts
 */

import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { geocodeAddress } from '../lib/geocoding';
import { existsSync } from 'fs';
import { resolve } from 'path';

// Load environment variables from .env.local (preferred) or .env
const envLocalPath = resolve(process.cwd(), '.env.local');
const envPath = resolve(process.cwd(), '.env');

if (existsSync(envLocalPath)) {
  config({ path: envLocalPath });
  console.log('📄 Loading environment from .env.local\n');
} else if (existsSync(envPath)) {
  config({ path: envPath });
  console.log('📄 Loading environment from .env\n');
} else {
  console.error('❌ No .env or .env.local file found');
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials. Please check your .env file.');
  process.exit(1);
}

const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
if (!apiKey) {
  console.error('❌ Missing Google Maps API key. Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your .env file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

interface DbObject {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

async function geocodeLocations() {
  console.log('🗺️  Starting object geocoding...\n');

  // Fetch all objects
  const { data: locations, error } = await supabase
    .from('objects')
    .select('*')
    .order('name');

  if (error) {
    console.error('❌ Error fetching locations:', error);
    process.exit(1);
  }

  if (!locations || locations.length === 0) {
    console.log('ℹ️  No locations found in the database.');
    return;
  }

  console.log(`📍 Found ${locations.length} locations\n`);

  // Filter objects that need geocoding
  const locationsToGeocode = locations.filter(
    (loc: DbObject) => loc.address && !loc.latitude && !loc.longitude
  );

  const alreadyGeocoded = locations.filter(
    (loc: DbObject) => loc.latitude && loc.longitude
  );

  const noAddress = locations.filter(
    (loc: DbObject) => !loc.address
  );

  console.log(`✅ ${alreadyGeocoded.length} already have coordinates`);
  console.log(`⚠️  ${noAddress.length} have no address`);
  console.log(`🔄 ${locationsToGeocode.length} need geocoding\n`);

  if (locationsToGeocode.length === 0) {
    console.log('✨ All locations with addresses are already geocoded!');
    return;
  }

  let successCount = 0;
  let failCount = 0;

  // Geocode each location
  for (let i = 0; i < locationsToGeocode.length; i++) {
    const location = locationsToGeocode[i];
    const progress = `[${i + 1}/${locationsToGeocode.length}]`;

    console.log(`${progress} Geocoding: ${location.name}`);
    console.log(`         Address: ${location.address}`);

    try {
      const coords = await geocodeAddress(location.address!);

      if (coords) {
        // Update object with coordinates
        const { error: updateError } = await supabase
          .from('objects')
          .update({
            latitude: coords.latitude,
            longitude: coords.longitude
          })
          .eq('id', location.id);

        if (updateError) {
          console.log(`         ❌ Failed to update: ${updateError.message}\n`);
          failCount++;
        } else {
          console.log(`         ✅ Coordinates: ${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}\n`);
          successCount++;
        }
      } else {
        console.log(`         ⚠️  Could not geocode address\n`);
        failCount++;
      }

      // Add delay between requests to avoid rate limiting (200ms)
      if (i < locationsToGeocode.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    } catch (error) {
      console.log(`         ❌ Error: ${error}\n`);
      failCount++;
    }
  }

  // Summary
  console.log('━'.repeat(60));
  console.log('📊 Summary:');
  console.log(`   ✅ Successfully geocoded: ${successCount}`);
  console.log(`   ❌ Failed: ${failCount}`);
  console.log(`   📍 Total locations: ${locations.length}`);
  console.log(`   🗺️  Locations with coordinates: ${alreadyGeocoded.length + successCount}`);
  console.log('━'.repeat(60));

  if (successCount > 0) {
    console.log('\n🎉 Geocoding complete! Your locations are ready for the map.');
  }
}

// Run the script
geocodeLocations().catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});
