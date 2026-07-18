import React, { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import {
  Upload as UploadIcon,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  AlertTriangle,
  Database,
  Info,
  ChevronDown,
  ChevronUp,
  List,
  FileText,
  Table,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface UploadResult {
  success: boolean;
  message: string;
  failures_imported?: number;
  sites_imported?: number;
  errors?: string[];
  validation_errors?: string[];
}

interface UploadQuality {
  rowCount: number;
  issueCounts: Record<string, number>;
  issueSamples: { row: number; issue: string; value?: string }[];
  readyForImport: boolean;
}

interface ValidationResult {
  valid: boolean;
  message: string;
  missingHeaders?: string[];
  invalidHeaders?: string[];
  quality?: UploadQuality;
}

/** Week 22 failure spreadsheet format (matches sample upload) */
const REQUIRED_FAILURES_HEADERS = [
  'Number',
  'Location ID',
  'Location',
  'Created On',
  'Resolved Date/Time',
  'MTTR',
  'Ticket Clears',
  'Region',
  'Cluster',
  'Noc',
  'Gap',
  'Clears',
  'Scope',
];

const REQUIRED_SITES_HEADERS = [
  'Physical ID',
  'Site Name',
  'Region',
  'Technician 1',
  'Technician 2',
  'Supervisor',
  'Power Sources',
  'Technologies',
  'CVL Region',
  'Latitude',
  'Longitude',
  'Classification',
  'MSP',
  'SFC FE',
  'SFC FE Phone',
  'Handover Date',
  'Remarks',
];

const Upload: React.FC = () => {
  const { isDark } = useTheme();
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadType, setUploadType] = useState<'failures' | 'sites'>('failures');
  const [result, setResult] = useState<UploadResult | null>(null);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const endpoint = uploadType === 'failures' ? '/upload/failures' : '/upload/sites';
      const response = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      });
      return response.data as UploadResult;
    },
    onSuccess: (data) => {
      setResult(data);
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ['failures'] });
        queryClient.invalidateQueries({ queryKey: ['sites'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        queryClient.invalidateQueries({ queryKey: ['site-stats'] });
        queryClient.invalidateQueries({ queryKey: ['analytics'] });
        queryClient.invalidateQueries({ queryKey: ['failure-insights'] });
        queryClient.invalidateQueries({ queryKey: ['failure-stats'] });
        toast.success(data.message || 'Upload successful');
      } else {
        toast.error(data.message || 'Upload failed');
      }
    },
    onError: (error: any) => {
      const errorData = error.response?.data;
      setResult(errorData || {
        success: false,
        message: error.response?.data?.error || 'Upload failed. Please check your file and try again.',
        errors: [error.response?.data?.error || error.message],
      });
      toast.error(error.response?.data?.error || 'Upload failed');
    },
  });

  const validateMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await api.post('/upload/validate-headers', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });
      return response.data as ValidationResult;
    },
    onSuccess: (data) => {
      setValidationResult(data);
      if (data.valid) toast.success('Preflight validation complete');
      else toast.error(data.message || 'Preflight validation failed');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Preflight validation failed');
    },
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  }, [uploadType]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (file: File) => {
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];
    
    if (!validTypes.includes(file.type) && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls') && !file.name.endsWith('.csv')) {
      toast.error('Please upload a valid Excel (.xlsx, .xls) or CSV file');
      return;
    }
    
    setFile(file);
    setResult(null);
    setValidationResult(null);
    setShowDetails(false);
  };

  const buildFormData = () => {
    if (!file) {
      toast.error('Please select a file first');
      return null;
    }

    const formData = new FormData();
    formData.append('file', file);
    return formData;
  };

  const handleValidate = () => {
    const formData = buildFormData();
    if (!formData) return;
    validateMutation.mutate(formData);
  };

  const handleUpload = () => {
    const formData = buildFormData();
    if (!formData) return;
    
    uploadMutation.mutate(formData);
  };

  const resetUpload = () => {
    setFile(null);
    setResult(null);
    setValidationResult(null);
    setShowDetails(false);
  };

  const requiredHeaders = uploadType === 'failures' ? REQUIRED_FAILURES_HEADERS : REQUIRED_SITES_HEADERS;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Data Upload</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>Import failure records and site data from Excel files</p>
        </div>
      </div>

      {/* Upload Type Selector */}
      <div className={`rounded-2xl p-4 md:p-6 transition-colors duration-300 ${
        isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
      }`}>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <button
            onClick={() => { setUploadType('failures'); setFile(null); setResult(null); }}
            className={`flex-1 p-4 rounded-2xl border-2 transition-all duration-200 ${
              uploadType === 'failures'
                ? isDark ? 'border-primary-500 bg-primary-900/20 shadow-md' : 'border-primary-500 bg-primary-50 shadow-md'
                : isDark ? 'border-dark-600 hover:border-dark-500 bg-dark-850' : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${uploadType === 'failures' ? 'bg-primary-500 text-white' : isDark ? 'bg-dark-700 text-dark-300' : 'bg-gray-100 text-gray-600'}`}>
                <AlertTriangle size={22} />
              </div>
              <div className="text-left">
                <p className={`font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>Failures Data</p>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Week 22 spreadsheet format (MTTR, Gap, Scope, Clears)</p>
              </div>
              {uploadType === 'failures' && (
                <CheckCircle2 size={20} className="text-primary-600 ml-auto" />
              )}
            </div>
          </button>
          <button
            onClick={() => { setUploadType('sites'); setFile(null); setResult(null); }}
            className={`flex-1 p-4 rounded-2xl border-2 transition-all duration-200 ${
              uploadType === 'sites'
                ? isDark ? 'border-primary-500 bg-primary-900/20 shadow-md' : 'border-primary-500 bg-primary-50 shadow-md'
                : isDark ? 'border-dark-600 hover:border-dark-500 bg-dark-850' : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${uploadType === 'sites' ? 'bg-primary-500 text-white' : isDark ? 'bg-dark-700 text-dark-300' : 'bg-gray-100 text-gray-600'}`}>
                <Database size={22} />
              </div>
              <div className="text-left">
                <p className={`font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>Sites Data</p>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Import network site information</p>
              </div>
              {uploadType === 'sites' && (
                <CheckCircle2 size={20} className="text-primary-600 ml-auto" />
              )}
            </div>
          </button>
        </div>

        {/* Required Headers Info */}
        <div className={`mb-6 p-4 rounded-2xl border ${
          isDark ? 'bg-dark-850/80 border-dark-600/50' : 'bg-gradient-to-br from-blue-50 to-indigo-50/50 border-blue-200/50'
        }`}>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center justify-between w-full text-left"
          >
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-lg ${isDark ? 'bg-dark-700' : 'bg-blue-100'}`}>
                <List size={16} className={isDark ? 'text-primary-400' : 'text-blue-600'} />
              </div>
              <span className={`font-semibold text-sm ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>
                Required Column Headers ({requiredHeaders.length})
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                isDark ? 'bg-dark-700 text-dark-400' : 'bg-white/60 text-gray-500'
              }`}>
                {uploadType === 'failures' ? 'Week 22 Failures' : 'Sites Format'}
              </span>
            </div>
            {showDetails ? <ChevronUp size={18} className={isDark ? 'text-dark-400' : 'text-gray-400'} /> : <ChevronDown size={18} className={isDark ? 'text-dark-400' : 'text-gray-400'} />}
          </button>
          {showDetails && (
            <div className="mt-4 animate-fade-in">
              <p className={`text-xs mb-3 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                Use the Week 22 failure export columns below. Duplicate Region columns map to Region + Cluster; SLA is computed from MTTR (&gt;2h = breached).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {requiredHeaders.map((header, index) => (
                  <div key={index} className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
                    isDark ? 'bg-dark-850 border-dark-600' : 'bg-white/80 border-blue-100'
                  }`}>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isDark ? 'bg-dark-700' : 'bg-blue-100'
                    }`}>
                      <span className={`text-xs font-bold ${isDark ? 'text-primary-400' : 'text-blue-600'}`}>{index + 1}</span>
                    </div>
                    <span className={`text-xs font-medium ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>{header}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Drop Zone */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-2xl p-8 md:p-12 text-center transition-all duration-200 ${
            dragActive
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 scale-[1.02]'
              : file
              ? isDark ? 'border-green-600 bg-green-900/20' : 'border-green-300 bg-green-50/50'
              : isDark ? 'border-dark-600 hover:border-primary-500 hover:bg-dark-850' : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          }`}
        >
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          
          <div className="flex flex-col items-center gap-4">
            {file ? (
              <>
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                  isDark ? 'bg-green-900/30' : 'bg-green-100'
                }`}>
                  <FileSpreadsheet size={32} className={isDark ? 'text-green-400' : 'text-green-600'} />
                </div>
                <div>
                  <p className={`font-semibold text-lg ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{file.name}</p>
                  <p className={`text-sm mt-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    resetUpload();
                  }}
                  className="text-sm text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 flex items-center gap-1"
                >
                  <X size={14} />
                  Remove file
                </button>
              </>
            ) : (
              <>
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shadow-inner ${
                  isDark ? 'bg-dark-700' : 'bg-gradient-to-br from-primary-100 to-primary-200'
                }`}>
                  <UploadIcon size={36} className={isDark ? 'text-primary-400' : 'text-primary-600'} />
                </div>
                <div>
                  <p className={`font-medium ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>
                    <span className="text-primary-600 dark:text-primary-400 font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className={`text-sm mt-1 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    Excel files (.xlsx, .xls) or CSV
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Upload Button */}
        {file && !uploadMutation.isPending && !result && (
          <div className="mt-6 grid grid-cols-1 gap-3 animate-fade-in sm:grid-cols-2">
            <button
              onClick={handleValidate}
              disabled={validateMutation.isPending}
              className="btn-secondary py-3.5 flex items-center justify-center gap-2 text-base"
            >
              {validateMutation.isPending ? <Loader2 size={20} className="animate-spin" /> : <CheckCircle2 size={20} />}
              Validate File
            </button>
            <button
              onClick={handleUpload}
              disabled={validateMutation.isPending}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-base"
            >
              <UploadIcon size={20} />
              Upload {uploadType === 'failures' ? 'Failures' : 'Sites'} Data
            </button>
          </div>
        )}

        {validationResult && !result && (
          <div className={`mt-6 rounded-2xl border p-5 ${
            validationResult.valid
              ? isDark ? 'bg-emerald-950/20 border-emerald-800' : 'bg-emerald-50 border-emerald-200'
              : isDark ? 'bg-red-950/20 border-red-800' : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-start gap-3">
              {validationResult.valid ? (
                <CheckCircle2 size={22} className={isDark ? 'text-emerald-300' : 'text-emerald-600'} />
              ) : (
                <AlertCircle size={22} className={isDark ? 'text-red-300' : 'text-red-600'} />
              )}
              <div className="flex-1">
                <p className={`font-semibold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Preflight validation</p>
                <p className={`mt-1 text-sm ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{validationResult.message}</p>
                {validationResult.quality && (
                  <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                    {Object.entries(validationResult.quality.issueCounts).map(([key, count]) => (
                      <div key={key} className={`rounded-xl p-3 ${isDark ? 'bg-dark-850' : 'bg-white/80'}`}>
                        <p className={`text-[10px] uppercase ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{key.replace(/_/g, ' ')}</p>
                        <p className={`text-lg font-bold ${count > 0 ? 'text-amber-500' : isDark ? 'text-dark-50' : 'text-gray-900'}`}>{count}</p>
                      </div>
                    ))}
                  </div>
                )}
                {validationResult.quality?.issueSamples?.length ? (
                  <div className="mt-4 space-y-1">
                    {validationResult.quality.issueSamples.map((sample, index) => (
                      <p key={index} className={`text-xs ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                        Row {sample.row}: {sample.issue}{sample.value ? ` (${sample.value})` : ''}
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {(uploadMutation.isPending || validateMutation.isPending) && (
          <div className={`mt-6 p-6 rounded-2xl border animate-fade-in ${
            isDark ? 'bg-dark-850 border-dark-600' : 'bg-gradient-to-br from-primary-50 to-blue-50 border-primary-200'
          }`}>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Loader2 size={32} className="text-primary-600 animate-spin" />
              </div>
              <div>
                <p className={`font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>
                  {validateMutation.isPending ? 'Validating your file...' : 'Processing your file...'}
                </p>
                <p className={`text-sm mt-0.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                  Validating headers and importing data. This may take a moment.
                </p>
              </div>
            </div>
            <div className="mt-4 h-2 bg-primary-100 dark:bg-dark-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full animate-pulse" style={{ width: '60%' }}></div>
            </div>
          </div>
        )}

        {/* Result */}
        {result && !uploadMutation.isPending && (
          <div className={`mt-6 p-6 rounded-2xl border animate-fade-in ${
            result.success
              ? isDark ? 'bg-green-900/20 border-green-700/50' : 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
              : isDark ? 'bg-red-900/20 border-red-700/50' : 'bg-gradient-to-br from-red-50 to-rose-50 border-red-200'
          }`}>
            <div className="flex items-start gap-4">
              <div className={`p-2.5 rounded-xl ${
                result.success ? (isDark ? 'bg-green-900/30' : 'bg-green-100') : (isDark ? 'bg-red-900/30' : 'bg-red-100')
              }`}>
                {result.success ? (
                  <CheckCircle2 size={24} className={isDark ? 'text-green-400' : 'text-green-600'} />
                ) : (
                  <AlertCircle size={24} className={isDark ? 'text-red-400' : 'text-red-600'} />
                )}
              </div>
              <div className="flex-1">
                <h3 className={`font-bold text-lg ${
                  result.success ? (isDark ? 'text-green-300' : 'text-green-800') : (isDark ? 'text-red-300' : 'text-red-800')
                }`}>
                  {result.success ? 'Upload Successful!' : 'Upload Failed'}
                </h3>
                <p className={`text-sm mt-1 ${
                  result.success ? (isDark ? 'text-green-400' : 'text-green-700') : (isDark ? 'text-red-400' : 'text-red-700')
                }`}>
                  {result.message}
                </p>
                
                {/* Import Summary */}
                {result.success && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {result.failures_imported !== undefined && (
                      <div className={`px-4 py-2 rounded-xl border ${
                        isDark ? 'bg-dark-850 border-green-700/50' : 'bg-white/80 border-green-200'
                      }`}>
                        <span className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>Failures Imported: </span>
                        <span className={`font-bold ${isDark ? 'text-green-400' : 'text-green-700'}`}>{result.failures_imported}</span>
                      </div>
                    )}
                    {result.sites_imported !== undefined && (
                      <div className={`px-4 py-2 rounded-xl border ${
                        isDark ? 'bg-dark-850 border-green-700/50' : 'bg-white/80 border-green-200'
                      }`}>
                        <span className={`text-sm ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>Sites Imported: </span>
                        <span className={`font-bold ${isDark ? 'text-green-400' : 'text-green-700'}`}>{result.sites_imported}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Validation Errors */}
                {result.validation_errors && result.validation_errors.length > 0 && (
                  <div className="mt-4">
                    <p className={`text-sm font-semibold mb-2 flex items-center gap-1.5 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                      <AlertTriangle size={14} />
                      Validation Errors ({result.validation_errors.length})
                    </p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {result.validation_errors.map((err, i) => (
                        <div key={i} className={`flex items-start gap-2 px-3 py-1.5 rounded-lg ${
                          isDark ? 'bg-amber-900/20' : 'bg-amber-50'
                        }`}>
                          <span className={`text-xs mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-500'}`}>•</span>
                          <span className={`text-xs ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>{err}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* General Errors */}
                {result.errors && result.errors.length > 0 && (
                  <div className="mt-4">
                    <p className={`text-sm font-semibold mb-2 flex items-center gap-1.5 ${isDark ? 'text-red-400' : 'text-red-700'}`}>
                      <AlertCircle size={14} />
                      Errors ({result.errors.length})
                    </p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {result.errors.map((err, i) => (
                        <div key={i} className={`flex items-start gap-2 px-3 py-1.5 rounded-lg ${
                          isDark ? 'bg-red-900/20' : 'bg-red-50'
                        }`}>
                          <span className={`text-xs mt-0.5 ${isDark ? 'text-red-400' : 'text-red-500'}`}>•</span>
                          <span className={`text-xs ${isDark ? 'text-red-300' : 'text-red-800'}`}>{err}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <button
              onClick={resetUpload}
              className={`mt-4 w-full py-2.5 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                isDark ? 'bg-dark-700 hover:bg-dark-600 text-dark-200 border border-dark-600' : 'bg-white/80 hover:bg-white border border-gray-200 text-gray-700'
              }`}
            >
              <UploadIcon size={16} />
              Upload Another File
            </button>
          </div>
        )}
      </div>

      {/* Tips Section */}
      <div className={`rounded-2xl p-4 md:p-6 transition-colors duration-300 ${
        isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
      }`}>
        <div className="flex items-center gap-2 mb-4">
          <div className={`p-1.5 rounded-lg ${isDark ? 'bg-amber-900/30' : 'bg-amber-100'}`}>
            <Info size={16} className={isDark ? 'text-amber-400' : 'text-amber-600'} />
          </div>
          <h3 className={`font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>Upload Tips</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`p-4 rounded-xl border ${
            isDark ? 'bg-dark-850 border-dark-600' : 'bg-gradient-to-br from-blue-50 to-blue-100/30 border-blue-100'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <FileText size={16} className={isDark ? 'text-blue-400' : 'text-blue-600'} />
              <span className={`font-medium text-sm ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>File Format</span>
            </div>
            <p className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>Upload .xlsx, .xls, or .csv files. Ensure the first row contains exact column headers matching the required format.</p>
          </div>
          <div className={`p-4 rounded-xl border ${
            isDark ? 'bg-dark-850 border-dark-600' : 'bg-gradient-to-br from-green-50 to-green-100/30 border-green-100'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Table size={16} className={isDark ? 'text-green-400' : 'text-green-600'} />
              <span className={`font-medium text-sm ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>Header Validation</span>
            </div>
            <p className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>The system validates column headers before importing. Files with incorrect headers will be rejected.</p>
          </div>
          <div className={`p-4 rounded-xl border ${
            isDark ? 'bg-dark-850 border-dark-600' : 'bg-gradient-to-br from-purple-50 to-purple-100/30 border-purple-100'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              <Database size={16} className={isDark ? 'text-purple-400' : 'text-purple-600'} />
              <span className={`font-medium text-sm ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>Data Integrity</span>
            </div>
            <p className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>Duplicate entries are automatically handled. Check the upload summary for detailed import results.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
