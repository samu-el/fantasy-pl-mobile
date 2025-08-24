# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Fantasy PL Mobile is a React Native application that provides a 1:1 mobile equivalent of the Fantasy Premier League web application. Built with TypeScript, it mirrors the web application's architecture and connects to the same FastAPI backend.

## Common Development Commands

### Environment Setup
```bash
# Install dependencies
npm install

# Install iOS dependencies (iOS only)
cd ios && pod install && cd ..
```

### Development
```bash
# Start Metro bundler
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### Code Quality
```bash
# Type checking
npm run type-check

# Lint code
npm run lint

# Fix linting issues automatically
npm run lint:fix
```

### Testing
```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- --testNamePattern="ComponentName"
```

### Troubleshooting
```bash
# Clear Metro cache
npm start -- --reset-cache

# Clean Android build (Android issues)
cd android && ./gradlew clean && cd ..

# Clean iOS build (iOS issues) - use Xcode Product > Clean Build Folder
```

## Architecture Overview

### Technology Stack
- **Frontend**: React Native 0.81 with TypeScript
- **Navigation**: React Navigation v7 with bottom tab navigation
- **State Management**: TanStack React Query for server state, React Context for authentication
- **Storage**: AsyncStorage for persistent data storage
- **API Integration**: FastAPI backend integration with automatic JWT token management

### Key Architectural Patterns

**Provider Pattern**: The app uses React Context providers for global state management:
- `QueryProvider`: Wraps React Query client for server state management
- `AuthProvider`: Manages authentication state, JWT tokens, and AsyncStorage persistence

**Authentication Flow**: JWT-based authentication with automatic token refresh:
- Tokens stored in AsyncStorage for persistence across app sessions
- `TokenManager` singleton handles token lifecycle and API authorization headers
- Automatic logout on 401 errors with global logout handler

**API Integration**: Centralized API client with error handling:
- Single `fetchFromBackend` function handles all API requests
- Automatic token refresh on 401 errors
- Bootstrap data caching for FPL static data (5-minute TTL)
- React Query hooks for data fetching with appropriate stale times

**Navigation Structure**:
- Conditional rendering based on authentication state
- Bottom tab navigation for authenticated users
- Stack navigation for auth flow

### Directory Structure

```
src/
├── components/        # Reusable UI components
│   └── ui/           # Basic UI components
├── contexts/         # React context providers
│   ├── AuthContext.tsx      # Authentication state management
│   └── QueryProvider.tsx    # React Query setup
├── navigation/       # Navigation configuration
│   └── AppNavigator.tsx     # Main app navigation with auth flow
├── screens/          # App screens/pages
│   ├── LoginScreen.tsx      # FPL credential authentication
│   ├── DashboardScreen.tsx  # Main dashboard with team overview
│   ├── LeaguesScreen.tsx    # League management
│   ├── FixturesScreen.tsx   # Fixtures and results
│   ├── CommunityScreen.tsx  # Community features
│   └── SettingsScreen.tsx   # App settings and logout
├── services/         # API integration
│   └── api.tsx              # API client, React Query hooks, token management
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
└── hooks/            # Custom React hooks
```

## Critical Configuration

### API Configuration
The app requires updating the backend URL in `src/services/api.tsx`:
```typescript
const API_BASE_URL = 'http://localhost:8000'; // Update this!
```

### Backend Integration
The mobile app requires the same FastAPI backend as the web version with:
- Authentication endpoints (`/auth/login`, `/auth/refresh`)
- FPL data endpoints (`/fpl/*`)
- CORS configured for mobile origins

## Development Considerations

### State Management
- Use React Query for server state with appropriate stale times
- Authentication state persisted in AsyncStorage
- Token management handled automatically by `TokenManager`

### Error Handling
- Global error handling for API requests
- Automatic logout on authentication errors
- Retry strategies for failed requests (except 401 errors)

### Data Caching
- Bootstrap static data cached for 5 minutes to reduce API calls
- React Query manages cache invalidation and background updates
- AsyncStorage used for authentication persistence

### Cross-Platform Development
- Test on both iOS and Android simulators/devices
- Handle platform-specific build issues with clean commands
- Use platform-agnostic React Native components where possible

## Testing Strategy

- Jest configured for React Native testing
- Test authentication flows and token management
- Mock AsyncStorage for state persistence tests
- Test API error handling and retry logic

## Code Quality Standards

- TypeScript strict mode enabled
- ESLint with React Native configuration
- Prettier for code formatting
- Follow existing code patterns and component structure
