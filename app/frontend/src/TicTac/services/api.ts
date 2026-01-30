import { authenticatedFetch } from '../../globalUtils/authenticatedFetch';
import { UseTokenStore } from '../../userAuth/zustand/useStore';

const getApiBaseUrl = () => {

  return '/api';
};

const API_BASE_URL = getApiBaseUrl();

// Helper to check if a game exists without triggering console errors
const checkActiveGameQuietly = async (playerId: string): Promise<GameState | null> => {
  try {
    const { token } = UseTokenStore.getState();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE_URL}/games/player/${playerId}/active`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    return data.game;
  } catch {
    return null;
  }
};

export interface User {
  id: string;
  username: string;
  rating: number;
}

export interface GameState {
  id: string;
  player1Id: string;
  player2Id: string;
  board: ('X' | 'O' | '')[];
  currentTurn: 'X' | 'O';
  status: 'waiting' | 'active' | 'finished';
  winner: string | null;
  winnerSymbol: 'X' | 'O' | null;
  startedAt: number;
  finishedAt: number | null;
}

export interface UserStats {
  userId: string;
  username: string;
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  rating: number;
  lastPlayed: number | null;
}

export interface GameHistory {
  id: number;
  gameId: string;
  player1Id: string;
  player2Id: string;
  winnerId: string | null;
  isDraw: boolean;
  moves: number;
  duration: number;
  createdAt: number;
}

export class TicTacAPI {
  

  static async GetUserById(userId: string): Promise<{ exists: boolean; user?: User }> {
    const url = `${API_BASE_URL}/users/${userId}`;
    const response = await authenticatedFetch(url, { method: 'GET' });
    
    if (response.status === 404) {
      return { exists: false };
    }
    
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Failed to get user: ${response.status} - ${text}`);
    }

    const data = await response.json();
    return { exists: true, user: data.user };
  }

  static async CheckUserExists(username: string): Promise<{ exists: boolean; user?: User }> {

    const url = `${API_BASE_URL}/users/exists/${encodeURIComponent(username)}`;
    const response = await authenticatedFetch(url, { method: 'GET' });
    
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Failed to check user: ${response.status} - ${text}`);
    }

    return await response.json();
  }

  static async getUserStats(userId: string): Promise<UserStats> {
    const response = await authenticatedFetch(`${API_BASE_URL}/users/${userId}/stats`);
    
    if (!response.ok) throw new Error('Failed to get user stats');
    
    const data = await response.json();
    return data.stats;
  }

  static async getUserHistory(userId: string, limit = 20): Promise<GameHistory[]> {
    const response = await authenticatedFetch(`${API_BASE_URL}/users/${userId}/history?limit=${limit}`);
    
    if (!response.ok) throw new Error('Failed to get user history');
    
    const data = await response.json();
    return data.history;
  }

  static async getLeaderboard(limit = 10): Promise<UserStats[]> {
    const response = await authenticatedFetch(`${API_BASE_URL}/users/leaderboard?limit=${limit}`);
    
    if (!response.ok) throw new Error('Failed to get leaderboard');
    
    const data = await response.json();
    return data.leaderboard;
  }

  
  static async getGame(gameId: string): Promise<GameState> {
    const response = await authenticatedFetch(`${API_BASE_URL}/games/${gameId}`);
    
    if (!response.ok) throw new Error('Failed to get game');
    
    const data = await response.json();
    return data.game;
  }

  static async makeMove(gameId: string, playerId: string, position: number): Promise<GameState> {
    const response = await authenticatedFetch(`${API_BASE_URL}/games/${gameId}/move`, {
      method: 'POST',
      body: JSON.stringify({ playerId, position })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to make move');
    }
    
    const data = await response.json();
    return data.game;
  }

  static async forfeitGame(gameId: string, playerId: string): Promise<GameState> {
    const response = await authenticatedFetch(`${API_BASE_URL}/games/${gameId}/forfeit`, {
      method: 'POST',
      body: JSON.stringify({ playerId })
    });
    
    if (!response.ok) throw new Error('Failed to forfeit game');
    
    const data = await response.json();
    return data.game;
  }

  static async getActiveGame(playerId: string): Promise<GameState | null> {
    return checkActiveGameQuietly(playerId);
  }

  // Matchmaking endpoints
  static async joinMatchmaking(userId: string, username: string, socketId: string): Promise<any> {
    const response = await authenticatedFetch(`${API_BASE_URL}/matchmaking/join`, {
      method: 'POST',
      body: JSON.stringify({ userId, username, socketId })
    });
    
    if (!response.ok) throw new Error('Failed to join matchmaking');
    
    return await response.json();
  }

  static async leaveMatchmaking(userId: string): Promise<void> {
    const response = await authenticatedFetch(`${API_BASE_URL}/matchmaking/leave`, {
      method: 'POST',
      body: JSON.stringify({ userId })
    });
    
    if (!response.ok) throw new Error('Failed to leave matchmaking');
  }

  static async getMatchmakingStatus(): Promise<any> {
    const response = await authenticatedFetch(`${API_BASE_URL}/matchmaking/status`);
    
    if (!response.ok) throw new Error('Failed to get matchmaking status');
    
    return await response.json();
  }
}
