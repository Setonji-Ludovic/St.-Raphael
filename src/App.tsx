import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Database,
  Loader2,
  MessageSquare,
  RotateCcw,
} from 'lucide-react';
import type {
  DashboardTab,
  DatasetBundle,
  DatasetKind,
  ForecastMetric,
  ForecastTriggerAction,
} from './types/hospital';
import {
  loadBundledDatasets,
  parseDailyOps,
  parseDepartmentTargets,
  parsePatientEncounters,
  parseStaffRoster,
} from './utils/csvParser';
import {
  buildChatContext,
  computeDashboardAnalytics,
  filterBundle,
} from './utils/analyticsEngine';
import { generateForecast } from './utils/forecastEngine';
import { InsightsDashboardSection } from './components/InsightsDashboardSection';
import { AdmissionsSection } from './components/AdmissionsSection';
import { StaffWorkloadSection } from './components/StaffWorkloadSection';
import { BottlenecksForecastSection } from './components/BottlenecksForecastSection';
import { DataManagerModal } from './components/DataManagerModal';
import { AiAnalystSidebar } from './components/AiAnalystSidebar';

const NAV_TABS: Array<{ id: DashboardTab; code: string; label: string }> = [
  { id: 'insights', code: '04', label: 'Insights & Dashboards' },
  { id: 'admissions', code: '01', label: 'Admissions & Wait Times' },
  { id: 'staffing', code: '02', label: 'Staff Workload & Efficiency' },
  { id: 'forecasting', code: '03', label: 'Bottlenecks & Forecasting' },
];

export default function App() {
  const [bundle, setBundle] = useState<DatasetBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DashboardTab>('insights');
  const [departmentFilter, setDepartmentFilter] =
    useState<string>('All Departments');
  const [startDate, setStartDate] = useState<string>('2025-01-01');
  const [endDate, setEndDate] = useState<string>('2025-12-31');

  const [forecastMetric, setForecastMetric] =
    useState<ForecastMetric>('admissions');
  const [horizonDays, setHorizonDays] = useState<number>(14);
  const [aiAppliedBanner, setAiAppliedBanner] = useState<string | null>(null);

  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState<boolean>(false);

  const loadDefaults = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const loaded = await loadBundledDatasets();
      setBundle(loaded);
      const dates = loaded.dailyOps.map((r) => r.date).sort();
      if (dates.length > 0) {
        setStartDate(dates[0]);
        setEndDate(dates[dates.length - 1]);
      }
      setDepartmentFilter('All Departments');
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load hospital CSV datasets.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDefaults();
  }, []);

  const minDate = useMemo(() => {
    if (!bundle || bundle.dailyOps.length === 0) return '2025-01-01';
    return bundle.dailyOps.reduce(
      (min, r) => (r.date < min ? r.date : min),
      bundle.dailyOps[0].date
    );
  }, [bundle]);

  const maxDate = useMemo(() => {
    if (!bundle || bundle.dailyOps.length === 0) return '2025-12-31';
    return bundle.dailyOps.reduce(
      (max, r) => (r.date > max ? r.date : max),
      bundle.dailyOps[0].date
    );
  }, [bundle]);

  const departmentOptions = useMemo(() => {
    if (!bundle) return ['All Departments'];
    const depts = Array.from(
      new Set([
        ...bundle.targets.map((t) => t.department),
        ...bundle.dailyOps.map((r) => r.department),
      ])
    ).sort();
    return ['All Departments', ...depts];
  }, [bundle]);

  const filtered = useMemo(() => {
    if (!bundle) return null;
    return filterBundle(bundle, departmentFilter, startDate, endDate);
  }, [bundle, departmentFilter, startDate, endDate]);

  const analytics = useMemo(() => {
    if (!filtered) return null;
    return computeDashboardAnalytics(filtered, departmentFilter);
  }, [filtered, departmentFilter]);

  const forecast = useMemo(() => {
    if (!bundle) return null;
    return generateForecast(
      bundle.dailyOps,
      bundle.targets,
      departmentFilter,
      forecastMetric,
      horizonDays
    );
  }, [bundle, departmentFilter, forecastMetric, horizonDays]);

  const chatContext = useMemo(() => {
    if (!bundle || !analytics || !forecast) return {};
    return buildChatContext(
      bundle,
      analytics,
      departmentFilter,
      startDate,
      endDate,
      forecast
    );
  }, [bundle, analytics, departmentFilter, startDate, endDate, forecast]);

  const handleApplyMappedCsv = (
    kind: DatasetKind,
    rawText: string,
    mapping: Record<string, string>,
    fileName: string
  ) => {
    if (!bundle) return;
    if (kind === 'daily_ops') {
      const parsed = parseDailyOps(rawText, mapping, fileName, true);
      const nextNotes = [
        ...bundle.qualityNotes.filter((n) => !n.id.startsWith('ops-')),
        ...parsed.notes,
      ];
      setBundle({
        ...bundle,
        dailyOps: parsed.records,
        qualityNotes: nextNotes,
        sources: { ...bundle.sources, daily_ops: parsed.meta },
      });
      const dates = parsed.records.map((r) => r.date).sort();
      if (dates.length > 0) {
        setStartDate(dates[0]);
        setEndDate(dates[dates.length - 1]);
      }
    } else if (kind === 'department_targets') {
      const parsed = parseDepartmentTargets(rawText, mapping, fileName, true);
      setBundle({
        ...bundle,
        targets: parsed.records,
        sources: { ...bundle.sources, department_targets: parsed.meta },
      });
    } else if (kind === 'patient_encounters') {
      const parsed = parsePatientEncounters(rawText, mapping, fileName, true);
      const nextNotes = [
        ...bundle.qualityNotes.filter((n) => !n.id.startsWith('enc-')),
        ...parsed.notes,
      ];
      setBundle({
        ...bundle,
        encounters: parsed.records,
        qualityNotes: nextNotes,
        sources: { ...bundle.sources, patient_encounters: parsed.meta },
      });
    } else if (kind === 'staff_roster') {
      const parsed = parseStaffRoster(rawText, mapping, fileName, true);
      setBundle({
        ...bundle,
        roster: parsed.records,
        sources: { ...bundle.sources, staff_roster: parsed.meta },
      });
    }
  };

  const handleTriggerForecast = (trigger: ForecastTriggerAction) => {
    if (trigger.department && departmentOptions.includes(trigger.department)) {
      setDepartmentFilter(trigger.department);
    } else if (trigger.department === 'All Departments') {
      setDepartmentFilter('All Departments');
    }
    setForecastMetric(trigger.metric);
    setHorizonDays(trigger.horizonDays);
    setActiveTab('forecasting');
    setAiAppliedBanner(
      `Showing ${trigger.horizonDays}-day ${trigger.metric} estimate for ${trigger.department}.`
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-8 h-8 animate-spin text-[#00A887] mb-3" />
        <h1 className="text-lg font-extrabold text-[#0E1726]">
          Loading Hospital Operations Datasets
        </h1>
        <p className="text-xs italic text-[#64748B] mt-1">
          Parsing daily operations, shift targets, patient encounters, and staff roster...
        </p>
      </div>
    );
  }

  if (loadError || !bundle || !analytics || !forecast) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-lg font-extrabold text-[#0E1726]">
          Dataset Initialization Error
        </h1>
        <p className="text-xs text-[#64748B] mt-2 max-w-md">
          {loadError || 'Unable to compute hospital analytics.'}
        </p>
        <button
          onClick={loadDefaults}
          className="mt-4 px-4 py-2 rounded-[6px] text-xs font-semibold text-white"
          style={{ backgroundColor: '#0A3641' }}
        >
          Retry Loading Datasets
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0E1726]">
      <div
        className={`transition-all duration-200 ${
          isChatOpen ? 'lg:pr-[390px]' : ''
        }`}
      >
        <div className="max-w-[1560px] mx-auto px-4 sm:px-8 pt-6 pb-7 flex flex-col min-h-screen">
          {/* Variation 5 Carded System Header */}
          <header className="no-print bento-card px-6 py-3.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-[38px] h-[38px] rounded-[8px] flex items-center justify-center shrink-0"
                  style={{ backgroundColor: '#0A3641', color: '#00A887' }}
                >
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-base font-extrabold tracking-tight text-[#0E1726]">
                    Meridian Health Operations
                  </h1>
                  <div className="text-[11px] font-mono text-[#64748B] tracking-wide">
                    {bundle.dailyOps.length.toLocaleString()} daily logs ·{' '}
                    {bundle.encounters.length.toLocaleString()} encounters ·{' '}
                    {bundle.roster.length.toLocaleString()} staff
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setIsDataModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0E1726] hover:border-[#0A3641] transition-colors whitespace-nowrap"
                >
                  <Database className="w-3.5 h-3.5 text-[#0A3641]" />
                  <span>Datasets & Quality ({bundle.qualityNotes.length})</span>
                </button>

                <button
                  onClick={() => setIsChatOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-xs font-semibold text-white transition-colors whitespace-nowrap hover:opacity-95"
                  style={{ backgroundColor: '#0A3641' }}
                >
                  <Bot className="w-3.5 h-3.5 text-[#00A887]" />
                  <span>{isChatOpen ? 'Hide AI Analyst' : 'Open AI Analyst'}</span>
                </button>
              </div>
            </div>

            {/* Filter & Tab Bar */}
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 border-t border-[#0E1726]/8 pt-2.5">
              <nav className="flex flex-wrap items-center gap-1.5">
                {NAV_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0A3641] text-white'
                          : 'bg-[#F4F6F9] text-[#64748B] hover:text-[#0E1726]'
                      }`}
                    >
                      <span
                        className={`font-mono mr-1.5 text-[11px] ${
                          active ? 'opacity-90' : 'opacity-75'
                        }`}
                      >
                        {tab.code}
                      </span>
                      {tab.label}
                    </button>
                  );
                })}
              </nav>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] font-medium">
                <span>Filter:</span>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  aria-label="Filter by department"
                  className="border border-[#E2E8F0] rounded-[6px] px-2.5 py-1.5 bg-white text-xs text-[#0E1726] font-medium focus:outline-none focus:border-[#00A887]"
                >
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  value={startDate}
                  min={minDate}
                  max={endDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="Start date"
                  className="border border-[#E2E8F0] rounded-[6px] px-2.5 py-1.5 bg-white font-mono text-xs text-[#0E1726] focus:outline-none focus:border-[#00A887]"
                />
                <span>to</span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  max={maxDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="End date"
                  className="border border-[#E2E8F0] rounded-[6px] px-2.5 py-1.5 bg-white font-mono text-xs text-[#0E1726] focus:outline-none focus:border-[#00A887]"
                />

                {(departmentFilter !== 'All Departments' ||
                  startDate !== minDate ||
                  endDate !== maxDate) && (
                  <button
                    onClick={() => {
                      setDepartmentFilter('All Departments');
                      setStartDate(minDate);
                      setEndDate(maxDate);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00A887] hover:text-[#0A3641] px-2 py-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Bento Viewport */}
          <main className="mt-4 flex-1">
            {activeTab === 'insights' && (
              <InsightsDashboardSection
                analytics={analytics}
                forecast={forecast}
                departmentFilter={departmentFilter}
                startDate={startDate}
                endDate={endDate}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'admissions' && (
              <AdmissionsSection
                analytics={analytics}
                departmentFilter={departmentFilter}
              />
            )}

            {activeTab === 'staffing' && (
              <StaffWorkloadSection
                analytics={analytics}
                departmentFilter={departmentFilter}
              />
            )}

            {activeTab === 'forecasting' && (
              <BottlenecksForecastSection
                analytics={analytics}
                forecast={forecast}
                forecastMetric={forecastMetric}
                horizonDays={horizonDays}
                onChangeMetric={(m) => {
                  setAiAppliedBanner(null);
                  setForecastMetric(m);
                }}
                onChangeHorizon={(d) => {
                  setAiAppliedBanner(null);
                  setHorizonDays(d);
                }}
                departmentFilter={departmentFilter}
                aiAppliedBanner={aiAppliedBanner}
              />
            )}
          </main>

          {/* Clean Grounding Footer */}
          <footer className="no-print mt-6 pt-3.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[#64748B]">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                {bundle.targets.length} DEPARTMENTS · {startDate} TO {endDate}
              </span>
              <span>
                {filtered?.dailyOps.length.toLocaleString()} FILTERED LOGS
              </span>
            </div>

            <button
              onClick={() => setIsChatOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-white font-sans font-semibold text-xs transition-opacity hover:opacity-95"
              style={{ backgroundColor: '#0A3641' }}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#00A887]" />
              <span>
                {isChatOpen ? 'Close AI Analyst' : 'Operations AI Analyst'}
              </span>
            </button>
          </footer>
        </div>
      </div>

      {/* Collapsible Embedded AI Chatbot */}
      <AiAnalystSidebar
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen((v) => !v)}
        datasetContext={chatContext}
        onTriggerForecast={handleTriggerForecast}
      />

      {/* Datasets, Column Mapping & Quality Audit Modal */}
      <DataManagerModal
        isOpen={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        bundle={bundle}
        onApplyMappedCsv={handleApplyMappedCsv}
        onResetBundled={loadDefaults}
      />
    </div>
  );
}
