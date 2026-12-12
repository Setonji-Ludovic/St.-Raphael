import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Clock, CalendarClock, Users } from 'lucide-react';
import type { DashboardAnalytics, HeatmapCell } from '../utils/analyticsEngine';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface AdmissionsSectionProps {
  analytics: DashboardAnalytics;
  departmentFilter: string;
}

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function getHeatColor(count: number, maxCount: number): string {
  if (count === 0 || maxCount === 0) return '#F4F6F9';
  const ratio = count / maxCount;
  if (ratio >= 0.8) return '#0A3641';
  if (ratio >= 0.55) return '#02808F';
  if (ratio >= 0.3) return '#00A887';
  return '#B2E5DF';
}

export const AdmissionsSection: React.FC<AdmissionsSectionProps> = ({
  analytics,
  departmentFilter,
}) => {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const { kpis, timeSeries, granularity, heatmap, peakArrivalWindow, departmentRows } =
    analytics;

  const maxHeat = heatmap.reduce((m, c) => Math.max(m, c.count), 1);

  return (
    <section className="grid grid-cols-12 gap-4">
      <div className="col-span-12">
        <SectionHeader
          eyebrow="01 // Demand & Intake"
          title="Admissions, Wait Times & Demand"
          subtitle={`Service volume, wait-time latency, and hourly arrival concentration across ${
            departmentFilter === 'All Departments' ? 'all 10 hospital units' : departmentFilter
          }.`}
        />
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={0}
            icon={Users}
            title="Patients Handled"
            value={kpis.totalPatientsHandled.toLocaleString()}
            description={`${kpis.totalInpatientAdmits.toLocaleString()} inpatient admissions logged across daily unit records.`}
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={1}
            icon={Activity}
            title="Timestamped Visits"
            value={kpis.totalEncounters.toLocaleString()}
            description="Individual arrival records with clinician time-seen, diagnosis, and billing."
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={2}
            icon={Clock}
            title="Avg Wait Time"
            value={`${kpis.avgWaitMinutes} min`}
            description="Mean delay from arrival check-in to first clinician assessment."
          />
        </div>
      </div>

      <div className="col-span-12 sm:col-span-6 xl:col-span-3 flex">
        <div className="w-full flex [&>*]:w-full">
          <TealKpiCard
            index={3}
            icon={CalendarClock}
            title="Peak Arrival Window"
            value={`${peakArrivalWindow.day.slice(0, 3)} ${peakArrivalWindow.hourLabel}`}
            description={`${peakArrivalWindow.count} patient arrivals concentrated in this single hour slot.`}
          />
        </div>
      </div>

      {/* Volume & Wait Time Trend Row */}
      <div className="col-span-12 lg:col-span-6 bento-card p-5">
        <div className="flex items-center justify-between border-b border-[#0E1726]/8 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Volume Trajectory
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Patient Demand & Inpatient Admits Over Time
            </h3>
            <p className="text-xs italic text-[#64748B]">
              {granularity} average daily patients handled vs. inpatient admissions
            </p>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[#0A3641] bg-[#F4F6F9] px-2.5 py-1 rounded-[4px]">
            {granularity}
          </span>
        </div>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeSeries}>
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
              <Area
                type="monotone"
                dataKey="patientsHandled"
                name="Patients Handled / Day"
                stroke="#0A3641"
                fill="#02808F"
                fillOpacity={0.2}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="patientsAdmitted"
                name="Inpatient Admits / Day"
                stroke="#00A887"
                fill="#00A887"
                fillOpacity={0.35}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-6 bento-card p-5">
        <div className="flex items-center justify-between border-b border-[#0E1726]/8 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Queue Latency
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Average Wait Time Trend
            </h3>
            <p className="text-xs italic text-[#64748B]">
              {granularity} mean waiting duration in minutes across filtered units
            </p>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[#00A887] bg-[#F4F6F9] px-2.5 py-1 rounded-[4px]">
            Minutes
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
              <Line
                type="monotone"
                dataKey="avgWaitMinutes"
                name="Avg Wait (min)"
                stroke="#0A3641"
                strokeWidth={2.2}
                dot={false}
                activeDot={{ r: 5, fill: '#00A887' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Day x Hour Heatmap + Department Bar Chart */}
      <div className="col-span-12 xl:col-span-7 bento-card p-5 overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#0E1726]/8 pb-3 mb-4">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
              Temporal Concentration
            </div>
            <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
              Arrival Demand Heatmap (Day of Week × Hour)
            </h3>
            <p className="text-xs italic text-[#64748B]">
              Timestamped encounter arrivals by 24-hour clock
            </p>
          </div>
          <div className="text-[11px] font-mono text-[#0A3641] min-h-[18px]">
            {hoveredCell
              ? `${hoveredCell.day} ${String(hoveredCell.hour).padStart(2, '0')}:00 · ${hoveredCell.count} arrivals · ${hoveredCell.avgWait}m wait`
              : 'Hover cell for arrival details'}
          </div>
        </div>

        <div className="min-w-[600px]">
          <div className="grid grid-cols-[80px_repeat(24,minmax(0,1fr))] gap-1 mb-1.5">
            <div />
            {Array.from({ length: 24 }, (_, h) => (
              <div
                key={h}
                className="text-[10px] font-mono text-center text-[#64748B]"
              >
                {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
              </div>
            ))}
          </div>
          <div className="space-y-1">
            {DAYS.map((day) => {
              const rowCells = heatmap.filter((c) => c.day === day);
              return (
                <div
                  key={day}
                  className="grid grid-cols-[80px_repeat(24,minmax(0,1fr))] gap-1 items-center"
                >
                  <div className="text-xs font-semibold text-[#0E1726] pr-2 truncate">
                    {day.slice(0, 3)}
                  </div>
                  {rowCells.map((cell) => {
                    const bg = getHeatColor(cell.count, maxHeat);
                    const isDark = cell.count / maxHeat >= 0.55;
                    return (
                      <div
                        key={cell.hour}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        className="h-6 rounded-[4px] flex items-center justify-center text-[10px] font-mono tabular-nums cursor-default transition-opacity hover:opacity-85"
                        style={{
                          backgroundColor: bg,
                          color: isDark ? '#FFFFFF' : '#0E1726',
                        }}
                        title={`${cell.day} ${String(cell.hour).padStart(2, '0')}:00 — ${cell.count} arrivals (${cell.avgWait} min avg wait)`}
                      >
                        {cell.count > 0 ? cell.count : ''}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-end gap-3 mt-4 text-[11px] text-[#64748B]">
            <span>Low Volume</span>
            <div className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-[3px] border border-[#E2E8F0] bg-[#F4F6F9]" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#B2E5DF]" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#00A887]" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#02808F]" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#0A3641]" />
            </div>
            <span>Peak Surge</span>
          </div>
        </div>
      </div>

      <div className="col-span-12 xl:col-span-5 bento-card p-5">
        <div className="border-b border-[#0E1726]/8 pb-3 mb-4">
          <div className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#00A887]">
            Department Intake
          </div>
          <h3 className="text-sm font-bold text-[#0E1726] mt-0.5">
            Patient Volume by Department
          </h3>
          <p className="text-xs italic text-[#64748B]">
            Total patients handled across all filtered logs
          </p>
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={departmentRows}
              layout="vertical"
              margin={{ left: 10, right: 16 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis
                dataKey="department"
                type="category"
                width={108}
                tick={{ fontSize: 11, fill: '#0E1726' }}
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
              <Bar
                dataKey="totalHandled"
                name="Patients Handled"
                fill="#0A3641"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
