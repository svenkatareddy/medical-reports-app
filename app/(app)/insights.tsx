import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useReportsStore } from '@/store/reportsStore';
import { getInsights, InsightsResult, Observation } from '@/services/insights.service';
import { colors, spacing, borderRadius, fontSize, fontWeight, shadow } from '@/constants/theme';

const SEVERITY_CONFIG = {
  critical: {
    bg: colors.dangerLight,
    border: colors.danger,
    icon: 'alert-circle' as const,
    iconColor: colors.danger,
    label: 'Critical',
  },
  warning: {
    bg: colors.warningLight,
    border: colors.warning,
    icon: 'warning' as const,
    iconColor: colors.warning,
    label: 'Warning',
  },
  positive: {
    bg: colors.secondaryLight,
    border: colors.secondary,
    icon: 'checkmark-circle' as const,
    iconColor: colors.secondary,
    label: 'Good',
  },
  info: {
    bg: colors.primaryLight,
    border: colors.primary,
    icon: 'information-circle' as const,
    iconColor: colors.primary,
    label: 'Info',
  },
};

function ObservationCard({ item }: { item: Observation }) {
  const cfg = SEVERITY_CONFIG[item.severity];
  return (
    <View style={[styles.observationCard, { backgroundColor: cfg.bg, borderLeftColor: cfg.border }]}>
      <View style={styles.observationHeader}>
        <Ionicons name={cfg.icon} size={18} color={cfg.iconColor} />
        <Text style={[styles.observationTitle, { color: cfg.iconColor }]}>{item.title}</Text>
        <View style={[styles.severityBadge, { backgroundColor: cfg.border }]}>
          <Text style={styles.severityLabel}>{cfg.label}</Text>
        </View>
      </View>
      <Text style={styles.observationDetail}>{item.detail}</Text>
    </View>
  );
}

export default function InsightsScreen() {
  const { reports, fetchReports } = useReportsStore();
  const [insights, setInsights] = useState<InsightsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      fetchReports().catch(() => {});
    }, [])
  );

  const eligible = reports.filter(
    (r) => (r.status === 'CONFIRMED' || r.status === 'EXTRACTED') &&
            (r.confirmedData ?? r.extractedData)
  );

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setInsights(null);
    try {
      const result = await getInsights(reports);
      setInsights(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate insights');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>AI Health Insights</Text>
        <Text style={styles.subtitle}>
          Powered by GPT — based on your medical reports
        </Text>
      </View>

      {eligible.length === 0 && !loading && (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No reports to analyze</Text>
          <Text style={styles.emptyText}>
            Upload and process at least one medical report to get AI insights.
          </Text>
        </View>
      )}

      {eligible.length > 0 && (
        <View style={styles.statsRow}>
          <View style={styles.statChip}>
            <Ionicons name="document-text" size={14} color={colors.primary} />
            <Text style={styles.statText}>{eligible.length} report{eligible.length !== 1 ? 's' : ''} available</Text>
          </View>
        </View>
      )}

      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {eligible.length > 0 && (
        <TouchableOpacity
          style={[styles.generateButton, loading && styles.generateButtonDisabled]}
          onPress={handleGenerate}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={colors.surface} size="small" />
          ) : (
            <Ionicons name="sparkles" size={18} color={colors.surface} />
          )}
          <Text style={styles.generateButtonText}>
            {loading ? 'Analyzing reports...' : insights ? 'Regenerate Insights' : 'Generate Insights'}
          </Text>
        </TouchableOpacity>
      )}

      {insights && (
        <View style={styles.resultsContainer}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Ionicons name="pulse" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Overall Summary</Text>
            </View>
            <Text style={styles.summaryText}>{insights.summary}</Text>
          </View>

          {insights.observations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Observations</Text>
              {insights.observations.map((obs, i) => (
                <ObservationCard key={i} item={obs} />
              ))}
            </View>
          )}

          {insights.recommendations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recommendations</Text>
              <View style={styles.recommendationsCard}>
                {insights.recommendations.map((rec, i) => (
                  <View key={i} style={styles.recommendationRow}>
                    <View style={styles.bullet} />
                    <Text style={styles.recommendationText}>{rec}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.disclaimerCard}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.textMuted} />
            <Text style={styles.disclaimerText}>{insights.disclaimer}</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingTop: spacing.lg + spacing.xl,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  emptyText: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.dangerLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.danger,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
    ...shadow.md,
  },
  generateButtonDisabled: {
    opacity: 0.7,
  },
  generateButtonText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: colors.surface,
  },
  resultsContainer: {
    gap: spacing.md,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadow.sm,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  summaryText: {
    fontSize: fontSize.base,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  observationCard: {
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    padding: spacing.md,
  },
  observationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  observationTitle: {
    flex: 1,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  severityBadge: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  severityLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.surface,
  },
  observationDetail: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  recommendationsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadow.sm,
  },
  recommendationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 7,
    flexShrink: 0,
  },
  recommendationText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  disclaimerText: {
    flex: 1,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 18,
  },
});
