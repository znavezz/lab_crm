import React from 'react';
import { View, Text, Image } from 'react-native';
import { PresenceStatusConfig, Colors } from '../constants/colors';
import type { PresenceStatus } from '../types';

interface AvatarWithStatusProps {
  name: string;
  photoUrl?: string | null;
  status: PresenceStatus;
  size?: 'small' | 'medium' | 'large';
}

export function AvatarWithStatus({
  name,
  photoUrl,
  status,
  size = 'medium',
}: AvatarWithStatusProps) {
  const config = PresenceStatusConfig[status];

  // Get initials from name
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sizeStyles = {
    small: {
      container: 'w-10 h-10',
      text: 'text-sm',
      statusDot: 'w-3 h-3 -bottom-0.5 -right-0.5',
    },
    medium: {
      container: 'w-14 h-14',
      text: 'text-lg',
      statusDot: 'w-4 h-4 -bottom-0.5 -right-0.5',
    },
    large: {
      container: 'w-20 h-20',
      text: 'text-2xl',
      statusDot: 'w-5 h-5 -bottom-1 -right-1',
    },
  };

  const currentSize = sizeStyles[size];

  return (
    <View className="relative">
      <View
        className={`${currentSize.container} rounded-full items-center justify-center overflow-hidden`}
        style={{ backgroundColor: Colors.primary.light }}
      >
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <Text
            className={`${currentSize.text} font-semibold`}
            style={{ color: Colors.text.light }}
          >
            {initials}
          </Text>
        )}
      </View>
      {/* Status indicator dot */}
      <View
        className={`absolute ${currentSize.statusDot} rounded-full border-2`}
        style={{
          backgroundColor: config.color,
          borderColor: Colors.card.light,
        }}
      />
    </View>
  );
}

