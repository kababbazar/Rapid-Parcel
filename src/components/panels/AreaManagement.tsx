import React, { useState } from 'react';
import { Plus, Search, Edit2, Trash2, Download, Upload, MapPin, Database } from 'lucide-react';
import { Area, SiteType } from '../../types';
import { cn } from '../../lib/utils';
import Papa from 'papaparse';
import { PREDEFINED_AREAS } from '../../data/predefinedAreas';
import { toast } from 'sonner';

interface AreaManagementProps {
  areas: Area[];
  onAdd: (area: Area) => void;
  onUpdate: (area: Area) => void;
  onDelete: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkAdd: (areas: Area[]) => void;
}

export default function AreaManagement({ areas, onAdd, onUpdate, onDelete, onBulkDelete, onBulkAdd }: AreaManagementProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [formData, setFormData] = useState<Omit<Area, 'id'>>({
    siteType: 'Inside',
    district: 'Dhaka',
    area: '',
    postCode: '',
    homeDelivery: true,
  });

  const filteredAreas = areas.filter(a => 
    a.area.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.postCode.includes(searchTerm)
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
      siteType: 'Inside',
      district: 'Dhaka',
      area: '',
      postCode: '',
      homeDelivery: true,
    });
  };

  const handleEdit = (area: Area) => {
    setFormData(area);
    setEditingId(area.id);
    setIsAdding(true);
  };

  const handleExport = () => {
    const csv = Papa.unparse(areas);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'areas.csv';
    link.click();
  };

  const handleDownloadSample = () => {
    const sampleData = [
      {
        district: 'Dhaka',
        area: 'Uttara Sector 10',
        postCode: '1230',
        homeDelivery: 'Yes',
        siteType: 'Inside'
      },
      {
        district: 'Dhaka',
        area: 'Savar',
        postCode: '1348',
        homeDelivery: 'No',
        siteType: 'Sub Area'
      },
      {
        district: 'Faridpur',
        area: 'Faridpur Sadar',
        postCode: '7800',
        homeDelivery: 'No',
        siteType: 'Outside'
      }
    ];
    const csv = Papa.unparse(sampleData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'area_sample.csv';
    link.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const newAreas: Area[] = [];
          results.data.forEach((row: any) => {
            // Support both internal field names and user-friendly names
            const areaName = row.area || row.Area;
            const district = row.district || row.District || 'Dhaka';
            const postCode = row.postCode || row['Post Code'] || '';
            const homeDeliveryRaw = row.homeDelivery || row['Home Delivery'];
            const siteType = (row.siteType || row['Site Type'] || 'Inside') as SiteType;

            if (areaName) {
              newAreas.push({
                id: Math.random().toString(36).substr(2, 9),
                siteType: ['Inside', 'Sub Area', 'Outside'].includes(siteType) ? siteType : 'Inside',
                district: district,
                area: areaName,
                postCode: postCode.toString(),
                homeDelivery: homeDeliveryRaw === 'true' || homeDeliveryRaw === true || homeDeliveryRaw === 'Yes' || homeDeliveryRaw === 'yes',
              });
            }
          });

          if (newAreas.length > 0) {
            onBulkAdd(newAreas);
            toast.success(`Imported ${newAreas.length} areas`);
          }
        }
      });
    }
  };

  const handleImportPredefined = () => {
    const newAreas: Area[] = PREDEFINED_AREAS.map(a => ({
      ...a,
      id: Math.random().toString(36).substr(2, 9)
    }));
    
    // Filter out areas that already exist (by name and district)
    const existingKeys = new Set(areas.map(a => `${a.area}-${a.district}`));
    const uniqueNewAreas = newAreas.filter(a => !existingKeys.has(`${a.area}-${a.district}`));
    
    if (uniqueNewAreas.length > 0) {
      onBulkAdd(uniqueNewAreas);
    } else {
      alert('All predefined areas already exist.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Area Management</h2>
          <p className="text-slate-500">Define delivery zones and coverage areas.</p>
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
            onClick={handleImportPredefined}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-colors font-semibold"
          >
            <Database className="w-4 h-4" />
            Import Predefined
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
            Add Area
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in zoom-in-95 duration-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Site Type</label>
                <select 
                  required
                  value={formData.siteType}
                  onChange={e => setFormData({...formData, siteType: e.target.value as SiteType})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                >
                  <option value="Inside">Inside</option>
                  <option value="Sub Area">Sub Area</option>
                  <option value="Outside">Outside</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">District</label>
                <input 
                  required
                  value={formData.district}
                  onChange={e => setFormData({...formData, district: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="e.g. Dhaka"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Area Name</label>
                <input 
                  required
                  value={formData.area}
                  onChange={e => setFormData({...formData, area: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="e.g. Uttara Sector 10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Post Code</label>
                <input 
                  value={formData.postCode}
                  onChange={e => setFormData({...formData, postCode: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                  placeholder="e.g. 1230"
                />
              </div>
              <div className="flex items-center gap-3 pt-8">
                <input 
                  type="checkbox"
                  id="homeDelivery"
                  checked={formData.homeDelivery}
                  onChange={e => setFormData({...formData, homeDelivery: e.target.checked})}
                  className="w-5 h-5 rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <label htmlFor="homeDelivery" className="text-sm font-semibold text-slate-700 cursor-pointer">
                  Home Delivery Available
                </label>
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
                {editingId ? 'Update Area' : 'Save Area'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Area Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
              placeholder="Search areas..."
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
                    onChange={e => setSelectedIds(e.target.checked ? areas.map(a => a.id) : [])}
                    checked={selectedIds.length === areas.length && areas.length > 0}
                    className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                  />
                </th>
                <th className="px-6 py-4">Area Info</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Home Delivery</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAreas.map((area) => (
                <tr key={area.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.includes(area.id)}
                      onChange={e => setSelectedIds(prev => e.target.checked ? [...prev, area.id] : prev.filter(id => id !== area.id))}
                      className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{area.area}</div>
                    <div className="text-xs text-slate-500">{area.district} {area.postCode && `(${area.postCode})`}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      area.siteType === 'Inside' ? "bg-green-100 text-green-700" :
                      area.siteType === 'Sub Area' ? "bg-blue-100 text-blue-700" :
                      "bg-purple-100 text-purple-700"
                    )}>
                      {area.siteType}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-sm font-medium",
                      area.homeDelivery ? "text-green-600" : "text-red-500"
                    )}>
                      {area.homeDelivery ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(area)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => onDelete(area.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredAreas.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                    No areas found.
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
