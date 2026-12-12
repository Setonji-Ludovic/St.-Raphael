import type {
  DailyOpsRecord,
  DepartmentTargetRecord,
  ForecastMetric,
  ForecastPoint,
  ForecastResult,
} from '../types/hospital';

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatShortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function generateForecast(
  dailyOps: DailyOpsRecord[],
  targets: DepartmentTargetRecord[],
  department: string,
  metric: ForecastMetric,
  horizonDays: number
): ForecastResult {
  const clampedHorizon = Math.max(7, Math.min(30, Math.round(horizonDays || 14)));
  const relevantOps =
    department === 'All Departments'
      ? dailyOps
      : dailyOps.filter((r) => r.department === department);

  if (relevantOps.length === 0) {
    return {
      metric,
      department,
      horizonDays: clampedHorizon,
      modelName: 'OLS Linear Trend + Weekday Seasonality (95% CI)',
      methodologyNote: 'Insufficient historical daily operations rows for the current selection.',
      avgHistorical: 0,
      avgProjected: 0,
      peakProjected: 0,
      peakDate: '',
      trendChangePct: 0,
      series: [],
    };
  }

  // Aggregate by date across selected department(s)
  const byDate = new Map<
    string,
    {
      handled: number;
      admitted: number;
      occSum: number;
      occCount: number;
      staffOnDuty: number;
      bedsOccupied: number;
      bedsTotal: number;
    }
  >();

  const targetBedsByDept = new Map<string, number>();
  for (const t of targets) {
    targetBedsByDept.set(t.department, t.totalBeds);
  }

  for (const row of relevantOps) {
    const cur = byDate.get(row.date) ?? {
      handled: 0,
      admitted: 0,
      occSum: 0,
      occCount: 0,
      staffOnDuty: 0,
      bedsOccupied: 0,
      bedsTotal: 0,
    };
    cur.handled += row.patientsHandledTotal;
    cur.admitted += row.patientsAdmitted;
    cur.occSum += row.bedOccupancyRate;
    cur.occCount += 1;
    cur.staffOnDuty += row.totalStaffOnDuty;
    cur.bedsOccupied += row.bedsOccupied;
    cur.bedsTotal += targetBedsByDept.get(row.department) ?? row.bedsOccupied + row.bedsAvailable;
    byDate.set(row.date, cur);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  const windowDates = sortedDates.slice(-90); // Fit on trailing 90 days for responsive trend & seasonality

  const targetShiftTotal =
    department === 'All Departments'
      ? targets.reduce((acc, t) => acc + t.totalShiftTarget, 0)
      : targets.find((t) => t.department === department)?.totalShiftTarget ?? 15;

  const extractMetricValue = (date: string): number => {
    const entry = byDate.get(date)!;
    if (metric === 'admissions') {
      return entry.handled;
    }
    if (metric === 'occupancy') {
      return entry.bedsTotal > 0
        ? (entry.bedsOccupied / entry.bedsTotal) * 100
        : entry.occSum / Math.max(1, entry.occCount);
    }
    // staffing: recommended clinical staff to sustain <= 1.25 patients per staff (or target shift baseline)
    const demandStaffNeeded = Math.ceil(entry.handled / 1.2);
    return Math.max(entry.staffOnDuty, demandStaffNeeded);
  };

  const values = windowDates.map(extractMetricValue);
  const n = values.length;

  // OLS Linear Regression: y = intercept + slope * x
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  const denom = sumXX - n * meanX * meanX;
  const rawSlope = denom > 0 ? (sumXY - n * meanX * meanY) / denom : 0;
  // Dampen slope slightly so 30-day extrapolations stay realistic
  const slope = rawSlope * 0.75;
  const intercept = meanY - slope * meanX;

  // Day-of-week additive seasonal residuals (0 = Sun .. 6 = Sat)
  const dowResiduals: number[][] = Array.from({ length: 7 }, () => []);
  const residuals: number[] = [];

  for (let i = 0; i < n; i++) {
    const dt = new Date(`${windowDates[i]}T00:00:00Z`);
    const dow = dt.getUTCDay();
    const trendVal = intercept + slope * i;
    const res = values[i] - trendVal;
    dowResiduals[dow].push(res);
  }

  const dowEffect = dowResiduals.map((arr) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0
  );

  for (let i = 0; i < n; i++) {
    const dt = new Date(`${windowDates[i]}T00:00:00Z`);
    const dow = dt.getUTCDay();
    const fitted = intercept + slope * i + dowEffect[dow];
    residuals.push(values[i] - fitted);
  }

  const mse =
    residuals.reduce((acc, r) => acc + r * r, 0) / Math.max(1, n - 2);
  const rmse = Math.sqrt(mse);

  const clampValue = (v: number): number => {
    if (metric === 'occupancy') return Number(Math.max(0, Math.min(100, v)).toFixed(1));
    if (metric === 'staffing') return Math.max(1, Math.round(v));
    return Math.max(0, Math.round(v));
  };

  const targetBaseline =
    metric === 'occupancy'
      ? 85
      : metric === 'staffing'
        ? targetShiftTotal
        : Number(meanY.toFixed(1));

  // Trailing 30 actual days + horizonDays forecast
  const historySliceStart = Math.max(0, windowDates.length - 30);
  const series: ForecastPoint[] = [];

  for (let i = historySliceStart; i < windowDates.length; i++) {
    const d = windowDates[i];
    const v = clampValue(values[i]);
    const isLastActual = i === windowDates.length - 1;
    series.push({
      date: d,
      label: formatShortDate(d),
      isForecast: false,
      actual: v,
      estimate: isLastActual ? v : null,
      lowerBound: isLastActual ? v : null,
      upperBound: isLastActual ? v : null,
      confidenceBand: isLastActual ? [v, v] : null,
      targetBaseline,
    });
  }

  const lastDate = windowDates[windowDates.length - 1];
  const projectedVals: number[] = [];
  let peakProjected = -Infinity;
  let peakDate = '';

  for (let h = 1; h <= clampedHorizon; h++) {
    const fDate = addDays(lastDate, h);
    const dt = new Date(`${fDate}T00:00:00Z`);
    const dow = dt.getUTCDay();
    const pointIdx = n - 1 + h;
    const rawEst = intercept + slope * pointIdx + dowEffect[dow];
    // Widening confidence interval across forecast horizon
    const margin = 1.645 * rmse * Math.sqrt(1 + h / Math.max(14, n));

    const est = clampValue(rawEst);
    const lo = clampValue(rawEst - margin);
    const hi = clampValue(rawEst + margin);

    projectedVals.push(est);
    if (est > peakProjected) {
      peakProjected = est;
      peakDate = fDate;
    }

    series.push({
      date: fDate,
      label: formatShortDate(fDate),
      isForecast: true,
      actual: null,
      estimate: est,
      lowerBound: lo,
      upperBound: hi,
      confidenceBand: [lo, hi],
      targetBaseline,
    });
  }

  const recent14 = values.slice(-14);
  const avgHistorical = Number(
    (recent14.reduce((a, b) => a + b, 0) / Math.max(1, recent14.length)).toFixed(1)
  );
  const avgProjected = Number(
    (projectedVals.reduce((a, b) => a + b, 0) / Math.max(1, projectedVals.length)).toFixed(1)
  );
  const trendChangePct =
    avgHistorical > 0
      ? Number((((avgProjected - avgHistorical) / avgHistorical) * 100).toFixed(1))
      : 0;

  return {
    metric,
    department,
    horizonDays: clampedHorizon,
    modelName: 'Damped Linear Trend + Weekday Seasonality (90% CI)',
    methodologyNote: `Estimate fitted on trailing ${n} days of ${department} logs using OLS linear trend combined with day-of-week seasonal offsets and empirical residual confidence bounds.`,
    avgHistorical,
    avgProjected,
    peakProjected: peakProjected === -Infinity ? 0 : peakProjected,
    peakDate,
    trendChangePct,
    series,
  };
}
