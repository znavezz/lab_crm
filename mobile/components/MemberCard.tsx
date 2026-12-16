import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { AvatarWithStatus } from './AvatarWithStatus';
import { StatusBadge } from './StatusBadge';
import { Colors } from '../constants/colors';
import type { Member } from '../types';

interface MemberCardProps {
  member: Member;
  onPress?: () => void;
  showLastUpdate?: boolean;
}

export function MemberCard({
  member,
  onPress,
  showLastUpdate = true,
}: MemberCardProps) {
  // Format time since last update
  const formatTimeSince = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const roleLabels: Record<string, string> = {
    PI: 'Principal Investigator',
    STUDENT: 'Student',
    LAB_MANAGER: 'Lab Manager',
    RESEARCHER: 'Researcher',
    ADVISOR: 'Advisor',
    INTERN: 'Intern',
    CONTRACTOR: 'Contractor',
    GUEST: 'Guest',
    ALUMNI: 'Alumni',
    OTHER: 'Other',
  };

  const Content = (
    <View
      className="flex-row items-center p-4 rounded-2xl mb-3"
      style={{
        backgroundColor: Colors.card.light,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 1,
      }}
    >
      <AvatarWithStatus
        name={member.name}
        photoUrl={member.photoUrl}
        status={member.presenceStatus}
        size="medium"
      />
      <View className="flex-1 ml-4">
        <Text
          className="text-base font-semibold"
          style={{ color: Colors.text.primary }}
          numberOfLines={1}
        >
          {member.name}
        </Text>
        <Text
          className="text-sm"
          style={{ color: Colors.text.secondary }}
          numberOfLines={1}
        >
          {member.role ? roleLabels[member.role] || member.role : 'Member'}
        </Text>
        {showLastUpdate && (
          <Text
            className="text-xs mt-0.5"
            style={{ color: Colors.text.muted }}
          >
            {formatTimeSince(member.presenceUpdatedAt)}
          </Text>
        )}
      </View>
      <StatusBadge status={member.presenceStatus} size="small" />
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {Content}
      </TouchableOpacity>
    );
  }

  return Content;
}

