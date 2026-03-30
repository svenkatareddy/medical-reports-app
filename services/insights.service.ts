import apiClient from './api';
import { Report } from '@/types';

export interface Observation {
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical' | 'positive';
}

export interface InsightsResult {
  summary: string;
  observations: Observation[];
  recommendations: string[];
  disclaimer: string;
}

function buildReportSummary(reports: Report[]): string {
  const lines: string[] = [];

  for (const report of reports) {
    const data = report.confirmedData ?? report.extractedData;
    if (!data) continue;

    lines.push(`--- Report: ${data.reportType ?? report.fileName} (${data.reportDate ?? report.uploadedAt}) ---`);

    if (data.patientName) lines.push(`Patient: ${data.patientName}`);
    if (data.diagnosis) lines.push(`Diagnosis: ${data.diagnosis}`);
    if (data.recommendations) lines.push(`Doctor Recommendations: ${data.recommendations}`);

    if (data.findings && data.findings.length > 0) {
      lines.push('Findings:');
      for (const f of data.findings) {
        const flag = f.flag ? ` [${f.flag}]` : '';
        const ref = f.referenceRange ? ` (ref: ${f.referenceRange})` : '';
        lines.push(`  - ${f.label}: ${f.value} ${f.unit}${ref}${flag}`);
      }
    }

    lines.push('');
  }

  return lines.join('\n');
}

export async function getInsights(reports: Report[]): Promise<InsightsResult> {
  const eligible = reports.filter(
    (r) => (r.status === 'CONFIRMED' || r.status === 'EXTRACTED') &&
            (r.confirmedData ?? r.extractedData)
  );

  if (eligible.length === 0) {
    throw new Error('No processed reports available to analyze. Upload and process at least one report first.');
  }

  const reportSummary = buildReportSummary(eligible);

  const response = await apiClient.post<InsightsResult>('/insights', { reportSummary });
  return response.data;
}
