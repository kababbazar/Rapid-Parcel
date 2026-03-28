import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Download, 
  Upload, 
  Printer, 
  Sparkles, 
  AlertCircle,
  CheckCircle2,
  Filter,
  MoreVertical,
  ChevronDown,
  FileText
} from 'lucide-react';
import { Parcel, Merchant, Area } from '../../types';
import { cn, generateInvoiceNumber, formatCurrency } from '../../lib/utils';
import { detectAreaFromAddress, suggestAddress } from '../../services/geminiService';
import Papa from 'papaparse';
import { toast } from 'sonner';

interface DataEntryProps {
  parcels: Parcel[];
  merchants: Merchant[];
  areas: Area[];
  onAdd: (parcel: Parcel) => void;
  onUpdate: (parcel: Parcel) => void;
  onDelete: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onPrint: (parcels: Parcel[], type: 'POS' | 'Invoice') => void;
}

export default function DataEntry({ 
  parcels, 
  merchants, 
  areas, 
  onAdd, 
  onUpdate, 
  onDelete, 
  onBulkDelete,
  onPrint
}: DataEntryProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const [isDetecting, setIsDetecting] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<Omit<Parcel, 'id'>>({
    date: new Date().toISOString().split('T')[0],
    merchantId: '',
    invoiceNumber: generateInvoiceNumber(),
    merchantInvoice: '',
    customerName: '',
    phone: '',
    address: '',
    areaId: '',
    weight: 0.5,
    amount: 0,
    status: 'Pending',
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredParcels = parcels.filter(p => {
    const matchesSearch = p.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         p.phone.includes(searchTerm) || 
                         p.invoiceNumber.includes(searchTerm);
    const matchesMerchant = !merchantFilter || p.merchantId === merchantFilter;
    const matchesArea = !areaFilter || p.areaId === areaFilter;
    const matchesStatus = !statusFilter || p.status === statusFilter;
    return matchesSearch && matchesMerchant && matchesArea && matchesStatus;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Duplicate phone check
    const isDuplicate = parcels.some(p => p.phone === formData.phone && p.id !== editingId);
    if (isDuplicate) {
      toast.warning("Duplicate phone number detected!", {
        description: `Customer with phone ${formData.phone} already has an active order.`
      });
    }

    if (editingId) {
      onUpdate({ ...formData, id: editingId });
      setEditingId(null);
    } else {
      onAdd({ ...formData, id: Math.random().toString(36).substr(2, 9) });
    }
    setIsAdding(false);
    resetForm();
    toast.success(editingId ? "Parcel updated" : "Parcel added successfully");
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      merchantId: '',
      invoiceNumber: generateInvoiceNumber(),
      merchantInvoice: '',
      customerName: '',
      phone: '',
      address: '',
      areaId: '',
      weight: 0.5,
      amount: 0,
      status: 'Pending',
    });
  };

  const handleEdit = (parcel: Parcel) => {
    setFormData(parcel);
    setEditingId(parcel.id);
    setIsAdding(true);
  };

  const handleAddressChange = async (val: string) => {
    setFormData({ ...formData, address: val });
    if (val.length > 3) {
      const sugs = await suggestAddress(val);
      setSuggestions(sugs);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleAutoDetect = async () => {
    if (!formData.address) {
      toast.error("Please enter an address first");
      return;
    }
    setIsDetecting(true);
    const areaId = await detectAreaFromAddress(formData.address, areas);
    if (areaId) {
      setFormData({ ...formData, areaId });
      toast.success("Area detected automatically!");
    } else {
      toast.error("Could not detect area. Please select manually.");
    }
    setIsDetecting(false);
  };

  const handleExport = () => {
    const csv = Papa.unparse(parcels);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'parcels.csv';
    link.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        complete: async (results) => {
          toast.info(`Importing ${results.data.length} parcels...`);
          for (const row of results.data as any[]) {
            if (row.customerName) {
              const detectedAreaId = await detectAreaFromAddress(row.address, areas);
              onAdd({
                id: Math.random().toString(36).substr(2, 9),
                date: row.date || new Date().toISOString().split('T')[0],
                merchantId: row.merchantId || '',
                invoiceNumber: row.invoiceNumber || generateInvoiceNumber(),
                merchantInvoice: row.merchantInvoice || '',
                customerName: row.customerName,
                phone: row.phone || '',
                address: row.address || '',
                areaId: detectedAreaId || row.areaId || '',
                weight: Number(row.weight) || 0.5,
                amount: Number(row.amount) || 0,
                status: (row.status as any) || 'Pending',
              });
            }
          }
          toast.success("Import complete!");
        }
      });
    }
  };

  const handleDownloadSample = () => {
    const sampleData = [
      {
        date: new Date().toISOString().split('T')[0],
        merchantId: merchants[0]?.id || 'm-123',
        merchantInvoice: 'INV-001',
        customerName: 'John Doe',
        phone: '01712345678',
        address: 'House 12, Road 5, Sector 10, Uttara, Dhaka',
        areaId: areas[0]?.id || 'a-123',
        weight: 1.5,
        amount: 500,
        status: 'Pending'
      }
    ];
    const csv = Papa.unparse(sampleData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'parcel_sample.csv';
    link.click();
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Data Entry Panel</h2>
          <p className="text-slate-500">Create and manage parcel shipments.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleDownloadSample}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-200 transition-colors text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Sample CSV
          </button>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <label className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
            <Upload className="w-4 h-4" />
            Import
            <input type="file" accept=".csv" onChange={handleImport} className="hidden" />
          </label>
          <button 
            onClick={() => { setIsAdding(true); setEditingId(null); resetForm(); }}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/20"
          >
            <Plus className="w-4 h-4" />
            New Parcel
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in zoom-in-95 duration-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Date</label>
                <input 
                  type="date"
                  required
                  value={formData.date}
                  onChange={e => setFormData({...formData, date: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Merchant</label>
                <select 
                  required
                  value={formData.merchantId}
                  onChange={e => setFormData({...formData, merchantId: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                >
                  <option value="">Select Merchant</option>
                  {merchants.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Invoice Number</label>
                <input 
                  readOnly
                  value={formData.invoiceNumber}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-500 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Merchant Invoice</label>
                <input 
                  value={formData.merchantInvoice}
                  onChange={e => setFormData({...formData, merchantInvoice: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Customer Name</label>
                <input 
                  required
                  value={formData.customerName}
                  onChange={e => setFormData({...formData, customerName: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="Full name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Phone Number</label>
                <input 
                  required
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="+880..."
                />
              </div>
              <div className="space-y-2 relative" ref={suggestionRef}>
                <label className="text-sm font-semibold text-slate-700">Address</label>
                <input 
                  required
                  value={formData.address}
                  onChange={e => handleAddressChange(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="Delivery address"
                />
                <AnimatePresence>
                  {showSuggestions && suggestions.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
                    >
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => { setFormData({...formData, address: s}); setShowSuggestions(false); }}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                        >
                          {s}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex items-center justify-between">
                  Area
                  <button 
                    type="button"
                    onClick={handleAutoDetect}
                    disabled={isDetecting}
                    className="text-[10px] flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-700 rounded-full hover:bg-orange-200 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className={cn("w-3 h-3", isDetecting && "animate-spin")} />
                    AI Detect
                  </button>
                </label>
                <select 
                  required
                  value={formData.areaId}
                  onChange={e => setFormData({...formData, areaId: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                >
                  <option value="">Select Area</option>
                  {areas.map(a => <option key={a.id} value={a.id}>{a.area} ({a.district})</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Weight (KG)</label>
                <input 
                  type="number"
                  step="0.1"
                  required
                  value={formData.weight}
                  onChange={e => setFormData({...formData, weight: Number(e.target.value)})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Amount (BDT)</label>
                <input 
                  type="number"
                  required
                  value={formData.amount}
                  onChange={e => setFormData({...formData, amount: Number(e.target.value)})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Status</label>
                <select 
                  required
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value as any})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                >
                  <option value="Pending">Pending</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Returned">Returned</option>
                </select>
              </div>
            </div>

            {/* Charges Preview */}
            {formData.merchantId && formData.areaId && (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-wrap gap-6 items-center">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estimated Charges:</div>
                {(() => {
                  const merchant = merchants.find(m => m.id === formData.merchantId);
                  const area = areas.find(a => a.id === formData.areaId);
                  if (!merchant || !area) return null;

                  let delivery = 0;
                  if (area.siteType === 'Inside') delivery = merchant.deliveryCharges.inside;
                  else if (area.siteType === 'Sub Area') delivery = merchant.deliveryCharges.subArea;
                  else delivery = merchant.deliveryCharges.outside;

                  const codRate = area.siteType === 'Inside' ? merchant.codCharges.inside : merchant.codCharges.outside;
                  const cod = (formData.amount * codRate) / 100;

                  const weightRate = area.siteType === 'Inside' ? merchant.weightCharges.inside : 
                                    area.siteType === 'Sub Area' ? merchant.weightCharges.subArea : 
                                    merchant.weightCharges.outside;
                  const extraWeight = Math.max(0, formData.weight - 1);
                  const weight = extraWeight * weightRate;

                  const total = delivery + cod + weight;

                  return (
                    <>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase">Delivery</span>
                        <span className="font-bold text-slate-900">{formatCurrency(delivery)}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase">COD ({codRate}%)</span>
                        <span className="font-bold text-slate-900">{formatCurrency(cod)}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase">Weight</span>
                        <span className="font-bold text-slate-900">{formatCurrency(weight)}</span>
                      </div>
                      <div className="flex flex-col ml-auto">
                        <span className="text-[10px] text-orange-500 font-bold uppercase">Total Charge</span>
                        <span className="font-black text-orange-600 text-lg">{formatCurrency(total)}</span>
                      </div>
                      <div className="flex flex-col border-l border-slate-200 pl-6">
                        <span className="text-[10px] text-green-500 font-bold uppercase">Merchant Payable</span>
                        <span className="font-black text-green-600 text-lg">{formatCurrency(formData.amount - total)}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-6">
              <button 
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-50 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-8 py-2.5 bg-slate-900 text-white font-medium rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
              >
                {editingId ? 'Update Parcel' : 'Save Parcel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters & Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-4 bg-slate-50/50">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
              placeholder="Search customer, phone, invoice..."
            />
          </div>
          <select 
            value={merchantFilter}
            onChange={e => setMerchantFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none"
          >
            <option value="">All Merchants</option>
            {merchants.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <select 
            value={areaFilter}
            onChange={e => setAreaFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none"
          >
            <option value="">All Areas</option>
            {areas.map(a => <option key={a.id} value={a.id}>{a.area}</option>)}
          </select>
          <select 
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Delivered">Delivered</option>
            <option value="Returned">Returned</option>
          </select>
          
          <div className="flex items-center gap-2 ml-auto">
            {selectedIds.length > 0 && (
              <>
                <button 
                  onClick={() => onPrint(parcels.filter(p => selectedIds.includes(p.id)), 'POS')}
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-200 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  POS Print ({selectedIds.length})
                </button>
                <button 
                  onClick={() => onPrint(parcels.filter(p => selectedIds.includes(p.id)), 'Invoice')}
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-200 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Invoice Print ({selectedIds.length})
                </button>
                <button 
                  onClick={() => { onBulkDelete(selectedIds); setSelectedIds([]); }}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 text-sm font-semibold rounded-lg hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete ({selectedIds.length})
                </button>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 w-10">
                  <input 
                    type="checkbox" 
                    onChange={e => setSelectedIds(e.target.checked ? filteredParcels.map(p => p.id) : [])}
                    checked={selectedIds.length === filteredParcels.length && filteredParcels.length > 0}
                    className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                  />
                </th>
                <th className="px-6 py-4">Invoice</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Merchant</th>
                <th className="px-6 py-4">Area</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParcels.map((parcel) => {
                const merchant = merchants.find(m => m.id === parcel.merchantId);
                const area = areas.find(a => a.id === parcel.areaId);
                return (
                  <tr key={parcel.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(parcel.id)}
                        onChange={e => setSelectedIds(prev => e.target.checked ? [...prev, parcel.id] : prev.filter(id => id !== parcel.id))}
                        className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{parcel.invoiceNumber}</div>
                      <div className="text-[10px] text-slate-400">{parcel.date}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{parcel.customerName}</div>
                      <div className="text-xs text-slate-500">{parcel.phone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700">{merchant?.name || 'Unknown'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700">{area?.area || 'Unknown'}</div>
                      <div className="text-[10px] text-slate-400">{area?.district}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{formatCurrency(parcel.amount)}</div>
                      <div className="text-[10px] text-slate-400">{parcel.weight} KG</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        parcel.status === 'Pending' ? "bg-orange-100 text-orange-700" :
                        parcel.status === 'Delivered' ? "bg-green-100 text-green-700" :
                        "bg-red-100 text-red-700"
                      )}>
                        {parcel.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => onPrint([parcel], 'POS')}
                          className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                          title="POS Print"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleEdit(parcel)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => onDelete(parcel.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredParcels.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 italic">
                    No parcels found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
