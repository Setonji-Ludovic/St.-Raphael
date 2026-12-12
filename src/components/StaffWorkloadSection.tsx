import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, ClockAlert, Gauge, UserCheck } from 'lucide-react';
import type { DashboardAnalytics } from '../utils/analyticsEngine';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface StaffWorkloadSectionProps {
  analytics: DashboardAnalytics;
  departmentFilter: string;
}

export const StaffWorkloadSection: React.FC<StaffWorkloadSectionProps> = ({
  analytics,
  departmentFilter,
}) => {
  const {
    kpis,
    timeSeries,
    granularity,
    departmentRows,
    rosterBreakdown,
  } = analytics;

  return (
    <section className="grid grid-cols-12 gap-4">
      <div className="col-span-12">
        <SectionHeader
          eyebrow="02 // Workforce"
          title="Staff Workload & Efficiency"
          subtitle={`Clinical staffing ratios, shift target variances, overtime logging audit, and rostered capacity across ${
            departmentFilter === 'All Departments' ? 'all units' : departmentFilter
          }.`}
        />
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={0}
            icon={UserCheck}
            title="Patient-to-Staff Ratio"
            value={`${kpis.avgPatientToStaffRatio}:1`}
            description={`${kpis.rosteredHeadcount.toLocaleString()} active rostered staff supporting daily clinical demand.`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={1}
            icon={ClockAlert}
            title="Logged Overtime"
            value={`${kpis.totalOvertimeLogged} hrs`}
            description="Reported OvertimeHours_Logged in daily ops logs (see target shortfall hours next)."
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={2}
            icon={Gauge}
            title="Shift Shortfall Hours"
            value={`${kpis.estimatedShortfallHours.toLocaleString()} hrs`}
            description={`Estimated uncovered shift-hours across ${kpis.understaffedShiftCount.toLocaleString()} below-target shifts.`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={3}
            icon={Award}
            title="Efficiency Score"
            value={`${kpis.avgEfficiencyScore}%`}
            description="Composite operational efficiency weighted by throughput, wait latency, and staffing."
          />
        </div>
      </div>

      {/* Patient-to-Staff Ratio & Staffing vs Demand Overlay */}
      <div className="col-span-12 lg:col-span-6 bento-card p-5">
        <div className="flex items-center justify-between border-b border-[#0E1726]/8 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Workload Intensity
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Patient-to-Staff Ratio Trend
            </h3>
            <p className="text-xs italic text-[#64748B]">
              {granularity} ratio relative to 1.50:1 optimal clinical threshold
            </p>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[#0A3641] bg-[#F4F6F9] px-2.5 py-1 rounded-[4px]">
            Ratio
          </span>
        </div>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                minTickGap={24}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} domain={['auto', 'auto']} />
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
                y={1.5}
                stroke="#D97706"
                strokeDasharray="4 4"
                label={{
                  value: '1.5:1 Threshold',
                  position: 'insideTopRight',
                  fill: '#D97706',
                  fontSize: 11,
                }}
              />
              <Line
                type="monotone"
                dataKey="patientToStaffRatio"
                name="Patients / Staff"
                stroke="#0A3641"
                strokeWidth={2.2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-6 bento-card p-5">
        <div className="flex items-center justify-between border-b border-[#0E1726]/8 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Coverage Alignment
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Staffing On Duty vs. Patient Demand Overlay
            </h3>
            <p className="text-xs italic text-[#64748B]">
              Actual clinical staff vs. target shift allocation and daily patient volume
            </p>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[#00A887] bg-[#F4F6F9] px-2.5 py-1 rounded-[4px]">
            Headcount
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
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A3641',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Bar
                dataKey="patientsHandled"
                name="Patients Handled / Day"
                fill="#B2E5DF"
                radius={[3, 3, 0, 0]}
              />
              <Line
                type="monotone"
                dataKey="totalStaffOnDuty"
                name="Staff On Duty"
                stroke="#00A887"
                strokeWidth={2.2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="targetStaff"
                name="Target Shift Staff"
                stroke="#0A3641"
                strokeDasharray="4 4"
                strokeWidth={1.8}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department Shortfall / Overtime Bar Chart & Roster Summary */}
      <div className="col-span-12 xl:col-span-7 bento-card p-5">
        <div className="border-b border-[#0E1726]/8 pb-3 mb-4">
          <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
            Shift Variance
          </div>
          <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
            Unmet Shift Coverage & Logged Overtime by Department
          </h3>
          <p className="text-xs italic text-[#64748B]">
            Estimated staffing shortfall hours (8h × missing clinicians) vs. logged overtime hours
          </p>
        </div>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentRows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="department"
                tick={{ fontSize: 10, fill: '#0E1726' }}
                interval={0}
                angle={-22}
                textAnchor="end"
                height={58}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A3641',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Bar
                dataKey="estimatedShortfallHours"
                name="Est. Shortfall Hours"
                fill="#0A3641"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="overtimeHoursLogged"
                name="Overtime Logged (hrs)"
                fill="#00A887"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="col-span-12 xl:col-span-5 bento-card p-5 flex flex-col justify-between">
        <div>
          <div className="border-b border-[#0E1726]/8 pb-3 mb-4">
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Roster Composition
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Rostered Workforce Breakdown
            </h3>
            <p className="text-xs italic text-[#64748B]">
              Distribution by clinical role and employment contract ({kpis.rosteredHeadcount} total)
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2.5">
              {rosterBreakdown.byRole.map((r) => {
                const pct =
                  kpis.rosteredHeadcount > 0
                    ? Math.round((r.count / kpis.rosteredHeadcount) * 100)
                    : 0;
                return (
                  <div key={r.role}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-[#0E1726]">{r.role}</span>
                      <span className="font-mono tabular-nums text-[#64748B]">
                        {r.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#F4F6F9] rounded-[3px] overflow-hidden">
                      <div
                        className="h-full rounded-[3px]"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: '#0A3641',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#0E1726]/8">
              <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#064E3B] mb-2">
                By Employment Contract
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {rosterBreakdown.byEmployment.map((e) => (
                  <div
                    key={e.type}
                    className="p-3 rounded-[8px] border border-[#E2E8F0] bg-[#F4F6F9]"
                  >
                    <div className="text-[11px] text-[#64748B] font-medium">
                      {e.type}
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#0E1726] mt-0.5">
                      {e.count}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Department Efficiency Scorecards Grid */}
      <div className="col-span-12 bento-card p-5 overflow-hidden">
        <div className="border-b border-[#0E1726]/8 pb-3 mb-3 flex items-baseline justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Unit Scorecards
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Department Staffing & Efficiency Scorecards
            </h3>
          </div>
          <span className="text-[11px] italic text-[#64748B]">
            Actual shift staffing vs. department shift targets
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#F4F6F9] border-b border-[#E2E8F0] font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">
                <th className="text-left px-3 py-2.5 font-semibold">Department</th>
                <th className="text-right px-3 py-2.5 font-semibold">Avg Staff / Target</th>
                <th className="text-right px-3 py-2.5 font-semibold">Ratio</th>
                <th className="text-right px-3 py-2.5 font-semibold">Shortfall Shifts</th>
                <th className="text-right px-3 py-2.5 font-semibold">Logged OT</th>
                <th className="text-right px-3 py-2.5 font-semibold">Rostered</th>
                <th className="text-right px-3 py-2.5 font-semibold">Efficiency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0E1726]/8">
              {departmentRows.map((row) => (
                <tr key={row.department} className="hover:bg-[#00A887]/[0.04]">
                  <td className="px-3 py-2.5 font-semibold text-[#0E1726]">
                    {row.department}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0E1726]">
                    {row.avgStaffOnDuty} / {row.targetStaffPerShift}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0E1726]">
                    {row.avgPatientToStaffRatio}:1
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-700 font-semibold">
                    {row.understaffedShifts}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#64748B]">
                    {row.overtimeHoursLogged}h
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0E1726]">
                    {row.totalRostered}
                  </td>
                  <td
                    className="px-3 py-2.5 text-right font-mono tabular-nums font-bold"
                    style={{
                      color:
                        row.avgEfficiencyScore >= 82
                          ? '#00A887'
                          : row.avgEfficiencyScore >= 74
                            ? '#0A3641'
                            : '#DC2626',
                    }}
                  >
                    {row.avgEfficiencyScore}%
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
