import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useReportsStore } from '@/store/reportsStore';
import {
  presignUpload,
  uploadToS3,
  triggerExtraction,
  getReportStatus,
} from '@/services/reports.service';
import { Button } from '@/components/ui/Button';
import { colors, spacing, borderRadius, fontSize, fontWeight, shadow } from '@/constants/theme';

type UploadPhase =
  | 'idle'
  | 'uploading'
  | 'processing'
  | 'done'
  | 'error';

interface SelectedFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}

export default function UploadScreen() {
  const router = useRouter();
  const { addReport, updateReport } = useReportsStore();

  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const currentReportId = useRef<string | null>(null);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? 'application/pdf',
        size: asset.size ?? 0,
      });
    } catch {
      Alert.alert('Error', 'Failed to pick document. Please try again.');
    }
  };

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission required', 'Please allow access to your photo library.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      const fileName = asset.uri.split('/').pop() ?? 'image.jpg';
      const mimeType = asset.mimeType ?? 'image/jpeg';

      setSelectedFile({
        uri: asset.uri,
        name: fileName,
        mimeType,
        size: asset.fileSize ?? 0,
      });
    } catch {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const pollStatus = async (reportId: string): Promise<void> => {
    const maxAttempts = 20;
    const intervalMs = 3000;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));

      const { status, errorMessage: statusError } = await getReportStatus(reportId);

      updateReport(reportId, { status });

      if (status === 'EXTRACTED') {
        setPhase('done');
        router.replace(`/(app)/reports/${reportId}`);
        return;
      }

      if (status === 'FAILED') {
        throw new Error(statusError ?? 'Extraction failed');
      }

      const elapsed = ((attempt + 1) * intervalMs) / 1000;
      setStatusMessage(`Processing... (${elapsed}s)`);
    }

    throw new Error('Processing timed out after 60 seconds. Please try again.');
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setPhase('uploading');
    setUploadProgress(0);
    setErrorMessage('');
    setStatusMessage('Preparing upload...');

    try {
      setStatusMessage('Getting upload URL...');
      const presignResponse = await presignUpload(
        selectedFile.name,
        selectedFile.mimeType,
        selectedFile.size
      );

      const { reportId, uploadUrl } = presignResponse;
      currentReportId.current = reportId;

      const now = new Date().toISOString();
      addReport({
        reportId,
        userId: '',
        status: 'PENDING_UPLOAD',
        fileName: selectedFile.name,
        fileType: selectedFile.mimeType,
        uploadedAt: now,
        createdAt: now,
      });

      setStatusMessage('Uploading file...');
      await uploadToS3(uploadUrl, selectedFile.uri, selectedFile.mimeType, (progress) => {
        setUploadProgress(Math.round(progress));
        setStatusMessage(`Uploading... ${Math.round(progress)}%`);
      });

      updateReport(reportId, { status: 'PROCESSING' });
      setUploadProgress(100);
      setStatusMessage('Triggering extraction...');

      await triggerExtraction(reportId);

      updateReport(reportId, { status: 'PROCESSING' });
      setPhase('processing');
      setStatusMessage('Processing your report...');

      await pollStatus(reportId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      setPhase('error');
      setErrorMessage(message);
      if (currentReportId.current) {
        updateReport(currentReportId.current, { status: 'FAILED', errorMessage: message });
      }
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPhase('idle');
    setUploadProgress(0);
    setStatusMessage('');
    setErrorMessage('');
    currentReportId.current = null;
  };

  const isUploading = phase === 'uploading' || phase === 'processing';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.sectionTitle}>Select File</Text>
      <Text style={styles.sectionSubtitle}>Choose a PDF report or medical image to upload</Text>

      <View style={styles.pickersRow}>
        <TouchableOpacity
          style={[styles.pickerCard, selectedFile?.mimeType === 'application/pdf' && styles.pickerCardSelected]}
          onPress={handlePickDocument}
          disabled={isUploading}
          activeOpacity={0.7}
        >
          <Ionicons name="document-outline" size={36} color={colors.primary} />
          <Text style={styles.pickerCardTitle}>PDF Document</Text>
          <Text style={styles.pickerCardSubtitle}>Medical reports, lab results</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pickerCard, selectedFile?.mimeType?.startsWith('image/') && styles.pickerCardSelected]}
          onPress={handlePickImage}
          disabled={isUploading}
          activeOpacity={0.7}
        >
          <Ionicons name="image-outline" size={36} color={colors.primary} />
          <Text style={styles.pickerCardTitle}>Image</Text>
          <Text style={styles.pickerCardSubtitle}>Photos of documents</Text>
        </TouchableOpacity>
      </View>

      {selectedFile ? (
        <View style={styles.fileCard}>
          <View style={styles.fileIconContainer}>
            <Ionicons
              name={selectedFile.mimeType === 'application/pdf' ? 'document-text' : 'image'}
              size={28}
              color={colors.primary}
            />
          </View>
          <View style={styles.fileInfo}>
            <Text style={styles.fileName} numberOfLines={2}>
              {selectedFile.name}
            </Text>
            {selectedFile.size > 0 ? (
              <Text style={styles.fileSize}>
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </Text>
            ) : null}
          </View>
          {!isUploading ? (
            <TouchableOpacity onPress={handleReset} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {isUploading ? (
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>{statusMessage}</Text>
            {phase === 'uploading' ? (
              <Text style={styles.progressPercent}>{uploadProgress}%</Text>
            ) : null}
          </View>
          {phase === 'uploading' ? (
            <View style={styles.progressBarBackground}>
              <View style={[styles.progressBarFill, { width: `${uploadProgress}%` }]} />
            </View>
          ) : (
            <View style={styles.processingIndicator}>
              <View style={styles.processingDot} />
              <View style={[styles.processingDot, styles.processingDotDelay1]} />
              <View style={[styles.processingDot, styles.processingDotDelay2]} />
            </View>
          )}
        </View>
      ) : null}

      {phase === 'error' ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color={colors.danger} />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        {phase === 'error' ? (
          <Button title="Try Again" onPress={handleReset} variant="outline" />
        ) : (
          <Button
            title={isUploading ? 'Uploading...' : 'Upload Report'}
            onPress={handleUpload}
            loading={isUploading}
            disabled={!selectedFile || isUploading}
          />
        )}
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
        <Text style={styles.infoText}>
          After upload, our AI will extract medical data from your report. This typically takes 30-60 seconds.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    fontSize: fontSize.base,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  pickersRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  pickerCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    ...shadow.sm,
  },
  pickerCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  pickerCardTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs - 2,
  },
  pickerCardSubtitle: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm,
  },
  fileIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  fileSize: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  progressContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  progressLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.textPrimary,
  },
  progressPercent: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  processingIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  processingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    opacity: 0.4,
  },
  processingDotDelay1: {
    opacity: 0.7,
  },
  processingDotDelay2: {
    opacity: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.dangerLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: '#991B1B',
    lineHeight: 20,
  },
  actions: {
    marginBottom: spacing.lg,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.primaryDark,
    lineHeight: 20,
  },
});
