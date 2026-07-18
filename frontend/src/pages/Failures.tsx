import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import {
  AlertTriangle, Search, Filter, Download, Trash2, Eye, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, X, Clock, MapPin, Globe, Calendar, User, MessageSquare,
  RefreshCw, CheckCircle, ArrowUpDown, Columns, Hash, Layers, Target, FileText,
  ThumbsUp, CheckCheck, Clock3, Timer, Navigation, Box, Fingerprint, Info, BrainCircuit,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import type { AxiosError } from 'axios';

interface Failure {
  id: number;
  ticket_id: string;
  location_id: string;
  location: string;
  created_on: string;
  resolved_date: string | null;
  oss_duration: string;
  mttr: string;
  sla_status: string;
  resolution_notes: string;
  clears: string;
  cluster: string;
  region: string;
  noc_resource: string;
  gap: string;
  scope: string;
  msp_comments: string;
  accept_deny: string;
  region_cvl: string;
}

interface ColumnDef {
  key: string;
  label: string;
  icon: React.ElementType;
  width?: string;
}

const allColumns: ColumnDef[] = [
  { key: 'ticket_id', label: 'Ticket ID', icon: Hash, width: '130px' },
  { key: 'location_id', label: 'Location ID', icon: Fingerprint, width: '110px' },
  { key: 'location', label: 'Location', icon: MapPin, width: '160px' },
  { key: 'created_on', label: 'Created On', icon: Calendar, width: '160px' },
  { key: 'resolved_date', label: 'Resolved Date/Time', icon: Clock, width: '160px' },
  { key: 'mttr', label: 'MTTR', icon: Timer, width: '100px' },
  { key: 'resolution_notes', label: 'Ticket Clears', icon: FileText, width: '180px' },
  { key: 'region', label: 'Region', icon: Globe, width: '100px' },
  { key: 'cluster', label: 'Cluster', icon: Layers, width: '110px' },
  { key: 'noc_resource', label: 'Noc', icon: User, width: '110px' },
  { key: 'gap', label: 'Gap', icon: Target, width: '120px' },
  { key: 'clears', label: 'Clears', icon: CheckCheck, width: '90px' },
  { key: 'scope', label: 'Scope', icon: Box, width: '110px' },
  { key: 'sla_status', label: 'SLA Status', icon: CheckCircle, width: '120px' },
  { key: 'accept_deny', label: 'Accept/Deny', icon: ThumbsUp, width: '130px' },
  { key: 'region_cvl', label: 'Region CVL', icon: Navigation, width: '110px' },
  { key: 'oss_duration', label: 'OSS Duration', icon: Clock3, width: '120px' },
  { key: 'msp_comments', label: 'MSP Comments', icon: MessageSquare, width: '200px' },
];

const Failures: React.FC = () => {
  const { isDark } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canDelete = user?.role === 'admin' || user?.role === 'manager';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [selectedFailures, setSelectedFailures] = useState<number[]>([]);
  const [viewFailure, setViewFailure] = useState<Failure | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showColumns, setShowColumns] = useState(false);
  const [sortField, setSortField] = useState('created_on');
  const [sortOrder, setSortOrder] = useState('desc');

  const [visibleColumns, setVisibleColumns] = useState<string[]>([
    'ticket_id', 'location_id', 'location', 'created_on', 'resolved_date', 'mttr', 'resolution_notes',
    'region', 'cluster', 'noc_resource', 'gap', 'clears', 'scope', 'sla_status', 'accept_deny'
  ]);

  const [filters, setFilters] = useState({
    sla_status: searchParams.get('sla_status') || '',
    region: searchParams.get('region') || '',
    cluster: searchParams.get('cluster') || '',
    gap: searchParams.get('gap') || '',
    scope: searchParams.get('scope') || '',
    accept_deny: '', dateFrom: '', dateTo: '', noc_resource: '', region_cvl: '',
  });

  useEffect(() => {
    const nextSearch = searchParams.get('search') || '';
    setSearch(nextSearch);
    setFilters((f) => ({
      ...f,
      sla_status: searchParams.get('sla_status') || '',
      region: searchParams.get('region') || '',
      cluster: searchParams.get('cluster') || '',
      gap: searchParams.get('gap') || '',
      scope: searchParams.get('scope') || '',
      noc_resource: searchParams.get('noc_resource') || '',
      region_cvl: searchParams.get('region_cvl') || '',
    }));
    setPage(1);
  }, [searchParams]);

  const { data: failureStats } = useQuery({
    queryKey: ['failure-stats'],
    queryFn: async () => {
      const response = await api.get('/failures/stats');
      return response.data;
    },
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['failures', page, limit, search, sortField, sortOrder, filters],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(), limit: limit.toString(), sort: sortOrder, sort_field: sortField,
        ...(search && { search }),
        ...(filters.sla_status && { sla_status: filters.sla_status }),
        ...(filters.region && { region: filters.region }),
        ...(filters.cluster && { cluster: filters.cluster }),
        ...(filters.gap && { gap: filters.gap }),
        ...(filters.scope && { scope: filters.scope }),
        ...(filters.accept_deny && { accept_deny: filters.accept_deny }),
        ...(filters.dateFrom && { start_date: filters.dateFrom }),
        ...(filters.dateTo && { end_date: filters.dateTo }),
        ...(filters.noc_resource && { noc_resource: filters.noc_resource }),
        ...(filters.region_cvl && { region_cvl: filters.region_cvl }),
      });
      const response = await api.get(`/failures?${params}`);
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      const numericIds = ids.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);
      if (numericIds.length === 0) {
        throw new Error('No valid failures selected');
      }
      await api.post('/failures/bulk-delete', { ids: numericIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['failures'] });
      queryClient.invalidateQueries({ queryKey: ['failure-stats'] });
      queryClient.invalidateQueries({ queryKey: ['failure-insights'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Failures deleted successfully');
      setSelectedFailures([]);
    },
    onError: (error: AxiosError<{ error?: string }>) => {
      const msg = error.response?.data?.error || error.message || 'Failed to delete failures';
      toast.error(msg);
    },
  });

  const handleSort = (field: string) => {
    if (sortField === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortOrder('desc'); }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked && data?.data) setSelectedFailures(data.data.map((f: Failure) => f.id));
    else setSelectedFailures([]);
  };

  const handleSelectOne = (id: number) => {
    setSelectedFailures(prev => prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]);
  };

  const clearFilters = () => {
    setFilters({ sla_status: '', region: '', cluster: '', gap: '', scope: '', accept_deny: '', dateFrom: '', dateTo: '', noc_resource: '', region_cvl: '' });
    setSearch(''); setPage(1);
  };

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const getSlaColor = (sla: string) => {
    switch (sla?.toLowerCase()) {
      case 'breached': return 'badge-red';
      case 'within': return 'badge-green';
      case 'at_risk': return 'badge-yellow';
      default: return 'badge-blue';
    }
  };

  const getAcceptDenyColor = (val: string) => {
    switch (val?.toLowerCase()) {
      case 'accept': return 'badge-green';
      case 'deny': return 'badge-red';
      default: return 'badge-blue';
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const formatDuration = (duration: string) => {
    if (!duration) return 'N/A';
    const raw = duration.trim();
    if (!raw) return 'N/A';

    if (/^\d+:\d{2}(?::\d{2})?$/.test(raw)) {
      return raw;
    }

    const daysMatch = raw.match(/(\d+)\s*days?/i);
    const timeMatch = raw.match(/(\d{1,2}):(\d{2})(?::\d{2})?/);
    if (daysMatch || timeMatch) {
      const days = daysMatch ? parseInt(daysMatch[1], 10) : 0;
      const hours = timeMatch ? parseInt(timeMatch[1], 10) : 0;
      const minutes = timeMatch ? parseInt(timeMatch[2], 10) : 0;
      const totalHours = days * 24 + hours;
      return `${totalHours}h${minutes ? ` ${minutes}m` : ''}`;
    }

    const num = parseFloat(raw);
    if (!Number.isNaN(num)) {
      const totalMinutes = Math.round(num * 60);
      const hrs = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      return `${hrs}h${mins ? ` ${mins}m` : ''}`;
    }

    return raw;
  };

  const totalPages = data?.pagination?.totalPages || 1;
  const total = data?.pagination?.total || 0;

  const renderCellValue = (failure: Failure, key: string) => {
    const val = (failure as any)[key];
    if (val === null || val === undefined) return <span className="text-gray-400 italic">N/A</span>;
    switch (key) {
      case 'sla_status': return <span className={getSlaColor(val)}>{val}</span>;
      case 'accept_deny': return <span className={getAcceptDenyColor(val)}>{val}</span>;
      case 'created_on':
      case 'resolved_date': return <span className="whitespace-nowrap">{formatDate(val)}</span>;
      case 'oss_duration':
      case 'mttr': return <span className="font-mono text-sm">{formatDuration(val)}</span>;
      case 'clears': return <span className="font-mono text-sm">{val}</span>;
      case 'resolution_notes':
      case 'msp_comments': return <div className="max-w-[200px] truncate" title={val}>{val || '-'}</div>;
      default: return <span>{val || '-'}</span>;
    }
  };

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center h-64 gap-4 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
        <AlertTriangle size={48} className="text-red-500" />
        <p className="text-lg font-medium">Failed to load failures</p>
        <button onClick={() => queryClient.invalidateQueries({ queryKey: ['failures'] })} className="btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Failures</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>
            Track and manage network failures and incidents. MTTR is shown in the uploaded hours:minutes format, and SLA breach is evaluated at 2 hours.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/analysis')}
            className="btn-primary text-sm px-3 py-2 hidden sm:flex items-center gap-1.5"
          >
            <BrainCircuit size={16} /> Analysis
          </button>
          <button onClick={() => setShowColumns(!showColumns)}
            className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`} title="Toggle columns">
            <Columns size={18} />
          </button>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`} title="Filters">
            <Filter size={18} />
          </button>
          <button className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`} title="Export">
            <Download size={18} />
          </button>
          <button onClick={() => queryClient.invalidateQueries({ queryKey: ['failures'] })}
            className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`} title="Refresh">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {/* Summary stats from failures data */}
      {failureStats?.overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: failureStats.overview.total_failures, color: 'text-primary-500' },
            { label: 'Within SLA', value: failureStats.overview.within_sla, color: 'text-green-500' },
            { label: 'Breached', value: failureStats.overview.breached_sla, color: 'text-red-500' },
            { label: 'Compliance', value: `${failureStats.overview.compliance_rate}%`, color: 'text-violet-500' },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl p-4 ${isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow border border-white/20'}`}>
              <p className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{s.label}</p>
              <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value ?? '—'}</p>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filters */}
      <div className={`rounded-2xl p-4 transition-colors duration-300 ${isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'}`}>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-dark-400' : 'text-gray-400'}`} />
            <input type="text" placeholder="Search by ticket ID, location, resolution notes..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className={`input-field pl-10 ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <select value={filters.sla_status} onChange={(e) => { setFilters(f => ({ ...f, sla_status: e.target.value })); setPage(1); }}
              className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}>
              <option value="">All SLA</option>
              <option value="within">Within SLA</option>
              <option value="breached">Breached</option>
              <option value="at_risk">At Risk</option>
            </select>
            <select value={filters.region} onChange={(e) => { setFilters(f => ({ ...f, region: e.target.value })); setPage(1); }}
              className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}>
              <option value="">All Regions</option>
              <option value="Coast">Coast</option>
              <option value="Nairobi Metropolitan">Nairobi Metropolitan</option>
            </select>
            <select value={filters.scope} onChange={(e) => { setFilters(f => ({ ...f, scope: e.target.value })); setPage(1); }}
              className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}>
              <option value="">All Scope</option>
              <option value="Fuel">Fuel</option>
              <option value="Equipment">Equipment</option>
              <option value="Grid Instability">Grid Instability</option>
              <option value="Generator Issues">Generator Issues</option>
              <option value="Deployment">Deployment</option>
            </select>
            <select value={filters.accept_deny} onChange={(e) => { setFilters(f => ({ ...f, accept_deny: e.target.value })); setPage(1); }}
              className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}>
              <option value="">All Status</option>
              <option value="Accept">Accept</option>
              <option value="Deny">Deny</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className={`mt-4 pt-4 border-t ${isDark ? 'border-dark-700' : 'border-gray-200'} grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4`}>
            <div>
              <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Date From</label>
              <input type="date" value={filters.dateFrom} onChange={(e) => { setFilters(f => ({ ...f, dateFrom: e.target.value })); setPage(1); }}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Date To</label>
              <input type="date" value={filters.dateTo} onChange={(e) => { setFilters(f => ({ ...f, dateTo: e.target.value })); setPage(1); }}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>NOC Resource</label>
              <input type="text" placeholder="Filter by NOC resource..." value={filters.noc_resource}
                onChange={(e) => { setFilters(f => ({ ...f, noc_resource: e.target.value })); setPage(1); }}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Region CVL</label>
              <input type="text" placeholder="Filter by region CVL..." value={filters.region_cvl}
                onChange={(e) => { setFilters(f => ({ ...f, region_cvl: e.target.value })); setPage(1); }}
                className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
            </div>
            <div className="flex items-end">
              <button onClick={clearFilters} className="btn-secondary w-full flex items-center justify-center gap-2">
                <X size={14} /> Clear Filters
              </button>
            </div>
          </div>
        )}

        {/* Column Toggle */}
        {showColumns && (
          <div className={`mt-4 pt-4 border-t ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
            <p className={`text-xs font-medium mb-2 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Toggle Columns</p>
            <div className="flex flex-wrap gap-2">
              {allColumns.map(col => (
                <button key={col.key} onClick={() => toggleColumn(col.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    visibleColumns.includes(col.key)
                      ? isDark ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30' : 'bg-primary-500 text-white'
                      : isDark ? 'bg-dark-700 text-dark-400 border border-dark-600' : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}>
                  <col.icon size={12} className="inline mr-1" />
                  {col.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedFailures.length > 0 && (
        <div className={`rounded-2xl p-3 flex items-center justify-between transition-colors duration-300 ${
          isDark ? 'bg-primary-500/10 border border-primary-500/20' : 'bg-primary-50 border border-primary-200'
        }`}>
          <span className={`text-sm font-medium ${isDark ? 'text-primary-400' : 'text-primary-700'}`}>
            {selectedFailures.length} failure{selectedFailures.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex gap-2">
            {canDelete ? (
              <button
                onClick={() => deleteMutation.mutate(selectedFailures)}
                disabled={deleteMutation.isPending}
                className="btn-danger text-sm px-3 py-1.5 flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 size={14} />
                {deleteMutation.isPending ? 'Deleting…' : 'Delete Selected'}
              </button>
            ) : (
              <span className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                Admin or Manager role required to delete
              </span>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className={`rounded-2xl overflow-hidden transition-colors duration-300 ${
        isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`${isDark ? 'bg-dark-850/80' : 'bg-gray-50/80'}`}>
                <th className="table-header" style={{ width: '40px' }}>
                  <input type="checkbox" onChange={handleSelectAll}
                    checked={selectedFailures.length === data?.data?.length && data?.data?.length > 0}
                    className="rounded border-gray-300 text-primary-500 focus:ring-primary-500" />
                </th>
                {visibleColumns.map(colKey => {
                  const col = allColumns.find(c => c.key === colKey);
                  if (!col) return null;
                  const Icon = col.icon;
                  return (
                    <th key={colKey} className={`table-header cursor-pointer select-none group ${isDark ? 'text-dark-400' : 'text-gray-500'}`}
                      style={{ width: col.width }} onClick={() => handleSort(colKey)}>
                      <div className="flex items-center gap-1.5">
                        <Icon size={13} />
                        <span>{col.label}</span>
                        <ArrowUpDown size={11} className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                          sortField === colKey ? 'opacity-100 text-primary-500' : ''
                        }`} />
                      </div>
                    </th>
                  );
                })}
                <th className={`table-header text-right ${isDark ? 'text-dark-400' : 'text-gray-500'}`} style={{ width: '80px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className={`${isDark ? 'border-dark-700/50' : 'border-gray-100'} border-b`}>
                    <td className="p-3" colSpan={visibleColumns.length + 2}>
                      <div className={`h-8 rounded animate-pulse ${isDark ? 'bg-dark-700' : 'bg-gray-100'}`} />
                    </td>
                  </tr>
                ))
              ) : data?.data?.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length + 2} className={`text-center py-16 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    <AlertTriangle size={40} className="mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium">No failures found</p>
                    <p className="text-sm mt-1">Try adjusting your search or filters</p>
                  </td>
                </tr>
              ) : (
                data?.data?.map((failure: Failure, index: number) => (
                  <tr key={failure.id}
                    className={`transition-colors border-b ${
                      failure.sla_status === 'breached'
                        ? isDark ? 'bg-red-900/10 hover:bg-red-900/20 border-dark-700/50' : 'bg-red-50/80 hover:bg-red-50 border-gray-100'
                        : isDark ? 'hover:bg-dark-700/50 border-dark-700/50' : 'hover:bg-gray-50/80 border-gray-100'
                    } ${selectedFailures.includes(failure.id) ? (isDark ? 'bg-primary-500/5' : 'bg-primary-50/50') : ''}`}>
                    <td className="p-3">
                      <input type="checkbox" checked={selectedFailures.includes(failure.id)} onChange={() => handleSelectOne(failure.id)}
                        className="rounded border-gray-300 text-primary-500 focus:ring-primary-500" />
                    </td>
                    {visibleColumns.map(colKey => (
                      <td key={colKey} className={`p-3 text-sm ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>
                        {renderCellValue(failure, colKey)}
                      </td>
                    ))}
                    <td className="p-3 text-right">
                      <button onClick={() => setViewFailure(failure)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isDark ? 'hover:bg-dark-600 text-dark-400 hover:text-primary-400' : 'hover:bg-gray-100 text-gray-400 hover:text-primary-600'
                        }`} title="View details">
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={`flex items-center justify-between px-4 py-3 ${isDark ? 'border-t border-dark-700/50' : 'border-t border-gray-100'}`}>
          <span className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
            Showing {data?.data?.length || 0} of {total} failures
          </span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(1)} disabled={page === 1}
              className={`p-1.5 rounded-lg transition-colors disabled:opacity-30 ${
                isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-500'
              }`} aria-label="First page"><ChevronsLeft size={16} /></button>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className={`p-1.5 rounded-lg transition-colors disabled:opacity-30 ${
                isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-500'
              }`} aria-label="Previous page"><ChevronLeft size={16} /></button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) pageNum = i + 1;
              else if (page <= 3) pageNum = i + 1;
              else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = page - 2 + i;
              return (
                <button key={pageNum} onClick={() => setPage(pageNum)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    page === pageNum
                      ? 'bg-primary-500 text-white'
                      : isDark ? 'hover:bg-dark-700 text-dark-300' : 'hover:bg-gray-100 text-gray-600'
                  }`}>{pageNum}</button>
              );
            })}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className={`p-1.5 rounded-lg transition-colors disabled:opacity-30 ${
                isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-500'
              }`} aria-label="Next page"><ChevronRight size={16} /></button>
            <button onClick={() => setPage(totalPages)} disabled={page === totalPages}
              className={`p-1.5 rounded-lg transition-colors disabled:opacity-30 ${
                isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-500'
              }`} aria-label="Last page"><ChevronsRight size={16} /></button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {viewFailure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setViewFailure(null)}>
          <div className={`w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-2xl transition-colors duration-300 ${
            isDark ? 'bg-dark-800 border border-dark-700/50' : 'bg-white shadow-2xl'
          }`} onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className={`flex items-center justify-between p-5 border-b ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${isDark ? 'bg-primary-500/10' : 'bg-primary-50'}`}>
                  <Info size={20} className="text-primary-500" />
                </div>
                <div>
                  <h2 className={`text-lg font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>
                    Failure Details — {viewFailure.ticket_id}
                  </h2>
                  <p className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{viewFailure.location}</p>
                </div>
              </div>
              <button onClick={() => setViewFailure(null)} aria-label="Close"
                className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-400'}`}>
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-6">
              {/* Status Badges Row */}
              <div className="flex flex-wrap gap-3">
                <span className={getSlaColor(viewFailure.sla_status)}>{viewFailure.sla_status}</span>
                <span className={getAcceptDenyColor(viewFailure.accept_deny)}>{viewFailure.accept_deny}</span>
                {viewFailure.gap && <span className="badge-blue">{viewFailure.gap}</span>}
                {viewFailure.scope && <span className="badge-purple">{viewFailure.scope}</span>}
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <DetailField icon={Hash} label="Ticket ID" value={viewFailure.ticket_id} isDark={isDark} />
                <DetailField icon={Fingerprint} label="Location ID" value={viewFailure.location_id} isDark={isDark} />
                <DetailField icon={MapPin} label="Location" value={viewFailure.location} isDark={isDark} />
                <DetailField icon={Globe} label="Region" value={viewFailure.region} isDark={isDark} />
                <DetailField icon={Layers} label="Cluster" value={viewFailure.cluster} isDark={isDark} />
                <DetailField icon={Navigation} label="Region CVL" value={viewFailure.region_cvl} isDark={isDark} />
                <DetailField icon={Calendar} label="Created On" value={formatDate(viewFailure.created_on)} isDark={isDark} />
                <DetailField icon={Clock} label="Resolved Date" value={formatDate(viewFailure.resolved_date)} isDark={isDark} />
                <DetailField icon={Clock3} label="OSS Duration" value={formatDuration(viewFailure.oss_duration)} isDark={isDark} />
                <DetailField icon={Timer} label="MTTR" value={formatDuration(viewFailure.mttr)} isDark={isDark} />
                <DetailField icon={CheckCircle} label="SLA Status" value={viewFailure.sla_status} isDark={isDark} />
                <DetailField icon={CheckCheck} label="Clears" value={viewFailure.clears} isDark={isDark} />
                <DetailField icon={Target} label="Gap" value={viewFailure.gap} isDark={isDark} />
                <DetailField icon={Box} label="Scope" value={viewFailure.scope} isDark={isDark} />
                <DetailField icon={ThumbsUp} label="Accept/Deny" value={viewFailure.accept_deny} isDark={isDark} />
                <DetailField icon={User} label="NOC Resource" value={viewFailure.noc_resource} isDark={isDark} />
              </div>

              {/* Long Text Fields */}
              <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
                <div>
                  <h4 className={`text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    <MessageSquare size={13} /> MSP Comments
                  </h4>
                  <div className={`p-3 rounded-xl text-sm leading-relaxed ${
                    isDark ? 'bg-dark-850 text-dark-200' : 'bg-gray-50 text-gray-700'
                  }`}>
                    {viewFailure.msp_comments || <span className="italic opacity-50">No comments</span>}
                  </div>
                </div>
                <div>
                  <h4 className={`text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    <FileText size={13} /> Resolution Notes
                  </h4>
                  <div className={`p-3 rounded-xl text-sm leading-relaxed ${
                    isDark ? 'bg-dark-850 text-dark-200' : 'bg-gray-50 text-gray-700'
                  }`}>
                    {viewFailure.resolution_notes || <span className="italic opacity-50">No notes</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DetailField = ({ icon: Icon, label, value, isDark }: { icon: React.ElementType; label: string; value: string | null | undefined; isDark: boolean }) => (

  <div className={`p-3 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
    <div className={`flex items-center gap-1.5 text-xs font-medium mb-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
      <Icon size={12} />
      {label}
    </div>
    <div className={`text-sm font-medium ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{value || 'N/A'}</div>
  </div>
);

export default Failures;
