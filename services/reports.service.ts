import apiClient from './api';
import {
  Report,
  ExtractedData,
  PresignUploadResponse,
  ReportStatusResponse,
  ReportsListResponse,
  ReportsListParams,
} from '@/types';

export async function getReports(
  params?: ReportsListParams
): Promise<ReportsListResponse> {
  const response = await apiClient.get<ReportsListResponse>('/reports', {
    params,
  });
  return response.data;
}

export async function presignUpload(
  fileName: string,
  fileType: string,
  fileSizeBytes: number
): Promise<PresignUploadResponse> {
  const response = await apiClient.post<PresignUploadResponse>(
    '/reports/presign',
    {
      fileName,
      fileType,
      fileSize: fileSizeBytes,
    }
  );
  return response.data;
}

export async function uploadToS3(
  uploadUrl: string,
  fileUri: string,
  fileType: string,
  onProgress?: (progress: number) => void
): Promise<void> {
  // Fetch the file as a blob
  const fileResponse = await fetch(fileUri);
  const blob = await fileResponse.blob();

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const progress = (event.loaded / event.total) * 100;
        onProgress(progress);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`S3 upload failed with status: ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('S3 upload network error'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('S3 upload aborted'));
    });

    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', fileType);
    xhr.send(blob);
  });
}

export async function triggerExtraction(reportId: string): Promise<void> {
  await apiClient.post(`/reports/${reportId}/extract`);
}

export async function getReportStatus(
  reportId: string
): Promise<ReportStatusResponse> {
  const response = await apiClient.get<ReportStatusResponse>(
    `/reports/${reportId}/status`
  );
  return response.data;
}

export async function getReport(reportId: string): Promise<Report> {
  const response = await apiClient.get<Report>(`/reports/${reportId}`);
  return response.data;
}

export async function confirmReport(
  reportId: string,
  confirmedData: ExtractedData
): Promise<Report> {
  const response = await apiClient.patch<Report>(
    `/reports/${reportId}/confirm`,
    { confirmedData }
  );
  return response.data;
}

export async function deleteReport(reportId: string): Promise<void> {
  await apiClient.delete(`/reports/${reportId}`);
}
