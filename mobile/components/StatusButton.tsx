import React from 'react';
import { TouchableOpacity, Text, View, ActivityIndicator } from 'react-native';
import { Building2, Home, DoorOpen } from 'lucide-react-native';
import { Colors, PresenceStatusConfig } from '../constants/colors';
import type { PresenceStatus } from '../types';

interface StatusButtonProps {
  status: PresenceStatus;
  isActive?: boolean;
  isLoading?: boolean;
  onPress: () => void;
  size?: 'small' | 'medium' | 'large';
}

const iconMap = {
  IN_LAB: Building2,
  WORKING_FROM_HOME: Home,
  OUT: DoorOpen,
};

export function StatusButton({
  status,
  isActive = false,
  isLoading = false,
  onPress,
  size = 'medium',
}: StatusButtonProps) {
  const config = PresenceStatusConfig[status];
  const Icon = iconMap[status];

  const sizeStyles = {
    small: {
      container: 'w-20 h-20 rounded-xl',
      icon: 24,
      text: 'text-xs',
    },
    medium: {
      container: 'w-28 h-28 rounded-2xl',
      icon: 32,
      text: 'text-sm',
    },
    large: {
      container: 'w-32 h-32 rounded-2xl',
      icon: 40,
      text: 'text-base',
    },
  };

  const currentSize = sizeStyles[size];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isLoading}
      activeOpacity={0.7}
      className={`${currentSize.container} items-center justify-center`}
      style={{
        backgroundColor: isActive ? config.color : Colors.card.light,
        borderWidth: 2,
        borderColor: isActive ? config.color : Colors.border.light,
        shadowColor: isActive ? config.color : '#000',
        shadowOffset: { width: 0, height: isActive ? 4 : 2 },
        shadowOpacity: isActive ? 0.3 : 0.1,
        shadowRadius: isActive ? 8 : 4,
        elevation: isActive ? 8 : 2,
      }}
    >
      {isLoading ? (
        <ActivityIndicator color={isActive ? Colors.text.light : config.color} />
      ) : (
        <>
          <Icon
            size={currentSize.icon}
            color={isActive ? Colors.text.light : config.color}
          />
          <Text
            className={`${currentSize.text} font-semibold mt-2`}
            style={{ color: isActive ? Colors.text.light : config.color }}
          >
            {config.shortLabel}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

