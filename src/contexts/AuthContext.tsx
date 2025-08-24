import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTokenManager } from '../services/api';

export interface FPLUser {
  player?: {
    entry?: number;
    default_event?: number;
  };
}

interface AuthContextType {
  fplTeamId: number | null;
  setFplTeamId: (id: number | null) => void;
  fplUser: FPLUser | null;
  setFplUser: (user: FPLUser | null) => void;
  isAuthenticated: boolean;
  isHydrating: boolean;
  isLoading: boolean;
  currentGameweek: number;
  setCurrentGameweek: (gw: number) => void;
  accessToken: string | null;
  refreshToken: string | null;
  setTokens: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [fplTeamId, setFplTeamIdState] = useState<number | null>(null);
  const [fplUser, setFplUserState] = useState<FPLUser | null>(null);
  const [currentGameweek, setCurrentGameweek] = useState<number>(1);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshTokenState] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);

  // Load from AsyncStorage on app start
  useEffect(() => {
    const loadStoredData = async () => {
      try {
        const [
          storedTeamId,
          storedGameweek,
          storedUser,
          storedAccessToken,
          storedRefreshToken,
        ] = await Promise.all([
          AsyncStorage.getItem('fpl-team-id'),
          AsyncStorage.getItem('current-gameweek'),
          AsyncStorage.getItem('fpl-user'),
          AsyncStorage.getItem('access_token'),
          AsyncStorage.getItem('refresh_token'),
        ]);

        if (storedTeamId) {
          setFplTeamIdState(parseInt(storedTeamId, 10));
        }
        if (storedGameweek) {
          setCurrentGameweek(parseInt(storedGameweek, 10));
        }
        if (storedUser) {
          try {
            const parsedUser = JSON.parse(storedUser) as FPLUser;
            setFplUserState(parsedUser);
          } catch (error) {
            console.error('Failed to parse stored user data', error);
            AsyncStorage.removeItem('fpl-user');
          }
        }
        if (storedAccessToken) {
          setAccessToken(storedAccessToken);
        }
        if (storedRefreshToken) {
          setRefreshTokenState(storedRefreshToken);
        }
      } catch (error) {
        console.error('Failed to load stored auth data', error);
      } finally {
        setIsHydrating(false);
      }
    };

    loadStoredData();
  }, []);

  const setFplTeamId = async (id: number | null) => {
    setFplTeamIdState(id);
    if (id) {
      await AsyncStorage.setItem('fpl-team-id', id.toString());
    } else {
      await AsyncStorage.removeItem('fpl-team-id');
    }
  };

  const setFplUser = async (user: FPLUser | null) => {
    setFplUserState(user);
    if (user) {
      await AsyncStorage.setItem('fpl-user', JSON.stringify(user));
      // Also update team ID if available
      if (user.player?.entry) {
        setFplTeamId(user.player.entry);
      }
    } else {
      await AsyncStorage.removeItem('fpl-user');
    }
  };

  const setTokens = async (accessTokenValue: string, refreshTokenValue: string) => {
    setAccessToken(accessTokenValue);
    setRefreshTokenState(refreshTokenValue);
    await AsyncStorage.setItem('access_token', accessTokenValue);
    await AsyncStorage.setItem('refresh_token', refreshTokenValue);

    // Sync with TokenManager to ensure API calls have the correct authorization headers
    const tokenManager = getTokenManager();
    tokenManager.setTokens(accessTokenValue, refreshTokenValue);
  };

  const logout = async () => {
    // Clear all auth state
    setFplTeamId(null);
    setFplUserState(null);
    setAccessToken(null);
    setRefreshTokenState(null);
    
    // Clear AsyncStorage
    await AsyncStorage.multiRemove([
      'fpl-team-id',
      'fpl-user',
      'access_token',
      'refresh_token',
    ]);

    // Also clear TokenManager
    const tokenManager = getTokenManager();
    tokenManager.clearTokens();
  };

  const setCurrentGameweekWrapper = async (gw: number) => {
    setCurrentGameweek(gw);
    await AsyncStorage.setItem('current-gameweek', gw.toString());
  };

  const value = {
    fplTeamId,
    setFplTeamId,
    fplUser,
    setFplUser,
    isAuthenticated: !!(accessToken && fplTeamId),
    isHydrating,
    isLoading: isHydrating,
    currentGameweek,
    setCurrentGameweek: setCurrentGameweekWrapper,
    accessToken,
    refreshToken,
    setTokens,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
