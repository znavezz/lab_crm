import React from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStatus } from '../../contexts/StatusContext';
import type { PresenceStatus } from '../../types';

const Colors = {
  background: '#F2F2F2',
  card: '#FFFFFF',
  text: {
    primary: '#1a1a1a',
    secondary: '#6b7280',
    muted: '#9ca3af',
  },
  status: {
    inLab: '#86D66F',
    wfh: '#DEAD71',
    out: '#D65C5C',
  },
};

const StatusConfig: Record<PresenceStatus, { label: string; color: string; emoji: string }> = {
  IN_LAB: { label: 'In Lab', color: Colors.status.inLab, emoji: '🧬' },
  WORKING_FROM_HOME: { label: 'Working from Home', color: Colors.status.wfh, emoji: '🏠' },
  OUT: { label: 'Out', color: Colors.status.out, emoji: '🚪' },
};

export default function HomeScreen() {
  const { currentUser, teamMembers, updateStatus, refreshTeam } = useStatus();
  const [refreshing, setRefreshing] = React.useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleStatusChange = async (status: PresenceStatus) => {
    await updateStatus(status);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshTeam();
    setRefreshing(false);
  };

  const statusCounts = {
    IN_LAB: teamMembers.filter(m => m.presenceStatus === 'IN_LAB').length,
    WORKING_FROM_HOME: teamMembers.filter(m => m.presenceStatus === 'WORKING_FROM_HOME').length,
    OUT: teamMembers.filter(m => m.presenceStatus === 'OUT').length,
  };

  const firstName = currentUser?.name.split(' ')[0] || 'there';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Greeting */}
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle}>
            {getGreeting()}, {firstName}!
          </Text>
          <Text style={styles.greetingSubtitle}>
            How are you working today?
          </Text>
        </View>

        {/* Current Status */}
        {currentUser && (
          <View style={styles.statusCard}>
            <Text style={styles.sectionLabel}>YOUR CURRENT STATUS</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusIcon, { backgroundColor: StatusConfig[currentUser.presenceStatus].color }]}>
                <Text style={styles.statusEmoji}>
                  {StatusConfig[currentUser.presenceStatus].emoji}
                </Text>
              </View>
              <View style={styles.statusInfo}>
                <Text style={styles.statusLabel}>
                  {StatusConfig[currentUser.presenceStatus].label}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Status Buttons */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>UPDATE YOUR STATUS</Text>
          <View style={styles.buttonRow}>
            {(['IN_LAB', 'WORKING_FROM_HOME', 'OUT'] as PresenceStatus[]).map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusButton,
                  { 
                    backgroundColor: currentUser?.presenceStatus === status 
                      ? StatusConfig[status].color 
                      : '#E5E7EB',
                  },
                ]}
                onPress={() => handleStatusChange(status)}
              >
                <Text style={styles.buttonEmoji}>{StatusConfig[status].emoji}</Text>
                <Text style={[
                  styles.buttonLabel,
                  { color: currentUser?.presenceStatus === status ? '#FFF' : Colors.text.primary }
                ]}>
                  {status === 'IN_LAB' ? 'Lab' : status === 'WORKING_FROM_HOME' ? 'Home' : 'Out'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Team Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>TEAM OVERVIEW</Text>
          <View style={styles.countRow}>
            <View style={[styles.countCard, { backgroundColor: `${Colors.status.inLab}20` }]}>
              <Text style={[styles.countNumber, { color: Colors.status.inLab }]}>
                {statusCounts.IN_LAB}
              </Text>
              <Text style={[styles.countLabel, { color: Colors.status.inLab }]}>In Lab</Text>
            </View>
            <View style={[styles.countCard, { backgroundColor: `${Colors.status.wfh}20` }]}>
              <Text style={[styles.countNumber, { color: Colors.status.wfh }]}>
                {statusCounts.WORKING_FROM_HOME}
              </Text>
              <Text style={[styles.countLabel, { color: Colors.status.wfh }]}>Home</Text>
            </View>
            <View style={[styles.countCard, { backgroundColor: `${Colors.status.out}20` }]}>
              <Text style={[styles.countNumber, { color: Colors.status.out }]}>
                {statusCounts.OUT}
              </Text>
              <Text style={[styles.countLabel, { color: Colors.status.out }]}>Out</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  greeting: {
    marginTop: 24,
    marginBottom: 32,
  },
  greetingTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  greetingSubtitle: {
    fontSize: 16,
    color: Colors.text.secondary,
    marginTop: 4,
  },
  statusCard: {
    backgroundColor: Colors.card,
    padding: 20,
    borderRadius: 24,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.muted,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  statusEmoji: {
    fontSize: 28,
  },
  statusInfo: {
    flex: 1,
  },
  statusLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  section: {
    marginBottom: 32,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  buttonEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  buttonLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  countCard: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  countNumber: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  countLabel: {
    fontSize: 12,
    marginTop: 4,
  },
});
