import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useReportsStore } from '@/store/reportsStore';
import { confirmReport } from '@/services/reports.service';
import { FindingRow } from '@/components/reports/FindingRow';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Button } from '@/components/ui/Button';
import { colors, spacing, borderRadius, fontSize, fontWeight, shadow } from '@/constants/theme';

function DataRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={dataRowStyles.row}>
      <Text style={dataRowStyles.label}>{label}</Text>
      <Text style={dataRowStyles.value}>{value}</Text>
    </View>
  );
}

const dataRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    flex: 1,
  },
  value: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
    flex: 2,
    textAlign: 'right',
  },
});

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const { currentReport, fetchReport, updateReport, isLoading, error } = useReportsStore();
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    if (id) {
      fetchReport(id);
    }
  }, [id]);

  useEffect(() => {
    if (currentReport?.fileName) {
      navigation.setOptions({ title: currentReport.fileName });
    }
  }, [currentReport?.fileName]);

  const handleConfirm = async () => {
    if (!currentReport?.extractedData) return;

    Alert.alert(
      'Confirm Report',
      'Are you sure you want to confirm this report? This will lock the extracted data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'default',
          onPress: async () => {
            setIsConfirming(true);
            try {
              const confirmed = await confirmReport(
                currentReport.reportId,
                currentReport.extractedData!
              );
              updateReport(currentReport.reportId, {
                status: confirmed.status,
                confirmedData: confirmed.confirmedData,
                confirmedAt: confirmed.confirmedAt,
              });
            } catch (err) {
              const message = err instanceof Error ? err.message : 'Failed to confirm report';
              Alert.alert('Error', message);
            } finally {
              setIsConfirming(false);
            }
          },
        },
      ]
    );
  };

  if (isLoading && !currentReport) {
    return <LoadingSpinner message="Loading report..." />;
  }

  if (error && !currentReport) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
        <Text style={styles.errorTitle}>Failed to load report</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!currentReport) {
    return <LoadingSpinner message="Loading report..." />;
  }

  const data = currentReport.confirmedData ?? currentReport.extractedData;
  const isExtracted = currentReport.status === 'EXTRACTED';
  const isConfirmed = currentReport.status === 'CONFIRMED';
  const isFailed = currentReport.status === 'FAILED';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View style={styles.fileIconContainer}>
            <Ionicons name="document-text" size={28} color={colors.primary} />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.fileName} numberOfLines={2}>
              {currentReport.fileName}
            </Text>
            <StatusBadge status={currentReport.status} />
          </View>
          {isConfirmed ? (
            <View style={styles.confirmedBadge}>
              <Ionicons name="checkmark-circle" size={28} color={colors.secondary} />
            </View>
          ) : null}
        </View>

        {currentReport.uploadedAt ? (
          <Text style={styles.uploadedAt}>
            Uploaded {new Date(currentReport.uploadedAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        ) : null}

        {isFailed && currentReport.errorMessage ? (
          <View style={styles.failedBanner}>
            <Ionicons name="warning-outline" size={16} color="#92400E" />
            <Text style={styles.failedText}>{currentReport.errorMessage}</Text>
          </View>
        ) : null}
      </View>

      {data ? (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Patient Information</Text>
            <View style={styles.card}>
              <DataRow label="Patient Name" value={data.patientName} />
              <DataRow label="Date of Birth" value={data.dateOfBirth} />
              <DataRow label="Report Date" value={data.reportDate} />
              <DataRow label="Report Type" value={data.reportType} />
              <DataRow label="Doctor" value={data.doctorName} />
              <DataRow label="Hospital" value={data.hospitalName} />
            </View>
          </View>

          {data.diagnosis ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Diagnosis</Text>
              <View style={styles.card}>
                <Text style={styles.diagnosisText}>{data.diagnosis}</Text>
              </View>
            </View>
          ) : null}

          {data.recommendations ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recommendations</Text>
              <View style={styles.card}>
                <Text style={styles.diagnosisText}>{data.recommendations}</Text>
              </View>
            </View>
          ) : null}

          {data.findings && data.findings.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Findings ({data.findings.length})</Text>
              <View style={styles.findingsCard}>
                {data.findings.map((finding, index) => (
                  <FindingRow key={`${finding.label}-${index}`} finding={finding} />
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <View style={styles.noDataContainer}>
          <Ionicons name="hourglass-outline" size={40} color={colors.textMuted} />
          <Text style={styles.noDataText}>
            {currentReport.status === 'PROCESSING'
              ? 'Report is being processed...'
              : 'No extracted data available'}
          </Text>
        </View>
      )}

      {isExtracted ? (
        <View style={styles.actionContainer}>
          <Text style={styles.actionHint}>
            Review the extracted data above and confirm if everything looks correct.
          </Text>
          <Button
            title="Confirm Report"
            onPress={handleConfirm}
            loading={isConfirming}
            style={styles.confirmButton}
          />
        </View>
      ) : null}

      {isConfirmed && currentReport.confirmedAt ? (
        <View style={styles.confirmedContainer}>
          <Ionicons name="checkmark-circle" size={20} color={colors.secondary} />
          <Text style={styles.confirmedText}>
            Confirmed on{' '}
            {new Date(currentReport.confirmedAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        </View>
      ) : null}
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
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  fileIconContainer: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  headerInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  fileName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  confirmedBadge: {
    marginLeft: spacing.sm,
  },
  uploadedAt: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  failedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.warningLight,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  failedText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#92400E',
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    ...shadow.sm,
  },
  findingsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadow.sm,
  },
  diagnosisText: {
    fontSize: fontSize.base,
    color: colors.textPrimary,
    lineHeight: 24,
    paddingVertical: spacing.md,
  },
  noDataContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  noDataText: {
    fontSize: fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actionContainer: {
    marginTop: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  actionHint: {
    fontSize: fontSize.sm,
    color: colors.primaryDark,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  confirmButton: {
    marginTop: spacing.xs,
  },
  confirmedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    justifyContent: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
  },
  confirmedText: {
    fontSize: fontSize.sm,
    color: colors.secondary,
    fontWeight: fontWeight.medium,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  errorTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  errorText: {
    fontSize: fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
