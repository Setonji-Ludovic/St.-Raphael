import React from 'react';
import {
  Activity,
  ArrowRight,
  BedDouble,
  Clock,
  Download,
  Printer,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { DashboardTab, ForecastResult } from '../types/hospital';
import type { DashboardAnalytics } from '../utils/analyticsEngine';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface InsightsDashboardSectionProps {
  analytics: DashboardAnalytics;
  forecast: ForecastResult;
  departmentFilter: string;
  startDate: string;
  endDate: string;
  onNavigateTab: (tab: DashboardTab) => void;
}

export const InsightsDashboardSection: React.FC<
  InsightsDashboardSectionProps
> = ({
  analytics,
  forecast,
  departmentFilter,
  startDate,
  endDate,
  onNavigateTab,
}) => {
  const { kpis, narrativeInsights, departmentRows } = analytics;

  const exportCsvSummary = () => {
    const headers = [
      'Department',
      'TotalBeds',
      'PatientsHandled',
      'InpatientAdmits',
      'TimestampedEncounters',
      'AvgWaitMinutes',
      'AvgOccupancyPct',
      'PeakOccupancyPct',
      'SpikeDaysOver90',
      'AvgPatientToStaffRatio',
      'UnderstaffedShifts',
      'OvertimeLoggedHours',
      'EstShortfallHours',
      'EfficiencyScore',
      'TreatmentCostNGN',
      'ReadmissionRatePct',
      'AvgSatisfaction',
    ];
    const rows = departmentRows.map((d) => [
      d.department,
      d.totalBeds,
      d.totalHandled,
      d.totalAdmitted,
      d.encounterCount,
      d.avgWaitMinutes,
      d.avgOccupancyPct,
      d.peakOccupancyPct,
      d.spikeDays,
      d.avgPatientToStaffRatio,
      d.understaffedShifts,
      d.overtimeHoursLogged,
      d.estimatedShortfallHours,
      d.avgEfficiencyScore,
      d.totalTreatmentCostNGN,
      d.readmissionRatePct,
      d.avgSatisfaction,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospital-executive-summary-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="grid grid-cols-12 gap-4">
      <div className="col-span-12">
        <SectionHeader
          eyebrow="04 // Overview"
          title="Insights & Executive Dashboard"
          subtitle={`Actionable leadership overview for ${
            departmentFilter === 'All Departments'
              ? 'all 10 hospital departments'
              : departmentFilter
          } · ${startDate} to ${endDate}.`}
          rightSlot={
            <div className="flex items-center gap-2.5">
              <button
                onClick={exportCsvSummary}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] border border-[#02808F] bg-white text-[#02808F] text-xs font-semibold hover:bg-[#02808F] hover:text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-white text-xs font-semibold transition-colors hover:opacity-95"
                style={{ backgroundColor: '#0A3641' }}
              >
                <Printer className="w-3.5 h-3.5" />
                Print Report
              </button>
            </div>
          }
        />
      </div>

      {/* Row 1: 4 High-Impact Bento KPI Cards */}
      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={0}
            icon={Users}
            title="Total Patients Handled"
            value={kpis.totalPatientsHandled.toLocaleString()}
            description={`${kpis.totalInpatientAdmits.toLocaleString()} inpatient admits and ${kpis.totalEncounters.toLocaleString()} timestamped encounters.`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={1}
            icon={Clock}
            title="Average Wait Time"
            value={`${kpis.avgWaitMinutes} min`}
            description={`Peak demand hits ${analytics.peakArrivalWindow.day}s at ${analytics.peakArrivalWindow.hourLabel}.`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={2}
            icon={BedDouble}
            title="Bed Occupancy Rate"
            value={`${kpis.avgBedOccupancyPct}%`}
            description={`${kpis.occupancySpikeCount.toLocaleString()} unit-days spiked ≥90% (peak ${kpis.peakBedOccupancyPct}%).`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={3}
            icon={Wallet}
            title="Clinical Spend & Overtime"
            value={`₦${(kpis.totalTreatmentCostNGN / 1_000_000).toFixed(2)}M`}
            description={`${kpis.totalOvertimeLogged}h logged OT · ${kpis.estimatedShortfallHours.toLocaleString()}h estimated shift-target shortfall.`}
          />
        </div>
      </div>

      {/* Row 2: 4 Interactive Gradient Pillar Bento Tiles */}
      {[
        {
          tab: 'admissions' as DashboardTab,
          icon: Activity,
          title: '01 · Admissions, Wait Times & Demand',
          metric: `${kpis.avgWaitMinutes}m avg wait`,
          body: `Examine hourly arrival concentration (${analytics.peakArrivalWindow.day} ${analytics.peakArrivalWindow.hourLabel} peak), department intake volumes, and wait latency trajectories.`,
        },
        {
          tab: 'staffing' as DashboardTab,
          icon: Users,
          title: '02 · Staff Workload & Efficiency',
          metric: `${kpis.avgPatientToStaffRatio}:1 · ${kpis.avgEfficiencyScore}% eff`,
          body: `Track ${kpis.rosteredHeadcount} rostered clinicians across Doctors, Nurses, and Support Staff against shift demand and ${kpis.estimatedShortfallHours.toLocaleString()}h shortfall.`,
        },
        {
          tab: 'forecasting' as DashboardTab,
          icon: TrendingUp,
          title: `03 · Bottlenecks & ${forecast.horizonDays}-Day Forecast`,
          metric: `${kpis.understaffedShiftCount.toLocaleString()} shift alerts`,
          body: `Review ${kpis.occupancySpikeCount.toLocaleString()} bed capacity spikes (≥90%) and ${forecast.horizonDays}-day statistical projections (estimated peak ${forecast.peakProjected}${forecast.metric === 'occupancy' ? '%' : ''}).`,
        },
        {
          tab: 'insights' as DashboardTab,
          icon: ShieldCheck,
          title: '04 · Clinical Quality & Readmissions',
          metric: `${kpis.readmissionRatePct}% · ${kpis.avgSatisfaction}/5.0`,
          body: `Monitor 30-day readmission rates, average encounter cost (₦${kpis.avgTreatmentCostNGN.toLocaleString()}), and department satisfaction benchmarks.`,
        },
      ].map((card, idx) => {
        const isDark = idx % 2 === 0;
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            onClick={() => onNavigateTab(card.tab)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigateTab(card.tab);
              }
            }}
            className={`col-span-12 sm:col-span-6 xl:col-span-3 rounded-[12px] p-5 text-white flex flex-col justify-between cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 print-break-avoid ${
              isDark ? 'pillar-dark' : 'pillar-teal'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="w-[34px] h-[34px] rounded-[8px] bg-white/12 flex items-center justify-center shrink-0">
                  <Icon className="w-[18px] h-[18px] text-white" />
                </div>
                <span className="font-mono text-[11px] bg-white/15 px-2 py-0.5 rounded-[4px] tabular-nums">
                  {card.metric}
                </span>
              </div>
              <h4 className="text-sm font-bold tracking-tight text-white mb-1.5">
                {card.title}
              </h4>
              <p className="text-xs leading-relaxed text-white/90">
                {card.body}
              </p>
            </div>
            <div className="no-print mt-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white/90">
              <span>
                {card.tab === 'insights' ? 'Quality Summary' : 'Open Detailed View'}
              </span>
              {card.tab !== 'insights' && <ArrowRight className="w-3.5 h-3.5" />}
            </div>
          </div>
        );
      })}

      {/* Row 3 Left (5 Cols): Executive Findings Bento Tile */}
      <div className="col-span-12 xl:col-span-5 bento-card p-5 flex flex-col gap-3 print-break-avoid">
        <div className="border-b border-[#0E1726]/8 pb-2.5">
          <div className="text-[11px] font-mono font-bold uppercase tracking-[0.15em] text-[#00A887]">
            Executive Summary
          </div>
          <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
            Priority Operational Findings & Actions
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
          {narrativeInsights.map((ins) => (
            <div
              key={ins.id}
              className="rounded-[8px] border border-[#E2E8F0] bg-[#F4F6F9] p-3 flex flex-col justify-between"
            >
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-[0.05em] text-[#064E3B]">
                  {ins.pillar}
                </div>
                <div className="text-xs font-bold text-[#0E1726] my-1 leading-snug">
                  {ins.headline}
                </div>
              </div>
              <p className="text-[11px] text-[#64748B] leading-snug">
                {ins.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Row 3 Right (7 Cols): Department Operational & Financial Scorecard */}
      <div className="col-span-12 xl:col-span-7 bento-card p-5 flex flex-col overflow-hidden print-break-avoid">
        <div className="flex items-baseline justify-between border-b border-[#0E1726]/8 pb-2.5 mb-2.5">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.15em] text-[#00A887]">
              Performance Matrix
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Department Operational & Financial Scorecard
            </h3>
          </div>
          <span className="text-[11px] italic text-[#64748B]">
            {departmentRows.length}{' '}
            {departmentRows.length === 1 ? 'Unit' : 'Core Units'}
          </span>
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#F4F6F9] border-b border-[#E2E8F0] font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">
                <th className="text-left px-2.5 py-2 font-semibold">Department</th>
                <th className="text-right px-2.5 py-2 font-semibold">Handled</th>
                <th className="text-right px-2.5 py-2 font-semibold">Avg Wait</th>
                <th className="text-right px-2.5 py-2 font-semibold">Occupancy</th>
                <th className="text-right px-2.5 py-2 font-semibold">Spikes ≥90%</th>
                <th className="text-right px-2.5 py-2 font-semibold">Understaffed</th>
                <th className="text-right px-2.5 py-2 font-semibold">Readmit %</th>
                <th className="text-right px-2.5 py-2 font-semibold">Spend (NGN)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0E1726]/8">
              {departmentRows.map((d) => (
                <tr
                  key={d.department}
                  className="hover:bg-[#00A887]/[0.04] transition-colors"
                >
                  <td className="px-2.5 py-2 font-semibold text-[#0E1726]">
                    {d.department}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    {d.totalHandled.toLocaleString()}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    {d.avgWaitMinutes}m
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    {d.avgOccupancyPct}%
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    {d.spikeDays}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    {d.understaffedShifts}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    {d.readmissionRatePct}%
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-[#0E1726]">
                    ₦{(d.totalTreatmentCostNGN / 1_000_000).toFixed(2)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
