import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Info,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type {
  CsvInspectionResult,
  DatasetBundle,
  DatasetKind,
} from '../types/hospital';
import {
  CANONICAL_SCHEMAS,
  inspectCsvForMapping,
} from '../utils/csvParser';

interface DataManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  bundle: DatasetBundle;
  onApplyMappedCsv: (
    kind: DatasetKind,
    rawText: string,
    mapping: Record<string, string>,
    fileName: string
  ) => void;
  onResetBundled: () => void;
}

const DATASET_LABELS: Record<DatasetKind, { title: string; subtitle: string }> = {
  daily_ops: {
    title: 'Daily Department Operations',
    subtitle: 'Date, department, admissions, discharges, staffing, occupancy, wait times',
  },
  department_targets: {
    title: 'Department Shift Targets',
    subtitle: 'Total beds and per-shift Doctor/Nurse/Support targets',
  },
  patient_encounters: {
    title: 'Patient Encounters Log',
    subtitle: 'Individual arrival timestamps, diagnoses, wait durations, NGN costs',
  },
  staff_roster: {
    title: 'Staff Roster Directory',
    subtitle: 'Staff IDs, roles, departments, employment type, tenure',
  },
};

export const DataManagerModal: React.FC<DataManagerModalProps> = ({
  isOpen,
  onClose,
  bundle,
  onApplyMappedCsv,
  onResetBundled,
}) => {
  const [pendingInspection, setPendingInspection] =
    useState<CsvInspectionResult | null>(null);
  const [draftMapping, setDraftMapping] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileSelected = async (
    kind: DatasetKind,
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadError(null);
    try {
      const text = await file.text();
      const inspection = inspectCsvForMapping(text, kind, file.name);
      if (inspection.headers.length === 0) {
        setUploadError(`"${file.name}" did not contain readable CSV column headers.`);
        return;
      }
      if (inspection.missingRequiredFields.length === 0) {
        onApplyMappedCsv(kind, text, inspection.autoMapping, file.name);
      } else {
        setPendingInspection(inspection);
        setDraftMapping(inspection.autoMapping);
      }
    } catch {
      setUploadError(`Unable to read "${file.name}". Please upload a UTF-8 CSV file.`);
    }
  };

  const confirmCustomMapping = () => {
    if (!pendingInspection) return;
    const schema = CANONICAL_SCHEMAS[pendingInspection.kind];
    const stillMissing = schema.filter(
      (f) => f.required && !draftMapping[f.key]
    );
    if (stillMissing.length > 0) {
      setUploadError(
        `Map all required fields first: ${stillMissing.map((m) => m.label).join(', ')}`
      );
      return;
    }
    onApplyMappedCsv(
      pendingInspection.kind,
      pendingInspection.rawText,
      draftMapping,
      pendingInspection.fileName
    );
    setPendingInspection(null);
    setUploadError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1726]/60 p-4">
      <div className="bg-white rounded-[12px] border border-[#E2E8F0] w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div
          className="px-6 py-4 flex items-center justify-between text-white"
          style={{ backgroundColor: '#0A3641' }}
        >
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-[#00A887]" />
            <div>
              <h3 className="text-base font-bold">
                Datasets, Column Mapping & Data Quality
              </h3>
              <p className="text-xs text-white/75">
                Upload CSV files to replace tables; mismatched columns open an interactive mapper
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[6px] hover:bg-white/10 text-white transition-colors"
            aria-label="Close data manager"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {uploadError && (
            <div className="p-3.5 rounded-[6px] border border-red-200 bg-red-50 text-red-800 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {pendingInspection ? (
            <div className="border border-slate-200 rounded-[6px] p-5 space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#02808F]">
                    Column Mapping Required
                  </div>
                  <h4 className="text-lg font-bold text-[#1B1B2F]">
                    Map "{pendingInspection.fileName}" to{' '}
                    {DATASET_LABELS[pendingInspection.kind].title}
                  </h4>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Select which column in your uploaded file corresponds to each analytics field.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPendingInspection(null);
                    setUploadError(null);
                  }}
                  className="text-xs font-medium text-[#6B7280] hover:text-[#1B1B2F]"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CANONICAL_SCHEMAS[pendingInspection.kind].map((field) => (
                  <div
                    key={field.key}
                    className="flex flex-col gap-1 p-3 rounded-[4px] border border-slate-200 bg-slate-50/50"
                  >
                    <label className="text-xs font-semibold text-[#1B1B2F] flex items-center justify-between">
                      <span>{field.label}</span>
                      {field.required && (
                        <span className="text-[11px] font-mono text-[#02808F]">
                          Required
                        </span>
                      )}
                    </label>
                    <select
                      value={draftMapping[field.key] ?? ''}
                      onChange={(e) =>
                        setDraftMapping((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="text-sm border border-slate-300 rounded-[4px] px-2.5 py-1.5 bg-white text-[#1B1B2F]"
                    >
                      <option value="">-- Ignore / Not Present --</option>
                      {pendingInspection.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={confirmCustomMapping}
                  className="px-4 py-2 rounded-[4px] text-sm font-semibold text-white transition-colors"
                  style={{ backgroundColor: '#02808F' }}
                >
                  Apply Mapping & Recompute Dashboard
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-[#1B1B2F]">
                    Active Dataset Sources
                  </h4>
                  <button
                    onClick={onResetBundled}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#02808F] hover:text-[#0A2E36]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore Default Datasets
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(Object.keys(DATASET_LABELS) as DatasetKind[]).map((kind) => {
                    const meta = bundle.sources[kind];
                    const label = DATASET_LABELS[kind];
                    return (
                      <div
                        key={kind}
                        className="border border-slate-200 rounded-[6px] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <FileSpreadsheet className="w-4 h-4 text-[#02808F] mt-1 shrink-0" />
                            <div>
                              <div className="text-sm font-bold text-[#1B1B2F]">
                                {label.title}
                              </div>
                              <div className="text-xs text-[#6B7280] mt-0.5">
                                {label.subtitle}
                              </div>
                            </div>
                          </div>
                          <CheckCircle2 className="w-4 h-4 text-[#00A795] shrink-0" />
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                          <span className="font-mono tabular-nums text-[#1B1B2F]">
                            {meta.fileName} · {meta.rowCount.toLocaleString()} rows
                          </span>
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[#02808F] text-[#02808F] font-semibold cursor-pointer hover:bg-[#02808F] hover:text-white transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Replace CSV</span>
                            <input
                              type="file"
                              accept=".csv,text/csv"
                              className="hidden"
                              onChange={(e) => {
                                handleFileSelected(kind, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold uppercase tracking-wider text-[#1B1B2F] mb-3">
                  Data Quality & Anomaly Audit ({bundle.qualityNotes.length})
                </h4>
                <div className="space-y-2.5">
                  {bundle.qualityNotes.map((note) => (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-[6px] border border-slate-200 flex items-start gap-3 bg-slate-50/50"
                    >
                      {note.severity === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-[#02808F] mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="text-sm font-semibold text-[#1B1B2F]">
                          {note.title}{' '}
                          <span className="text-xs font-mono font-normal text-[#6B7280]">
                            · {note.dataset}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
                          {note.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
