import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Tag, Plus, Search, RefreshCw, Copy, Check, Trash2, Loader2,
  CheckCircle2, Ban, Clock, Mail, ShoppingBag, Sparkles, Upload, FileSpreadsheet, Download, AlertCircle
} from 'lucide-react';
import { Voucher, DiscountTier } from '../types';

interface AdminVouchersTabProps {
  adminHeaders: (extra?: Record<string, string>) => Record<string, string>;
  onUnauthorized: () => void;
  onNotify: (payload: { isOpen: boolean; type: 'success' | 'error' | 'info'; title: string; message: string }) => void;
  onViewOrder?: (orderId: string) => void;
}

export const AdminVouchersTab: React.FC<AdminVouchersTabProps> = ({
  adminHeaders,
  onUnauthorized,
  onNotify,
  onViewOrder,
}) => {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'used' | 'disabled' | 'expired'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Keep latest callbacks in refs so polling re-renders of AdminDashboard don't trigger redundant voucher fetches
  const adminHeadersRef = useRef(adminHeaders);
  adminHeadersRef.current = adminHeaders;
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Create form state
  const [mode, setMode] = useState<'single' | 'bulk' | 'csv'>('single');
  const [code, setCode] = useState('');
  const [prefix, setPrefix] = useState('RCO');
  const [count, setCount] = useState(10);
  const [discountType, setDiscountType] = useState<'percent' | 'fixed' | 'tiered'>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minSubtotal, setMinSubtotal] = useState('0');
  const [tier1Min, setTier1Min] = useState('35');
  const [tier1Value, setTier1Value] = useState('5');
  const [tier2Min, setTier2Min] = useState('70');
  const [tier2Value, setTier2Value] = useState('10');
  const [isOneTime, setIsOneTime] = useState(true);
  const [expiresAt, setExpiresAt] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastCreatedCodes, setLastCreatedCodes] = useState<string[]>([]);

  // CSV Import state
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'error'>('skip');
  const [isDraggingCsv, setIsDraggingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<{
    totalRows: number;
    insertedCount: number;
    skippedDuplicates: number;
    invalidCount: number;
    invalidRows: Array<{ row: number; code: string; reason: string }>;
    insertedCodesPreview: string[];
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const switchMode = (nextMode: 'single' | 'bulk' | 'csv') => {
    setMode(nextMode);
    setCsvResult(null);
    if (nextMode === 'csv' && discountType === 'percent' && discountValue === '10' && minSubtotal === '0') {
      setDiscountType('tiered');
    }
  };

  const buildDiscountPayload = (): {
    error?: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    minSubtotal: number;
    discountTiers: DiscountTier[] | null;
  } => {
    if (discountType === 'tiered') {
      const m1 = parseFloat(tier1Min);
      const v1 = parseFloat(tier1Value);
      const m2 = parseFloat(tier2Min);
      const v2 = parseFloat(tier2Value);
      if (!Number.isFinite(m1) || m1 < 0 || !Number.isFinite(v1) || v1 <= 0) {
        return { error: 'Tier 1 requires a valid minimum subtotal and positive € discount.', discountType: 'fixed', discountValue: 5, minSubtotal: 35, discountTiers: null };
      }
      const tiers: DiscountTier[] = [{ minSubtotal: m1, discountType: 'fixed', discountValue: v1 }];
      if (tier2Min.trim() !== '' || tier2Value.trim() !== '') {
        if (!Number.isFinite(m2) || m2 < 0 || !Number.isFinite(v2) || v2 <= 0) {
          return { error: 'Tier 2 requires a valid minimum subtotal and positive € discount.', discountType: 'fixed', discountValue: 5, minSubtotal: 35, discountTiers: null };
        }
        tiers.push({ minSubtotal: m2, discountType: 'fixed', discountValue: v2 });
      }
      tiers.sort((a, b) => a.minSubtotal - b.minSubtotal);
      return {
        discountType: 'fixed',
        discountValue: tiers[0].discountValue,
        minSubtotal: tiers[0].minSubtotal,
        discountTiers: tiers,
      };
    }

    const numericDiscount = parseFloat(discountValue);
    if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
      return { error: 'Please enter a positive discount value.', discountType: 'percent', discountValue: 0, minSubtotal: 0, discountTiers: null };
    }
    if (discountType === 'percent' && numericDiscount > 100) {
      return { error: 'Percentage discount cannot exceed 100%.', discountType: 'percent', discountValue: 0, minSubtotal: 0, discountTiers: null };
    }
    return {
      discountType,
      discountValue: numericDiscount,
      minSubtotal: Math.max(0, parseFloat(minSubtotal) || 0),
      discountTiers: null,
    };
  };

  const csvPreview = useMemo(() => {
    const lines = csvText
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return { lineCount: 0, sampleCodes: [] as string[], hasHeader: false };
    const firstCell = lines[0].split(/[,;\t]/)[0].replace(/^"|"$/g, '').trim().toLowerCase();
    const headerNames = new Set(['code', 'voucher', 'voucher_code', 'vouchercode', 'promo', 'promo_code', 'promocode', 'coupon', 'coupon_code']);
    const hasHeader = headerNames.has(firstCell);
    const dataLines = hasHeader ? lines.slice(1) : lines;
    const sampleCodes = dataLines
      .slice(0, 5)
      .map((l) => l.split(/[,;\t]/)[0].replace(/^"|"$/g, '').trim().toUpperCase())
      .filter(Boolean);
    return { lineCount: dataLines.length, sampleCodes, hasHeader };
  }, [csvText]);

  const handleCsvFileSelected = async (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify({
        isOpen: true,
        type: 'error',
        title: 'File Too Large',
        message: 'CSV file must be smaller than 5 MB.',
      });
      return;
    }
    try {
      const text = await file.text();
      setCsvText(text);
      setCsvFileName(file.name);
      setCsvResult(null);
    } catch {
      onNotify({
        isOpen: true,
        type: 'error',
        title: 'File Read Error',
        message: 'Could not read the selected CSV file.',
      });
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample = 'code,note\nRCO-FLYER-001,€5 off €35 or €10 off €70\nRCO-FLYER-002,€5 off €35 or €10 off €70\nRCO-FLYER-003,€5 off €35 or €10 off €70\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'promo-vouchers-sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const fetchVouchers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (debouncedSearch) params.set('q', debouncedSearch);

      const res = await fetch(`/api/admin/vouchers?${params.toString()}`, {
        headers: adminHeadersRef.current(),
      });
      if (res.status === 401) {
        onUnauthorizedRef.current();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setVouchers(data.vouchers || []);
      }
    } catch (err) {
      console.error('Failed to fetch vouchers:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchVouchers();
  }, [fetchVouchers]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(text);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const rule = buildDiscountPayload();
    if (rule.error) {
      onNotify({
        isOpen: true,
        type: 'error',
        title: 'Invalid Discount',
        message: rule.error,
      });
      return;
    }

    if (mode === 'csv') {
      if (!csvText.trim()) {
        onNotify({
          isOpen: true,
          type: 'error',
          title: 'CSV Required',
          message: 'Please choose a CSV file or paste voucher codes to import.',
        });
        return;
      }

      setSubmitting(true);
      setCsvResult(null);
      setLastCreatedCodes([]);
      try {
        const res = await fetch('/api/admin/vouchers/import-csv', {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify({
            csvText,
            discountType: rule.discountType,
            discountValue: rule.discountValue,
            minSubtotal: rule.minSubtotal,
            discountTiers: rule.discountTiers,
            isOneTime,
            expiresAt: expiresAt || null,
            note: note.trim() || null,
            duplicateMode,
          }),
        });

        if (res.status === 401) {
          onUnauthorized();
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          onNotify({
            isOpen: true,
            type: 'error',
            title: 'CSV Import Failed',
            message: data.error || 'Could not import vouchers from CSV.',
          });
          return;
        }

        setCsvResult({
          totalRows: data.totalRows || 0,
          insertedCount: data.insertedCount || 0,
          skippedDuplicates: data.skippedDuplicates || 0,
          invalidCount: data.invalidCount || 0,
          invalidRows: data.invalidRows || [],
          insertedCodesPreview: data.insertedCodesPreview || [],
          message: data.message || 'Vouchers imported.',
        });
        setCsvText('');
        setCsvFileName(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        onNotify({
          isOpen: true,
          type: 'success',
          title: 'CSV Vouchers Imported',
          message: data.message || `Imported ${data.insertedCount} vouchers.`,
        });
        await fetchVouchers();
      } catch (err) {
        console.error('Error importing CSV vouchers:', err);
        onNotify({
          isOpen: true,
          type: 'error',
          title: 'Connection Error',
          message: 'Failed to connect to server while importing CSV.',
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    setLastCreatedCodes([]);
    try {
      const res = await fetch('/api/admin/vouchers', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          code: mode === 'single' ? code.trim().toUpperCase() : undefined,
          prefix: mode === 'bulk' ? prefix.trim().toUpperCase() : 'RCO',
          count: mode === 'bulk' ? count : 1,
          discountType: rule.discountType,
          discountValue: rule.discountValue,
          minSubtotal: rule.minSubtotal,
          discountTiers: rule.discountTiers,
          isOneTime,
          expiresAt: expiresAt || null,
          note: note.trim() || null,
        }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        onNotify({
          isOpen: true,
          type: 'error',
          title: 'Voucher Creation Failed',
          message: data.error || 'Could not create voucher.',
        });
        return;
      }

      setLastCreatedCodes(data.codes || []);
      setCode('');
      setNote('');
      onNotify({
        isOpen: true,
        type: 'success',
        title: 'Vouchers Created',
        message: data.message || 'Voucher created successfully.',
      });
      await fetchVouchers();
    } catch (err) {
      console.error('Error creating voucher:', err);
      onNotify({
        isOpen: true,
        type: 'error',
        title: 'Connection Error',
        message: 'Failed to connect to server while creating voucher.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (voucher: Voucher) => {
    try {
      const res = await fetch(`/api/admin/vouchers/${voucher.id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ isActive: !voucher.isActive }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (res.ok) {
        await fetchVouchers();
      }
    } catch (err) {
      console.error('Failed to toggle voucher:', err);
    }
  };

  const handleDelete = async (voucher: Voucher) => {
    if (!window.confirm(`Delete unused voucher "${voucher.code}"? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/vouchers/${voucher.id}`, {
        method: 'DELETE',
        headers: adminHeaders(),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        onNotify({
          isOpen: true,
          type: 'error',
          title: 'Cannot Delete',
          message: data.error || 'Failed to delete voucher.',
        });
        return;
      }
      onNotify({
        isOpen: true,
        type: 'success',
        title: 'Voucher Deleted',
        message: `Removed unused voucher ${voucher.code}.`,
      });
      await fetchVouchers();
    } catch (err) {
      console.error('Failed to delete voucher:', err);
    }
  };

  const getVoucherStatus = (v: Voucher) => {
    if (v.usedAt) return { label: 'Used', badge: 'bg-blue-50 text-blue-700 border-blue-200' };
    if (!v.isActive) return { label: 'Disabled', badge: 'bg-stone-100 text-stone-600 border-stone-200' };
    if (v.expiresAt && new Date(v.expiresAt).getTime() < Date.now()) {
      return { label: 'Expired', badge: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    return { label: 'Available', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Create Voucher Panel */}
      <div className="bg-white border border-brand-dark/15 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-dark/10 pb-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-brand-dark flex items-center gap-2">
              <Tag className="w-4 h-4 text-brand-accent" />
              <span>Create One-Time &amp; Promo Vouchers</span>
            </h3>
            <p className="text-xs text-brand-muted mt-0.5">
              Generate single or bulk codes. Once redeemed at checkout, the customer email and order ID are logged below.
            </p>
          </div>
          <div className="flex flex-wrap bg-brand-beige/60 p-1 border border-brand-dark/10 shrink-0">
            <button
              type="button"
              onClick={() => switchMode('single')}
              className={`px-3 py-1 text-xs font-mono font-bold uppercase transition-colors ${
                mode === 'single' ? 'bg-brand-dark text-white' : 'text-brand-dark/70 hover:text-brand-dark'
              }`}
            >
              Single Code
            </button>
            <button
              type="button"
              onClick={() => switchMode('bulk')}
              className={`px-3 py-1 text-xs font-mono font-bold uppercase transition-colors ${
                mode === 'bulk' ? 'bg-brand-dark text-white' : 'text-brand-dark/70 hover:text-brand-dark'
              }`}
            >
              Bulk Generate
            </button>
            <button
              type="button"
              onClick={() => switchMode('csv')}
              className={`px-3 py-1 text-xs font-mono font-bold uppercase transition-colors flex items-center gap-1.5 ${
                mode === 'csv' ? 'bg-brand-accent text-white' : 'text-brand-dark/70 hover:text-brand-dark'
              }`}
            >
              <Upload className="w-3 h-3" />
              <span>Import CSV</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {mode === 'single' && (
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                Voucher Code (blank = auto)
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. VIP10 or blank"
                className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-brand-accent"
              />
            </div>
          )}

          {mode === 'bulk' && (
            <>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  Code Prefix
                </label>
                <input
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  placeholder="RCO"
                  className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-brand-accent"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  Quantity (2–100)
                </label>
                <input
                  type="number"
                  min={2}
                  max={100}
                  value={count}
                  onChange={(e) => setCount(Math.min(100, Math.max(2, parseInt(e.target.value, 10) || 2)))}
                  className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>
            </>
          )}

          {mode === 'csv' && (
            <div className="sm:col-span-2 lg:col-span-4 space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingCsv(true);
                }}
                onDragLeave={() => setIsDraggingCsv(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingCsv(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) handleCsvFileSelected(dropped);
                }}
                className={`border-2 border-dashed p-4 transition-colors ${
                  isDraggingCsv
                    ? 'border-brand-accent bg-brand-accent/5'
                    : 'border-brand-dark/20 bg-brand-beige/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <FileSpreadsheet className="w-5 h-5 text-brand-accent shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-mono font-bold text-brand-dark">
                        {csvFileName ? `Selected: ${csvFileName}` : 'Drop your CSV file here, or choose a file'}
                      </p>
                      <p className="text-[11px] text-brand-muted mt-0.5">
                        Supports a plain list of codes (1 per line) or CSV columns (<code className="font-mono">code</code>, optional <code className="font-mono">note</code>, <code className="font-mono">expires_at</code>, <code className="font-mono">tiers</code>).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="px-2.5 py-1.5 border border-brand-dark/20 bg-white hover:bg-brand-beige/60 text-[11px] font-mono font-bold text-brand-dark flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Sample CSV</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.txt,text/csv,text/plain"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCsvFileSelected(file);
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-brand-dark hover:bg-brand-accent text-white text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Choose CSV</span>
                    </button>
                  </div>
                </div>

                {csvPreview.lineCount > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-brand-dark/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-emerald-800 font-bold">
                      Ready: {csvPreview.lineCount} row{csvPreview.lineCount === 1 ? '' : 's'} detected
                      {csvPreview.hasHeader ? ' (header row skipped)' : ''}
                    </span>
                    {csvPreview.sampleCodes.length > 0 && (
                      <span className="text-brand-muted">
                        Preview: {csvPreview.sampleCodes.join(', ')}{csvPreview.lineCount > 5 ? ', ...' : ''}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  Or Paste CSV / Codes Directly (1 per line)
                </label>
                <textarea
                  rows={3}
                  value={csvText}
                  onChange={(e) => {
                    setCsvText(e.target.value);
                    if (!e.target.value) setCsvFileName(null);
                  }}
                  placeholder={'code\nRCO-1001\nRCO-1002\nRCO-1003'}
                  className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
              Discount Rule
            </label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed' | 'tiered')}
              className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono bg-white focus:outline-none focus:border-brand-accent"
            >
              <option value="tiered">Tiered (€5 off €35+ / €10 off €70+)</option>
              <option value="percent">Percentage (% off)</option>
              <option value="fixed">Fixed Amount (€ off)</option>
            </select>
          </div>

          {discountType === 'tiered' ? (
            <>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  Tier 1: Min € / Off €
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={tier1Min}
                    onChange={(e) => setTier1Min(e.target.value)}
                    placeholder="Min €35"
                    title="Tier 1 minimum order subtotal (€)"
                    className="w-full border border-brand-dark/20 px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={tier1Value}
                    onChange={(e) => setTier1Value(e.target.value)}
                    placeholder="Off €5"
                    title="Tier 1 fixed discount (€)"
                    className="w-full border border-brand-dark/20 px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  Tier 2: Min € / Off €
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={tier2Min}
                    onChange={(e) => setTier2Min(e.target.value)}
                    placeholder="Min €70"
                    title="Tier 2 minimum order subtotal (€)"
                    className="w-full border border-brand-dark/20 px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={tier2Value}
                    onChange={(e) => setTier2Value(e.target.value)}
                    placeholder="Off €10"
                    title="Tier 2 fixed discount (€)"
                    className="w-full border border-brand-dark/20 px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  {discountType === 'percent' ? 'Discount (%)' : 'Discount (€)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={discountType === 'percent' ? '100' : undefined}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  required
                  className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                  Min Order Subtotal (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={minSubtotal}
                  onChange={(e) => setMinSubtotal(e.target.value)}
                  className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono focus:outline-none focus:border-brand-accent"
            />
          </div>

          <div className={mode === 'csv' ? 'sm:col-span-1 lg:col-span-2' : 'sm:col-span-2'}>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
              Internal Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Flyer campaign €5/€35 or €10/€70"
              className="w-full border border-brand-dark/20 px-3 py-2 text-xs focus:outline-none focus:border-brand-accent"
            />
          </div>

          {mode === 'csv' && (
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-brand-muted font-bold mb-1">
                Duplicate Codes
              </label>
              <select
                value={duplicateMode}
                onChange={(e) => setDuplicateMode(e.target.value as 'skip' | 'error')}
                className="w-full border border-brand-dark/20 px-3 py-2 text-xs font-mono bg-white focus:outline-none focus:border-brand-accent"
              >
                <option value="skip">Skip existing codes</option>
                <option value="error">Reject if any exist</option>
              </select>
            </div>
          )}

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-mono text-brand-dark cursor-pointer">
              <input
                type="checkbox"
                checked={isOneTime}
                onChange={(e) => setIsOneTime(e.target.checked)}
                className="w-4 h-4 accent-brand-accent"
              />
              <span>One-time use only (automatically locks after 1 order)</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="bg-brand-accent hover:bg-brand-dark text-white px-5 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : mode === 'csv' ? (
                <Upload className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>
                {mode === 'csv'
                  ? `Upload & Import${csvPreview.lineCount > 0 ? ` (${csvPreview.lineCount})` : ''}`
                  : mode === 'bulk'
                    ? `Generate ${count} Vouchers`
                    : 'Create Voucher'}
              </span>
            </button>
          </div>
        </form>

        {csvResult && (
          <div className="bg-emerald-50 border border-emerald-200 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{csvResult.message}</span>
              </span>
              {csvResult.insertedCodesPreview.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleCopy(csvResult.insertedCodesPreview.join('\n'))}
                  className="text-[11px] font-mono font-bold uppercase px-2.5 py-1 bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy Preview</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] font-mono text-emerald-950">
              <span>Inserted: <strong>{csvResult.insertedCount}</strong></span>
              <span>Skipped Duplicates: <strong>{csvResult.skippedDuplicates}</strong></span>
              <span>Invalid Rows: <strong>{csvResult.invalidCount}</strong></span>
            </div>
            {csvResult.invalidRows.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 p-2 text-[11px] font-mono text-amber-900 space-y-1 max-h-28 overflow-y-auto">
                <div className="font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Invalid rows (skipped):</span>
                </div>
                {csvResult.invalidRows.map((inv, idx) => (
                  <div key={idx}>Row {inv.row} ({inv.code || 'empty'}): {inv.reason}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {lastCreatedCodes.length > 0 && (
          <div className="bg-emerald-50 border border-emerald-200 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-emerald-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Generated {lastCreatedCodes.length} code{lastCreatedCodes.length > 1 ? 's' : ''}:
              </span>
              <button
                type="button"
                onClick={() => handleCopy(lastCreatedCodes.join('\n'))}
                className="text-[11px] font-mono font-bold uppercase px-2.5 py-1 bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                <span>Copy All</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {lastCreatedCodes.map((c) => (
                <span key={c} className="font-mono text-[11px] bg-white border border-emerald-200 px-2 py-0.5 text-emerald-950">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-brand-dark/15 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'available', 'used', 'disabled', 'expired'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1 text-[11px] font-mono font-bold uppercase transition-colors ${
                statusFilter === tab
                  ? 'bg-brand-dark text-white'
                  : 'bg-brand-beige/60 text-brand-dark/70 hover:text-brand-dark'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-brand-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, email, or order ID..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-brand-dark/20 focus:outline-none focus:border-brand-accent"
            />
          </div>
          <button
            type="button"
            onClick={fetchVouchers}
            className="p-2 border border-brand-dark/20 hover:bg-brand-beige/50 text-brand-dark"
            title="Refresh vouchers"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Vouchers Audit Table */}
      <div className="bg-white border border-brand-dark/15 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-brand-dark/10 bg-brand-beige/40 font-mono text-[11px] uppercase tracking-wider text-brand-muted">
              <th className="p-3">Voucher Code</th>
              <th className="p-3">Discount</th>
              <th className="p-3">Type</th>
              <th className="p-3">Status</th>
              <th className="p-3">Redeemed By (Email &amp; Order)</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-dark/10 text-xs">
            {vouchers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-brand-muted font-mono">
                  {loading ? 'Loading vouchers...' : 'No vouchers match the current filter.'}
                </td>
              </tr>
            ) : (
              vouchers.map((v) => {
                const st = getVoucherStatus(v);
                return (
                  <tr key={v.id} className="hover:bg-brand-beige/20">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-brand-dark">{v.code}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(v.code)}
                          className="text-brand-muted hover:text-brand-dark p-1"
                          title="Copy code"
                        >
                          {copiedCode === v.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      {v.note && <p className="text-[11px] text-brand-muted mt-0.5">{v.note}</p>}
                    </td>
                    <td className="p-3 font-mono">
                      {v.discountTiers && v.discountTiers.length > 0 ? (
                        <div className="space-y-0.5">
                          <span className="inline-block text-[10px] font-bold uppercase px-1.5 py-0.2 bg-brand-accent/10 text-brand-accent border border-brand-accent/20">
                            Tiered
                          </span>
                          {v.discountTiers.map((t, idx) => (
                            <span key={idx} className="block text-[11px] text-brand-dark font-bold">
                              {t.discountType === 'fixed' ? `€${t.discountValue.toFixed(2)}` : `${t.discountValue}%`} off €{t.minSubtotal.toFixed(0)}+
                            </span>
                          ))}
                        </div>
                      ) : (
                        <>
                          <span className="font-bold text-brand-dark">
                            {v.discountType === 'fixed' ? `€${v.discountValue.toFixed(2)}` : `${v.discountValue}%`}
                          </span>
                          {v.minSubtotal > 0 && (
                            <span className="block text-[11px] text-brand-muted">Min €{v.minSubtotal.toFixed(2)}</span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="p-3 font-mono text-[11px]">
                      {v.isOneTime ? 'One-Time' : 'Multi-Use'}
                      {v.expiresAt && (
                        <span className="block text-brand-muted">
                          Exp: {new Date(v.expiresAt).toLocaleDateString('en-IE')}
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[11px] font-mono font-bold uppercase ${st.badge}`}>
                        {st.label === 'Used' && <CheckCircle2 className="w-3 h-3" />}
                        {st.label === 'Disabled' && <Ban className="w-3 h-3" />}
                        {st.label === 'Expired' && <Clock className="w-3 h-3" />}
                        {st.label}
                      </span>
                    </td>
                    <td className="p-3">
                      {v.usedAt ? (
                        <div className="space-y-0.5">
                          {v.usedByEmail && (
                            <div className="flex items-center gap-1.5 font-mono text-brand-dark font-medium">
                              <Mail className="w-3 h-3 text-brand-accent shrink-0" />
                              <span>{v.usedByEmail}</span>
                            </div>
                          )}
                          {v.usedOrderId && (
                            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                              <ShoppingBag className="w-3 h-3 text-brand-muted shrink-0" />
                              {onViewOrder ? (
                                <button
                                  type="button"
                                  onClick={() => onViewOrder(v.usedOrderId!)}
                                  className="text-brand-accent hover:underline font-bold"
                                >
                                  {v.usedOrderId}
                                </button>
                              ) : (
                                <span className="text-brand-dark">{v.usedOrderId}</span>
                              )}
                              <span className="text-brand-muted">
                                &bull; {new Date(v.usedAt).toLocaleString('en-IE')}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-brand-muted font-mono text-[11px]">Not redeemed yet</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!v.usedAt && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(v)}
                              className="px-2 py-1 border border-brand-dark/20 text-[11px] font-mono uppercase hover:bg-brand-beige/60"
                            >
                              {v.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(v)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200"
                              title="Delete unused voucher"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
