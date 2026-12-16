import React from 'react';
import { View, Text } from 'react-native';
import { PresenceStatusConfig, Colors } from '../constants/colors';
import type { PresenceStatus } from '../types';

interface StatusBadgeProps {
  status: PresenceStatus;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
}

export function StatusBadge({
  status,
  size = 'medium',
  showLabel = true,
}: StatusBadgeProps) {
  const config = PresenceStatusConfig[status];

  const sizeStyles = {
    small: {
      dot: 'w-2 h-2',
      container: 'px-2 py-0.5',
      text: 'text-xs',
    },
    medium: {
      dot: 'w-2.5 h-2.5',
      container: 'px-3 py-1',
      text: 'text-sm',
    },
    large: {
      dot: 'w-3 h-3',
      container: 'px-4 py-1.5',
      text: 'text-base',
    },
  };

  const currentSize = sizeStyles[size];

  if (!showLabel) {
    return (
      <View
        className={`${currentSize.dot} rounded-full`}
        style={{ backgroundColor: config.color }}
      />
    );
  }

  return (
    <View
      className={`${currentSize.container} rounded-full flex-row items-center`}
      style={{ backgroundColor: `${config.color}20` }}
    >
      <View
        className={`${currentSize.dot} rounded-full mr-1.5`}
        style={{ backgroundColor: config.color }}
      />
      <Text
        className={`${currentSize.text} font-medium`}
        style={{ color: config.color }}
      >
        {config.shortLabel}
      </Text>
    </View>
  );
}

