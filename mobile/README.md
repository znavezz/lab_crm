# Lab Presence - Mobile App

A friendly React Native (Expo) app for the Levanon Lab team to track and communicate daily attendance status.

## Features

- **Quick Status Update**: One-tap to mark yourself as "In Lab", "Working from Home", or "Out"
- **Team Overview**: See who's in the lab, working from home, or away
- **Weekly Planning**: Plan your attendance for the upcoming week
- **Profile Settings**: Configure notifications and preferences

## Tech Stack

- **Framework**: [Expo](https://expo.dev) (managed workflow)
- **Styling**: [NativeWind](https://nativewind.dev) (Tailwind CSS for React Native)
- **Navigation**: [Expo Router](https://expo.github.io/router) (file-based routing)
- **State Management**: React Context + AsyncStorage
- **Icons**: [Lucide React Native](https://lucide.dev)
- **Backend**: GraphQL (Hasura) - connects to Lab CRM backend

## Prerequisites

- Node.js 18+
- npm or yarn
- Expo Go app on your mobile device (for development)
- OR iOS Simulator / Android Emulator

## Getting Started

### Option A: Run with Docker (Recommended)

The easiest way to run the mobile app alongside the rest of the Lab CRM stack:

```bash
# From the root project directory
docker compose --profile mobile up

# Or run only the mobile service
docker compose up mobile
```

This will:
- Build the mobile app container
- Start the Expo development server in tunnel mode
- Automatically connect to the Hasura GraphQL backend

Scan the QR code shown in the terminal with **Expo Go** on your phone.

### Option B: Run Standalone with Docker

```bash
# From the mobile directory
cd mobile
docker compose up
```

### Option C: Run Locally (without Docker)

#### 1. Install dependencies

```bash
cd mobile
npm install
```

#### 2. Start the development server

```bash
npm start
```

#### 3. Run on a device or emulator

- **iOS**: Press `i` in the terminal, or scan the QR code with the Camera app
- **Android**: Press `a` in the terminal, or scan the QR code with Expo Go
- **Web**: Press `w` in the terminal (limited functionality)

## Project Structure

```
mobile/
├── app/                    # Expo Router screens
│   ├── _layout.tsx        # Root layout (providers)
│   └── (tabs)/            # Tab-based navigation
│       ├── _layout.tsx    # Tab configuration
│       ├── index.tsx      # Home screen (status widget)
│       ├── team.tsx       # Team view
│       ├── plan.tsx       # Weekly planning
│       └── profile.tsx    # Settings
├── components/            # Reusable UI components
│   ├── StatusButton.tsx   # Status toggle button
│   ├── StatusBadge.tsx    # Status indicator badge
│   ├── AvatarWithStatus.tsx # Avatar with status dot
│   └── MemberCard.tsx     # Team member card
├── constants/
│   └── colors.ts          # Lab color palette
├── contexts/
│   └── StatusContext.tsx  # Global status state
├── types/
│   └── index.ts           # TypeScript definitions
├── app.json               # Expo configuration
├── tailwind.config.js     # NativeWind styling
└── package.json
```

## Color Palette

The app uses the official Levanon Lab color palette:

| Status | Color | Hex |
|--------|-------|-----|
| Primary (Actions) | Blue | `#5D90D4` |
| In Lab | Green | `#86D66F` |
| Working from Home | Amber | `#DEAD71` |
| Out | Coral | `#D65C5C` |

## Backend Integration

The app connects to the Lab CRM's Hasura GraphQL backend. Before using in production:

1. **Apply migrations**: Run the attendance tracking migration:
   ```bash
   cd .. && npm run hasura:migrate
   ```

2. **Configure API endpoint**: Update the GraphQL endpoint in the app

3. **Authentication**: Implement auth flow using existing Lab CRM auth

## Building for Production

### iOS

```bash
npx expo build:ios
# or for EAS Build:
npx eas build --platform ios
```

### Android

```bash
npx expo build:android
# or for EAS Build:
npx eas build --platform android
```

## Development Notes

### Mock Data

During development, the app uses mock data defined in `contexts/StatusContext.tsx`. When connecting to the backend:

1. Replace mock data with GraphQL queries
2. Use the queries defined in `src/graphql/operations/attendance.graphql` (parent project)
3. Set up Apollo Client with proper auth headers

### Offline Support

The app stores the current user's ID in AsyncStorage for persistence. Future enhancements could include:

- Full offline mode with sync
- Push notifications for team updates
- Background status auto-update (geofencing)

## License

Part of the Lab CRM project. See parent project's LICENSE file.

