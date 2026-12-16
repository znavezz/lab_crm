import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStatus } from '../../contexts/StatusContext';

const Colors = {
  background: '#F2F2F2',
  card: '#FFFFFF',
  text: { primary: '#1a1a1a', secondary: '#6b7280', muted: '#9ca3af' },
  status: { inLab: '#86D66F', wfh: '#DEAD71', out: '#D65C5C' },
};

export default function TeamScreen() {
  const { teamMembers } = useStatus();

  const getStatusColor = (status: string) => {
    if (status === 'IN_LAB') return Colors.status.inLab;
    if (status === 'WORKING_FROM_HOME') return Colors.status.wfh;
    return Colors.status.out;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {teamMembers.map((member) => (
          <View key={member.id} style={styles.memberCard}>
            <View style={[styles.avatar, { backgroundColor: getStatusColor(member.presenceStatus) }]}>
              <Text style={styles.avatarText}>
                {member.name.split(' ').map(n => n[0]).join('')}
              </Text>
            </View>
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>{member.name}</Text>
              <Text style={styles.memberRole}>{member.role || 'Member'}</Text>
            </View>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(member.presenceStatus) }]} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollView: { flex: 1, padding: 16 },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 16, fontWeight: '600', color: Colors.text.primary },
  memberRole: { fontSize: 14, color: Colors.text.secondary, marginTop: 2 },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
});
