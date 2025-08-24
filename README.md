# Fantasy PL Mobile

A React Native mobile application for Fantasy Premier League management, providing a 1:1 mobile equivalent of the Fantasy PL web application.

## Features

- **Dashboard**: View your team, points, and transfers
- **Authentication**: Login with FPL credentials
- **Team Management**: View team formation, captain selection, and available chips
- **Points Tracking**: Monitor your gameweek and overall performance
- **Transfers**: Manage free transfers and view suggestions
- **Cross-Platform**: Works on both iOS and Android

## Architecture

This mobile app mirrors the web application's architecture:

- **Frontend**: React Native with TypeScript
- **State Management**: TanStack React Query for server state, React Context for authentication
- **Navigation**: React Navigation v7 with bottom tab navigation
- **Storage**: AsyncStorage for persistent data storage
- **API Integration**: FastAPI backend integration with automatic token management

## Setup

### Prerequisites

- Node.js >= 18
- React Native development environment setup
- For iOS: Xcode and iOS Simulator
- For Android: Android Studio and Android SDK

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Install iOS dependencies (iOS only):
   ```bash
   cd ios && pod install && cd ..
   ```

### Configuration

1. Update the API base URL in `src/services/api.tsx`:
   ```typescript
   const API_BASE_URL = 'http://your-backend-url:8000'; // Update this!
   ```

2. Make sure your backend server is running and accessible from your mobile device/emulator.

## Running the App

### Start the Metro bundler:
```bash
npm start
```

### Run on Android:
```bash
npm run android
```

### Run on iOS:
```bash
npm run ios
```

## Development Commands

### Code Quality
```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Type checking
npm run type-check
```

### Testing
```bash
# Run tests
npm test
```

## Project Structure

```
fantasy-pl-mobile/
├── src/
│   ├── components/        # Reusable UI components
│   │   └── ui/           # Basic UI components
│   ├── contexts/         # React context providers
│   │   ├── AuthContext.tsx      # Authentication state
│   │   └── QueryProvider.tsx    # React Query setup
│   ├── navigation/       # Navigation configuration
│   │   └── AppNavigator.tsx     # Main app navigation
│   ├── screens/          # App screens/pages
│   │   ├── LoginScreen.tsx      # Login screen
│   │   ├── DashboardScreen.tsx  # Main dashboard
│   │   ├── LeaguesScreen.tsx    # Leagues management
│   │   ├── FixturesScreen.tsx   # Fixtures and results
│   │   ├── CommunityScreen.tsx  # Community features
│   │   └── SettingsScreen.tsx   # App settings
│   ├── services/         # API integration
│   │   └── api.tsx              # API client and React Query hooks
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   └── hooks/            # Custom React hooks
├── App.tsx               # Root component
└── package.json          # Dependencies and scripts
```

## Features Implemented

### ✅ Completed
- Authentication flow with FPL credentials
- Dashboard with team overview, points, and transfers
- Bottom tab navigation
- API integration with token management
- AsyncStorage for persistent data
- Loading states and error handling
- Settings screen with logout functionality

### 🚧 In Progress
- Full team management (pitch view, player selection)
- League functionality
- Fixtures display
- Community features

### 📋 TODO
- Push notifications for deadlines
- Offline support
- Team comparison features
- Advanced statistics and charts

## API Integration

The mobile app connects to the same FastAPI backend as the web version:

- **Authentication**: JWT-based with automatic token refresh
- **Data Caching**: React Query for efficient data management
- **Offline Support**: AsyncStorage for persisting auth state
- **Error Handling**: Global error handling with user-friendly messages

## Contributing

This mobile app is designed to be a 1:1 equivalent of the web application. When adding new features:

1. Ensure TypeScript compliance
2. Run linter and fix any issues
3. Test on both iOS and Android
4. Follow the existing code structure and patterns

## Troubleshooting

If you encounter issues:

1. **Metro bundler issues**: Try clearing cache with `npm start -- --reset-cache`
2. **Build issues**: Clean and rebuild with `cd android && ./gradlew clean && cd ..` (Android) or clean build folder in Xcode (iOS)
3. **API connection**: Ensure your backend URL is accessible from your device/emulator

## Backend Requirements

The mobile app requires the same FastAPI backend as the web version:
- Authentication endpoints (`/auth/login`, `/auth/refresh`)
- FPL data endpoints (`/fpl/*`)
- CORS configured for mobile origins
