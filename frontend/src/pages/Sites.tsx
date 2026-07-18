import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import { Search, Download, ChevronLeft, ChevronRight, Plus, Edit2, Trash2, AlertTriangle, X, MapPin, CheckSquare, Square, Database } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import type { AxiosError } from 'axios';

interface Site {
  id: number;
  physical_id: string;
  site_id: string;
  site_name: string;
  region: string;
  technician1: string;
  technician2: string;
  supervisor: string;
  power_sources: string;
  technologies: string;
  cvl_region: string;
  latitude: string;
  longitude: string;
  classification: string;
  msp: string;
  sfc_fe: string;
  sfc_fe_phone: string;
  handover_date: string;
  remarks: string;
}

interface SiteFormData {
  physical_id: string;
  site_id: string;
  site_name: string;
  region: string;
  technician1: string;
  technician2: string;
  supervisor: string;
  power_sources: string;
  technologies: string;
  cvl_region: string;
  latitude: string;
  longitude: string;
  classification: string;
  msp: string;
  sfc_fe: string;
  sfc_fe_phone: string;
  handover_date: string;
  remarks: string;
}

const emptyFormData: SiteFormData = {
  physical_id: '',
  site_id: '',
  site_name: '',
  region: '',
  technician1: '',
  technician2: '',
  supervisor: '',
  power_sources: '',
  technologies: '',
  cvl_region: '',
  latitude: '',
  longitude: '',
  classification: '',
  msp: '',
  sfc_fe: '',
  sfc_fe_phone: '',
  handover_date: '',
  remarks: '',
};

const Sites: React.FC = () => {
  const { isDark } = useTheme();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [formData, setFormData] = useState<SiteFormData>(emptyFormData);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Site | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isAdminOrManager = user?.role === 'admin' || user?.role === 'manager';
  const isAdmin = user?.role === 'admin';

  const { data, isLoading, error } = useQuery({
    queryKey: ['sites', page, search],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '20');
      if (search) params.append('search', search);
      const response = await api.get(`/sites?${params}`);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: SiteFormData) => {
      const response = await api.post('/sites', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setShowModal(false);
      setFormData(emptyFormData);
      toast.success('Site created successfully');
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to create site');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<SiteFormData> }) => {
      const response = await api.put(`/sites/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setShowModal(false);
      setEditingSite(null);
      setFormData(emptyFormData);
      toast.success('Site updated successfully');
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to update site');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/sites/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
      toast.success('Site deleted successfully');
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to delete site');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      const response = await api.delete('/sites/bulk-delete', { data: { ids } });
      return response.data;
    },
    onSuccess: (data: { message?: string; deletedCount?: number }) => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
      toast.success(data.message || `${data.deletedCount} site(s) deleted successfully`);
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to delete sites');
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete('/sites/delete-all');
      return response.data;
    },
    onSuccess: (data: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setSelectedIds([]);
      setShowDeleteAllConfirm(false);
      toast.success(data.message || 'All sites deleted successfully');
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to delete all sites');
    },
  });

  const exportToCSV = async () => {
    try {
      const response = await api.get('/sites', { params: { limit: 10000 } });
      const sites = response.data.data;
      const headers = ['Physical ID', 'Site Name', 'Region', 'Technician 1', 'Technician 2', 'Supervisor', 'Power Sources'];
      const rows = sites.map((s: Site) => [
        s.physical_id,
        s.site_name,
        s.region,
        s.technician1,
        s.technician2,
        s.supervisor,
        s.power_sources,
      ]);
      const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sites_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export successful');
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const handleAdd = () => {
    setEditingSite(null);
    setFormData(emptyFormData);
    setShowModal(true);
  };

  const handleEdit = (site: Site) => {
    setEditingSite(site);
    setFormData({
      physical_id: site.physical_id,
      site_id: site.site_id || '',
      site_name: site.site_name || '',
      region: site.region || '',
      technician1: site.technician1 || '',
      technician2: site.technician2 || '',
      supervisor: site.supervisor || '',
      power_sources: site.power_sources || '',
      technologies: site.technologies || '',
      cvl_region: site.cvl_region || '',
      latitude: site.latitude || '',
      longitude: site.longitude || '',
      classification: site.classification || '',
      msp: site.msp || '',
      sfc_fe: site.sfc_fe || '',
      sfc_fe_phone: site.sfc_fe_phone || '',
      handover_date: site.handover_date || '',
      remarks: site.remarks || '',
    });
    setShowModal(true);
  };

  const handleDelete = (site: Site) => {
    setDeleteTarget(site);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget.id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSite) {
      updateMutation.mutate({ id: editingSite.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (!data?.data) return;
    if (selectedIds.length === data.data.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data.data.map((s: Site) => s.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.error('Please select sites to delete');
      return;
    }
    setShowBulkDeleteConfirm(true);
  };

  const confirmBulkDelete = () => {
    bulkDeleteMutation.mutate(selectedIds);
  };

  const handleDeleteAll = () => {
    setShowDeleteAllConfirm(true);
  };

  const confirmDeleteAll = () => {
    deleteAllMutation.mutate();
  };

  if (error) {
    toast.error('Failed to load sites data');
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Sites Data</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>View and manage network site information</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isAdminOrManager && (
            <button onClick={handleAdd} className="btn-primary flex items-center gap-2 text-sm">
              <Plus size={16} />
              Add Site
            </button>
          )}
          <button onClick={exportToCSV} className={`px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 text-sm ${
            isDark ? 'bg-dark-700 hover:bg-dark-600 text-dark-200 border border-dark-600' : 'bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm'
          }`}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className={`rounded-2xl p-4 md:p-6 transition-colors duration-300 ${
        isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
      }`}>
        {/* Search and Bulk Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${isDark ? 'text-dark-400' : 'text-gray-400'}`} size={18} />
            <input
              type="text"
              placeholder="Search by site name, ID, or region..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); setSelectedIds([]); }}
              className={`input-field pl-10 ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}
            />
            {search && (
              <button onClick={() => setSearch('')}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-400 hover:text-gray-600'}`}>
                <X size={16} />
              </button>
            )}
          </div>
          {isAdmin && selectedIds.length > 0 && (
            <div className="flex items-center gap-2 animate-fade-in">
              <span className={`text-sm px-3 py-1.5 rounded-lg ${isDark ? 'bg-dark-700 text-dark-300' : 'bg-gray-100 text-gray-600'}`}>
                {selectedIds.length} selected
              </span>
              <button onClick={handleBulkDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 text-sm shadow-md">
                <Trash2 size={16} /> Delete Selected
              </button>
            </div>
          )}
          {isAdmin && (
            <button onClick={handleDeleteAll}
              className={`px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 text-sm ${
                isDark ? 'bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-800/30' : 'bg-red-500/20 hover:bg-red-500/30 text-red-600 border border-red-300/30 backdrop-blur-sm'
              }`}>
              <Database size={16} /> Delete All
            </button>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto -mx-4 md:-mx-6">
          <div className="inline-block min-w-full align-middle px-4 md:px-6">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className={isDark ? 'bg-dark-850' : 'bg-gray-50'}>
                <tr>
                  {isAdmin && (
                    <th className={`table-header w-10 ${isDark ? 'text-dark-400' : ''}`}>
                      <button onClick={toggleSelectAll} className="flex items-center justify-center" aria-label="Select all sites">
                        {selectedIds.length === data?.data?.length && data?.data?.length > 0 ? (
                          <CheckSquare size={18} className="text-primary-600" />
                        ) : (
                          <Square size={18} className={isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-400 hover:text-gray-600'} />
                        )}
                      </button>
                    </th>
                  )}
                  <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Physical ID</th>
                  <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Site Name</th>
                  <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Region</th>
                  <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Technician 1</th>
                  <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Supervisor</th>
                  <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Power Sources</th>
                  {isAdminOrManager && <th className={`table-header ${isDark ? 'text-dark-400' : ''}`}>Actions</th>}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-dark-700' : 'divide-gray-200'}`}>
                {isLoading ? (
                  <tr>
                    <td colSpan={isAdmin ? 9 : isAdminOrManager ? 8 : 7} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                        <span className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Loading sites data...</span>
                      </div>
                    </td>
                  </tr>
                ) : data?.data?.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 9 : isAdminOrManager ? 8 : 7} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <MapPin size={32} className={isDark ? 'text-dark-600' : 'text-gray-300'} />
                        <span className={isDark ? 'text-dark-400' : 'text-gray-500'}>No sites found</span>
                        {search && <button onClick={() => setSearch('')} className="text-primary-600 hover:text-primary-800 text-sm">Clear search</button>}
                      </div>
                    </td>
                  </tr>
                ) : (
                  data?.data?.map((site: Site) => (
                    <tr key={site.id} className={`transition-colors ${isDark ? 'hover:bg-dark-700/50' : 'hover:bg-gray-50'} ${selectedIds.includes(site.id) ? (isDark ? 'bg-dark-700/30' : 'bg-primary-50/50') : ''}`}>
                      {isAdmin && (
                        <td className="table-cell">
                          <button onClick={() => toggleSelect(site.id)} className="flex items-center justify-center" aria-label="Select site">
                            {selectedIds.includes(site.id) ? <CheckSquare size={18} className="text-primary-600" /> : <Square size={18} className={isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-400 hover:text-gray-600'} />}
                          </button>
                        </td>
                      )}
                      <td className={`table-cell font-medium ${isDark ? 'text-dark-100' : 'text-gray-900'}`}>{site.physical_id}</td>
                      <td className="table-cell max-w-xs">
                        <span className={`truncate block ${isDark ? 'text-dark-200' : ''}`} title={site.site_name}>{site.site_name?.substring(0, 40) || '-'}</span>
                      </td>
                      <td className="table-cell">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${isDark ? 'bg-blue-900/30 text-blue-300' : 'bg-blue-100 text-blue-800'}`}>{site.region || '-'}</span>
                      </td>
                      <td className={`table-cell ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{site.technician1?.split('-')[0] || '-'}</td>
                      <td className={`table-cell ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{site.supervisor?.split('-')[0] || '-'}</td>
                      <td className={`table-cell ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{site.power_sources || '-'}</td>
                      {isAdminOrManager && (
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleEdit(site)} className="action-button-edit" title="Edit"><Edit2 size={15} /></button>
                            {isAdmin && <button onClick={() => handleDelete(site)} className="action-button-delete" title="Delete"><Trash2 size={15} /></button>}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {data && data.pagination && data.pagination.totalPages > 0 && (
          <div className={`flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
            <p className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>
              Showing <span className="font-medium">{((data.pagination.page - 1) * data.pagination.limit) + 1}</span>
              {' - '}
              <span className="font-medium">{Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)}</span>
              {' of '}<span className="font-medium">{data.pagination.total}</span> results
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={data.pagination.page === 1} className="pagination-button">
                <ChevronLeft size={16} /> Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(data.pagination.totalPages, 5) }, (_, i) => {
                  const start = Math.max(1, data.pagination.page - 2);
                  const pageNum = start + i;
                  if (pageNum > data.pagination.totalPages) return null;
                  return <button key={pageNum} onClick={() => setPage(pageNum)} className={data.pagination.page === pageNum ? 'pagination-active' : 'pagination-inactive'}>{pageNum}</button>;
                })}
              </div>
              <button onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))} disabled={data.pagination.page === data.pagination.totalPages} className="pagination-button">
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className={`modal-content animate-scale-in ${isDark ? 'bg-dark-800 border border-dark-700' : ''}`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>{editingSite ? 'Edit Site' : 'Add New Site'}</h3>
              <button onClick={() => { setShowModal(false); setEditingSite(null); setFormData(emptyFormData); }} aria-label="Close"
                className={`transition-colors ${isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-400 hover:text-gray-600'}`}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Physical ID *</label>
                  <input type="text" name="physical_id" value={formData.physical_id} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} required disabled={!!editingSite} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Site ID</label>
                  <input type="text" name="site_id" value={formData.site_id} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Site Name</label>
                  <input type="text" name="site_name" value={formData.site_name} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Region</label>
                  <input type="text" name="region" value={formData.region} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Technician 1</label>
                  <input type="text" name="technician1" value={formData.technician1} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Technician 2</label>
                  <input type="text" name="technician2" value={formData.technician2} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Supervisor</label>
                  <input type="text" name="supervisor" value={formData.supervisor} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Power Sources</label>
                  <input type="text" name="power_sources" value={formData.power_sources} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Technologies</label>
                  <input type="text" name="technologies" value={formData.technologies} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>CVL Region</label>
                  <input type="text" name="cvl_region" value={formData.cvl_region} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Latitude</label>
                  <input type="text" name="latitude" value={formData.latitude} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Longitude</label>
                  <input type="text" name="longitude" value={formData.longitude} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Classification</label>
                  <input type="text" name="classification" value={formData.classification} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>MSP</label>
                  <input type="text" name="msp" value={formData.msp} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>SFC FE</label>
                  <input type="text" name="sfc_fe" value={formData.sfc_fe} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>SFC FE Phone</label>
                  <input type="text" name="sfc_fe_phone" value={formData.sfc_fe_phone} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Handover Date</label>
                  <input type="text" name="handover_date" value={formData.handover_date} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Remarks</label>
                  <input type="text" name="remarks" value={formData.remarks} onChange={handleInputChange}
                    className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`} />
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="submit" className="btn-primary flex-1">{editingSite ? 'Update Site' : 'Create Site'}</button>
                <button type="button" onClick={() => { setShowModal(false); setEditingSite(null); setFormData(emptyFormData); }}
                  className={`btn-secondary flex-1 ${isDark ? 'bg-dark-700 hover:bg-dark-600 text-dark-200 border-dark-600' : ''}`}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`p-6 w-full max-w-md animate-scale-in rounded-2xl ${isDark ? 'bg-dark-800 border border-dark-700' : 'bg-white shadow-xl'}`}>
            <div className="text-center mb-6">
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${isDark ? 'bg-red-900/30' : 'bg-red-100'}`}>
                <AlertTriangle className="text-red-600" size={32} />
              </div>
              <h3 className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>Confirm Deletion</h3>
              <p className={`mt-2 ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>Are you sure you want to delete site "{deleteTarget?.site_name}"?</p>
            </div>
            <div className="flex gap-3">
              <button onClick={confirmDelete} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg transition-all duration-200 font-medium">Delete</button>
              <button onClick={() => setShowDeleteConfirm(false)}
                className={`flex-1 px-4 py-2.5 rounded-lg transition-all duration-200 font-medium ${isDark ? 'bg-dark-700 hover:bg-dark-600 text-dark-200' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`p-6 w-full max-w-md animate-scale-in rounded-2xl ${isDark ? 'bg-dark-800 border border-dark-700' : 'bg-white shadow-xl'}`}>
            <div className="text-center mb-6">
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${isDark ? 'bg-red-900/30' : 'bg-red-100'}`}>
                <AlertTriangle className="text-red-600" size={32} />
              </div>
              <h3 className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>Confirm Bulk Deletion</h3>
              <p className={`mt-2 ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>Are you sure you want to delete {selectedIds.length} selected sites?</p>
            </div>
            <div className="flex gap-3">
              <button onClick={confirmBulkDelete} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg transition-all duration-200 font-medium">Delete {selectedIds.length} Sites</button>
              <button onClick={() => setShowBulkDeleteConfirm(false)}
                className={`flex-1 px-4 py-2.5 rounded-lg transition-all duration-200 font-medium ${isDark ? 'bg-dark-700 hover:bg-dark-600 text-dark-200' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation Modal */}
      {showDeleteAllConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`p-6 w-full max-w-md animate-scale-in rounded-2xl ${isDark ? 'bg-dark-800 border border-dark-700' : 'bg-white shadow-xl'}`}>
            <div className="text-center mb-6">
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${isDark ? 'bg-red-900/30' : 'bg-red-100'}`}>
                <AlertTriangle className="text-red-600" size={32} />
              </div>
              <h3 className={`text-xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>Delete All Sites</h3>
              <p className={`mt-2 ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>
                Are you sure you want to delete ALL sites? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={confirmDeleteAll} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg transition-all duration-200 font-medium">Delete All</button>
              <button onClick={() => setShowDeleteAllConfirm(false)}
                className={`flex-1 px-4 py-2.5 rounded-lg transition-all duration-200 font-medium ${isDark ? 'bg-dark-700 hover:bg-dark-600 text-dark-200' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sites;
