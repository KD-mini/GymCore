# GymCore - Multi-Tenant SaaS Gym Management Platform

A scalable web application that also functions as a mobile app using Capacitor. The platform serves gym administrators (tenants) and gym members (end users).

## 🚀 Tech Stack

- **Framework:** Next.js 14+ (App Router, TypeScript)
- **Styling:** Tailwind CSS + Shadcn/UI
- **Authentication:** Clerk (Organizations for Tenants, User metadata for Members)
- **Database:** Supabase (PostgreSQL with RLS)
- **Mobile Wrapper:** Capacitor (iOS/Android)
- **State Management:** TanStack Query (React Query)

## 📁 Project Structure

```
gymcore/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── admin/              # Admin routes (gym owners)
│   │   │   ├── dashboard/
│   │   │   ├── members/
│   │   │   ├── subscriptions/
│   │   │   ├── attendance/
│   │   │   ├── qr-code/
│   │   │   └── settings/
│   │   ├── member/             # Member routes (gym users)
│   │   │   ├── dashboard/
│   │   │   ├── scan/
│   │   │   ├── attendance/
│   │   │   ├── subscription/
│   │   │   └── profile/
│   │   ├── sign-in/
│   │   ├── sign-up/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                 # Shadcn/UI components
│   │   ├── dashboard/          # Dashboard components
│   │   └── qr/                 # QR Scanner components
│   ├── actions/                # Server Actions
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Utilities and configurations
│   │   ├── auth/
│   │   └── supabase/
│   ├── providers/              # React Context providers
│   └── types/                  # TypeScript types
├── supabase/
│   └── init.sql               # Database schema with RLS
├── public/
│   └── manifest.json          # PWA manifest
├── capacitor.config.ts        # Capacitor configuration
└── package.json
```

## 🛠️ Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd GymCore
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
- `CLERK_SECRET_KEY` - Clerk secret key
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `QR_TOKEN_SECRET` - Secret for QR code signing (min 32 chars)

### 3. Database Setup

1. Create a new Supabase project
2. Go to SQL Editor
3. Run the contents of `supabase/init.sql`

### 4. Clerk Setup

1. Create a Clerk application
2. Enable Organizations feature
3. Create a JWT template for Supabase:
   - Go to JWT Templates
   - Create "supabase" template
   - Add claims: `{ "sub": "{{user.id}}" }`

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📱 Mobile App (Capacitor)

### Build for Mobile

```bash
# Build Next.js static export
npm run build

# Initialize Capacitor (first time only)
npm run cap:init

# Add platforms
npm run cap:add:ios
npm run cap:add:android

# Sync web assets
npm run cap:sync

# Open in IDE
npm run cap:open:ios     # Opens Xcode
npm run cap:open:android # Opens Android Studio
```

### Required Permissions

**iOS (Info.plist):**
```xml
<key>NSCameraUsageDescription</key>
<string>Camera access is required to scan QR codes for gym check-in.</string>
```

**Android (AndroidManifest.xml):**
```xml
<uses-permission android:name="android.permission.CAMERA" />
```

## 🔐 Authentication & Authorization

### User Roles

- **Admin (Gym Owner):** Full access to `/admin/*` routes
- **Member:** Access to `/member/*` routes only

Roles are stored in Clerk user metadata:
```json
{
  "role": "admin",
  "gymId": "uuid"
}
```

### Row Level Security (RLS)

All database operations are protected by RLS policies:
- Admins can only access data for their own gym
- Members can only access their own records

## 🎯 Key Features

### Admin Features
- Dashboard with live member count
- Member management (CRUD)
- Subscription management
- Daily rotating QR code generation
- Attendance tracking
- Analytics and reports

### Member Features
- Subscription health indicator
- QR code scanner for check-in/out
- Attendance history
- Profile management

## 📝 API Reference

### Server Actions

```typescript
// Attendance
checkInMember(qrData: string)    // Member QR check-in
checkOutMember()                  // Member check-out
generateGymQRToken()             // Generate daily QR (admin)

// Members
createMember(data)
updateMember(memberId, data)
deleteMember(memberId)

// Subscriptions
createSubscription(data)
updateSubscription(id, data)
renewSubscription(id, months)

// Gym
createGym(data)
updateGym(data)
getGymStats()
getLiveMembers()
```

## 🎨 UI Components

Reusable components built with Shadcn/UI:

- `DashboardCard` - Stats display card
- `SubscriptionHealthBar` - Visual subscription status
- `LiveMembersCount` - Real-time member count
- `QRScanner` - Cross-platform QR scanner

## 📄 License

MIT License - see LICENSE file for details.
