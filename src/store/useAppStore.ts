import { create } from 'zustand';

// Temporary types for initial setup. We will expand these in Phase 2 & 3.
export interface ValidationReport {
  totalRows: number;
  cleanRows: number;
  invalidRows: number;
  errors: Array<{ row: number; column: string; type: string; message: string }>;
}

export interface AppState {
  // File & Upload State
  file: File | null;
  setFile: (file: File | null) => void;
  
  // Processing State
  isProcessing: boolean;
  progress: number;
  setProcessing: (isProcessing: boolean, progress?: number) => void;
  
  // Mapping State
  headers: string[];
  setHeaders: (headers: string[]) => void;
  mappedColumns: Record<string, string>;
  setMappedColumns: (mapping: Record<string, string>) => void;
  
  // Data State
  data: any[];
  setData: (data: any[]) => void;
  
  // Validation State
  validationReport: ValidationReport | null;
  setValidationReport: (report: ValidationReport | null) => void;
  
  // Analytics State
  metrics: { totalRevenue: number; totalProfit: number; totalMargin: number } | null;
  setMetrics: (metrics: any) => void;
  topDrugs: any[];
  setTopDrugs: (drugs: any[]) => void;
  deadStock: any[];
  setDeadStock: (stock: any[]) => void;
  deadStockThreshold: number;
  setDeadStockThreshold: (threshold: number) => void;

  // Errors
  globalError: string | null;
  setGlobalError: (error: string | null) => void;

  // Worker reference for cancellation
  workerRef: Worker | null;
  setWorkerRef: (worker: Worker | null) => void;
  
  reset: () => void;
}

const initialState = {
  file: null,
  isProcessing: false,
  progress: 0,
  headers: [],
  mappedColumns: {},
  data: [],
  validationReport: null,
  metrics: null,
  topDrugs: [],
  deadStock: [],
  deadStockThreshold: 10,
  globalError: null,
  workerRef: null,
};

export const useAppStore = create<AppState>((set) => ({
  ...initialState,
  
  setFile: (file) => set({ file, globalError: null }),
  setProcessing: (isProcessing, progress = 0) => set({ isProcessing, progress }),
  setHeaders: (headers) => set({ headers }),
  setMappedColumns: (mappedColumns) => set({ mappedColumns }),
  setData: (data) => set({ data }),
  setValidationReport: (validationReport) => set({ validationReport }),
  setMetrics: (metrics) => set({ metrics }),
  setTopDrugs: (topDrugs) => set({ topDrugs }),
  setDeadStock: (deadStock) => set({ deadStock }),
  setDeadStockThreshold: (deadStockThreshold) => set({ deadStockThreshold }),
  setGlobalError: (globalError) => set({ globalError, isProcessing: false }),
  setWorkerRef: (workerRef) => set({ workerRef }),
  
  reset: () => {
    set((state) => {
      // If there's an active worker, terminate it on reset to prevent race conditions
      if (state.workerRef) {
        state.workerRef.terminate();
      }
      return initialState;
    });
  },
}));
