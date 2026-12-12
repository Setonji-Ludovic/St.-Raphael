import React from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, BedDouble, ShieldAlert, TrendingUp } from 'lucide-react';
import type { ForecastMetric, ForecastResult } from '../types/hospital';
import type { DashboardAnalytics } from '../utils/analyticsEngine';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface BottlenecksForecastSectionProps {
  analytics: DashboardAnalytics;
  forecast: ForecastResult;
  forecastMetric: ForecastMetric;
  horizonDays: number;
  onChangeMetric: (m: ForecastMetric) => void;
  onChangeHorizon: (days: number) => void;
  departmentFilter: string;
  aiAppliedBanner: string | null;
}

export const BottlenecksForecastSection: React.FC<
  BottlenecksForecastSectionProps
> = ({
  analytics,
  forecast,
  forecastMetric,
  horizonDays,
  onChangeMetric,
  onChangeHorizon,
  departmentFilter,
  aiAppliedBanner,
}) => {
  const { kpis, timeSeries, granularity, understaffedAlerts } = analytics;

  const metricMeta: Record<
    ForecastMetric,
    { label: string; unit: string; baselineLabel: string }
  > = {
    admissions: {
      label: 'Daily Patient Demand',
      unit: 'patients/day',
      baselineLabel: '90-Day Mean',
    },
    occupancy: {
      label: 'Bed Occupancy Rate',
      unit: '%',
      baselineLabel: '85% Safe Cap',
    },
    staffing: {
      label: 'Required On-Duty Staff',
      unit: 'clinicians/day',
      baselineLabel: 'Target Shift Allocation',
    },
  };

  const activeMeta = metricMeta[forecastMetric];

  return (
    <section className="grid grid-cols-12 gap-4">
      <div className="col-span-12">
        <SectionHeader
          eyebrow="03 // Capacity & Projections"
          title="Bottlenecks & Forecasting"
          subtitle={`Capacity saturation alerts, understaffed shift detection, and ${horizonDays}-day statistical resource projections for ${
            departmentFilter === 'All Departments' ? 'all units' : departmentFilter
          }.`}
        />
      </div>

      {aiAppliedBanner && (
        <div
          className="col-span-12 px-5 py-3 rounded-[12px] text-xs text-white flex items-center justify-between gap-4"
          style={{ backgroundColor: '#0A3641' }}
        >
          <div>
            <span className="font-mono font-bold uppercase tracking-wider text-[#00A887] mr-2">
              AI Forecast Synced ·
            </span>
            <span>{aiAppliedBanner}</span>
          </div>
        </div>
      )}

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={0}
            icon={BedDouble}
            title="Avg Bed Occupancy"
            value={`${kpis.avgBedOccupancyPct}%`}
            description={`Peak recorded bed saturation reached ${kpis.peakBedOccupancyPct}% during the period.`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={1}
            icon={AlertOctagon}
            title="Capacity Spikes (≥90%)"
            value={kpis.occupancySpikeCount.toLocaleString()}
            description="Unit-days crossing 90% bed utilization requiring rapid discharge triage."
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={2}
            icon={ShieldAlert}
            title="Understaffed Shifts"
            value={kpis.understaffedShiftCount.toLocaleString()}
            description="Shifts operating below doctor/nurse/support targets or ≥2.2:1 patient load."
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={3}
            icon={TrendingUp}
            title={`${horizonDays}d Projected Peak`}
            value={`${forecast.peakProjected}${forecastMetric === 'occupancy' ? '%' : ''}`}
            description={`ESTIMATE · ${forecast.trendChangePct >= 0 ? '+' : ''}${forecast.trendChangePct}% vs. prior 14-day mean (${forecast.peakDate || 'N/A'}).`}
          />
        </div>
      </div>

      {/* Interactive Forecast Panel */}
      <div className="col-span-12 bento-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 mb-4 border-b border-[#0E1726]/8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
                Forecast Model · Estimate · 90% CI
              </span>
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              {horizonDays}-Day Resource Forecast — {activeMeta.label}
            </h3>
            <p className="text-xs italic text-[#64748B] mt-0.5">
              {forecast.methodologyNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex bg-[#F4F6F9] p-1 rounded-[6px] gap-1">
              {(['admissions', 'occupancy', 'staffing'] as ForecastMetric[]).map(
                (m) => (
                  <button
                    key={m}
                    onClick={() => onChangeMetric(m)}
                    className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold transition-colors ${
                      forecastMetric === m
                        ? 'bg-[#0A3641] text-white'
                        : 'text-[#64748B] hover:text-[#0E1726]'
                    }`}
                  >
                    {m === 'admissions'
                      ? 'Demand'
                      : m === 'occupancy'
                        ? 'Occupancy %'
                        : 'Staff Needs'}
                  </button>
                )
              )}
            </div>

            <div className="inline-flex bg-[#F4F6F9] p-1 rounded-[6px] gap-1">
              {[7, 14, 21, 30].map((days) => (
                <button
                  key={days}
                  onClick={() => onChangeHorizon(days)}
                  className={`px-2.5 py-1.5 rounded-[4px] text-xs font-mono font-semibold transition-colors ${
                    horizonDays === days
                      ? 'bg-[#00A887] text-white'
                      : 'text-[#64748B] hover:text-[#0E1726]'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-xs">
          <div className="p-3 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6F9]">
            <span className="text-[#64748B]">Trailing 14-Day Actual Mean</span>
            <div className="text-base font-bold font-mono tabular-nums text-[#0E1726] mt-0.5">
              {forecast.avgHistorical} {activeMeta.unit}
            </div>
          </div>
          <div className="p-3 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6F9]">
            <span className="text-[#64748B]">
              Projected {horizonDays}-Day Mean (Estimate)
            </span>
            <div className="text-base font-bold font-mono tabular-nums text-[#00A887] mt-0.5">
              {forecast.avgProjected} {activeMeta.unit}
            </div>
          </div>
          <div className="p-3 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6F9]">
            <span className="text-[#64748B]">Statistical Model</span>
            <div className="text-xs font-semibold text-[#0E1726] mt-1">
              {forecast.modelName}
            </div>
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecast.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                minTickGap={16}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                domain={forecastMetric === 'occupancy' ? [0, 100] : ['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A3641',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="confidenceBand"
                name="90% Confidence Band (Est.)"
                fill="#00A887"
                fillOpacity={0.18}
                stroke="none"
              />
              <Line
                type="monotone"
                dataKey="actual"
                name={`Actual (${activeMeta.unit})`}
                stroke="#0A3641"
                strokeWidth={2.4}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="estimate"
                name={`Projected Estimate (${activeMeta.unit})`}
                stroke="#00A887"
                strokeWidth={2.4}
                strokeDasharray="6 4"
                dot={{ r: 2.5, fill: '#00A887' }}
                connectNulls={false}
              />
              {forecast.series[0]?.targetBaseline != null && (
                <ReferenceLine
                  y={forecast.series[0].targetBaseline}
                  stroke="#D97706"
                  strokeDasharray="3 3"
                  label={{
                    value: activeMeta.baselineLabel,
                    position: 'insideTopLeft',
                    fill: '#D97706',
                    fontSize: 11,
                  }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bed Occupancy Spike Trend */}
      <div className="col-span-12 xl:col-span-5 bento-card p-5">
        <div className="flex items-center justify-between border-b border-[#0E1726]/8 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Saturation Monitor
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Bed Occupancy & Spikes
            </h3>
            <p className="text-xs italic text-[#64748B]">
              {granularity} utilization with ≥90% critical spike markers
            </p>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[#DC2626]">
            {kpis.occupancySpikeCount.toLocaleString()} ≥90%
          </span>
        </div>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                minTickGap={24}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A3641',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <ReferenceLine
                y={85}
                stroke="#D97706"
                strokeDasharray="4 4"
                label={{
                  value: '85% Escalation',
                  position: 'insideTopRight',
                  fill: '#D97706',
                  fontSize: 10,
                }}
              />
              <Area
                type="monotone"
                dataKey="bedOccupancyPct"
                name="Bed Occupancy (%)"
                stroke="#0A3641"
                fill="#02808F"
                fillOpacity={0.15}
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (!payload?.isOccupancySpike || cx == null || cy == null) {
                    return <g key={`empty-${payload?.date ?? cx}`} />;
                  }
                  return (
                    <circle
                      key={`spike-${payload.date}`}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill="#DC2626"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Understaffed Shift Alerts Table */}
      <div className="col-span-12 xl:col-span-7 bento-card p-5 overflow-hidden">
        <div className="border-b border-[#0E1726]/8 pb-3 mb-3 flex items-baseline justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Shift Alerts
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Top Understaffed Shift Alerts ({understaffedAlerts.length.toLocaleString()} total)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-[#64748B]">
            Top 20 severity shifts
          </span>
        </div>

        <div className="overflow-x-auto max-h-[290px]">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#F4F6F9] border-b border-[#E2E8F0] font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">
                <th className="text-left px-2.5 py-2 font-semibold">Date</th>
                <th className="text-left px-2.5 py-2 font-semibold">Department</th>
                <th className="text-right px-2.5 py-2 font-semibold">Staff</th>
                <th className="text-right px-2.5 py-2 font-semibold">Deficit (D/N/S)</th>
                <th className="text-right px-2.5 py-2 font-semibold">Occ %</th>
                <th className="text-right px-2.5 py-2 font-semibold">Wait</th>
                <th className="text-right px-2.5 py-2 font-semibold">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0E1726]/8">
              {understaffedAlerts.slice(0, 20).map((alert) => (
                <tr key={alert.id} className="hover:bg-[#00A887]/[0.04]">
                  <td className="px-2.5 py-2 font-mono tabular-nums text-[#0E1726] whitespace-nowrap">
                    {alert.date} · {alert.dayOfWeek.slice(0, 3)}
                  </td>
                  <td className="px-2.5 py-2 font-semibold text-[#0E1726]">
                    {alert.department}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                    {alert.actualStaff}/{alert.targetStaff}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#DC2626] font-semibold">
                    -{alert.deficit} ({alert.doctorDeficit}/{alert.nurseDeficit}/
                    {alert.supportDeficit})
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                    {alert.bedOccupancyPct}%
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                    {alert.avgWaitMinutes}m
                  </td>
                  <td
                    className="px-2.5 py-2 text-right font-mono text-[11px] font-bold uppercase"
                    style={{
                      color:
                        alert.severity === 'Critical' ? '#DC2626' : '#D97706',
                    }}
                  >
                    {alert.severity}
                  </td>
                </tr>
              ))}
              {understaffedAlerts.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-xs text-[#64748B]"
                  >
                    No understaffed shifts detected in the selected date range and department filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
