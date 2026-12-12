import Papa from 'papaparse';
import type {
  CanonicalFieldDef,
  CsvInspectionResult,
  DailyOpsRecord,
  DataQualityNote,
  DatasetBundle,
  DatasetKind,
  DatasetSourceMeta,
  DepartmentTargetRecord,
  PatientEncounterRecord,
  StaffRosterRecord,
} from '../types/hospital';

export const CANONICAL_SCHEMAS: Record<DatasetKind, CanonicalFieldDef[]> = {
  daily_ops: [
    { key: 'date', label: 'Operation Date', required: true, aliases: ['date', 'operationdate', 'logdate', 'day'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit', 'ward'] },
    { key: 'patientsAdmitted', label: 'Patients Admitted', required: true, aliases: ['patientsadmitted', 'admitted', 'admissions', 'newadmissions'] },
    { key: 'patientsDischarged', label: 'Patients Discharged', required: false, aliases: ['patientsdischarged', 'discharged', 'discharges'] },
    { key: 'patientsHandledTotal', label: 'Patients Handled Total', required: true, aliases: ['patientshandled_total', 'patientshandled', 'patientcount', 'totalpatients', 'volume'] },
    { key: 'doctorsOnDuty', label: 'Doctors On Duty', required: true, aliases: ['doctorsonduty', 'doctors', 'physiciansonduty'] },
    { key: 'nursesOnDuty', label: 'Nurses On Duty', required: true, aliases: ['nursesonduty', 'nurses'] },
    { key: 'supportStaffOnDuty', label: 'Support Staff On Duty', required: false, aliases: ['supportstaffonduty', 'supportstaff', 'auxstaff'] },
    { key: 'bedsAvailable', label: 'Beds Available', required: false, aliases: ['bedsavailable', 'availablebeds'] },
    { key: 'bedsOccupied', label: 'Beds Occupied', required: false, aliases: ['bedsoccupied', 'occupiedbeds'] },
    { key: 'bedOccupancyRate', label: 'Bed Occupancy Rate (%)', required: true, aliases: ['bedoccupancyrate_%', 'bedoccupancyrate', 'occupancyrate', 'occupancy'] },
    { key: 'patientToStaffRatio', label: 'Patient-to-Staff Ratio', required: false, aliases: ['patienttostaffratio', 'staffratio', 'ratio'] },
    { key: 'avgWaitTimeMinutes', label: 'Avg Wait Time (Minutes)', required: true, aliases: ['avgwaittime_minutes', 'avgwaittime', 'waittime', 'waittime_minutes'] },
    { key: 'overtimeHoursLogged', label: 'Overtime Hours Logged', required: false, aliases: ['overtimehours_logged', 'overtimehours', 'overtime'] },
    { key: 'operationalEfficiencyScore', label: 'Operational Efficiency Score', required: false, aliases: ['operationalefficiencyscore', 'efficiencyscore', 'efficiency'] },
    { key: 'dayOfWeek', label: 'Day of Week', required: false, aliases: ['dayofweek', 'weekday'] },
    { key: 'isWeekend', label: 'Is Weekend', required: false, aliases: ['isweekend', 'weekend'] },
  ],
  department_targets: [
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'totalBeds', label: 'Total Beds', required: true, aliases: ['totalbeds', 'beds', 'bedcapacity'] },
    { key: 'doctorsPerShiftTarget', label: 'Doctors Target / Shift', required: true, aliases: ['doctorspershift_target', 'doctorstarget', 'targetdoctors'] },
    { key: 'nursesPerShiftTarget', label: 'Nurses Target / Shift', required: true, aliases: ['nursespershift_target', 'nursestarget', 'targetnurses'] },
    { key: 'supportStaffPerShiftTarget', label: 'Support Staff Target / Shift', required: false, aliases: ['supportstaffpershift_target', 'supporttarget'] },
    { key: 'totalRosteredStaff', label: 'Total Rostered Staff', required: false, aliases: ['totalrosteredstaff', 'rosteredstaff'] },
  ],
  patient_encounters: [
    { key: 'patientId', label: 'Patient ID', required: true, aliases: ['patientid', 'id', 'encounterid'] },
    { key: 'patientName', label: 'Patient Name', required: false, aliases: ['patientname', 'name'] },
    { key: 'age', label: 'Age', required: false, aliases: ['age'] },
    { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'attendingPhysician', label: 'Attending Physician', required: false, aliases: ['attendingphysician', 'physician', 'doctor'] },
    { key: 'arrivalDate', label: 'Arrival Date', required: true, aliases: ['arrivaldate', 'admissiondate', 'date', 'visitdate'] },
    { key: 'arrivalTime', label: 'Arrival Time', required: true, aliases: ['arrivaltime', 'admissiontime', 'time'] },
    { key: 'dayOfWeek', label: 'Day of Week', required: false, aliases: ['dayofweek', 'weekday'] },
    { key: 'timeSeenByClinician', label: 'Time Seen By Clinician', required: false, aliases: ['timeseenbyclinician', 'seentime'] },
    { key: 'waitTimeMinutes', label: 'Wait Time (Minutes)', required: true, aliases: ['waittime_minutes', 'waittime', 'waitingtime'] },
    { key: 'serviceDurationMinutes', label: 'Service Duration (Minutes)', required: false, aliases: ['serviceduration_minutes', 'serviceduration'] },
    { key: 'dischargeDate', label: 'Discharge Date', required: false, aliases: ['dischargedate'] },
    { key: 'lengthOfStayDays', label: 'Length of Stay (Days)', required: false, aliases: ['lengthofstay_days', 'lengthofstay', 'los'] },
    { key: 'diagnosisCategory', label: 'Diagnosis Category', required: false, aliases: ['diagnosiscategory', 'diagnosis'] },
    { key: 'insuranceType', label: 'Insurance Type', required: false, aliases: ['insurancetype', 'insurance'] },
    { key: 'treatmentCostNGN', label: 'Treatment Cost (NGN)', required: false, aliases: ['treatmentcost_ngn', 'treatmentcost', 'cost'] },
    { key: 'readmittedWithin30Days', label: 'Readmitted Within 30 Days', required: false, aliases: ['readmittedwithin30days', 'readmitted'] },
    { key: 'patientSatisfactionScore', label: 'Patient Satisfaction Score', required: false, aliases: ['patientsatisfactionscore', 'satisfaction'] },
    { key: 'dischargeStatus', label: 'Discharge Status', required: false, aliases: ['dischargestatus', 'status'] },
  ],
  staff_roster: [
    { key: 'staffId', label: 'Staff ID', required: true, aliases: ['staffid', 'id', 'employeeid'] },
    { key: 'staffName', label: 'Staff Name', required: false, aliases: ['staffname', 'name'] },
    { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
    { key: 'role', label: 'Role', required: true, aliases: ['role', 'position', 'title'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'employmentType', label: 'Employment Type', required: false, aliases: ['employmenttype', 'contracttype'] },
    { key: 'yearsExperience', label: 'Years Experience', required: false, aliases: ['yearsexperience', 'experience'] },
  ],
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[^a-z0-9%]/g, '');
}

function toNumber(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const cleaned = String(val).replace(/[₦,\s%]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeDateString(raw: unknown): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function getDayOfWeekFromDate(dateStr: string): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dt = new Date(`${dateStr}T00:00:00Z`);
  return Number.isNaN(dt.getTime()) ? 'Monday' : days[dt.getUTCDay()];
}

function parseHour(timeStr: unknown): number {
  if (!timeStr) return 9;
  const m = String(timeStr).trim().match(/^(\d{1,2})/);
  if (!m) return 9;
  const h = Number(m[1]);
  return Number.isFinite(h) && h >= 0 && h <= 23 ? h : 9;
}

export function inspectCsvForMapping(
  csvText: string,
  kind: DatasetKind,
  fileName: string
): CsvInspectionResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });
  const headers = parsed.meta.fields ?? [];
  const schema = CANONICAL_SCHEMAS[kind];
  const autoMapping: Record<string, string> = {};

  for (const field of schema) {
    const exactOrAlias = headers.find((h) => {
      const norm = normalizeHeader(h);
      return (
        norm === normalizeHeader(field.key) ||
        field.aliases.some((a) => normalizeHeader(a) === norm)
      );
    });
    if (exactOrAlias) {
      autoMapping[field.key] = exactOrAlias;
    }
  }

  const missingRequiredFields = schema.filter(
    (f) => f.required && !autoMapping[f.key]
  );

  return {
    kind,
    fileName,
    headers,
    autoMapping,
    missingRequiredFields,
    previewRows: parsed.data.slice(0, 5),
    rawText: csvText,
  };
}

export function parseDailyOps(
  csvText: string,
  mapping: Record<string, string>,
  fileName: string,
  isCustomUpload: boolean
): { records: DailyOpsRecord[]; meta: DatasetSourceMeta; notes: DataQualityNote[] } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const records: DailyOpsRecord[] = [];
  let skippedRows = 0;
  let clampedOccupancyCount = 0;
  let negativeWaitCount = 0;
  let overtimePositiveCount = 0;

  for (const row of parsed.data) {
    const date = normalizeDateString(row[mapping.date]);
    const dept = String(row[mapping.department] ?? '').trim();
    if (!date || !dept) {
      skippedRows++;
      continue;
    }

    const dow =
      (mapping.dayOfWeek && String(row[mapping.dayOfWeek] ?? '').trim()) ||
      getDayOfWeekFromDate(date);
    const isWeekendRaw = mapping.isWeekend ? String(row[mapping.isWeekend] ?? '').trim().toLowerCase() : '';
    const isWeekend = isWeekendRaw
      ? isWeekendRaw === 'true' || isWeekendRaw === '1' || isWeekendRaw === 'yes'
      : dow === 'Saturday' || dow === 'Sunday';

    const docs = Math.max(0, toNumber(row[mapping.doctorsOnDuty], 0));
    const nurses = Math.max(0, toNumber(row[mapping.nursesOnDuty], 0));
    const sup = Math.max(0, toNumber(row[mapping.supportStaffOnDuty], 0));
    const totalStaff = Math.max(1, docs + nurses + sup);

    const patientsHandled = Math.max(0, toNumber(row[mapping.patientsHandledTotal], 0));
    const patientsAdmitted = Math.max(0, toNumber(row[mapping.patientsAdmitted], 0));
    const patientsDischarged = Math.max(0, toNumber(row[mapping.patientsDischarged], 0));

    let occ = toNumber(row[mapping.bedOccupancyRate], 0);
    if (occ > 100 || occ < 0) {
      clampedOccupancyCount++;
      occ = Math.max(0, Math.min(100, occ));
    }

    let wait = toNumber(row[mapping.avgWaitTimeMinutes], 0);
    if (wait < 0) {
      negativeWaitCount++;
      wait = 0;
    }

    const overtime = Math.max(0, toNumber(row[mapping.overtimeHoursLogged], 0));
    if (overtime > 0) overtimePositiveCount++;

    const ratioRaw = mapping.patientToStaffRatio
      ? toNumber(row[mapping.patientToStaffRatio], patientsHandled / totalStaff)
      : patientsHandled / totalStaff;

    const effRaw = mapping.operationalEfficiencyScore
      ? toNumber(row[mapping.operationalEfficiencyScore], 80)
      : 80;

    records.push({
      date,
      dayOfWeek: dow,
      isWeekend,
      department: dept,
      patientsAdmitted,
      patientsDischarged,
      patientsHandledTotal: patientsHandled,
      doctorsOnDuty: docs,
      nursesOnDuty: nurses,
      supportStaffOnDuty: sup,
      totalStaffOnDuty: docs + nurses + sup,
      bedsAvailable: Math.max(0, toNumber(row[mapping.bedsAvailable], 0)),
      bedsOccupied: Math.max(0, toNumber(row[mapping.bedsOccupied], 0)),
      bedOccupancyRate: Number(occ.toFixed(1)),
      patientToStaffRatio: Number(ratioRaw.toFixed(2)),
      avgWaitTimeMinutes: Math.round(wait),
      overtimeHoursLogged: Number(overtime.toFixed(1)),
      operationalEfficiencyScore: Number(effRaw.toFixed(1)),
    });
  }

  const notes: DataQualityNote[] = [];
  if (skippedRows > 0) {
    notes.push({
      id: 'ops-skipped',
      severity: 'warning',
      dataset: 'Daily Operations',
      title: `${skippedRows} incomplete daily rows skipped`,
      detail: 'Rows missing a valid Date or Department identifier were excluded cleanly.',
    });
  }
  if (clampedOccupancyCount > 0) {
    notes.push({
      id: 'ops-clamped-occ',
      severity: 'warning',
      dataset: 'Daily Operations',
      title: `${clampedOccupancyCount} occupancy values clamped to 0–100%`,
      detail: 'Out-of-range bed occupancy readings were normalized to physical capacity bounds.',
    });
  }
  if (negativeWaitCount > 0) {
    notes.push({
      id: 'ops-neg-wait',
      severity: 'warning',
      dataset: 'Daily Operations',
      title: `${negativeWaitCount} negative wait-time values sanitized`,
      detail: 'Negative wait durations were clamped to 0 minutes.',
    });
  }
  if (records.length > 0 && overtimePositiveCount === 0) {
    notes.push({
      id: 'ops-zero-overtime',
      severity: 'info',
      dataset: 'Daily Operations',
      title: 'OvertimeHours_Logged is uniformly 0.0 hrs',
      detail:
        'Logged overtime is 0.0 across all daily records; staffing workload analysis supplements this with shift-target shortfall hours.',
    });
  }

  return {
    records,
    meta: {
      kind: 'daily_ops',
      fileName,
      rowCount: records.length,
      skippedRows,
      isCustomUpload,
      loadedAt: new Date().toISOString(),
    },
    notes,
  };
}

export function parseDepartmentTargets(
  csvText: string,
  mapping: Record<string, string>,
  fileName: string,
  isCustomUpload: boolean
): { records: DepartmentTargetRecord[]; meta: DatasetSourceMeta; notes: DataQualityNote[] } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const records: DepartmentTargetRecord[] = [];
  let skippedRows = 0;

  for (const row of parsed.data) {
    const dept = String(row[mapping.department] ?? '').trim();
    if (!dept) {
      skippedRows++;
      continue;
    }
    const docsT = Math.max(0, toNumber(row[mapping.doctorsPerShiftTarget], 0));
    const nursesT = Math.max(0, toNumber(row[mapping.nursesPerShiftTarget], 0));
    const supT = Math.max(0, toNumber(row[mapping.supportStaffPerShiftTarget], 0));
    records.push({
      department: dept,
      totalBeds: Math.max(1, toNumber(row[mapping.totalBeds], 10)),
      doctorsPerShiftTarget: docsT,
      nursesPerShiftTarget: nursesT,
      supportStaffPerShiftTarget: supT,
      totalShiftTarget: docsT + nursesT + supT,
      totalRosteredStaff: Math.max(0, toNumber(row[mapping.totalRosteredStaff], 0)),
    });
  }

  return {
    records,
    meta: {
      kind: 'department_targets',
      fileName,
      rowCount: records.length,
      skippedRows,
      isCustomUpload,
      loadedAt: new Date().toISOString(),
    },
    notes: [],
  };
}

export function parsePatientEncounters(
  csvText: string,
  mapping: Record<string, string>,
  fileName: string,
  isCustomUpload: boolean
): { records: PatientEncounterRecord[]; meta: DatasetSourceMeta; notes: DataQualityNote[] } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const records: PatientEncounterRecord[] = [];
  let skippedRows = 0;

  for (const row of parsed.data) {
    const patientId = String(row[mapping.patientId] ?? '').trim();
    const dept = String(row[mapping.department] ?? '').trim();
    const arrivalDate = normalizeDateString(row[mapping.arrivalDate]);
    if (!patientId || !dept || !arrivalDate) {
      skippedRows++;
      continue;
    }

    const arrivalTime = String(row[mapping.arrivalTime] ?? '09:00').trim() || '09:00';
    const arrivalHour = parseHour(arrivalTime);
    const dow =
      (mapping.dayOfWeek && String(row[mapping.dayOfWeek] ?? '').trim()) ||
      getDayOfWeekFromDate(arrivalDate);

    const readmitRaw = String(row[mapping.readmittedWithin30Days] ?? '').trim().toLowerCase();
    const readmitted = readmitRaw === 'yes' || readmitRaw === 'true' || readmitRaw === '1';

    records.push({
      patientId,
      patientName: String(row[mapping.patientName] ?? 'Unknown').trim(),
      age: Math.max(0, toNumber(row[mapping.age], 0)),
      gender: String(row[mapping.gender] ?? 'Unspecified').trim(),
      department: dept,
      attendingPhysician: String(row[mapping.attendingPhysician] ?? 'Unassigned').trim(),
      arrivalDate,
      arrivalTime,
      arrivalHour,
      dayOfWeek: dow,
      timeSeenByClinician: String(row[mapping.timeSeenByClinician] ?? '').trim(),
      waitTimeMinutes: Math.max(0, toNumber(row[mapping.waitTimeMinutes], 0)),
      serviceDurationMinutes: Math.max(0, toNumber(row[mapping.serviceDurationMinutes], 0)),
      dischargeDate: normalizeDateString(row[mapping.dischargeDate]) ?? arrivalDate,
      lengthOfStayDays: Math.max(0, toNumber(row[mapping.lengthOfStayDays], 0)),
      diagnosisCategory: String(row[mapping.diagnosisCategory] ?? 'General').trim(),
      insuranceType: String(row[mapping.insuranceType] ?? 'Other').trim(),
      treatmentCostNGN: Math.max(0, toNumber(row[mapping.treatmentCostNGN], 0)),
      readmittedWithin30Days: readmitted,
      patientSatisfactionScore: Math.max(0, Math.min(5, toNumber(row[mapping.patientSatisfactionScore], 4))),
      dischargeStatus: String(row[mapping.dischargeStatus] ?? 'Discharged').trim(),
    });
  }

  const notes: DataQualityNote[] = [];
  if (skippedRows > 0) {
    notes.push({
      id: 'enc-skipped',
      severity: 'warning',
      dataset: 'Patient Encounters',
      title: `${skippedRows} malformed encounter rows skipped`,
      detail: 'Encounter rows missing Patient ID, Department, or Arrival Date were omitted.',
    });
  }

  return {
    records,
    meta: {
      kind: 'patient_encounters',
      fileName,
      rowCount: records.length,
      skippedRows,
      isCustomUpload,
      loadedAt: new Date().toISOString(),
    },
    notes,
  };
}

export function parseStaffRoster(
  csvText: string,
  mapping: Record<string, string>,
  fileName: string,
  isCustomUpload: boolean
): { records: StaffRosterRecord[]; meta: DatasetSourceMeta; notes: DataQualityNote[] } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const records: StaffRosterRecord[] = [];
  let skippedRows = 0;

  for (const row of parsed.data) {
    const staffId = String(row[mapping.staffId] ?? '').trim();
    const dept = String(row[mapping.department] ?? '').trim();
    const role = String(row[mapping.role] ?? '').trim();
    if (!staffId || !dept || !role) {
      skippedRows++;
      continue;
    }
    records.push({
      staffId,
      staffName: String(row[mapping.staffName] ?? 'Staff Member').trim(),
      gender: String(row[mapping.gender] ?? 'Unspecified').trim(),
      role,
      department: dept,
      employmentType: String(row[mapping.employmentType] ?? 'Full-Time').trim(),
      yearsExperience: Math.max(0, toNumber(row[mapping.yearsExperience], 0)),
    });
  }

  return {
    records,
    meta: {
      kind: 'staff_roster',
      fileName,
      rowCount: records.length,
      skippedRows,
      isCustomUpload,
      loadedAt: new Date().toISOString(),
    },
    notes: [],
  };
}

export async function loadBundledDatasets(): Promise<DatasetBundle> {
  const [opsText, targetsText, encText, rosterText] = await Promise.all([
    fetch('/data/daily_ops.csv').then((r) => {
      if (!r.ok) throw new Error('Failed to load daily_ops.csv');
      return r.text();
    }),
    fetch('/data/department_targets.csv').then((r) => {
      if (!r.ok) throw new Error('Failed to load department_targets.csv');
      return r.text();
    }),
    fetch('/data/patient_encounters.csv').then((r) => {
      if (!r.ok) throw new Error('Failed to load patient_encounters.csv');
      return r.text();
    }),
    fetch('/data/staff_roster.csv').then((r) => {
      if (!r.ok) throw new Error('Failed to load staff_roster.csv');
      return r.text();
    }),
  ]);

  const opsInspect = inspectCsvForMapping(opsText, 'daily_ops', 'daily_ops.csv');
  const targetsInspect = inspectCsvForMapping(targetsText, 'department_targets', 'department_targets.csv');
  const encInspect = inspectCsvForMapping(encText, 'patient_encounters', 'patient_encounters.csv');
  const rosterInspect = inspectCsvForMapping(rosterText, 'staff_roster', 'staff_roster.csv');

  const opsParsed = parseDailyOps(opsText, opsInspect.autoMapping, 'daily_ops.csv', false);
  const targetsParsed = parseDepartmentTargets(targetsText, targetsInspect.autoMapping, 'department_targets.csv', false);
  const encParsed = parsePatientEncounters(encText, encInspect.autoMapping, 'patient_encounters.csv', false);
  const rosterParsed = parseStaffRoster(rosterText, rosterInspect.autoMapping, 'staff_roster.csv', false);

  const qualityNotes: DataQualityNote[] = [
    ...opsParsed.notes,
    ...targetsParsed.notes,
    ...encParsed.notes,
    ...rosterParsed.notes,
    {
      id: 'dual-granularity',
      severity: 'info',
      dataset: 'Cross-Table Linkage',
      title: 'Daily Operations vs. Timestamped Patient Encounters',
      detail:
        'PatientsHandled_Total reflects daily active ward/unit volume across 3,650 daily logs, while Patient Encounters tracks 1,200 individual arrivals with ArrivalTime, Diagnosis, and TreatmentCost_NGN.',
    },
  ];

  return {
    dailyOps: opsParsed.records,
    targets: targetsParsed.records,
    encounters: encParsed.records,
    roster: rosterParsed.records,
    qualityNotes,
    sources: {
      daily_ops: opsParsed.meta,
      department_targets: targetsParsed.meta,
      patient_encounters: encParsed.meta,
      staff_roster: rosterParsed.meta,
    },
  };
}
