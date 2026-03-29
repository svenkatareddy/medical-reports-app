import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Report } from '@/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { colors, spacing, borderRadius, fontSize, fontWeight, shadow } from '@/constants/theme';

interface ReportCardProps {
  report: Report;
  onPress: () => void;
}

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function ReportCard({ report, onPress }: ReportCardProps) {
  const patientName = report.extractedData?.patientName ?? report.confirmedData?.patientName;
  const reportType = report.extractedData?.reportType ?? report.confirmedData?.reportType;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      <View style={styles.iconContainer}>
        <Ionicons name="document-text" size={24} color={colors.primary} />
      </View>

      <View style={styles.content}>
        <Text style={styles.fileName} numberOfLines={1}>
          {report.fileName}
        </Text>

        {patientName ? (
          <Text style={styles.patientName} numberOfLines={1}>
            {patientName}
          </Text>
        ) : null}

        {reportType ? (
          <Text style={styles.reportType} numberOfLines={1}>
            {reportType}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.date}>{formatDate(report.uploadedAt)}</Text>
          <StatusBadge status={report.status} />
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginVertical: spacing.xs,
    ...shadow.md,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
    gap: spacing.xs - 2,
  },
  fileName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  patientName: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    fontWeight: fontWeight.medium,
  },
  reportType: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  date: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
