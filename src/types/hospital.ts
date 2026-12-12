export type DatasetKind =
  | 'daily_ops'
  | 'department_targets'
  | 'patient_encounters'
  | 'staff_roster';

export type DashboardTab = 'insights' | 'admissions' | 'staffing' | 'forecasting';

export type ForecastMetric = 'admissions' | 'occupancy' | 'staffing';

export interface DailyOpsRecord {
  date: string;
  dayOfWeek: string;
  isWeekend: boolean;
  department: string;
  patientsAdmitted: number;
  patientsDischarged: number;
  patientsHandledTotal: number;
  doctorsOnDuty: number;
  nursesOnDuty: number;
  supportStaffOnDuty: number;
  totalStaffOnDuty: number;
  bedsAvailable: number;
  bedsOccupied: number;
  bedOccupancyRate: number;
  patientToStaffRatio: number;
  avgWaitTimeMinutes: number;
  overtimeHoursLogged: number;
  operationalEfficiencyScore: number;
}

export interface DepartmentTargetRecord {
  department: string;
  totalBeds: number;
  doctorsPerShiftTarget: number;
  nursesPerShiftTarget: number;
  supportStaffPerShiftTarget: number;
  totalShiftTarget: number;
  totalRosteredStaff: number;
}

export interface PatientEncounterRecord {
  patientId: string;
  patientName: string;
  age: number;
  gender: string;
  department: string;
  attendingPhysician: string;
  arrivalDate: string;
  arrivalTime: string;
  arrivalHour: number;
  dayOfWeek: string;
  timeSeenByClinician: string;
  waitTimeMinutes: number;
  serviceDurationMinutes: number;
  dischargeDate: string;
  lengthOfStayDays: number;
  diagnosisCategory: string;
  insuranceType: string;
  treatmentCostNGN: number;
  readmittedWithin30Days: boolean;
  patientSatisfactionScore: number;
  dischargeStatus: string;
}

export interface StaffRosterRecord {
  staffId: string;
  staffName: string;
  gender: string;
  role: string;
  department: string;
  employmentType: string;
  yearsExperience: number;
}

export interface DataQualityNote {
  id: string;
  severity: 'info' | 'warning';
  dataset: string;
  title: string;
  detail: string;
}

export interface DatasetSourceMeta {
  kind: DatasetKind;
  fileName: string;
  rowCount: number;
  skippedRows: number;
  isCustomUpload: boolean;
  loadedAt: string;
}

export interface DatasetBundle {
  dailyOps: DailyOpsRecord[];
  targets: DepartmentTargetRecord[];
  encounters: PatientEncounterRecord[];
  roster: StaffRosterRecord[];
  qualityNotes: DataQualityNote[];
  sources: Record<DatasetKind, DatasetSourceMeta>;
}

export interface CanonicalFieldDef {
  key: string;
  label: string;
  required: boolean;
  aliases: string[];
}

export interface CsvInspectionResult {
  kind: DatasetKind;
  fileName: string;
  headers: string[];
  autoMapping: Record<string, string>;
  missingRequiredFields: CanonicalFieldDef[];
  previewRows: Record<string, string>[];
  rawText: string;
}

export interface ForecastPoint {
  date: string;
  label: string;
  isForecast: boolean;
  actual: number | null;
  estimate: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  confidenceBand: [number, number] | null;
  targetBaseline: number | null;
}

export interface ForecastResult {
  metric: ForecastMetric;
  department: string;
  horizonDays: number;
  modelName: string;
  methodologyNote: string;
  avgHistorical: number;
  avgProjected: number;
  peakProjected: number;
  peakDate: string;
  trendChangePct: number;
  series: ForecastPoint[];
}

export interface ForecastTriggerAction {
  action: 'update_forecast';
  horizonDays: number;
  metric: ForecastMetric;
  department: string;
}
