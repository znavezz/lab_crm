import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Platform, AppState, AppStateStatus } from 'react-native';
import type { Member, PresenceStatus, StatusContextType } from '../types';
import { graphqlQuery } from '../lib/apollo-client';

// App Groups storage for iOS widget communication
let ExtensionStorage: typeof import('@bacons/apple-targets').ExtensionStorage | null = null;
let widgetStorage: InstanceType<typeof import('@bacons/apple-targets').ExtensionStorage> | null = null;

const APP_GROUP_ID = 'group.com.labcrm.presence.widget';

// Initialize widget storage on iOS
async function initWidgetStorage() {
  if (Platform.OS === 'ios') {
    try {
      const module = await import('@bacons/apple-targets');
      ExtensionStorage = module.ExtensionStorage;
      widgetStorage = new ExtensionStorage(APP_GROUP_ID);
    } catch (error) {
      console.log('Widget storage not available:', error);
    }
  }
}

// Read status from widget storage (for syncing widget changes back to app)
function readStatusFromWidget(): PresenceStatus | null {
  if (Platform.OS !== 'ios' || !widgetStorage) {
    return null;
  }
  
  try {
    const status = widgetStorage.getString('currentStatus');
    if (status === 'IN_LAB' || status === 'WORKING_FROM_HOME' || status === 'OUT') {
      return status as PresenceStatus;
    }
  } catch (error) {
    console.log('Failed to read widget status:', error);
  }
  return null;
}

// Sync status to widget
async function syncStatusToWidget(status: PresenceStatus, userName: string) {
  if (Platform.OS !== 'ios' || !widgetStorage || !ExtensionStorage) {
    return;
  }
  
  try {
    widgetStorage.set('currentStatus', status);
    widgetStorage.set('userName', userName);
    widgetStorage.set('lastUpdated', new Date().toISOString());
    
    // Request widget refresh
    ExtensionStorage.reloadWidget();
  } catch (error) {
    console.error('Failed to sync status to widget:', error);
  }
}

// GraphQL Queries
const GET_TEAM_PRESENCE = `
  query GetTeamPresence {
    Members {
      id
      name
      photoUrl
      role
      rank
      status
      presenceStatus
      presenceUpdatedAt
      presenceNote
    }
  }
`;

const UPDATE_MEMBER_PRESENCE = `
  mutation UpdateMemberPresence($memberId: String!, $presenceStatus: PresenceStatus!, $presenceNote: String) {
    update_Member_by_pk(
      pk_columns: { id: $memberId }
      _set: {
        presenceStatus: $presenceStatus
        presenceNote: $presenceNote
      }
    ) {
      id
      presenceStatus
      presenceUpdatedAt
      presenceNote
    }
  }
`;

// Fallback mock data when API is unavailable
const MOCK_MEMBERS: Member[] = [
  {
    id: '1',
    name: 'Erez Levanon',
    role: 'PI',
    rank: 'PROFESSOR',
    presenceStatus: 'IN_LAB',
    presenceUpdatedAt: new Date().toISOString(),
    photoUrl: null,
  },
  {
    id: '2',
    name: 'Nave Zehoray',
    role: 'STUDENT',
    rank: 'BSc',
    presenceStatus: 'WORKING_FROM_HOME',
    presenceUpdatedAt: new Date().toISOString(),
    photoUrl: null,
  },
  {
    id: '3',
    name: 'David Gorelik',
    role: 'STUDENT',
    rank: 'MSc',
    presenceStatus: 'IN_LAB',
    presenceUpdatedAt: new Date().toISOString(),
    photoUrl: null,
  },
];

// TODO: Replace with actual current user ID from auth
const CURRENT_USER_ID = '2'; // Nave Zehoray for testing

const StatusContext = createContext<StatusContextType | undefined>(undefined);

export function StatusProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<Member | null>(null);
  const [teamMembers, setTeamMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isUsingMockData, setIsUsingMockData] = useState<boolean>(false);

  // Fetch team data from API
  const fetchTeamData = useCallback(async () => {
    try {
      setError(null);
      
      const data = await graphqlQuery<{ Members: (Member & { status?: string })[] }>(GET_TEAM_PRESENCE);
      
      if (data.Members && data.Members.length > 0) {
        // Filter active members only
        const activeMembers = data.Members.filter(m => m.status === 'ACTIVE');
        setTeamMembers(activeMembers);
        setIsUsingMockData(false);
        
        // Find current user - for demo, use first student or first member
        const user = activeMembers.find(m => m.role === 'STUDENT') || activeMembers[0];
        setCurrentUser(user);
        
        // Sync to widget
        if (user) {
          await syncStatusToWidget(user.presenceStatus, user.name);
        }
      } else {
        throw new Error('No members found');
      }
    } catch (err) {
      console.log('API error, using mock data:', err);
      setError('Using offline data');
      setIsUsingMockData(true);
      setTeamMembers(MOCK_MEMBERS);
      setCurrentUser(MOCK_MEMBERS.find(m => m.id === CURRENT_USER_ID) || MOCK_MEMBERS[0]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check for widget status changes when app comes to foreground
  const checkWidgetStatusSync = useCallback(async () => {
    if (!currentUser) return;
    
    const widgetStatus = readStatusFromWidget();
    if (widgetStatus && widgetStatus !== currentUser.presenceStatus) {
      console.log('Widget status changed, syncing to app:', widgetStatus);
      // Update the backend with the widget's status
      await updateStatus(widgetStatus);
    }
  }, [currentUser]);

  // Initialize widget storage and fetch data on mount
  useEffect(() => {
    initWidgetStorage().then(() => {
      fetchTeamData();
    });
  }, [fetchTeamData]);

  // Listen for app state changes to sync widget status
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App came to foreground - check if widget changed status
        checkWidgetStatusSync();
        // Also refresh data
        fetchTeamData();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [checkWidgetStatusSync, fetchTeamData]);

  const updateStatus = async (status: PresenceStatus, note?: string) => {
    if (!currentUser) return;
    
    // Optimistic update
    const updatedUser: Member = {
      ...currentUser,
      presenceStatus: status,
      presenceUpdatedAt: new Date().toISOString(),
      presenceNote: note || null,
    };

    setCurrentUser(updatedUser);
    setTeamMembers(prev =>
      prev.map(m => (m.id === currentUser.id ? updatedUser : m))
    );

    // Sync to iOS widget immediately
    await syncStatusToWidget(status, updatedUser.name);

    // Update backend if not using mock data
    if (!isUsingMockData) {
      try {
        await graphqlQuery(UPDATE_MEMBER_PRESENCE, {
          memberId: currentUser.id,
          presenceStatus: status,
          presenceNote: note || null,
        });
      } catch (err) {
        console.error('Failed to update status on server:', err);
        // Status is already updated optimistically, just log the error
      }
    }
  };

  const refreshTeam = async () => {
    setIsLoading(true);
    await fetchTeamData();
  };

  return (
    <StatusContext.Provider
      value={{
        currentUser,
        teamMembers,
        isLoading,
        error,
        updateStatus,
        refreshTeam,
      }}
    >
      {children}
    </StatusContext.Provider>
  );
}

export function useStatus() {
  const context = useContext(StatusContext);
  if (context === undefined) {
    throw new Error('useStatus must be used within a StatusProvider');
  }
  return context;
}
