import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend API base URL - you'll need to update this with your actual backend URL
const API_BASE_URL = 'http://localhost:18000/api'; // Update this!

// Global logout function that can be called from anywhere
let globalLogout: (() => void) | null = null;

// Function to set the global logout function
export const setGlobalLogout = (logoutFn: () => void) => {
  globalLogout = logoutFn;
};

// Custom error class for unauthorized access
export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

// Token management
class TokenManager {
  private static instance: TokenManager;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  private constructor() {
    // Tokens will be loaded asynchronously in React Native
    this.loadTokensFromStorage();
  }

  private async loadTokensFromStorage() {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        AsyncStorage.getItem('access_token'),
        AsyncStorage.getItem('refresh_token'),
      ]);
      this.accessToken = accessToken;
      this.refreshToken = refreshToken;
    } catch (error) {
      console.error('Failed to load tokens from storage', error);
    }
  }

  static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  async setTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    try {
      await AsyncStorage.setItem('access_token', accessToken);
      await AsyncStorage.setItem('refresh_token', refreshToken);
    } catch (error) {
      console.error('Failed to save tokens to storage', error);
    }
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getRefreshToken(): string | null {
    return this.refreshToken;
  }

  async clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    try {
      await AsyncStorage.multiRemove(['access_token', 'refresh_token']);
    } catch (error) {
      console.error('Failed to clear tokens from storage', error);
    }
  }
}

const tokenManager = TokenManager.getInstance();

// Export function to access TokenManager from other modules
export const getTokenManager = () => tokenManager;

// Helper function to refresh access token
const refreshAccessToken = async (): Promise<boolean> => {
  const refreshToken = tokenManager.getRefreshToken();
  if (!refreshToken) {
    return false;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (response.ok) {
      const data = await response.json();
      await tokenManager.setTokens(data.access_token, data.refresh_token);
      return true;
    }
  } catch (error) {
    console.error('Token refresh failed:', error);
  }

  return false;
};

// Helper function to handle authentication errors and logout
const handleAuthError = async (status: number) => {
  if (status === 401) {
    console.warn(`Authentication error (${status}): Logging out user`);

    // Clear tokens immediately
    await tokenManager.clearTokens();

    // Call global logout function if available
    if (globalLogout) {
      globalLogout();
    }

    throw new UnauthorizedError('User not authenticated');
  }
};

// Helper function to make API requests to our FastAPI backend
const fetchFromBackend = async (
  endpoint: string,
  options: RequestInit = {},
) => {
  const url = `${API_BASE_URL}/${endpoint.replace(/^\//, '')}`;

  // Prepare headers with JWT token
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Add Authorization header if we have an access token
  const accessToken = tokenManager.getAccessToken();
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const defaultOptions: RequestInit = {
    headers,
    ...options,
  };

  let response = await fetch(url, defaultOptions);

  // If we get a 401 and have a refresh token, try to refresh
  if (response.status === 401 && tokenManager.getRefreshToken()) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      // Retry the request with new token
      const newAccessToken = tokenManager.getAccessToken();
      if (newAccessToken) {
        headers.Authorization = `Bearer ${newAccessToken}`;
        response = await fetch(url, { ...defaultOptions, headers });
      }
    }
  }

  // Handle authentication errors (401)
  if (response.status === 401) {
    await handleAuthError(response.status);
  }

  if (!response.ok) {
    // Check if the error response contains authentication-related messages
    try {
      const errorData = await response.json();
      if (
        errorData.detail &&
        (errorData.detail.includes('authentication') ||
          errorData.detail.includes('authorization') ||
          errorData.detail.includes('token') ||
          errorData.detail.includes('unauthorized') ||
          errorData.detail.includes('forbidden'))
      ) {
        await handleAuthError(response.status);
      }
    } catch {
      // If we can't parse the error response, continue with normal error handling
    }

    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
};

// Shared bootstrap data cache to avoid multiple API calls
let bootstrapCache: {
  data: Record<string, unknown>;
  timestamp: number;
} | null = null;
const BOOTSTRAP_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const getCachedBootstrapData = async () => {
  const now = Date.now();

  // Return cached data if it's still fresh
  if (bootstrapCache && now - bootstrapCache.timestamp < BOOTSTRAP_CACHE_TTL) {
    return bootstrapCache.data;
  }

  // Fetch fresh data and cache it
  const data = await fetchFromBackend('fpl/bootstrap-static/');
  bootstrapCache = { data, timestamp: now };
  return data;
};

// API functions using FastAPI backend
export const api = {
  // General FPL Data
  getBootstrapStatic: async () => {
    return getCachedBootstrapData();
  },

  // Gameweeks - extract from bootstrap-static
  getGameweeks: async () => {
    const data = await getCachedBootstrapData();
    return data.events; // FPL API calls gameweeks "events"
  },

  getCurrentGameweek: async () => {
    const data = await getCachedBootstrapData();
    return (
      data.events.find(
        (gw: { is_current: boolean; is_next: boolean }) =>
          gw.is_current || gw.is_next,
      ) || null
    );
  },

  // Players - extract from bootstrap-static
  getPlayers: async () => {
    const data = await getCachedBootstrapData();
    return data.elements; // FPL API calls players "elements"
  },

  getPlayerById: async (id: number) => {
    return fetchFromBackend(`element-summary/${id}/`);
  },

  // Teams/Clubs - extract from bootstrap-static
  getTeams: async () => {
    const data = await getCachedBootstrapData();
    return data.teams;
  },

  // Fixtures
  getFixtures: async (gameweek?: number) => {
    if (gameweek) {
      return fetchFromBackend(`fpl/fixtures/?event=${gameweek}`);
    }
    return fetchFromBackend('fpl/fixtures/');
  },

  // Future fixtures for FDR
  getFutureFixtures: async () => {
    return fetchFromBackend('fpl/fixtures/?future=1');
  },

  // User Authentication
  login: async (credentials: { login: string; password: string }) => {
    return fetchFromBackend('auth/login/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  register: async (credentials: { login: string; password: string }) => {
    return fetchFromBackend('auth/register/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  logout: async () => {
    return fetchFromBackend('auth/logout/', {
      method: 'POST',
    });
  },

  getCurrentUser: async () => {
    return fetchFromBackend('auth/me/');
  },

  // User Team
  getUserTeam: async (teamId: number) => {
    return fetchFromBackend(`fpl/my-team/${teamId}/`);
  },

  getTeamEntry: async (teamId: number) => {
    return fetchFromBackend(`fpl/entry/${teamId}/`);
  },

  getTeamHistory: async (teamId: number) => {
    return fetchFromBackend(`fpl/entry/${teamId}/history/`);
  },

  updateUserTeam: async ({
    teamId,
    teamData,
  }: {
    teamId: number;
    teamData: Record<string, unknown>;
  }) => {
    return fetchFromBackend(`fpl/my-team/${teamId}/`, {
      method: 'POST',
      body: JSON.stringify(teamData),
    });
  },

  // Gameweek live data
  getLiveGameweekData: async (gameweek: number) => {
    return fetchFromBackend(`fpl/event/${gameweek}/live/`);
  },

  // Team picks for specific gameweek
  getTeamPicks: async (teamId: number, gameweek: number) => {
    return fetchFromBackend(`fpl/entry/${teamId}/event/${gameweek}/picks/`);
  },

  // League functions
  getLeagueStandings: async (leagueId: number) => {
    return fetchFromBackend(`fpl/leagues-classic/${leagueId}/standings/`);
  },

  // Premier League articles
  getFPLArticles: async (offset = 0, limit = 10) => {
    const params = new URLSearchParams({
      offset: offset.toString(),
      limit: limit.toString(),
    });
    return fetchFromBackend(`fpl/articles/?${params}`);
  },
};

// React Query hooks - now using FastAPI backend
export const useGameweeks = () => {
  return useQuery({
    queryKey: ['gameweeks'],
    queryFn: api.getGameweeks,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useCurrentGameweek = () => {
  return useQuery({
    queryKey: ['current-gameweek'],
    queryFn: api.getCurrentGameweek,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const usePlayers = () => {
  return useQuery({
    queryKey: ['players'],
    queryFn: async () => {
      // Use single bootstrap call to get both players and teams data
      const bootstrapData = await api.getBootstrapStatic();
      const rawData = bootstrapData.elements;
      const teamsData = bootstrapData.teams;
      // Transform FPL API response to frontend format
      // Note: You'll need to implement transformPlayersData function
      return { players: rawData, teams: teamsData };
    },
    staleTime: 10 * 60 * 1000, // 10 minutes - players don't change often
  });
};

export const useTeams = () => {
  return useQuery({
    queryKey: ['teams'],
    queryFn: api.getTeams,
    staleTime: 60 * 60 * 1000, // 1 hour - teams rarely change
  });
};

// User team hooks
export const useUserTeam = (teamId?: number | null, gameweek?: number) => {
  return useQuery({
    queryKey: ['user-team', teamId, gameweek],
    queryFn: async () => {
      const rawData = await api.getUserTeam(teamId!);
      // Note: You'll need to implement transformTeamData function
      return rawData;
    },
    enabled: !!teamId, // Only run when teamId is provided
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: (failureCount, error) => {
      // Don't retry on 401 errors
      if (error instanceof UnauthorizedError) {
        return false;
      }
      // Retry other errors once
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff up to 30s
  });
};

export const useTeamEntry = (teamId: number) => {
  return useQuery({
    queryKey: ['team-entry', teamId],
    queryFn: () => api.getTeamEntry(teamId),
    enabled: !!teamId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useTeamHistory = (teamId?: number | null) => {
  return useQuery({
    queryKey: ['team-history', teamId],
    queryFn: () => api.getTeamHistory(teamId!),
    enabled: !!teamId,
    staleTime: 10 * 60 * 1000, // 10 minutes - history doesn't change often
  });
};

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.login,
    onSuccess: () => {
      // Refetch user data after successful login
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
    },
  });
};

export const useFixtures = (gameweek?: number) => {
  return useQuery({
    queryKey: ['fixtures', gameweek],
    queryFn: () => api.getFixtures(gameweek),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useFPLArticles = (offset = 0, limit = 10) => {
  return useQuery({
    queryKey: ['fpl-articles', offset, limit],
    queryFn: () => api.getFPLArticles(offset, limit),
    staleTime: 10 * 60 * 1000, // 10 minutes - articles don't change very frequently
    retry: 3,
  });
};
