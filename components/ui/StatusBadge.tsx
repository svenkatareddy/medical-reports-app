import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ReportStatus } from '@/types';
import { colors, spacing, borderRadius, fontSize, fontWeight } from '@/constants/theme';

interface StatusBadgeProps {
  status: ReportStatus;
}

const statusConfig: Record<
  ReportStatus,
  { label: string; backgroundColor: string; textColor: string }
> = {
  PENDING_UPLOAD: {
    label: 'Pending Upload',
    backgroundColor: '#F1F5F9',
    textColor: colors.textSecondary,
  },
  PROCESSING: {
    label: 'Processing',
    backgroundColor: colors.warningLight,
    textColor: '#92400E',
  },
  EXTRACTED: {
    label: 'Extracted',
    backgroundColor: colors.primaryLight,
    textColor: colors.primaryDark,
  },
  CONFIRMED: {
    label: 'Confirmed',
    backgroundColor: colors.secondaryLight,
    textColor: '#065F46',
  },
  FAILED: {
    label: 'Failed',
    backgroundColor: colors.dangerLight,
    textColor: '#991B1B',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <View style={[styles.badge, { backgroundColor: config.backgroundColor }]}>
      <Text style={[styles.text, { color: config.textColor }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs - 1,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    letterSpacing: 0.3,
  },
});
