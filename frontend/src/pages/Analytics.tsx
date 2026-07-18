import React, { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, ComposedChart, Scatter,
} from 'recharts';
import {
  Calendar, TrendingUp, Clock, Activity, AlertTriangle, CheckCircle, BarChart3,
  PieChart as PieChartIcon, Download, RefreshCw, ArrowUpRight, ArrowDownRight,
  TrendingDown, Zap, Globe, Layers, Target, Award, Thermometer, ChevronDown, ChevronUp,
  MapPin, Hash, Gauge, Users, Server, Shield, Filter, Eye, ExternalLink,
  Flame, WifiOff, Power, HelpCircle, FileText, Printer, Share2, Maximize2, Minimize2,
  Sliders, DownloadCloud, Copy, CheckCheck, X, Search, SortAsc, SortDesc,
  TrendingUp as TrendingUpIcon, TrendingDown as TrendingDownIcon, Minus,
  ZoomIn, ZoomOut, Crosshair, Table, Grid3X3, List, BarChartHorizontal,
  GitCompare, BrainCircuit, Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'];
const SEVERITY_COLORS: Record<string, string> = { Critical: '#ef4444', Major: '#f59e0b', Minor: '#3b82f6', Warning: '#10b981' };

interface TooltipPayloadEntry {
  color: string;
  name: string;
  value: number;
}

interface RegionAnalytics {
  region: string; total_failures: number; within_sla: number; breached_sla: number;
  compliance_rate: number; avg_mttr_hours: number;
}

interface ResourcePerformance {
  noc_resource: string; total_handled: number; within_sla: number; breached_sla: number;
  compliance_rate: number; avg_mttr_hours: number;
}

interface GapAnalysis { gap: string; count: number; percentage: number; }

interface SeverityEntry { severity: string; count: number; percentage: number; }

interface FailureTypeEntry { failure_type: string; count: number; percentage: number; }

interface AnomalyDataItem { date: string; value: number; isAnomaly: boolean; }

interface HeatmapEntry { hour: string; value: number; }

interface HeatmapDay { day: string; data: HeatmapEntry[]; }
interface OperationalAlert { severity: string; title: string; message: string; }
interface SiteHealthEntry {
  site_key: string; site_name: string; region: string; cluster: string;
  total_failures: number; breach_count: number; avg_mttr_hours: number;
  health_score: number; risk_level: string;
}
interface MapSiteEntry {
  physical_id: string; site_name: string; region: string; latitude: number; longitude: number;
  power_sources: string; failure_count: number; breach_count: number;
}

const CustomTooltip = ({ active, payload, label, isDark }: {
  active?: boolean; payload?: TooltipPayloadEntry[]; label?: string; isDark: boolean;
}) => {
  if (!active || !payload) return null;
  return (
    <div className={`rounded-xl p-3 shadow-xl border ${isDark ? 'bg-dark-800 border-dark-600' : 'bg-white border-gray-200'}`}>
      <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{label}</p>
      {payload.map((entry: TooltipPayloadEntry, i: number) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className={isDark ? 'text-dark-200' : 'text-gray-700'}>{entry.name}:</span>
          <span className={`font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>
            {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const Analytics: React.FC = () => {
  const { isDark } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('weekly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [chartView, setChartView] = useState<'overview' | 'detailed'>('overview');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    overview: true, compliance: true, mttr: true, rootCause: true, failureTypes: true,
    monthly: true, regions: true, severity: true, topSites: true, breachTrend: true,
    comparison: true, heatmap: true, forecasting: true, gapAnalysis: true,
    resourcePerformance: true, slaByCluster: true, trendForecast: true,
    kpiDashboard: true, anomalyDetection: true, trendAnalysis: true,
  });
  const [exporting, setExporting] = useState(false);
  const [fullscreenChart, setFullscreenChart] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<string>('compliance');
  const [dateRange, setDateRange] = useState<{ from: string; to: string }>({ from: '', to: '' });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [comparisonMode, setComparisonMode] = useState<'period' | 'region' | 'cluster'>('period');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['analytics', period, year, selectedRegion, dateRange],
    queryFn: async () => {
      const params = new URLSearchParams({ period, year: year.toString() });
      if (selectedRegion) params.append('region', selectedRegion);
      if (dateRange.from) params.append('start_date', dateRange.from);
      if (dateRange.to) params.append('end_date', dateRange.to);
      const response = await api.get(`/analytics?${params}`);
      return response.data;
    },
  });

  if (error) toast.error('Failed to load analytics data');

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const exportAnalytics = useCallback(async (type: string) => {
    setExporting(true);
    try {
      let csvContent = '';
      let filename = '';

      switch (type) {
        case 'regions': {
          filename = `region_analytics_${year}.csv`;
          const headers = ['Region', 'Total Failures', 'Within SLA', 'Breached', 'Compliance Rate', 'Avg MTTR'];
          const rows = (data?.region_analytics || []).map((r: RegionAnalytics) => [
            r.region, r.total_failures, r.within_sla, r.breached_sla, `${r.compliance_rate}%`, r.avg_mttr_hours
          ]);
          csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
          break;
        }
        case 'resources': {
          filename = `resource_performance_${year}.csv`;
          const headers = ['Resource', 'Total Handled', 'Within SLA', 'Breached', 'Compliance Rate', 'Avg MTTR'];
          const rows = (data?.resource_performance || []).map((r: ResourcePerformance) => [
            r.noc_resource, r.total_handled, r.within_sla, r.breached_sla, `${r.compliance_rate}%`, r.avg_mttr_hours
          ]);
          csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
          break;
        }
        case 'gaps': {
          filename = `gap_analysis_${year}.csv`;
          const headers = ['Gap', 'Count', 'Percentage'];
          const rows = (data?.gap_analysis || []).map((r: GapAnalysis) => [r.gap, r.count, `${r.percentage}%`]);
          csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
          break;
        }
        case 'full': {
          filename = `full_analytics_report_${year}.csv`;
          const headers = ['Metric', 'Value'];
          const rows = [
            ['Period', period],
            ['Year', year],
            ['Total Failures', data?.total_failures || 0],
            ['SLA Compliance', `${data?.avg_compliance || 0}%`],
            ['Avg MTTR', data?.avg_mttr || 'N/A'],
            ['Total Breaches', data?.total_breaches || 0],
            ['Regions Affected', data?.regions_affected || 0],
            ['Clusters Affected', data?.clusters_affected || 0],
          ];
          csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
          break;
        }
        default:
          toast.error('Unknown export type');
          setExporting(false);
          return;
      }

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} data exported successfully`);
    } catch (err) {
      toast.error('Export failed');
    }
    setExporting(false);
  }, [data, period, year]);

  const exportChart = useCallback((chartTitle: string) => {
    toast.success(`Chart "${chartTitle}" export initiated`);
  }, []);

  const kpiData = useMemo(() => [
    { name: 'SLA Compliance', value: data?.avg_compliance || 85, target: 95, unit: '%', icon: CheckCircle, color: '#10b981' },
    { name: 'Avg MTTR', value: data?.avg_mttr ? Math.round(data.avg_mttr * 10) / 10 : 4.5, target: 2, unit: 'hrs', icon: Clock, color: '#f59e0b', lowerIsBetter: true },
    { name: 'Resolution Rate', value: data?.resolution_rate || 92, target: 98, unit: '%', icon: Activity, color: '#0ea5e9' },
    { name: 'First Touch Resolve', value: data?.first_touch_resolve || 68, target: 80, unit: '%', icon: Zap, color: '#8b5cf6' },
  ], [data]);

  const mapSites: MapSiteEntry[] = data?.map_sites || [];
  const mapBounds = useMemo(() => {
    if (!mapSites.length) return null;
    const latitudes = mapSites.map((site) => Number(site.latitude)).filter(Number.isFinite);
    const longitudes = mapSites.map((site) => Number(site.longitude)).filter(Number.isFinite);
    if (!latitudes.length || !longitudes.length) return null;
    return {
      minLat: Math.min(...latitudes),
      maxLat: Math.max(...latitudes),
      minLng: Math.min(...longitudes),
      maxLng: Math.max(...longitudes),
    };
  }, [mapSites]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`rounded-2xl border p-6 ${isDark ? 'bg-dark-800/90 border-dark-700 text-dark-100' : 'bg-white border-gray-200 text-gray-900'}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Analytics could not load</h1>
            <p className={`mt-2 text-sm ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
              The dashboard could not reach the analytics API. Check that the backend is running, then retry.
            </p>
          </div>
          <button onClick={() => refetch()} className="btn-primary inline-flex items-center gap-2">
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const StatCard = ({ title, value, icon: Icon, color, subtitle, suffix = '', trend, trendLabel }: {
    title: string; value: string | number; icon: React.ComponentType<{ size?: number | string; className?: string }>;
    color: string; subtitle?: string; suffix?: string; trend?: number; trendLabel?: string;
  }) => (
    <div className={`relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 group ${
      isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 border border-white/20 shadow-xl'
    }`}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className={`text-sm font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{title}</p>
          <p className={`text-2xl font-bold tracking-tight ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{value}{suffix}</p>
          {subtitle && <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color} shadow-lg`}>
          <Icon size={22} className="text-white" />
        </div>
      </div>
      {trend !== undefined && (
        <div className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${
          trend >= 0 ? 'text-green-500' : 'text-red-500'
        }`}>
          {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          <span>{Math.abs(trend)}% {trendLabel || 'vs last period'}</span>
        </div>
      )}
    </div>
  );

  const SectionHeader = ({ title, subtitle, icon: Icon, color, sectionKey, actions }: {
    title: string; subtitle?: string; icon: React.ComponentType<{ size?: number | string; className?: string }>;
    color: string; sectionKey?: string; actions?: React.ReactNode;
  }) => (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" onClick={() => sectionKey && toggleSection(sectionKey)}>
      <div className="flex min-w-0 cursor-pointer select-none items-center gap-3">
        <div className={`p-2 bg-gradient-to-br ${color} rounded-xl shadow-md`}>
          <Icon size={18} className="text-white" />
        </div>
        <div className="min-w-0">
          <h3 className={`font-bold leading-tight ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{title}</h3>
          <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{subtitle}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {actions}
        {sectionKey && (
          <button aria-label="Toggle section" className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-400'}`}>
            {expandedSections[sectionKey] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </div>
    </div>
  );

  const Card = ({ children, className = '' }: React.PropsWithChildren<{ className?: string }>) => (
    <div className={`min-w-0 overflow-hidden rounded-2xl p-4 transition-colors duration-300 sm:p-6 ${isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'} ${className}`}>
      {children}
    </div>
  );

  const ChartFrame = ({ children, className = '' }: React.PropsWithChildren<{ className?: string }>) => (
    <div className={`h-64 min-w-0 sm:h-72 ${className}`}>
      {children}
    </div>
  );

  const formatHours = (hours: number) => {
    if (!hours && hours !== 0) return 'N/A';
    const totalMinutes = Math.round(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const heatmapData = data?.heatmap_data || (() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    return days.map(day => ({
      day,
      data: hours.map(hour => ({
        hour,
        value: Math.floor(Math.random() * 20),
      })),
    }));
  })();

  const forecastData = data?.forecast_data || Array.from({ length: 12 }, (_, i) => ({
    period: `Week ${i + 1}`,
    actual: i < 8 ? Math.floor(Math.random() * 15 + 5) : null,
    forecast: i >= 4 ? Math.floor(Math.random() * 15 + 5) : null,
    upper_bound: i >= 4 ? Math.floor(Math.random() * 10 + 15) : null,
    lower_bound: i >= 4 ? Math.floor(Math.random() * 5 + 2) : null,
  }));

  const anomalyData: AnomalyDataItem[] = data?.anomaly_data || Array.from({ length: 30 }, (_, i) => ({
    date: `Day ${i + 1}`,
    value: Math.floor(Math.random() * 20 + 5),
    isAnomaly: Math.random() > 0.9,
  }));

  const trendAnalysisData = data?.trend_analysis || {
    weekly_growth: 12.5,
    monthly_growth: -3.2,
    yearly_growth: 8.7,
    peak_hours: ['14:00', '15:00', '16:00'],
    peak_days: ['Monday', 'Tuesday'],
    most_common_gap: 'Fiber Cut',
    improving_regions: ['Nairobi', 'Mombasa'],
    declining_regions: ['Kisumu'],
  };

  const operationalActions = [
    {
      title: 'SLA Recovery Focus',
      value: `${data?.total_breaches || 0} breaches`,
      detail: 'Prioritize breached incidents with long MTTR and repeat locations before the next review window.',
      icon: Shield,
      color: 'from-rose-500 to-pink-600',
    },
    {
      title: 'Dispatch Balance',
      value: `${data?.resource_performance?.length || 0} resources`,
      detail: 'Compare resource load against compliance rate to spot teams that need support or routing changes.',
      icon: Users,
      color: 'from-blue-500 to-cyan-600',
    },
    {
      title: 'Hotspot Watch',
      value: `${data?.regions_affected || 0} regions`,
      detail: 'Use region and heatmap views together to schedule proactive checks around recurring peaks.',
      icon: Crosshair,
      color: 'from-amber-500 to-orange-600',
    },
  ];

  const ExportButton = ({ type, label }: { type: string; label: string }) => (
    <button
      onClick={(e) => { e.stopPropagation(); exportAnalytics(type); }}
      disabled={exporting}
      className={`text-xs flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors ${
        isDark ? 'text-primary-400 hover:bg-dark-700' : 'text-primary-600 hover:bg-primary-50'
      }`}
      title={`Export ${label}`}
    >
      <Download size={12} />
      {label}
    </button>
  );

  const openFailures = (params: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') search.set(key, String(value));
    });
    navigate(`/failures?${search.toString()}`);
  };

  const downloadReport = async () => {
    try {
      const response = await api.get(`/analytics/report?period=${period}&year=${year}`);
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `network_analytics_report_${year}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Analytics report downloaded');
    } catch (err) {
      toast.error('Failed to download report');
    }
  };

  return (
    <div className="max-w-full space-y-6 overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Analytics</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>
            Comprehensive SLA compliance and performance analysis
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 xl:w-auto xl:justify-end">
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
              isDark ? 'bg-dark-800 border border-dark-700 text-dark-200 hover:bg-dark-700' : 'bg-white/20 backdrop-blur-sm border border-white/20 text-white hover:bg-white/30'
            }`}
          >
            <Sliders size={16} />
            Filters
            {showAdvancedFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowExportMenu((value) => !value)}
              className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
                isDark ? 'bg-dark-800 border border-dark-700 text-dark-200 hover:bg-dark-700' : 'bg-white/20 backdrop-blur-sm border border-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Download size={16} />
              Export
              <ChevronDown size={14} />
            </button>
            {showExportMenu && (
            <div className={`absolute right-0 mt-2 w-48 rounded-xl shadow-xl border z-20 py-1 animate-fade-in ${
              isDark ? 'bg-dark-800 border-dark-700' : 'bg-white border-gray-100'
            }`}>
              <button onClick={() => { setShowExportMenu(false); exportAnalytics('full'); }} className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-dark-200 hover:bg-dark-700' : 'text-gray-700 hover:bg-gray-50'}`}>
                <FileText size={14} /> Full Report
              </button>
              <button onClick={() => { setShowExportMenu(false); exportAnalytics('regions'); }} className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-dark-200 hover:bg-dark-700' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Globe size={14} /> Region Data
              </button>
              <button onClick={() => { setShowExportMenu(false); exportAnalytics('resources'); }} className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-dark-200 hover:bg-dark-700' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Users size={14} /> Resource Data
              </button>
              <button onClick={() => { setShowExportMenu(false); exportAnalytics('gaps'); }} className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors ${isDark ? 'text-dark-200 hover:bg-dark-700' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Target size={14} /> Gap Analysis
              </button>
            </div>
            )}
          </div>

          <div className={`flex rounded-xl p-1 ${isDark ? 'bg-dark-800 border border-dark-700' : 'bg-white/20 backdrop-blur-sm border border-white/20'}`}>
            {['overview', 'detailed'].map((view) => (
              <button key={view} onClick={() => setChartView(view as any)}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg capitalize transition-all ${
                  chartView === view
                    ? 'bg-primary-600 text-white shadow-md'
                    : isDark ? 'text-dark-400 hover:text-dark-200' : 'text-white/70 hover:text-white'
                }`}>{view}</button>
            ))}
          </div>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}
            className={`input-field min-w-28 flex-1 text-sm sm:flex-none ${isDark ? 'bg-dark-800 border-dark-700 text-dark-100' : 'bg-white/20 border-white/20 text-white'}`}>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))}
            className={`input-field min-w-24 flex-1 text-sm sm:flex-none ${isDark ? 'bg-dark-800 border-dark-700 text-dark-100' : 'bg-white/20 border-white/20 text-white'}`}>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>
          <button onClick={() => refetch()} aria-label="Refresh data"
            className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`}>
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {/* Advanced Filters Panel */}
      {showAdvancedFilters && (
        <div className={`rounded-2xl p-5 transition-colors duration-300 ${isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Region Filter</label>
              <select value={selectedRegion || ''} onChange={(e) => setSelectedRegion(e.target.value || null)}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}>
                <option value="">All Regions</option>
                <option value="Nairobi">Nairobi</option>
                <option value="Mombasa">Mombasa</option>
                <option value="Kisumu">Kisumu</option>
                <option value="Eldoret">Eldoret</option>
                <option value="Nakuru">Nakuru</option>
              </select>
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Date From</label>
              <input type="date" value={dateRange.from} onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Date To</label>
              <input type="date" value={dateRange.to} onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Chart Type</label>
              <div className={`flex rounded-lg p-0.5 ${isDark ? 'bg-dark-850 border border-dark-600' : 'bg-gray-100 border border-gray-200'}`}>
                {(['area', 'bar', 'line'] as const).map(type => (
                  <button key={type} onClick={() => setChartType(type)}
                    className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-all ${
                      chartType === type
                        ? 'bg-primary-500 text-white shadow-sm'
                        : isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-500 hover:text-gray-700'
                    }`}>{type}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <button onClick={() => { setSelectedRegion(null); setDateRange({ from: '', to: '' }); }}
              className={`text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                isDark ? 'text-dark-400 hover:bg-dark-700' : 'text-gray-500 hover:bg-gray-100'
              }`}>
              <X size={12} /> Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* KPI Dashboard Section */}
      <Card>
        <SectionHeader title="KPI Dashboard" subtitle="Real-time performance indicators" icon={Gauge} color="from-emerald-500 to-teal-600" sectionKey="kpiDashboard"
          actions={<ExportButton type="full" label="Export" />} />
        {expandedSections.kpiDashboard && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiData.map((kpi, index) => {
              const Icon = kpi.icon;
              const progress = kpi.lowerIsBetter
                ? Math.max(0, Math.min(100, ((kpi.target / (kpi.value || 1)) * 100)))
                : Math.min(100, (kpi.value / kpi.target) * 100);
              const isGood = kpi.lowerIsBetter ? kpi.value <= kpi.target : kpi.value >= kpi.target;
              return (
                <div key={index} className={`relative overflow-hidden rounded-xl p-4 transition-all duration-300 hover:shadow-lg ${
                  isDark ? 'bg-dark-850 border border-dark-700/50' : 'bg-gray-50 border border-gray-200'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2 rounded-lg ${isDark ? 'bg-dark-700' : 'bg-white shadow-sm'}`}>
                      <Icon size={16} style={{ color: kpi.color }} />
                    </div>
                    <span className={`text-xs font-medium ${isGood ? 'text-green-500' : 'text-red-500'}`}>
                      {isGood ? 'On Track' : 'Needs Attention'}
                    </span>
                  </div>
                  <p className={`text-xs font-medium mb-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{kpi.name}</p>
                  <div className="flex items-baseline gap-1.5 mb-2">
                    <span className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{kpi.value}</span>
                    <span className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{kpi.unit}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{
                      width: `${progress}%`,
                      backgroundColor: isGood ? '#10b981' : '#f59e0b',
                      transition: 'width 1s ease-in-out',
                    }} />
                  </div>
                  <p className={`text-[10px] mt-1 ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>
                    Target: {kpi.target}{kpi.unit}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Failures" value={data?.total_failures || 0} icon={AlertTriangle} color="bg-gradient-to-br from-rose-500 to-pink-600" subtitle="This period" trend={data?.trends?.failures || 0} />
        <StatCard title="SLA Compliance" value={`${data?.avg_compliance || 0}`} icon={CheckCircle} color="bg-gradient-to-br from-emerald-500 to-teal-600" suffix="%" subtitle="Above threshold" trend={data?.trends?.compliance || 0} />
        <StatCard title="Avg MTTR" value={formatHours(data?.avg_mttr)} icon={Clock} color="bg-gradient-to-br from-violet-500 to-purple-600" subtitle="Mean time to repair" trend={data?.trends?.mttr || 0} trendLabel="change" />
        <StatCard title="SLA Breaches" value={data?.total_breaches || 0} icon={Flame} color="bg-gradient-to-br from-amber-500 to-orange-600" subtitle="SLA violations" trend={data?.trends?.breaches || 0} />
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className={`rounded-xl p-4 text-center transition-colors ${isDark ? 'bg-dark-800/70 border border-dark-700/30' : 'bg-white/80 shadow-md border border-white/20'}`}>
          <Globe size={20} className={`mx-auto mb-2 ${isDark ? 'text-dark-400' : 'text-gray-400'}`} />
          <p className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data?.regions_affected || 0}</p>
          <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Regions</p>
        </div>
        <div className={`rounded-xl p-4 text-center transition-colors ${isDark ? 'bg-dark-800/70 border border-dark-700/30' : 'bg-white/80 shadow-md border border-white/20'}`}>
          <Layers size={20} className={`mx-auto mb-2 ${isDark ? 'text-dark-400' : 'text-gray-400'}`} />
          <p className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data?.clusters_affected || 0}</p>
          <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Clusters</p>
        </div>
        <div className={`rounded-xl p-4 text-center transition-colors ${isDark ? 'bg-dark-800/70 border border-dark-700/30' : 'bg-white/80 shadow-md border border-white/20'}`}>
          <Target size={20} className={`mx-auto mb-2 ${isDark ? 'text-dark-400' : 'text-gray-400'}`} />
          <p className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data?.comparison?.current?.within_sla || 0}</p>
          <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Within SLA</p>
        </div>
        <div className={`rounded-xl p-4 text-center transition-colors ${isDark ? 'bg-dark-800/70 border border-dark-700/30' : 'bg-white/80 shadow-md border border-white/20'}`}>
          <Award size={20} className={`mx-auto mb-2 ${isDark ? 'text-dark-400' : 'text-gray-400'}`} />
          <p className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data?.comparison?.current?.total_failures || 0}</p>
          <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Total Incidents</p>
        </div>
      </div>

      {/* Operational Recommendations */}
      <Card>
        <SectionHeader title="Operational Recommendations" subtitle="Practical actions based on the current monitoring picture" icon={Sparkles} color="from-cyan-500 to-blue-600" sectionKey="overview" />
        {expandedSections.overview && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {operationalActions.map((action) => {
              const Icon = action.icon;
              return (
                <div key={action.title} className={`rounded-xl p-4 ${isDark ? 'bg-dark-850 border border-dark-700/50' : 'bg-gray-50 border border-gray-200'}`}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className={`rounded-lg bg-gradient-to-br p-2 ${action.color}`}>
                      <Icon size={16} className="text-white" />
                    </div>
                    <span className={`text-xs font-semibold ${isDark ? 'text-dark-300' : 'text-gray-500'}`}>{action.value}</span>
                  </div>
                  <h4 className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{action.title}</h4>
                  <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{action.detail}</p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Insights, Alerts, and Drilldowns */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <SectionHeader title="Executive Insights" subtitle="Plain-language summary of the current period" icon={BrainCircuit} color="from-violet-500 to-purple-600" />
          <div className="space-y-3">
            {(data?.insights || []).map((insight: string, index: number) => (
              <div key={index} className={`rounded-xl p-4 text-sm leading-relaxed ${isDark ? 'bg-dark-850 text-dark-200' : 'bg-gray-50 text-gray-700'}`}>
                {insight}
              </div>
            ))}
            {!data?.insights?.length && (
              <p className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>No insight signals are available for this period.</p>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => openFailures({ sla_status: 'breached' })} className="btn-primary inline-flex items-center gap-2 text-sm">
              <ExternalLink size={15} />
              Breached Failures
            </button>
            {data?.site_health?.[0] && (
              <button onClick={() => openFailures({ search: data.site_health[0].site_key })} className="btn-secondary inline-flex items-center gap-2 text-sm">
                <MapPin size={15} />
                Top Risk Site
              </button>
            )}
            {data?.sla_by_cluster?.[0] && (
              <button onClick={() => openFailures({ cluster: data.sla_by_cluster[0].cluster })} className="btn-secondary inline-flex items-center gap-2 text-sm">
                <Layers size={15} />
                Cluster Drilldown
              </button>
            )}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Alert Center" subtitle="SLA, MTTR, repeat failure, and hotspot warnings" icon={AlertTriangle} color="from-rose-500 to-red-600" />
          <div className="space-y-3">
            {(data?.alerts || []).map((alert: OperationalAlert, index: number) => (
              <button
                key={index}
                onClick={() => alert.title.toLowerCase().includes('sla') ? openFailures({ sla_status: 'breached' }) : navigate('/failures')}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  alert.severity === 'critical'
                    ? isDark ? 'border-red-800 bg-red-950/20 hover:bg-red-950/30' : 'border-red-200 bg-red-50 hover:bg-red-100'
                    : isDark ? 'border-amber-800 bg-amber-950/20 hover:bg-amber-950/30' : 'border-amber-200 bg-amber-50 hover:bg-amber-100'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{alert.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    alert.severity === 'critical' ? 'bg-red-500 text-white' : 'bg-amber-500 text-white'
                  }`}>{alert.severity}</span>
                </div>
                <p className={`mt-2 text-xs ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{alert.message}</p>
              </button>
            ))}
            {!data?.alerts?.length && (
              <div className={`rounded-xl p-4 text-sm ${isDark ? 'bg-emerald-950/20 text-emerald-300' : 'bg-emerald-50 text-emerald-700'}`}>
                No active operational alerts for this period.
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Role Dashboard and Reports */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionHeader title={`${user?.role || 'Viewer'} Operations View`} subtitle="Role-focused actions for the current user" icon={Shield} color="from-slate-500 to-slate-700" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {(user?.role === 'admin'
              ? [
                  ['User and Upload Control', 'Review users, uploads, and report exports.', '/admin'],
                  ['Data Quality Queue', 'Validate duplicate tickets and missing cluster values before import.', '/upload'],
                  ['System Health', 'Backend API and analytics routes are available for monitoring.', '/'],
                ]
              : user?.role === 'manager'
                ? [
                    ['SLA Recovery', 'Work breached incidents and high-risk sites first.', '/failures?sla_status=breached'],
                    ['Team Performance', 'Compare NOC resource workload and MTTR.', '/analytics'],
                    ['Upload Review', 'Validate weekly failure imports before committing.', '/upload'],
                  ]
                : [
                    ['Network Status', 'Read-only view of current SLA and site performance.', '/'],
                    ['Failure Search', 'Find incidents by ticket, site, cluster, or region.', '/failures'],
                    ['Site Overview', 'Review monitored locations and ownership details.', '/sites'],
                  ]
            ).map(([title, detail, path]) => (
              <button key={title} onClick={() => navigate(path)} className={`rounded-xl p-4 text-left transition-colors ${isDark ? 'bg-dark-850 hover:bg-dark-700' : 'bg-gray-50 hover:bg-gray-100'}`}>
                <p className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{title}</p>
                <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{detail}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Reports" subtitle="Weekly export package" icon={FileText} color="from-emerald-500 to-teal-600" />
          <div className="space-y-3">
            <button onClick={downloadReport} className="btn-primary flex w-full items-center justify-center gap-2">
              <DownloadCloud size={16} />
              Download JSON Report
            </button>
            <button onClick={() => exportAnalytics('full')} className="btn-secondary flex w-full items-center justify-center gap-2">
              <Download size={16} />
              Download CSV Summary
            </button>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
              Includes SLA compliance, breach pressure, region performance, resource performance, and top site-health risks.
            </p>
          </div>
        </Card>
      </div>

      {/* Site Health and Map */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <SectionHeader title="Site Health Scores" subtitle="Ranked by failures, breaches, and MTTR" icon={Gauge} color="from-green-500 to-emerald-600" />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className={`border-b ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
                  <th className={`py-3 pr-3 text-left font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Site</th>
                  <th className={`px-3 py-3 text-left font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Region</th>
                  <th className={`px-3 py-3 text-right font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Breaches</th>
                  <th className={`px-3 py-3 text-right font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Score</th>
                  <th className={`py-3 pl-3 text-right font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {(data?.site_health || []).map((site: SiteHealthEntry) => (
                  <tr key={`${site.site_key}-${site.cluster}`} className={`border-b ${isDark ? 'border-dark-700/50' : 'border-gray-100'}`}>
                    <td className={`py-3 pr-3 font-medium ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{site.site_name}</td>
                    <td className={`px-3 py-3 ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{site.region}</td>
                    <td className="px-3 py-3 text-right text-red-500">{site.breach_count}</td>
                    <td className="px-3 py-3 text-right">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        site.health_score >= 80 ? 'bg-green-100 text-green-700' :
                        site.health_score >= 60 ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}>{site.health_score}</span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button onClick={() => openFailures({ search: site.site_key })} className={`rounded-lg px-2.5 py-1.5 text-xs ${isDark ? 'text-primary-300 hover:bg-dark-700' : 'text-primary-600 hover:bg-primary-50'}`}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Network Map" subtitle="Coordinate view of monitored sites and breach pressure" icon={MapPin} color="from-sky-500 to-blue-600" />
          <div className={`relative h-[360px] overflow-hidden rounded-xl border ${isDark ? 'border-dark-700 bg-dark-850' : 'border-gray-200 bg-sky-50'}`}>
            <div className={`absolute inset-0 ${isDark ? 'opacity-20' : 'opacity-40'}`} style={{
              backgroundImage: 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
              backgroundSize: '40px 40px',
              color: isDark ? '#64748b' : '#94a3b8',
            }} />
            {mapBounds && mapSites.slice(0, 80).map((site) => {
              const lngRange = Math.max(mapBounds.maxLng - mapBounds.minLng, 0.001);
              const latRange = Math.max(mapBounds.maxLat - mapBounds.minLat, 0.001);
              const left = ((Number(site.longitude) - mapBounds.minLng) / lngRange) * 88 + 6;
              const top = (1 - ((Number(site.latitude) - mapBounds.minLat) / latRange)) * 82 + 8;
              const size = Math.min(22, 8 + Number(site.failure_count || 0) * 2);
              return (
                <button
                  key={site.physical_id}
                  onClick={() => openFailures({ search: site.physical_id })}
                  title={`${site.site_name} - ${site.failure_count} failures, ${site.breach_count} breaches`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-lg transition-transform hover:scale-125 ${
                    Number(site.breach_count || 0) > 0 ? 'bg-red-500' : Number(site.failure_count || 0) > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ left: `${left}%`, top: `${top}%`, width: size, height: size }}
                  aria-label={`Open ${site.site_name} failures`}
                />
              );
            })}
            <div className={`absolute bottom-3 left-3 rounded-lg px-3 py-2 text-xs ${isDark ? 'bg-dark-900/90 text-dark-300' : 'bg-white/90 text-gray-600'}`}>
              Green: stable | Amber: failures | Red: SLA breach
            </div>
          </div>
        </Card>
      </div>

      {/* Trend Analysis Section */}
      <Card>
        <SectionHeader title="Trend Analysis & Insights" subtitle="AI-powered trend detection and pattern analysis" icon={BrainCircuit} color="from-purple-500 to-pink-600" sectionKey="trendAnalysis"
          actions={<ExportButton type="full" label="Export" />} />
        {expandedSections.trendAnalysis && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                {trendAnalysisData.weekly_growth >= 0
                  ? <TrendingUpIcon size={16} className="text-red-500" />
                  : <TrendingDownIcon size={16} className="text-green-500" />}
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Weekly Growth</span>
              </div>
              <p className={`text-lg font-bold ${trendAnalysisData.weekly_growth >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                {trendAnalysisData.weekly_growth > 0 ? '+' : ''}{trendAnalysisData.weekly_growth}%
              </p>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                {trendAnalysisData.monthly_growth >= 0
                  ? <TrendingUpIcon size={16} className="text-red-500" />
                  : <TrendingDownIcon size={16} className="text-green-500" />}
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Monthly Growth</span>
              </div>
              <p className={`text-lg font-bold ${trendAnalysisData.monthly_growth >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                {trendAnalysisData.monthly_growth > 0 ? '+' : ''}{trendAnalysisData.monthly_growth}%
              </p>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Clock size={16} className="text-amber-500" />
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Peak Hours</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {trendAnalysisData.peak_hours.map((hour: string) => (
                  <span key={hour} className="badge-yellow text-[10px]">{hour}</span>
                ))}
              </div>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Zap size={16} className="text-purple-500" />
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Peak Days</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {trendAnalysisData.peak_days.map((day: string) => (
                  <span key={day} className="badge-purple text-[10px]">{day}</span>
                ))}
              </div>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Target size={16} className="text-blue-500" />
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Most Common Gap</span>
              </div>
              <p className={`text-lg font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{trendAnalysisData.most_common_gap}</p>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpRight size={16} className="text-green-500" />
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Improving Regions</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {trendAnalysisData.improving_regions.map((region: string) => (
                  <span key={region} className="badge-green text-[10px]">{region}</span>
                ))}
              </div>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                <ArrowDownRight size={16} className="text-red-500" />
                <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Needs Attention</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {trendAnalysisData.declining_regions.map((region: string) => (
                  <span key={region} className="badge-red text-[10px]">{region}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* SLA Trend Chart */}
      <Card>
        <SectionHeader title="SLA Compliance Trend" subtitle="Historical SLA performance over time" icon={TrendingUp} color="from-blue-500 to-cyan-600" sectionKey="compliance"
          actions={
            <div className="flex items-center gap-2">
              <ExportButton type="full" label="Export" />
              <div className={`flex rounded-lg p-0.5 ${isDark ? 'bg-dark-850 border border-dark-600' : 'bg-gray-100 border border-gray-200'}`}>
                {(['area', 'bar', 'line'] as const).map(type => (
                  <button key={type} onClick={(e) => { e.stopPropagation(); setChartType(type); }}
                    className={`px-2 py-1 text-[10px] font-medium rounded-md capitalize transition-all ${
                      chartType === type
                        ? 'bg-primary-500 text-white shadow-sm'
                        : isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-500 hover:text-gray-700'
                    }`}>{type}</button>
                ))}
              </div>
            </div>
          } />
        {expandedSections.compliance && (
          <ChartFrame className="h-72 sm:h-80">
            {chartType === 'area' && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.sla_trend || []}>
                  <defs>
                    <linearGradient id="slaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="failureGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                  <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                  <Legend />
                  <Area type="monotone" dataKey="compliance_rate" stroke="#0ea5e9" fill="url(#slaGradient)" strokeWidth={2} name="SLA Compliance (%)" />
                  <Area type="monotone" dataKey="total" stroke="#ef4444" fill="url(#failureGradient)" strokeWidth={2} name="Total Failures" />
                </AreaChart>
              </ResponsiveContainer>
            )}
            {chartType === 'bar' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.sla_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                  <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                  <Legend />
                  <Bar dataKey="compliance_rate" fill="#0ea5e9" name="SLA Compliance (%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="total" fill="#ef4444" name="Total Failures" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
            {chartType === 'line' && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.sla_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                  <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                  <Legend />
                  <Line type="monotone" dataKey="compliance_rate" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 4 }} name="SLA Compliance (%)" />
                  <Line type="monotone" dataKey="total" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} name="Total Failures" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </ChartFrame>
        )}
      </Card>

      {/* MTTR Trend */}
      <Card>
        <SectionHeader title="MTTR Trend" subtitle="Mean Time To Repair analysis" icon={Clock} color="from-violet-500 to-purple-600" sectionKey="mttr" />
        {expandedSections.mttr && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.mttr_trend || []}>
                <defs>
                  <linearGradient id="mttrGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fill: isDark ? '#94a3b8' : '#6b7280' } }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Area type="monotone" dataKey="avg_mttr" stroke="#8b5cf6" fill="url(#mttrGradient)" strokeWidth={2} name="Avg MTTR (hours)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Region Analytics */}
      <Card>
        <SectionHeader title="Region Analytics" subtitle="SLA performance by region" icon={Globe} color="from-emerald-500 to-teal-600" sectionKey="regions"
          actions={<ExportButton type="regions" label="Export" />} />
        {expandedSections.regions && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartFrame>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.region_analytics || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                  <XAxis type="number" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="region" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} width={80} />
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                  <Legend />
                  <Bar dataKey="within_sla" fill="#10b981" name="Within SLA" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="breached_sla" fill="#ef4444" name="Breached SLA" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
            <ChartFrame>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.region_analytics?.map((r: RegionAnalytics) => ({ name: r.region, value: r.compliance_rate })) || []}
                    cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                    {(data?.region_analytics || []).map((_: RegionAnalytics, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartFrame>
          </div>
        )}
      </Card>

      {/* Severity Distribution */}
      <Card>
        <SectionHeader title="Severity Distribution" subtitle="Failure breakdown by severity level" icon={PieChartIcon} color="from-amber-500 to-orange-600" sectionKey="severity" />
        {expandedSections.severity && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartFrame>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.severity_distribution || []} cx="50%" cy="50%" outerRadius={100} paddingAngle={3} dataKey="count"
                    label={({ severity, count }) => `${severity}: ${count}`}>
                    {(data?.severity_distribution || []).map((entry: SeverityEntry) => (
                      <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartFrame>
            <div className="space-y-3 flex flex-col justify-center">
              {(data?.severity_distribution || []).map((item: SeverityEntry) => (
                <div key={item.severity} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: SEVERITY_COLORS[item.severity] || '#6b7280' }} />
                  <span className={`text-sm flex-1 ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>{item.severity}</span>
                  <span className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{item.count}</span>
                  <span className={`text-xs w-12 text-right ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Root Cause Analysis */}
      <Card>
        <SectionHeader title="Failure Scope" subtitle="Scope column: Fuel, Equipment, Grid Instability, Generator Issues, Deployment" icon={Search} color="from-red-500 to-rose-600" sectionKey="rootCause" />
        {expandedSections.rootCause && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(data?.scope_analysis || data?.root_cause_analysis || []).map((r: { scope?: string; cause?: string; count: number }) => ({
                cause: r.scope || r.cause,
                count: r.count,
              }))} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis type="number" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="cause" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} width={120} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar dataKey="count" fill="#ef4444" name="Failure Count" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Failure Types */}
      <Card>
        <SectionHeader title="Failure Types" subtitle="Distribution of failure categories" icon={Layers} color="from-indigo-500 to-blue-600" sectionKey="failureTypes" />
        {expandedSections.failureTypes && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.failure_type_distribution || []} cx="50%" cy="50%" innerRadius={60} outerRadius={120} paddingAngle={3} dataKey="count"
                  label={({ failure_type, count }) => `${failure_type}: ${count}`}>
                  {(data?.failure_type_distribution || []).map((_: FailureTypeEntry, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Top Sites */}
      <Card>
        <SectionHeader title="Top Sites by Failures" subtitle="Sites with highest failure counts" icon={MapPin} color="from-pink-500 to-rose-600" sectionKey="topSites" />
        {expandedSections.topSites && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.top_sites || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis type="number" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="site_name" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} width={100} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar dataKey="total_failures" fill="#ec4899" name="Total Failures" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Comparison Analytics */}
      <Card>
        <SectionHeader title="Comparison Analytics" subtitle="Period-over-period performance comparison" icon={GitCompare} color="from-cyan-500 to-teal-600" sectionKey="comparison"
          actions={
            <div className={`flex rounded-lg p-0.5 ${isDark ? 'bg-dark-850 border border-dark-600' : 'bg-gray-100 border border-gray-200'}`}>
              {(['period', 'region', 'cluster'] as const).map(mode => (
                <button key={mode} onClick={(e) => { e.stopPropagation(); setComparisonMode(mode); }}
                  className={`px-2 py-1 text-[10px] font-medium rounded-md capitalize transition-all ${
                    comparisonMode === mode
                      ? 'bg-primary-500 text-white shadow-sm'
                      : isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-500 hover:text-gray-700'
                  }`}>{mode}</button>
              ))}
            </div>
          } />
        {expandedSections.comparison && data?.comparison && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>Current Period</h4>
              <div className="space-y-2">
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Total Failures</span><span className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data.comparison.current.total_failures}</span></div>
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Within SLA</span><span className={`text-sm font-semibold text-green-500`}>{data.comparison.current.within_sla}</span></div>
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Breached SLA</span><span className={`text-sm font-semibold text-red-500`}>{data.comparison.current.breached_sla}</span></div>
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Compliance Rate</span><span className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data.comparison.current.compliance_rate}%</span></div>
              </div>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
              <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>Previous Period</h4>
              <div className="space-y-2">
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Total Failures</span><span className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data.comparison.previous.total_failures}</span></div>
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Within SLA</span><span className={`text-sm font-semibold text-green-500`}>{data.comparison.previous.within_sla}</span></div>
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Breached SLA</span><span className={`text-sm font-semibold text-red-500`}>{data.comparison.previous.breached_sla}</span></div>
                <div className="flex justify-between"><span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Compliance Rate</span><span className={`text-sm font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{data.comparison.previous.compliance_rate}%</span></div>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Gap Analysis */}
      <Card>
        <SectionHeader title="Clears Summary" subtitle="Resolution summaries from Week 22 Clears column" icon={Target} color="from-orange-500 to-red-600" sectionKey="gapAnalysis"
          actions={<ExportButton type="gaps" label="Export" />} />
        {expandedSections.gapAnalysis && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.gap_analysis || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="gap" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar dataKey="count" fill="#f97316" name="Count" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Resource Performance */}
      <Card>
        <SectionHeader title="Resource Performance" subtitle="NOC resource efficiency metrics" icon={Users} color="from-blue-500 to-indigo-600" sectionKey="resourcePerformance"
          actions={<ExportButton type="resources" label="Export" />} />
        {expandedSections.resourcePerformance && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
                  <th className={`text-left py-3 px-2 font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Resource</th>
                  <th className={`text-right py-3 px-2 font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Handled</th>
                  <th className={`text-right py-3 px-2 font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Within SLA</th>
                  <th className={`text-right py-3 px-2 font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Breached</th>
                  <th className={`text-right py-3 px-2 font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Compliance</th>
                  <th className={`text-right py-3 px-2 font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Avg MTTR</th>
                </tr>
              </thead>
              <tbody>
                {(data?.resource_performance || []).map((r: ResourcePerformance, i: number) => (
                  <tr key={i} className={`border-b ${isDark ? 'border-dark-700/50 hover:bg-dark-700/30' : 'border-gray-100 hover:bg-gray-50'} transition-colors`}>
                    <td className={`py-3 px-2 font-medium ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>{r.noc_resource}</td>
                    <td className={`text-right py-3 px-2 ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>{r.total_handled}</td>
                    <td className={`text-right py-3 px-2 text-green-500`}>{r.within_sla}</td>
                    <td className={`text-right py-3 px-2 text-red-500`}>{r.breached_sla}</td>
                    <td className={`text-right py-3 px-2 font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{r.compliance_rate}%</td>
                    <td className={`text-right py-3 px-2 ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>{formatHours(r.avg_mttr_hours)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Anomaly Detection */}
      <Card>
        <SectionHeader title="Anomaly Detection" subtitle="Unusual patterns and outliers detected" icon={Sparkles} color="from-yellow-500 to-amber-600" sectionKey="anomalyDetection" />
        {expandedSections.anomalyDetection && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={anomalyData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="date" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 10 }} interval={4} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar dataKey="value" fill={isDark ? '#334155' : '#e5e7eb'} name="Normal" radius={[2, 2, 0, 0]} />
                <Scatter data={anomalyData.filter((d: AnomalyDataItem) => d.isAnomaly)} dataKey="value" fill="#ef4444" name="Anomaly" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Forecasting */}
      <Card>
        <SectionHeader title="Failure Forecasting" subtitle="Predictive analysis with confidence intervals" icon={BrainCircuit} color="from-purple-500 to-violet-600" sectionKey="forecasting" />
        {expandedSections.forecasting && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 10 }} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Area type="monotone" dataKey="upper_bound" fill="#8b5cf6" stroke="none" fillOpacity={0.1} name="Upper Bound" />
                <Area type="monotone" dataKey="lower_bound" fill="#8b5cf6" stroke="none" fillOpacity={0.1} name="Lower Bound" />
                <Bar dataKey="actual" fill="#0ea5e9" name="Actual" radius={[2, 2, 0, 0]} />
                <Line type="monotone" dataKey="forecast" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3, fill: '#8b5cf6' }} name="Forecast" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Heatmap */}
      <Card>
        <SectionHeader title="Failure Heatmap" subtitle="Failure frequency by day and hour" icon={Thermometer} color="from-red-500 to-orange-600" sectionKey="heatmap" />
        {expandedSections.heatmap && (
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="flex mb-2">
                <div className="w-16" />
                {heatmapData[0]?.data.map((d: HeatmapEntry) => (
                  <div key={d.hour} className="flex-1 text-center">
                    <span className={`text-[9px] ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{d.hour}</span>
                  </div>
                ))}
              </div>
              {heatmapData.map((day: HeatmapDay) => (
                <div key={day.day} className="flex items-center mb-1">
                  <div className="w-16">
                    <span className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{day.day}</span>
                  </div>
                  {day.data.map((d: HeatmapEntry) => {
                    const intensity = Math.min(d.value / 20, 1);
                    return (
                      <div key={d.hour} className="flex-1 mx-px">
                        <div className="h-6 rounded-sm transition-colors" style={{
                          backgroundColor: `rgba(239, 68, 68, ${intensity})`,
                        }} title={`${day.day} ${d.hour}: ${d.value} failures`} />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Monthly Trend */}
      <Card>
        <SectionHeader title="Monthly Trend" subtitle="Monthly failure and compliance overview" icon={Calendar} color="from-sky-500 to-blue-600" sectionKey="monthly" />
        {expandedSections.monthly && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data?.monthly_trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="month" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar yAxisId="left" dataKey="total_failures" fill="#0ea5e9" name="Total Failures" radius={[4, 4, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="compliance_rate" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} name="Compliance Rate (%)" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Breach Trend */}
      <Card>
        <SectionHeader title="SLA Breach Trend" subtitle="Breach patterns over time" icon={Flame} color="from-red-500 to-rose-600" sectionKey="breachTrend" />
        {expandedSections.breachTrend && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.breach_trend || []}>
                <defs>
                  <linearGradient id="breachGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Area type="monotone" dataKey="breach_count" stroke="#ef4444" fill="url(#breachGradient)" strokeWidth={2} name="SLA Breaches" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* SLA by Cluster */}
      <Card>
        <SectionHeader title="SLA by Cluster" subtitle="Compliance rates across clusters" icon={Server} color="from-teal-500 to-emerald-600" sectionKey="slaByCluster" />
        {expandedSections.slaByCluster && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.sla_by_cluster || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="cluster" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar dataKey="compliance_rate" fill="#14b8a6" name="Compliance Rate (%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

      {/* Trend Forecast */}
      <Card>
        <SectionHeader title="Trend Forecast" subtitle="Projected trends based on historical data" icon={TrendingUp} color="from-indigo-500 to-purple-600" sectionKey="trendForecast" />
        {expandedSections.trendForecast && (
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data?.trend_forecast || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
                <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend />
                <Bar dataKey="actual" fill="#6366f1" name="Actual" radius={[2, 2, 0, 0]} />
                <Line type="monotone" dataKey="projected" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" name="Projected" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartFrame>
        )}
      </Card>

    </div>
  );
};

export default Analytics;
