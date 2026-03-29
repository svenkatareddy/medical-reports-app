import { create } from 'zustand';
import { Report } from '@/types';
import * as reportsService from '@/services/reports.service';

interface ReportsState {
  reports: Report[];
  isLoading: boolean;
  currentReport: Report | null;
  error: string | null;
  fetchReports: () => Promise<void>;
  fetchReport: (id: string) => Promise<void>;
  addReport: (report: Report) => void;
  updateReport: (id: string, updates: Partial<Report>) => void;
  removeReport: (id: string) => void;
  clearCurrentReport: () => void;
  clearError: () => void;
}

export const useReportsStore = create<ReportsState>((set) => ({
  reports: [],
  isLoading: false,
  currentReport: null,
  error: null,

  fetchReports: async () => {
    set({ isLoading: true, error: null });
    try {
      const { reports } = await reportsService.getReports();
      set({ reports, isLoading: false });
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        (error instanceof Error ? error.message : 'Failed to fetch reports');
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  fetchReport: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const report = await reportsService.getReport(id);
      set((state) => ({
        currentReport: report,
        isLoading: false,
        reports: state.reports.map((r) =>
          r.reportId === id ? report : r
        ),
      }));
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        (error instanceof Error ? error.message : 'Failed to fetch report');
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  addReport: (report: Report) => {
    set((state) => ({
      reports: [report, ...state.reports],
    }));
  },

  updateReport: (id: string, updates: Partial<Report>) => {
    set((state) => ({
      reports: state.reports.map((r) =>
        r.reportId === id ? { ...r, ...updates } : r
      ),
      currentReport:
        state.currentReport?.reportId === id
          ? { ...state.currentReport, ...updates }
          : state.currentReport,
    }));
  },

  removeReport: (id: string) => {
    set((state) => ({
      reports: state.reports.filter((r) => r.reportId !== id),
      currentReport:
        state.currentReport?.reportId === id ? null : state.currentReport,
    }));
  },

  clearCurrentReport: () => set({ currentReport: null }),

  clearError: () => set({ error: null }),
}));
