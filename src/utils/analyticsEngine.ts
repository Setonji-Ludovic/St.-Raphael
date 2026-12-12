import type {
  DailyOpsRecord,
  DatasetBundle,
  DepartmentTargetRecord,
  ForecastResult,
  PatientEncounterRecord,
  StaffRosterRecord,
} from '../types/hospital';

export interface FilteredData {
  dailyOps: DailyOpsRecord[];
  encounters: PatientEncounterRecord[];
  targets: DepartmentTargetRecord[];
  roster: StaffRosterRecord[];
}

export interface TimeSeriesPoint {
  date: string;
  label: string;
  patientsHandled: number;
  patientsAdmitted: number;
  encounters: number;
  avgWaitMinutes: number;
  bedOccupancyPct: number;
  doctorsOnDuty: number;
  nursesOnDuty: number;
  supportOnDuty: number;
  totalStaffOnDuty: number;
  targetStaff: number;
  patientToStaffRatio: number;
  overtimeHours: number;
  isOccupancySpike: boolean;
}

export interface HeatmapCell {
  day: string;
  hour: number;
  count: number;
  avgWait: number;
}

export interface DepartmentMetricsRow {
  department: string;
  totalBeds: number;
  totalHandled: number;
  totalAdmitted: number;
  encounterCount: number;
  avgDailyHandled: number;
  avgWaitMinutes: number;
  maxWaitMinutes: number;
  avgOccupancyPct: number;
  peakOccupancyPct: number;
  spikeDays: number;
  avgEfficiencyScore: number;
  avgStaffOnDuty: number;
  targetStaffPerShift: number;
  understaffedShifts: number;
  overtimeHoursLogged: number;
  estimatedShortfallHours: number;
  avgPatientToStaffRatio: number;
  totalTreatmentCostNGN: number;
  readmissionRatePct: number;
  avgSatisfaction: number;
  rosteredDoctors: number;
  rosteredNurses: number;
  rosteredSupport: number;
  totalRostered: number;
}

export interface UnderstaffedAlertRow {
  id: string;
  date: string;
  dayOfWeek: string;
  department: string;
  actualStaff: number;
  targetStaff: number;
  deficit: number;
  doctorDeficit: number;
  nurseDeficit: number;
  supportDeficit: number;
  patientsHandled: number;
  patientToStaffRatio: number;
  bedOccupancyPct: number;
  avgWaitMinutes: number;
  severity: 'Critical' | 'Elevated';
}

export interface NarrativeInsight {
  id: string;
  pillar: 'Demand & Wait' | 'Workforce' | 'Bottlenecks' | 'Financial & Quality';
  headline: string;
  detail: string;
}

export interface DashboardAnalytics {
  kpis: {
    totalPatientsHandled: number;
    totalInpatientAdmits: number;
    totalEncounters: number;
    avgWaitMinutes: number;
    avgBedOccupancyPct: number;
    peakBedOccupancyPct: number;
    occupancySpikeCount: number;
    understaffedShiftCount: number;
    totalOvertimeLogged: number;
    estimatedShortfallHours: number;
    avgPatientToStaffRatio: number;
    avgEfficiencyScore: number;
    totalTreatmentCostNGN: number;
    avgTreatmentCostNGN: number;
    readmissionRatePct: number;
    avgSatisfaction: number;
    rosteredHeadcount: number;
  };
  timeSeries: TimeSeriesPoint[];
  granularity: 'Daily' | 'Weekly';
  heatmap: HeatmapCell[];
  peakArrivalWindow: { day: string; hourLabel: string; count: number };
  departmentRows: DepartmentMetricsRow[];
  understaffedAlerts: UnderstaffedAlertRow[];
  occupancySpikes: Array<{
    date: string;
    department: string;
    occupancyPct: number;
    bedsOccupied: number;
    avgWaitMinutes: number;
  }>;
  rosterBreakdown: {
    byRole: Array<{ role: string; count: number }>;
    byEmployment: Array<{ type: string; count: number }>;
  };
  narrativeInsights: NarrativeInsight[];
}

export function filterBundle(
  bundle: DatasetBundle,
  department: string,
  startDate: string,
  endDate: string
): FilteredData {
  const matchesDept = (d: string) =>
    department === 'All Departments' || d === department;

  const dailyOps = bundle.dailyOps.filter(
    (r) =>
      matchesDept(r.department) &&
      (!startDate || r.date >= startDate) &&
      (!endDate || r.date <= endDate)
  );

  const encounters = bundle.encounters.filter(
    (r) =>
      matchesDept(r.department) &&
      (!startDate || r.arrivalDate >= startDate) &&
      (!endDate || r.arrivalDate <= endDate)
  );

  const targets = bundle.targets.filter((t) => matchesDept(t.department));
  const roster = bundle.roster.filter((s) => matchesDept(s.department));

  return { dailyOps, encounters, targets, roster };
}

function getWeekStart(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

function formatAxisDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function computeDashboardAnalytics(
  filtered: FilteredData,
  departmentFilter: string
): DashboardAnalytics {
  const { dailyOps, encounters, targets, roster } = filtered;
  const targetMap = new Map<string, DepartmentTargetRecord>();
  for (const t of targets) {
    targetMap.set(t.department, t);
  }

  // Unique dates to decide Daily vs Weekly chart aggregation
  const uniqueDates = Array.from(new Set(dailyOps.map((r) => r.date))).sort();
  const useWeekly = uniqueDates.length > 65;

  // Encounter counts indexed by date
  const encByDate = new Map<string, number>();
  for (const e of encounters) {
    encByDate.set(e.arrivalDate, (encByDate.get(e.arrivalDate) ?? 0) + 1);
  }

  // Time series aggregation
  const bucketMap = new Map<
    string,
    {
      handled: number;
      admitted: number;
      encounters: number;
      waitSum: number;
      occSum: number;
      docs: number;
      nurses: number;
      support: number;
      totalStaff: number;
      targetStaff: number;
      ratioSum: number;
      overtime: number;
      count: number;
      daySlots: Set<string>;
      maxOccInBucket: number;
    }
  >();

  // First aggregate by exact date so multi-dept days average properly
  const dailyBucket = new Map<
    string,
    {
      handled: number;
      admitted: number;
      waitSum: number;
      occSum: number;
      docs: number;
      nurses: number;
      support: number;
      totalStaff: number;
      targetStaff: number;
      ratioSum: number;
      overtime: number;
      count: number;
      maxOcc: number;
    }
  >();

  for (const r of dailyOps) {
    const t = targetMap.get(r.department);
    const cur = dailyBucket.get(r.date) ?? {
      handled: 0,
      admitted: 0,
      waitSum: 0,
      occSum: 0,
      docs: 0,
      nurses: 0,
      support: 0,
      totalStaff: 0,
      targetStaff: 0,
      ratioSum: 0,
      overtime: 0,
      count: 0,
      maxOcc: 0,
    };
    cur.handled += r.patientsHandledTotal;
    cur.admitted += r.patientsAdmitted;
    cur.waitSum += r.avgWaitTimeMinutes;
    cur.occSum += r.bedOccupancyRate;
    cur.docs += r.doctorsOnDuty;
    cur.nurses += r.nursesOnDuty;
    cur.support += r.supportStaffOnDuty;
    cur.totalStaff += r.totalStaffOnDuty;
    cur.targetStaff += t?.totalShiftTarget ?? r.totalStaffOnDuty;
    cur.ratioSum += r.patientToStaffRatio;
    cur.overtime += r.overtimeHoursLogged;
    cur.count += 1;
    cur.maxOcc = Math.max(cur.maxOcc, r.bedOccupancyRate);
    dailyBucket.set(r.date, cur);
  }

  for (const [date, d] of dailyBucket.entries()) {
    const key = useWeekly ? getWeekStart(date) : date;
    const cur = bucketMap.get(key) ?? {
      handled: 0,
      admitted: 0,
      encounters: 0,
      waitSum: 0,
      occSum: 0,
      docs: 0,
      nurses: 0,
      support: 0,
      totalStaff: 0,
      targetStaff: 0,
      ratioSum: 0,
      overtime: 0,
      count: 0,
      daySlots: new Set<string>(),
      maxOccInBucket: 0,
    };
    cur.handled += d.handled;
    cur.admitted += d.admitted;
    cur.encounters += encByDate.get(date) ?? 0;
    cur.waitSum += d.waitSum / d.count;
    cur.occSum += d.occSum / d.count;
    cur.docs += d.docs;
    cur.nurses += d.nurses;
    cur.support += d.support;
    cur.totalStaff += d.totalStaff;
    cur.targetStaff += d.targetStaff;
    cur.ratioSum += d.ratioSum / d.count;
    cur.overtime += d.overtime;
    cur.count += 1;
    cur.daySlots.add(date);
    cur.maxOccInBucket = Math.max(cur.maxOccInBucket, d.occSum / d.count);
    bucketMap.set(key, cur);
  }

  const timeSeries: TimeSeriesPoint[] = Array.from(bucketMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => {
      const daysInBucket = Math.max(1, v.daySlots.size);
      const occ = Number((v.occSum / v.count).toFixed(1));
      return {
        date: key,
        label: formatAxisDate(key),
        patientsHandled: Math.round(v.handled / daysInBucket),
        patientsAdmitted: Math.round(v.admitted / daysInBucket),
        encounters: v.encounters,
        avgWaitMinutes: Number((v.waitSum / v.count).toFixed(1)),
        bedOccupancyPct: occ,
        doctorsOnDuty: Number((v.docs / daysInBucket).toFixed(1)),
        nursesOnDuty: Number((v.nurses / daysInBucket).toFixed(1)),
        supportOnDuty: Number((v.support / daysInBucket).toFixed(1)),
        totalStaffOnDuty: Number((v.totalStaff / daysInBucket).toFixed(1)),
        targetStaff: Number((v.targetStaff / daysInBucket).toFixed(1)),
        patientToStaffRatio: Number((v.ratioSum / v.count).toFixed(2)),
        overtimeHours: Number(v.overtime.toFixed(1)),
        isOccupancySpike: occ >= 90 || v.maxOccInBucket >= 92,
      };
    });

  // Day-of-week x Hour Heatmap (from Patient Encounters)
  const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const hmCounts = new Map<string, { count: number; waitSum: number }>();
  for (const e of encounters) {
    const k = `${e.dayOfWeek}__${e.arrivalHour}`;
    const cur = hmCounts.get(k) ?? { count: 0, waitSum: 0 };
    cur.count += 1;
    cur.waitSum += e.waitTimeMinutes;
    hmCounts.set(k, cur);
  }
  const heatmap: HeatmapCell[] = [];
  let peakArrivalWindow = { day: 'Monday', hourLabel: '09:00', count: 0 };
  for (const day of dayOrder) {
    for (let hour = 0; hour < 24; hour++) {
      const cell = hmCounts.get(`${day}__${hour}`) ?? { count: 0, waitSum: 0 };
      if (cell.count > peakArrivalWindow.count) {
        peakArrivalWindow = {
          day,
          hourLabel: `${String(hour).padStart(2, '0')}:00`,
          count: cell.count,
        };
      }
      heatmap.push({
        day,
        hour,
        count: cell.count,
        avgWait: cell.count > 0 ? Math.round(cell.waitSum / cell.count) : 0,
      });
    }
  }

  // Per-department summary + understaffed shifts + occupancy spikes
  const deptNames = Array.from(
    new Set([
      ...targets.map((t) => t.department),
      ...dailyOps.map((r) => r.department),
    ])
  ).sort();

  const understaffedAlerts: UnderstaffedAlertRow[] = [];
  const occupancySpikes: DashboardAnalytics['occupancySpikes'] = [];

  const departmentRows: DepartmentMetricsRow[] = deptNames.map((dept) => {
    const ops = dailyOps.filter((r) => r.department === dept);
    const encs = encounters.filter((e) => e.department === dept);
    const rStaff = roster.filter((s) => s.department === dept);
    const target = targetMap.get(dept);
    const targetStaff = target?.totalShiftTarget ?? 0;

    let totalHandled = 0;
    let totalAdmitted = 0;
    let waitSum = 0;
    let maxWait = 0;
    let occSum = 0;
    let peakOcc = 0;
    let spikeDays = 0;
    let effSum = 0;
    let staffSum = 0;
    let ratioSum = 0;
    let overtimeSum = 0;
    let understaffedCount = 0;
    let shortfallHours = 0;

    for (const r of ops) {
      totalHandled += r.patientsHandledTotal;
      totalAdmitted += r.patientsAdmitted;
      waitSum += r.avgWaitTimeMinutes;
      maxWait = Math.max(maxWait, r.avgWaitTimeMinutes);
      occSum += r.bedOccupancyRate;
      peakOcc = Math.max(peakOcc, r.bedOccupancyRate);
      effSum += r.operationalEfficiencyScore;
      staffSum += r.totalStaffOnDuty;
      ratioSum += r.patientToStaffRatio;
      overtimeSum += r.overtimeHoursLogged;

      if (r.bedOccupancyRate >= 90) {
        spikeDays++;
        occupancySpikes.push({
          date: r.date,
          department: dept,
          occupancyPct: r.bedOccupancyRate,
          bedsOccupied: r.bedsOccupied,
          avgWaitMinutes: r.avgWaitTimeMinutes,
        });
      }

      if (target) {
        const docDef = Math.max(0, target.doctorsPerShiftTarget - r.doctorsOnDuty);
        const nurseDef = Math.max(0, target.nursesPerShiftTarget - r.nursesOnDuty);
        const supDef = Math.max(0, target.supportStaffPerShiftTarget - r.supportStaffOnDuty);
        const totalDef = docDef + nurseDef + supDef;
        if (totalDef > 0 || r.patientToStaffRatio >= 2.2) {
          understaffedCount++;
          shortfallHours += totalDef * 8;
          understaffedAlerts.push({
            id: `${r.date}-${dept}`,
            date: r.date,
            dayOfWeek: r.dayOfWeek,
            department: dept,
            actualStaff: r.totalStaffOnDuty,
            targetStaff: target.totalShiftTarget,
            deficit: totalDef,
            doctorDeficit: docDef,
            nurseDeficit: nurseDef,
            supportDeficit: supDef,
            patientsHandled: r.patientsHandledTotal,
            patientToStaffRatio: r.patientToStaffRatio,
            bedOccupancyPct: r.bedOccupancyRate,
            avgWaitMinutes: r.avgWaitTimeMinutes,
            severity: totalDef >= 3 || r.bedOccupancyRate >= 92 ? 'Critical' : 'Elevated',
          });
        }
      }
    }

    const costSum = encs.reduce((acc, e) => acc + e.treatmentCostNGN, 0);
    const readmitCount = encs.filter((e) => e.readmittedWithin30Days).length;
    const satSum = encs.reduce((acc, e) => acc + e.patientSatisfactionScore, 0);
    const encWaitMax = encs.reduce((m, e) => Math.max(m, e.waitTimeMinutes), 0);

    const nOps = Math.max(1, ops.length);
    return {
      department: dept,
      totalBeds: target?.totalBeds ?? 0,
      totalHandled,
      totalAdmitted,
      encounterCount: encs.length,
      avgDailyHandled: Number((totalHandled / nOps).toFixed(1)),
      avgWaitMinutes: Number((waitSum / nOps).toFixed(1)),
      maxWaitMinutes: Math.max(maxWait, encWaitMax),
      avgOccupancyPct: Number((occSum / nOps).toFixed(1)),
      peakOccupancyPct: Number(peakOcc.toFixed(1)),
      spikeDays,
      avgEfficiencyScore: Number((effSum / nOps).toFixed(1)),
      avgStaffOnDuty: Number((staffSum / nOps).toFixed(1)),
      targetStaffPerShift: targetStaff,
      understaffedShifts: understaffedCount,
      overtimeHoursLogged: Number(overtimeSum.toFixed(1)),
      estimatedShortfallHours: Math.round(shortfallHours),
      avgPatientToStaffRatio: Number((ratioSum / nOps).toFixed(2)),
      totalTreatmentCostNGN: costSum,
      readmissionRatePct:
        encs.length > 0 ? Number(((readmitCount / encs.length) * 100).toFixed(1)) : 0,
      avgSatisfaction:
        encs.length > 0 ? Number((satSum / encs.length).toFixed(2)) : 0,
      rosteredDoctors: rStaff.filter((s) => s.role === 'Doctor').length,
      rosteredNurses: rStaff.filter((s) => s.role === 'Nurse').length,
      rosteredSupport: rStaff.filter((s) => s.role === 'Support Staff').length,
      totalRostered: rStaff.length,
    };
  });

  understaffedAlerts.sort((a, b) => {
    if (b.deficit !== a.deficit) return b.deficit - a.deficit;
    return b.bedOccupancyPct - a.bedOccupancyPct;
  });

  occupancySpikes.sort((a, b) => b.occupancyPct - a.occupancyPct);

  // Executive KPIs
  const nTotalOps = Math.max(1, dailyOps.length);
  const totalPatientsHandled = dailyOps.reduce((a, r) => a + r.patientsHandledTotal, 0);
  const totalInpatientAdmits = dailyOps.reduce((a, r) => a + r.patientsAdmitted, 0);
  const avgWaitMinutes = Number(
    (dailyOps.reduce((a, r) => a + r.avgWaitTimeMinutes, 0) / nTotalOps).toFixed(1)
  );
  const avgBedOccupancyPct = Number(
    (dailyOps.reduce((a, r) => a + r.bedOccupancyRate, 0) / nTotalOps).toFixed(1)
  );
  const peakBedOccupancyPct = dailyOps.reduce(
    (m, r) => Math.max(m, r.bedOccupancyRate),
    0
  );
  const totalOvertimeLogged = Number(
    dailyOps.reduce((a, r) => a + r.overtimeHoursLogged, 0).toFixed(1)
  );
  const estimatedShortfallHours = departmentRows.reduce(
    (a, d) => a + d.estimatedShortfallHours,
    0
  );
  const avgPatientToStaffRatio = Number(
    (dailyOps.reduce((a, r) => a + r.patientToStaffRatio, 0) / nTotalOps).toFixed(2)
  );
  const avgEfficiencyScore = Number(
    (dailyOps.reduce((a, r) => a + r.operationalEfficiencyScore, 0) / nTotalOps).toFixed(1)
  );
  const totalTreatmentCostNGN = encounters.reduce(
    (a, e) => a + e.treatmentCostNGN,
    0
  );
  const avgTreatmentCostNGN =
    encounters.length > 0 ? Math.round(totalTreatmentCostNGN / encounters.length) : 0;
  const readmissionRatePct =
    encounters.length > 0
      ? Number(
          (
            (encounters.filter((e) => e.readmittedWithin30Days).length /
              encounters.length) *
            100
          ).toFixed(1)
        )
      : 0;
  const avgSatisfaction =
    encounters.length > 0
      ? Number(
          (
            encounters.reduce((a, e) => a + e.patientSatisfactionScore, 0) /
            encounters.length
          ).toFixed(2)
        )
      : 0;

  // Roster breakdown
  const roleCounts = new Map<string, number>();
  const empCounts = new Map<string, number>();
  for (const s of roster) {
    roleCounts.set(s.role, (roleCounts.get(s.role) ?? 0) + 1);
    empCounts.set(s.employmentType, (empCounts.get(s.employmentType) ?? 0) + 1);
  }

  // Dynamic narrative insights
  const sortedByWait = [...departmentRows].sort((a, b) => b.avgWaitMinutes - a.avgWaitMinutes);
  const sortedBySpike = [...departmentRows].sort((a, b) => b.spikeDays - a.spikeDays);
  const sortedByUnderstaff = [...departmentRows].sort(
    (a, b) => b.understaffedShifts - a.understaffedShifts
  );
  const sortedByCost = [...departmentRows].sort(
    (a, b) => b.totalTreatmentCostNGN - a.totalTreatmentCostNGN
  );

  const narrativeInsights: NarrativeInsight[] = [];

  if (sortedByWait[0]) {
    const topWait = sortedByWait[0];
    narrativeInsights.push({
      id: 'insight-wait',
      pillar: 'Demand & Wait',
      headline: `${topWait.department} records the highest wait latency (${topWait.avgWaitMinutes} min avg)`,
      detail: `Across ${departmentFilter === 'All Departments' ? 'all 10 departments' : departmentFilter}, peak patient arrivals concentrate on ${peakArrivalWindow.day}s around ${peakArrivalWindow.hourLabel} (${peakArrivalWindow.count} timestamped arrivals). Staggering triage coverage ahead of this window directly cuts wait queues.`,
    });
  }

  if (sortedByUnderstaff[0]) {
    const topUnder = sortedByUnderstaff[0];
    narrativeInsights.push({
      id: 'insight-staff',
      pillar: 'Workforce',
      headline: `${understaffedAlerts.length.toLocaleString()} shift-days operated below target staffing`,
      detail: `${topUnder.department} logged ${topUnder.understaffedShifts} understaffed shifts (${topUnder.estimatedShortfallHours.toLocaleString()} estimated shortfall hours). Note that logged overtime is ${totalOvertimeLogged} hrs, indicating unrecorded shift compression rather than compensated overtime.`,
    });
  }

  if (sortedBySpike[0]) {
    const topSpike = sortedBySpike[0];
    narrativeInsights.push({
      id: 'insight-bottleneck',
      pillar: 'Bottlenecks',
      headline: `${occupancySpikes.length.toLocaleString()} capacity spikes reached ≥90% bed occupancy`,
      detail: `${topSpike.department} experienced ${topSpike.spikeDays} high-saturation days (peak ${topSpike.peakOccupancyPct}%). Proactive discharge acceleration before 11:00 AM is recommended whenever 7-day projected occupancy crosses 85%.`,
    });
  }

  if (sortedByCost[0]) {
    const topCost = sortedByCost[0];
    narrativeInsights.push({
      id: 'insight-cost',
      pillar: 'Financial & Quality',
      headline: `₦${(totalTreatmentCostNGN / 1_000_000).toFixed(2)}M total encounter billing · ${readmissionRatePct}% 30-day readmission`,
      detail: `${topCost.department} leads clinical spend at ₦${(topCost.totalTreatmentCostNGN / 1_000_000).toFixed(2)}M across ${topCost.encounterCount} encounters, with an average hospital satisfaction score of ${avgSatisfaction} / 5.0.`,
    });
  }

  return {
    kpis: {
      totalPatientsHandled,
      totalInpatientAdmits,
      totalEncounters: encounters.length,
      avgWaitMinutes,
      avgBedOccupancyPct,
      peakBedOccupancyPct,
      occupancySpikeCount: occupancySpikes.length,
      understaffedShiftCount: understaffedAlerts.length,
      totalOvertimeLogged,
      estimatedShortfallHours,
      avgPatientToStaffRatio,
      avgEfficiencyScore,
      totalTreatmentCostNGN,
      avgTreatmentCostNGN,
      readmissionRatePct,
      avgSatisfaction,
      rosteredHeadcount: roster.length,
    },
    timeSeries,
    granularity: useWeekly ? 'Weekly' : 'Daily',
    heatmap,
    peakArrivalWindow,
    departmentRows,
    understaffedAlerts,
    occupancySpikes,
    rosterBreakdown: {
      byRole: Array.from(roleCounts.entries()).map(([role, count]) => ({ role, count })),
      byEmployment: Array.from(empCounts.entries()).map(([type, count]) => ({ type, count })),
    },
    narrativeInsights,
  };
}

export function buildChatContext(
  bundle: DatasetBundle,
  analytics: DashboardAnalytics,
  departmentFilter: string,
  startDate: string,
  endDate: string,
  forecast: ForecastResult
) {
  // Monthly wait time & volume breakdown across full dataset so questions like "last month" are exact
  const monthlyMap = new Map<
    string,
    Map<string, { waitSum: number; count: number; handled: number; occSum: number; overtime: number }>
  >();

  for (const r of bundle.dailyOps) {
    const ym = r.date.slice(0, 7);
    if (!monthlyMap.has(ym)) monthlyMap.set(ym, new Map());
    const dMap = monthlyMap.get(ym)!;
    const cur = dMap.get(r.department) ?? {
      waitSum: 0,
      count: 0,
      handled: 0,
      occSum: 0,
      overtime: 0,
    };
    cur.waitSum += r.avgWaitTimeMinutes;
    cur.count += 1;
    cur.handled += r.patientsHandledTotal;
    cur.occSum += r.bedOccupancyRate;
    cur.overtime += r.overtimeHoursLogged;
    dMap.set(r.department, cur);
  }

  const monthlySummary = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, dMap]) => {
      const depts = Array.from(dMap.entries())
        .map(([department, v]) => ({
          department,
          avgWaitMinutes: Number((v.waitSum / v.count).toFixed(1)),
          avgOccupancyPct: Number((v.occSum / v.count).toFixed(1)),
          patientsHandled: v.handled,
          overtimeHours: Number(v.overtime.toFixed(1)),
        }))
        .sort((a, b) => b.avgWaitMinutes - a.avgWaitMinutes);
      return {
        month,
        longestWaitDepartment: depts[0]?.department,
        longestWaitMinutes: depts[0]?.avgWaitMinutes,
        totalHandled: depts.reduce((a, d) => a + d.patientsHandled, 0),
        avgWaitAllDepts: Number(
          (depts.reduce((a, d) => a + d.avgWaitMinutes, 0) / Math.max(1, depts.length)).toFixed(1)
        ),
        avgOccupancyAllDepts: Number(
          (depts.reduce((a, d) => a + d.avgOccupancyPct, 0) / Math.max(1, depts.length)).toFixed(1)
        ),
        top3LongestWait: depts.slice(0, 3),
      };
    });

  return {
    meta: {
      activeDepartmentFilter: departmentFilter,
      activeDateRange: `${startDate} to ${endDate}`,
      dailyOpsRowsTotal: bundle.dailyOps.length,
      encountersRowsTotal: bundle.encounters.length,
      rosterRowsTotal: bundle.roster.length,
      departmentsCount: bundle.targets.length,
      availableDepartments: bundle.targets.map((t) => t.department),
      latestDateInDataset:
        bundle.dailyOps.length > 0
          ? bundle.dailyOps.reduce((m, r) => (r.date > m ? r.date : m), '')
          : '',
    },
    filteredKPIs: analytics.kpis,
    peakArrivalWindow: analytics.peakArrivalWindow,
    departmentBreakdown: analytics.departmentRows.map((d) => ({
      department: d.department,
      totalBeds: d.totalBeds,
      totalHandled: d.totalHandled,
      totalAdmitted: d.totalAdmitted,
      encounters: d.encounterCount,
      avgWaitMinutes: d.avgWaitMinutes,
      maxWaitMinutes: d.maxWaitMinutes,
      avgOccupancyPct: d.avgOccupancyPct,
      peakOccupancyPct: d.peakOccupancyPct,
      spikeDaysOver90Pct: d.spikeDays,
      avgPatientToStaffRatio: d.avgPatientToStaffRatio,
      understaffedShifts: d.understaffedShifts,
      overtimeHoursLogged: d.overtimeHoursLogged,
      estimatedShortfallHours: d.estimatedShortfallHours,
      avgEfficiencyScore: d.avgEfficiencyScore,
      totalTreatmentCostNGN: d.totalTreatmentCostNGN,
      readmissionRatePct: d.readmissionRatePct,
      avgSatisfaction: d.avgSatisfaction,
      totalRostered: d.totalRostered,
    })),
    monthlySummary2025: monthlySummary,
    topUnderstaffedAlerts: analytics.understaffedAlerts.slice(0, 8),
    activeForecast: {
      metric: forecast.metric,
      department: forecast.department,
      horizonDays: forecast.horizonDays,
      modelName: forecast.modelName,
      avgHistorical14d: forecast.avgHistorical,
      avgProjected: forecast.avgProjected,
      peakProjected: forecast.peakProjected,
      peakDate: forecast.peakDate,
      trendChangePct: forecast.trendChangePct,
    },
    dataQualityNotes: bundle.qualityNotes,
  };
}
