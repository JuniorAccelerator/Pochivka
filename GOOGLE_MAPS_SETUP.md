# Google Maps API Setup Instructions

This application uses Google Maps JavaScript API and Geocoding API. Follow these steps to obtain and configure your API key.

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account
3. Click "Select a project" in the top bar
4. Click "NEW PROJECT"
5. Enter a project name (e.g., "NRJ Hackathon Dashboard")
6. Click "CREATE"

## Step 2: Enable Required APIs

1. In the Google Cloud Console, select your project
2. Go to **APIs & Services** → **Library**
3. Search for and enable the following APIs:
   - **Maps JavaScript API** (for interactive maps)
   - **Geocoding API** (for converting addresses to coordinates)

## Step 3: Create an API Key

1. Go to **APIs & Services** → **Credentials**
2. Click **+ CREATE CREDENTIALS** → **API key**
3. Your API key will be created and displayed
4. **IMPORTANT**: Click "RESTRICT KEY" to secure it

## Step 4: Restrict Your API Key (Recommended)

### Application Restrictions:
1. Under "Application restrictions", select:
   - **HTTP referrers (web sites)** for production
   - **None** for development (but add restrictions before deploying!)

2. If using HTTP referrers, add:
   ```
   localhost:3000/*
   yourdomain.com/*
   *.yourdomain.com/*
   ```

### API Restrictions:
1. Under "API restrictions", select **Restrict key**
2. Select only the APIs you're using:
   - Maps JavaScript API
   - Geocoding API

3. Click **SAVE**

## Step 5: Add API Key to Your Project

1. Create a `.env.local` file in your project root if it doesn't exist
2. Add your API key:
   ```env
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
   ```

3. **NEVER** commit this file to version control!
4. Make sure `.env.local` is in your `.gitignore`

## Step 6: Set Up Billing (Required)

Google Maps API requires a billing account, but offers:
- **$200 free monthly credit** (enough for ~28,000 map loads)
- You won't be charged until you exceed the free quota
- You must enable billing to use the APIs

To enable billing:
1. Go to **Billing** in Google Cloud Console
2. Link a billing account or create a new one
3. Add a payment method

## Step 7: Verify Setup

1. Restart your Next.js development server
2. Navigate to the dashboard
3. You should see the Google Maps background and interactive map

## Troubleshooting

### "This page can't load Google Maps correctly"
- Check that your API key is correct in `.env.local`
- Verify that Maps JavaScript API and Geocoding API are enabled
- Check that billing is enabled
- Restart your development server after adding the API key

### "RefererNotAllowedMapError"
- Your API key restrictions are blocking localhost
- Add `localhost:3000/*` to allowed HTTP referrers
- Or temporarily set "Application restrictions" to "None" for development

### Maps not loading
- Check browser console for error messages
- Verify the environment variable name: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- Ensure the value doesn't have quotes or extra spaces

## API Usage Limits (with free $200/month credit)

- **Dynamic Maps**: $7 per 1,000 loads → ~28,000 free loads/month
- **Geocoding**: $5 per 1,000 requests → ~40,000 free requests/month
- **Static Maps**: $2 per 1,000 loads → ~100,000 free loads/month

For most applications, the free tier is more than sufficient!

## Security Best Practices

1. ✅ Always restrict API keys (by HTTP referrer for web apps)
2. ✅ Only enable the specific APIs you need
3. ✅ Keep `.env.local` out of version control
4. ✅ Rotate API keys periodically
5. ✅ Monitor usage in Google Cloud Console
6. ✅ Set up usage quotas to prevent unexpected charges

## Resources

- [Google Maps Platform Documentation](https://developers.google.com/maps/documentation)
- [API Key Best Practices](https://developers.google.com/maps/api-security-best-practices)
- [Pricing Calculator](https://mapsplatform.google.com/pricing/)
