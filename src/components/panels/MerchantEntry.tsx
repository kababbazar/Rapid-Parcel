import React, { useState } from 'react';
import { Plus, Search, Edit2, Trash2, Download, Upload, FileText } from 'lucide-react';
import { Merchant } from '../../types';
import { cn } from '../../lib/utils';
import Papa from 'papaparse';

interface MerchantEntryProps {
  merchants: Merchant[];
  onAdd: (merchant: Merchant) => void;
  onUpdate: (merchant: Merchant) => void;
  onDelete: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
}

export default function MerchantEntry({ merchants, onAdd, onUpdate, onDelete, onBulkDelete }: MerchantEntryProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const [formData, setFormData] = useState<Omit<Merchant, 'id'>>({
    name: '',
    pageName: '',
    pageLink: '',
    phone: '',
    address: '',
    deliveryCharges: { inside: 60, subArea: 100, outside: 150 },
    codCharges: { inside: 0, outside: 1 },
    weightCharges: { inside: 10, subArea: 15, outside: 20 },
  });

  const filteredMerchants = merchants.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.phone.includes(searchTerm)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      onUpdate({ ...formData, id: editingId });
      setEditingId(null);
    } else {
      onAdd({ ...formData, id: Math.random().toString(36).substr(2, 9) });
    }
    setIsAdding(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      pageName: '',
      pageLink: '',
      phone: '',
      address: '',
      deliveryCharges: { inside: 60, subArea: 100, outside: 150 },
      codCharges: { inside: 0, outside: 1 },
      weightCharges: { inside: 10, subArea: 15, outside: 20 },
    });
  };

  const handleEdit = (merchant: Merchant) => {
    setFormData(merchant);
    setEditingId(merchant.id);
    setIsAdding(true);
  };

  const handleExport = () => {
    const csv = Papa.unparse(merchants);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'merchants.csv';
    link.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        complete: (results) => {
          results.data.forEach((row: any) => {
            if (row.name) {
              onAdd({
                id: Math.random().toString(36).substr(2, 9),
                name: row.name,
                pageName: row.pageName || row.name,
                pageLink: row.pageLink || '',
                phone: row.phone || '',
                address: row.address || '',
                deliveryCharges: {
                  inside: Number(row.deliveryCharges_inside) || 60,
                  subArea: Number(row.deliveryCharges_subArea) || 100,
                  outside: Number(row.deliveryCharges_outside) || 150,
                },
                codCharges: {
                  inside: Number(row.codCharges_inside) || 0,
                  outside: Number(row.codCharges_outside) || 1,
                },
                weightCharges: {
                  inside: Number(row.weightCharges_inside) || 10,
                  subArea: Number(row.weightCharges_subArea) || 15,
                  outside: Number(row.weightCharges_outside) || 20,
                },
              });
            }
          });
        }
      });
    }
  };

  const handleDownloadSample = () => {
    const sampleData = [
      {
        name: 'Fashion Hub',
        pageName: 'Fashion Hub Official',
        pageLink: 'https://facebook.com/fashionhub',
        phone: '01700000000',
        address: 'Uttara, Dhaka',
        deliveryCharges_inside: 60,
        deliveryCharges_subArea: 100,
        deliveryCharges_outside: 150,
        codCharges_inside: 0,
        codCharges_outside: 1,
        weightCharges_inside: 10,
        weightCharges_subArea: 15,
        weightCharges_outside: 20
      }
    ];
    const csv = Papa.unparse(sampleData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'merchant_sample.csv';
    link.click();
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Merchant Management</h2>
          <p className="text-slate-500">Add and manage your shipping partners.</p>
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
            Export CSV
          </button>
          <label className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
            <Upload className="w-4 h-4" />
            Import CSV
            <input type="file" accept=".csv" onChange={handleImport} className="hidden" />
          </label>
          <button 
            onClick={() => { setIsAdding(true); setEditingId(null); resetForm(); }}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/20"
          >
            <Plus className="w-4 h-4" />
            Add Merchant
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in zoom-in-95 duration-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Merchant Name</label>
                <input 
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="e.g. Fashion Hub"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Page Name (for Invoice)</label>
                <input 
                  required
                  value={formData.pageName}
                  onChange={e => setFormData({...formData, pageName: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="e.g. Fashion Hub Official"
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Page Link (Optional)</label>
                <input 
                  value={formData.pageLink}
                  onChange={e => setFormData({...formData, pageLink: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="https://facebook.com/..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Address</label>
                <input 
                  required
                  value={formData.address}
                  onChange={e => setFormData({...formData, address: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="Full business address"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-slate-100">
              <div className="space-y-4">
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-orange-500 rounded-full" />
                  Delivery Charges
                </h4>
                <div className="grid grid-cols-1 gap-3">
                  <ChargeInput label="Inside" value={formData.deliveryCharges.inside} onChange={v => setFormData({...formData, deliveryCharges: {...formData.deliveryCharges, inside: v}})} />
                  <ChargeInput label="Sub Area" value={formData.deliveryCharges.subArea} onChange={v => setFormData({...formData, deliveryCharges: {...formData.deliveryCharges, subArea: v}})} />
                  <ChargeInput label="Outside" value={formData.deliveryCharges.outside} onChange={v => setFormData({...formData, deliveryCharges: {...formData.deliveryCharges, outside: v}})} />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-blue-500 rounded-full" />
                  COD Charges (%)
                </h4>
                <div className="grid grid-cols-1 gap-3">
                  <ChargeInput label="Inside" value={formData.codCharges.inside} onChange={v => setFormData({...formData, codCharges: {...formData.codCharges, inside: v}})} />
                  <ChargeInput label="Outside" value={formData.codCharges.outside} onChange={v => setFormData({...formData, codCharges: {...formData.codCharges, outside: v}})} />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                  Weight Charges (per KG)
                </h4>
                <div className="grid grid-cols-1 gap-3">
                  <ChargeInput label="Inside" value={formData.weightCharges.inside} onChange={v => setFormData({...formData, weightCharges: {...formData.weightCharges, inside: v}})} />
                  <ChargeInput label="Sub Area" value={formData.weightCharges.subArea} onChange={v => setFormData({...formData, weightCharges: {...formData.weightCharges, subArea: v}})} />
                  <ChargeInput label="Outside" value={formData.weightCharges.outside} onChange={v => setFormData({...formData, weightCharges: {...formData.weightCharges, outside: v}})} />
                </div>
              </div>
            </div>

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
                {editingId ? 'Update Merchant' : 'Save Merchant'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Merchant Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
              placeholder="Search merchants..."
            />
          </div>
          {selectedIds.length > 0 && (
            <button 
              onClick={() => { onBulkDelete(selectedIds); setSelectedIds([]); }}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 text-sm font-semibold rounded-lg hover:bg-red-100 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete Selected ({selectedIds.length})
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 w-10">
                  <input 
                    type="checkbox" 
                    onChange={e => setSelectedIds(e.target.checked ? merchants.map(m => m.id) : [])}
                    checked={selectedIds.length === merchants.length && merchants.length > 0}
                    className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                  />
                </th>
                <th className="px-6 py-4">Merchant Info</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Charges (Inside/Sub/Outside)</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMerchants.map((merchant) => (
                <tr key={merchant.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.includes(merchant.id)}
                      onChange={e => setSelectedIds(prev => e.target.checked ? [...prev, merchant.id] : prev.filter(id => id !== merchant.id))}
                      className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{merchant.name}</div>
                    <div className="text-xs text-slate-500">{merchant.pageName}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-slate-700">{merchant.phone}</div>
                    <div className="text-xs text-slate-500 truncate max-w-[200px]">{merchant.address}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-4">
                      <ChargeBadge label="Del" values={merchant.deliveryCharges} />
                      <ChargeBadge label="COD" values={merchant.codCharges} isPercent />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(merchant)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => onDelete(merchant.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredMerchants.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                    No merchants found.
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

function ChargeInput({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs font-medium text-slate-500 w-16">{label}</span>
      <input 
        type="number"
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none"
      />
    </div>
  );
}

function ChargeBadge({ label, values, isPercent }: { label: string, values: any, isPercent?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{label}</span>
      <div className="flex gap-1">
        <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">{values.inside}{isPercent ? '%' : ''}</span>
        {values.subArea !== undefined && <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">{values.subArea}</span>}
        <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">{values.outside}{isPercent ? '%' : ''}</span>
      </div>
    </div>
  );
}
