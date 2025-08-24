import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useUserTeam, useTeamEntry, useTeamHistory } from '../services/api';

interface TabButtonProps {
  title: string;
  isActive: boolean;
  onPress: () => void;
}

function TabButton({ title, isActive, onPress }: TabButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.tabButton, isActive && styles.tabButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.tabButtonText, isActive && styles.tabButtonTextActive]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

interface CardProps {
  title: string;
  children: React.ReactNode;
  style?: object;
}

function Card({ title, children, style }: CardProps) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function DashboardScreen() {
  const { fplTeamId, currentGameweek } = useAuth();
  const [activeTab, setActiveTab] = useState('my-team');
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: userTeam,
    isLoading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useUserTeam(fplTeamId, currentGameweek);

  const {
    data: teamEntry,
    isLoading: entryLoading,
    refetch: refetchEntry,
  } = useTeamEntry(fplTeamId!);

  const {
    data: teamHistory,
    isLoading: historyLoading,
    refetch: refetchHistory,
  } = useTeamHistory(fplTeamId);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchTeam(), refetchEntry(), refetchHistory()]);
    } finally {
      setRefreshing(false);
    }
  };

  if (teamLoading || entryLoading || historyLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading your team...</Text>
      </View>
    );
  }

  if (teamError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error loading team data</Text>
        <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Fantasy PL</Text>
        <Text style={styles.gameweekText}>Gameweek {currentGameweek}</Text>
      </View>

      {/* Team Value Section */}
      <View style={styles.valueSection}>
        <View style={styles.valueCard}>
          <Text style={styles.valueAmount}>£{userTeam?.totalValue || 100.0}m</Text>
          <Text style={styles.valueLabel}>Team Value</Text>
        </View>
        <View style={styles.valueCard}>
          <Text style={styles.valueAmount}>£{userTeam?.bank || 0.0}m</Text>
          <Text style={styles.valueLabel}>In Bank</Text>
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TabButton
          title="My Team"
          isActive={activeTab === 'my-team'}
          onPress={() => setActiveTab('my-team')}
        />
        <TabButton
          title="Points"
          isActive={activeTab === 'points'}
          onPress={() => setActiveTab('points')}
        />
        <TabButton
          title="Transfers"
          isActive={activeTab === 'transfers'}
          onPress={() => setActiveTab('transfers')}
        />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'my-team' && (
          <MyTeamTab userTeam={userTeam} />
        )}
        {activeTab === 'points' && (
          <PointsTab teamEntry={teamEntry} teamHistory={teamHistory} currentGameweek={currentGameweek} />
        )}
        {activeTab === 'transfers' && (
          <TransfersTab userTeam={userTeam} />
        )}
      </ScrollView>
    </View>
  );
}

function MyTeamTab({ userTeam }: { userTeam: any }) {
  if (!userTeam) {
    return (
      <Card title="My Team">
        <Text style={styles.emptyText}>No team data available</Text>
      </Card>
    );
  }

  return (
    <View>
      <Card title={`Formation (${userTeam.formation || '3-5-2'})`}>
        <Text style={styles.formationText}>
          Your team is set up in a {userTeam.formation || '3-5-2'} formation
        </Text>
        <View style={styles.chipContainer}>
          {userTeam.chips?.wildcard && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>Wildcard</Text>
            </View>
          )}
          {userTeam.chips?.freeHit && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>Free Hit</Text>
            </View>
          )}
          {userTeam.chips?.benchBoost && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>Bench Boost</Text>
            </View>
          )}
          {userTeam.chips?.tripleCaptain && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>Triple Captain</Text>
            </View>
          )}
        </View>
      </Card>

      <Card title="Team Overview">
        <View style={styles.overviewRow}>
          <Text style={styles.overviewLabel}>Captain:</Text>
          <Text style={styles.overviewValue}>Player #{userTeam.captain}</Text>
        </View>
        <View style={styles.overviewRow}>
          <Text style={styles.overviewLabel}>Vice Captain:</Text>
          <Text style={styles.overviewValue}>Player #{userTeam.viceCaptain}</Text>
        </View>
        <View style={styles.overviewRow}>
          <Text style={styles.overviewLabel}>Free Transfers:</Text>
          <Text style={styles.overviewValue}>{userTeam.freeTransfers || 1}</Text>
        </View>
      </Card>
    </View>
  );
}

function PointsTab({ teamEntry, teamHistory, currentGameweek }: { teamEntry: any; teamHistory: any; currentGameweek: number }) {
  const currentGameweekData = teamHistory?.current?.find((gw: any) => gw.event === currentGameweek);
  const gameweekPoints = currentGameweekData?.points || 0;
  const totalPoints = teamEntry?.summary_overall_points || 0;
  const overallRank = teamEntry?.summary_overall_rank || 0;

  return (
    <View>
      <Card title={`Gameweek ${currentGameweek} Points`}>
        <Text style={styles.pointsValue}>{gameweekPoints}</Text>
        <Text style={styles.pointsLabel}>Points This Week</Text>
      </Card>

      <Card title="Season Summary">
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Overall Rank</Text>
          <Text style={styles.summaryValue}>{overallRank ? overallRank.toLocaleString() : '-'}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Points</Text>
          <Text style={styles.summaryValue}>{totalPoints}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Gameweeks Played</Text>
          <Text style={styles.summaryValue}>{teamHistory?.current?.length || 0}</Text>
        </View>
      </Card>
    </View>
  );
}

function TransfersTab({ userTeam }: { userTeam: any }) {
  return (
    <View>
      <Card title="Free Transfers">
        <Text style={styles.transfersText}>
          You have {userTeam?.freeTransfers || 1} free transfer{userTeam?.freeTransfers !== 1 ? 's' : ''} available.
        </Text>
        <Text style={styles.transfersNote}>
          Additional transfers cost 4 points each.
        </Text>
        <TouchableOpacity style={styles.transferButton}>
          <Text style={styles.transferButtonText}>Make Transfer</Text>
        </TouchableOpacity>
      </Card>

      <Card title="Transfer Suggestions">
        <View style={styles.suggestion}>
          <Text style={styles.suggestionTitle}>Popular Transfer</Text>
          <Text style={styles.suggestionText}>Haaland → Salah</Text>
          <Text style={styles.suggestionStat}>45% doing</Text>
        </View>
        <View style={styles.suggestion}>
          <Text style={styles.suggestionTitle}>Rising in Price</Text>
          <Text style={styles.suggestionText}>Saka (Arsenal)</Text>
          <Text style={styles.suggestionStat}>+0.1m</Text>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 18,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  gameweekText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  valueSection: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  valueCard: {
    flex: 1,
    alignItems: 'center',
  },
  valueAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  valueLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: '#007AFF',
  },
  tabButtonText: {
    fontSize: 16,
    color: '#6b7280',
  },
  tabButtonTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    paddingVertical: 20,
  },
  formationText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  chipText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  overviewLabel: {
    fontSize: 16,
    color: '#6b7280',
  },
  overviewValue: {
    fontSize: 16,
    color: '#1a1a1a',
    fontWeight: '500',
  },
  pointsValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    textAlign: 'center',
  },
  pointsLabel: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#6b7280',
  },
  summaryValue: {
    fontSize: 16,
    color: '#1a1a1a',
    fontWeight: '600',
  },
  transfersText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
  },
  transfersNote: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  transferButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  transferButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  suggestion: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1a1a1a',
  },
  suggestionText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  suggestionStat: {
    fontSize: 12,
    color: '#059669',
    marginTop: 4,
    fontWeight: '500',
  },
});
