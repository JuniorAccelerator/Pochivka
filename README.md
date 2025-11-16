# City Monitoring System - Град на бъдещето

AI-powered security monitoring system for urban objects. Hackathon project "Град на бъдещето" (City of the Future).

## Overview

A comprehensive web application that displays video recordings from cameras where AI has detected anomalies. The system intelligently monitors various scenarios including supermarket theft, fire detection, and accident identification, providing real-time alerts and review capabilities for security personnel.

## Tech Stack

### Frontend
- **Next.js 15** - React framework with App Router and Turbopack
- **React 19** - Latest React features
- **TypeScript 5.7** - Type safety
- **Tailwind CSS 3.4** - Utility-first styling
- **shadcn/ui** - High-quality React components (Radix UI)
- **Lucide React** - Beautiful icons
- **Google Maps JavaScript API** - Interactive maps with dark theme

### Backend & Infrastructure
- **Next.js API Routes** - Serverless API endpoints
- **Supabase** - PostgreSQL database with Row Level Security
- **Supabase Auth** - User authentication and authorization
- **Cloudflare Storage** - Video file storage
- **n8n** - Workflow automation for AI processing
- **Vercel** - Production deployment

### Key Libraries
- `@googlemaps/js-api-loader` - Google Maps integration
- `@supabase/ssr` - Server-side Supabase client
- `class-variance-authority` - Component variants
- `tailwindcss-animate` - CSS animations

## Features

### Core Features ✅
- **Authentication System** - Secure login/signup with Supabase Auth
- **Role-Based Access Control** - User and Police roles with different permissions
- **Interactive Map View** - Google Maps integration with custom dark theme and location markers
- **Object Management** - View and select monitored objects/locations
- **Video Review Interface** - Full-featured video player with AI analysis
- **AI-Powered Detection** - Automated problem detection with probability scores
- **Real-Time Problem Queue** - Live updates of pending issues
- **Swipe Actions** - Quick decision-making (OK/Problem)
- **n8n Webhook Integration** - Automated workflows for notifications and cleanup
- **Responsive Design** - Works seamlessly on desktop and mobile
- **Smooth Animations** - Modern UI with glassmorphism and gradient effects

### Advanced Features 🚀
- **Dynamic Probability Calculation** - Keyword-based severity assessment
- **Geocoding Support** - Automatic address-to-coordinates conversion
- **Multi-View Interface** - Grid view, Location detail, and Map view
- **Status Tracking** - Pending, Reviewed, Resolved, Dismissed states
- **Telegram Notifications** - Real-time alerts via n8n webhooks
- **Video Auto-Deletion** - Cleanup dismissed recordings via webhooks
- **Progress Indicators** - Visual feedback for all actions
- **Dark Mode Interface** - Eye-friendly dark theme throughout

## Architecture

### n8n Automation Workflow

1. **Every 3 minutes:**
   - Download 3-minute video recording from camera
   - Send to LLM (OpenAI API) for analysis
   - LLM evaluates if recording is problematic (false-positive approach)

2. **If problem detected:**
   - Upload video to Cloudflare Storage
   - Insert record into Supabase with:
     - Timestamp and date
     - Object ID
     - AI summary/description
     - Severity rating (1-10) for fires/accidents
     - Problem name and metadata
   - Send Telegram notification via webhook

3. **User actions trigger:**
   - Delete webhook → Remove from storage (dismissed)
   - Notify webhook → Alert authorities (resolved)

### Database Schema

The application uses the following tables in Supabase:

#### `users` (extends auth.users)
```sql
- id: UUID (FK to auth.users)
- email: TEXT (unique)
- role: user_role ('user' | 'police')
- full_name: TEXT
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### `objects` (monitored locations)
```sql
- id: UUID (PK)
- name: TEXT (e.g., "NRJ Go")
- address: TEXT
- latitude: DECIMAL (for map positioning)
- longitude: DECIMAL (for map positioning)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### `problems` (video recordings with AI analysis)
```sql
- id: UUID (PK)
- object_id: UUID (FK to objects)
- name: TEXT (problem title)
- description: TEXT (AI summary)
- video_url: TEXT (Cloudflare URL)
- datetime: TIMESTAMP (when incident occurred)
- status: problem_status ('pending' | 'reviewed' | 'resolved' | 'dismissed')
- problem_percent: INTEGER (probability score 0-100)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### `analytics` (usage statistics)
```sql
- id: UUID (PK)
- user_id: UUID (FK to users)
- object_id: UUID (FK to objects)
- recordings_reviewed: INTEGER
- recordings_escalated: INTEGER
- recordings_dismissed: INTEGER
- date: DATE
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

### Row Level Security (RLS)

Supabase RLS policies enforce:
- **Users** see only their assigned objects
- **Police role** has access to all objects
- **Problem actions** require authenticated user
- **Deletion** only allowed for dismissed status

## Getting Started

### Prerequisites

- **Node.js 18+** and npm
- **Supabase Account** - [supabase.com](https://supabase.com)
- **Google Maps API Key** - [Google Cloud Console](https://console.cloud.google.com)
- **(Optional) n8n Instance** - For automation workflows
- **(Optional) Cloudflare Account** - For video storage

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd hackaton1
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**

Create `.env.local` file in the root directory:

```env
# Supabase Configuration (Required)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Google Maps (Required for map features)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Cloudflare Storage (Optional - for video hosting)
NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_ID=your-cloudflare-account-id
NEXT_PUBLIC_CLOUDFLARE_DELIVERY_URL=https://imagedelivery.net/your-hash

# n8n Webhooks (Optional - for automation)
N8N_WEBHOOK_DELETE_URL=https://your-n8n.com/webhook/delete
N8N_WEBHOOK_NOTIFY_URL=https://your-n8n.com/webhook/notify
```

4. **Set up Supabase database**

**Option A: Using Supabase Dashboard**
1. Go to Supabase Dashboard → SQL Editor
2. Run migrations in order:
   - `supabase/migrations/20250115000001_initial_schema.sql`
   - `supabase/migrations/20250115000002_rls_policies.sql`
   - `supabase/migrations/20250115000003_add_location_coordinates.sql`
   - `supabase/migrations/20250115000004_add_problem_percent_to_problems.sql`

**Option B: Using Supabase CLI**
```bash
supabase link --project-ref your-project-ref
supabase db push
```

5. **Configure Google Maps API**

Enable the following APIs in Google Cloud Console:
- Maps JavaScript API
- Geocoding API

Refer to `GOOGLE_MAPS_SETUP.md` for detailed setup instructions.

6. **Run the development server**
```bash
npm run dev
```

Visit `http://localhost:3000` to see the application.

### Optional: Geocode Existing Locations

If you have objects with addresses but no coordinates:

```bash
npm run geocode
```

This script will:
- Fetch all objects from database
- Use Google Geocoding API to get coordinates
- Update objects with latitude/longitude
- Display progress and summary

## Project Structure

```
hackaton1/
├── app/
│   ├── api/
│   │   ├── recordings/
│   │   │   └── route.ts          # GET /api/recordings - Fetch problems
│   │   └── webhooks/
│   │       ├── delete-recording/  # POST - Delete video from storage
│   │       └── notify-authorities/ # POST - Send Telegram notification
│   ├── dashboard/
│   │   └── page.tsx              # Main dashboard with map & review
│   ├── login/
│   │   └── page.tsx              # Authentication page
│   ├── layout.tsx                # Root layout with providers
│   ├── page.tsx                  # Home page (redirects to dashboard)
│   └── globals.css               # Global styles & animations
├── components/
│   ├── layout/
│   │   └── Header.tsx            # Top navigation bar
│   ├── maps/
│   │   ├── GoogleMapBackground.tsx    # Static map background
│   │   └── GoogleMapInteractive.tsx   # Interactive map with markers
│   ├── providers/
│   │   └── AuthProvider.tsx      # Authentication context
│   └── ui/                       # shadcn/ui components
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── select.tsx
│       └── tabs.tsx
├── hooks/                        # Custom React hooks
├── lib/
│   ├── supabase/
│   │   ├── client.ts            # Client-side Supabase
│   │   └── server.ts            # Server-side Supabase
│   ├── geocoding.ts             # Google Geocoding utilities
│   ├── google-maps-loader.ts    # Maps API loader
│   └── utils.ts                 # Utility functions (cn, etc.)
├── scripts/
│   └── geocode-locations.ts     # CLI tool for geocoding
├── supabase/
│   └── migrations/              # Database migration files
├── types/
│   ├── index.ts                 # App-specific types
│   └── supabase.ts              # Database types
├── middleware.ts                # Auth middleware for protected routes
└── next.config.ts              # Next.js configuration
```

## User Roles & Permissions

### Regular User
- ✅ View assigned objects only
- ✅ Review video recordings
- ✅ Mark as OK (dismiss) or Problem (resolve)
- ✅ View object details and location on map
- ❌ Cannot access other users' objects

### Police Role
- ✅ View ALL objects across the system
- ✅ Access all recordings regardless of assignment
- ✅ Review and escalate issues
- ✅ Full map access to all locations

## API Documentation

### GET `/api/recordings`

Fetch problems/recordings with optional filters.

**Query Parameters:**
- `object_id` (optional) - Filter by specific object
- `status` (optional) - Filter by status (default: 'pending')

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "object_id": "uuid",
      "name": "Suspicious Activity",
      "description": "AI detected unusual behavior near checkout",
      "video_url": "https://cloudflare.com/video.mp4",
      "datetime": "2025-01-15T14:30:00Z",
      "status": "pending",
      "problem_percent": 75,
      "created_at": "2025-01-15T14:32:00Z"
    }
  ]
}
```

### POST `/api/webhooks/delete-recording`

Trigger n8n workflow to delete video from Cloudflare storage.

**Request Body:**
```json
{
  "recordingId": "uuid",
  "videoUrl": "https://cloudflare.com/video.mp4"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Delete webhook triggered successfully"
}
```

### POST `/api/webhooks/notify-authorities`

Trigger n8n workflow to send Telegram notification.

**Request Body:**
```json
{
  "recording": {
    "id": "uuid",
    "location_id": "uuid",
    "ai_summary": "Fire detected in storage area",
    "severity_rating": 9,
    "timestamp": "2025-01-15T14:30:00Z",
    "video_url": "https://cloudflare.com/video.mp4"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Notification webhook triggered successfully"
}
```

## UI Components

### Dashboard Views

**1. Grid View**
- Display all available objects as cards
- Quick actions: View Details, View on Map
- Animated cards with gradient effects
- Shows object name, address, and coordinates indicator

**2. Location Detail View**
- Video player with autoplay
- AI analysis summary
- Probability indicator with color coding
- Quick metrics sidebar (pending, current, remaining)
- Action buttons (OK/Problem) with loading states

**3. Map View**
- Full-screen interactive Google Maps
- Custom dark theme matching UI
- Location markers with click handlers
- Custom InfoWindow with "View Details" button
- Smooth zoom to selected location

### Key UI Features

- **Glassmorphism** - Frosted glass effect on cards
- **Gradient Animations** - Smooth color transitions
- **Responsive Grid** - Adapts to screen size
- **Loading States** - Spinners and skeleton screens
- **Error Handling** - User-friendly error messages
- **Smooth Transitions** - View changes with fade/slide animations
- **Hover Effects** - Interactive feedback on all clickable elements

## Probability Calculation Algorithm

The system calculates problem probability based on:

```typescript
Base Score: 18%

Keyword Weights:
- weapon: +28%
- fire: +25%
- explosion: +24%
- danger: +20%
- smoke: +18%
- fight: +15%
- crowd: +12%
- alarm: +10%

Additional Factors:
- Description length: up to +20%
- Hash-based variation: +0-12%

Final Range: 10-96%
```

Color Coding:
- 🟢 **Green** (10-39%): Low risk
- 🟡 **Amber** (40-69%): Medium risk
- 🔴 **Red** (70-96%): High risk

## Scripts

### `npm run dev`
Start development server with Turbopack

### `npm run build`
Build for production

### `npm run start`
Start production server

### `npm run lint`
Run ESLint checks

### `npm run geocode`
Geocode all objects in database that have addresses but no coordinates

## Deployment

### Vercel (Recommended)

1. **Connect your repository**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-git-url>
git push -u origin main
```

2. **Import to Vercel**
- Go to [vercel.com](https://vercel.com)
- Import your repository
- Add environment variables from `.env.local`
- Deploy

3. **Environment Variables in Vercel**

Add all variables from `.env.local` in Vercel Dashboard → Settings → Environment Variables

### Manual Deployment

```bash
npm run build
npm run start
```

## Testing the Application

### Create Test Data

```sql
-- 1. Create an object/location
INSERT INTO objects (name, address, latitude, longitude)
VALUES (
  'NRJ Go',
  'бул. Витоша 1, София',
  42.6977,
  23.3219
);

-- 2. Assign object to authenticated user
INSERT INTO user_locations (user_id, location_id)
VALUES (
  'your-user-uuid-from-auth',
  'object-uuid-from-step-1'
);

-- 3. Create a test problem/recording
INSERT INTO problems (
  object_id,
  name,
  description,
  video_url,
  datetime,
  status,
  problem_percent
)
VALUES (
  'object-uuid-from-step-1',
  'Suspicious Activity',
  'AI detected unusual movement near the cash registers during closing time.',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  NOW(),
  'pending',
  78
);
```

## Troubleshooting

### Authentication Issues

**Problem:** Login/signup not working

**Solutions:**
- Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`
- Check Supabase project status in dashboard
- Ensure email confirmation is disabled for testing (Supabase Auth settings)
- Check browser console for specific error messages

### Database/RLS Issues

**Problem:** Queries returning empty or forbidden

**Solutions:**
- Verify all migrations have been applied in correct order
- Check RLS policies in Supabase Dashboard → Authentication → Policies
- Ensure user has `role` field set in `users` table
- Verify user_locations mapping exists for test users
- Use Supabase SQL Editor to check data directly

### Google Maps Not Loading

**Problem:** Map shows blank or error

**Solutions:**
- Verify `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is correct
- Enable required APIs in Google Cloud Console:
  - Maps JavaScript API
  - Geocoding API
- Check browser console for specific API errors
- Verify API key restrictions match your domain
- See `GOOGLE_MAPS_SETUP.md` for detailed setup

### Video Playback Issues

**Problem:** Videos not playing or showing 404

**Solutions:**
- Verify video URL is accessible (open in new tab)
- Check CORS settings on Cloudflare/video storage
- Ensure video format is supported (MP4, WebM)
- Add Cloudflare domain to `next.config.ts` remotePatterns
- Check browser console for CORS or network errors

### Build/Production Issues

**Problem:** Build fails or runtime errors in production

**Solutions:**
- Run `npm run build` locally to check for errors
- Ensure all environment variables are set in Vercel
- Check that TypeScript has no errors: `npx tsc --noEmit`
- Verify all dependencies are in `package.json`
- Check Vercel deployment logs for specific errors

### Geocoding Script Issues

**Problem:** `npm run geocode` fails

**Solutions:**
- Ensure Google Geocoding API is enabled
- Verify API key has Geocoding API access
- Check rate limits (script includes 200ms delay)
- Verify Supabase credentials in `.env.local`
- Run with verbose logging to identify failing addresses

## Performance Optimizations

- ✅ Next.js 15 with Turbopack for faster builds
- ✅ React 19 for improved rendering
- ✅ Dynamic imports for Google Maps
- ✅ Lazy loading of video content
- ✅ Database indexes on frequently queried columns
- ✅ Row Level Security for query optimization
- ✅ Memoized components and callbacks
- ✅ Tailwind CSS for minimal bundle size
- ✅ Server-side rendering for initial page load

## Security Best Practices

- 🔒 Row Level Security (RLS) on all tables
- 🔒 Server-side authentication checks
- 🔒 Environment variables for sensitive data
- 🔒 CORS configured in Supabase
- 🔒 Input validation on all API endpoints
- 🔒 Role-based access control
- 🔒 Secure webhook endpoints
- 🔒 No sensitive data in client-side code

## Future Enhancements

- 📊 Analytics Dashboard with charts and graphs
- 📈 Historical data visualization
- 🔔 Real-time notifications with Supabase Realtime
- 📱 Mobile app (React Native)
- 🤖 Advanced AI models for detection
- 📹 Live camera feed integration
- 🗂️ Export reports to PDF/Excel
- 👥 Admin panel for user management
- 🌍 Multi-language support
- 🔍 Advanced search and filtering

## Contributing

This is a hackathon project. For questions or improvements, feel free to:
1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## License

MIT License - Free to use and modify

## Acknowledgments

- **Hackathon**: Hack София 2025 - Град на бъдещето
- **Team**: City Monitoring System Team
- **Technologies**: Next.js, Supabase, Google Maps, n8n
- **Design**: shadcn/ui, Tailwind CSS

---

**Built with ❤️ for Hack София 2025 - Град на бъдещето 🏙️🚀**

*Making cities safer through AI-powered monitoring*
