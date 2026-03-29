export type ReportStatus =
  | 'PENDING_UPLOAD'
  | 'PROCESSING'
  | 'EXTRACTED'
  | 'CONFIRMED'
  | 'FAILED';

export interface Finding {
  label: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: 'NORMAL' | 'HIGH' | 'LOW' | 'CRITICAL' | null;
}

export interface ExtractedData {
  patientName: string | null;
  dateOfBirth: string | null;
  reportDate: string | null;
  reportType: string | null;
  doctorName: string | null;
  hospitalName: string | null;
  findings: Finding[];
  diagnosis: string | null;
  recommendations: string | null;
  rawText: string | null;
}

export interface Report {
  reportId: string;
  userId: string;
  status: ReportStatus;
  fileName: string;
  fileType: string;
  fileKey?: string;
  downloadUrl?: string;
  extractedData?: ExtractedData;
  confirmedData?: ExtractedData;
  errorMessage?: string;
  uploadedAt: string;
  extractedAt?: string;
  confirmedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface User {
  userId: string;
  email: string;
  name: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  userId: string;
  email: string;
  name: string;
}

export interface PresignUploadResponse {
  reportId: string;
  uploadUrl: string;
  fileKey: string;
}

export interface ReportStatusResponse {
  status: ReportStatus;
  errorMessage?: string;
}

export interface ReportsListResponse {
  reports: Report[];
  lastKey?: string;
}

export interface ReportsListParams {
  status?: ReportStatus;
  limit?: number;
  lastKey?: string;
}
