import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Finding } from '@/types';
import { colors, spacing, borderRadius, fontSize, fontWeight } from '@/constants/theme';

interface FindingRowProps {
  finding: Finding;
}

type FlagConfig = {
  badgeColor: string;
  textColor: string;
  rowBackground: string;
  valueColor: string;
  label: string;
};

const flagConfig: Record<string, FlagConfig> = {
  CRITICAL: {
    badgeColor: colors.dangerLight,
    textColor: '#991B1B',
    rowBackground: '#FFF5F5',
    valueColor: colors.danger,
    label: 'CRITICAL',
  },
  HIGH: {
    badgeColor: '#FFEDD5',
    textColor: '#9A3412',
    rowBackground: '#FFFBF5',
    valueColor: '#EA580C',
    label: 'HIGH',
  },
  LOW: {
    badgeColor: colors.warningLight,
    textColor: '#92400E',
    rowBackground: '#FFFEF0',
    valueColor: colors.warning,
    label: 'LOW',
  },
  NORMAL: {
    badgeColor: colors.secondaryLight,
    textColor: '#065F46',
    rowBackground: '#F8FFFC',
    valueColor: colors.secondary,
    label: 'NORMAL',
  },
};

const defaultConfig: FlagConfig = {
  badgeColor: '#F1F5F9',
  textColor: colors.textSecondary,
  rowBackground: colors.surface,
  valueColor: colors.textPrimary,
  label: 'N/A',
};

export function FindingRow({ finding }: FindingRowProps) {
  const config = finding.flag ? (flagConfig[finding.flag] ?? defaultConfig) : defaultConfig;

  return (
    <View style={[styles.row, { backgroundColor: config.rowBackground }]}>
      <View style={styles.labelContainer}>
        <Text style={styles.label}>{finding.label}</Text>
        {finding.referenceRange ? (
          <Text style={styles.reference}>Ref: {finding.referenceRange}</Text>
        ) : null}
      </View>

      <View style={styles.rightSide}>
        <Text style={[styles.value, { color: config.valueColor }]}>
          {finding.value}
          {finding.unit ? (
            <Text style={styles.unit}> {finding.unit}</Text>
          ) : null}
        </Text>
        {finding.flag ? (
          <View style={[styles.flagBadge, { backgroundColor: config.badgeColor }]}>
            <Text style={[styles.flagText, { color: config.textColor }]}>
              {config.label}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  labelContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  label: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
  },
  reference: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  rightSide: {
    alignItems: 'flex-end',
    gap: spacing.xs - 2,
  },
  value: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  unit: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.regular,
    color: colors.textSecondary,
  },
  flagBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  flagText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.5,
  },
});
