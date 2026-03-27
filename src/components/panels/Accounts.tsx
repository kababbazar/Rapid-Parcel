import React, { useState } from 'react';
import { Search, Download, Wallet, ArrowRight } from 'lucide-react';
import { Parcel, Merchant, Area } from '../../types';
import { cn, formatCurrency } from '../../lib/utils';
import Papa from 'papaparse';

interface AccountsProps {
  parcels: Parcel[];
  merchants: Merchant[];
  areas: Area[];
}

export default function Accounts({ parcels, merchants, areas }: AccountsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('');
  const [siteFilter, setSiteFilter] = useState('');

  const calculateCharges = (parcel: Parcel) => {
    const merchant = merchants.find(m => m.id === parcel.merchantId);
    const area = areas.find(a => a.id === parcel.areaId);
    
    if (!merchant || !area) return { delivery: 0, cod: 0, weight: 0, total: 0, payable: 0 };

    let deliveryCharge = 0;
    let codCharge = 0;
    let weightCharge = 0;

    const siteType = area.siteType;

    // Delivery Charge
    if (siteType === 'Inside') deliveryCharge = merchant.deliveryCharges.inside;
    else if (siteType === 'Sub Area') deliveryCharge = merchant.deliveryCharges.subArea;
    else deliveryCharge = merchant.deliveryCharges.outside;

    // COD Charge
    const codRate = siteType === 'Inside' ? merchant.codCharges.inside : merchant.codCharges.outside;
    codCharge = (parcel.amount * codRate) / 100;

    // Weight Charge
    const weightRate = siteType === 'Inside' ? merchant.weightCharges.inside : 
                      siteType === 'Sub Area' ? merchant.weightCharges.subArea : 
                      merchant.weightCharges.outside;
    
    // Assuming base weight is 1KG, extra weight is charged
    const extraWeight = Math.max(0, parcel.weight - 1);
    weightCharge = extraWeight * weightRate;

    const totalCharges = deliveryCharge + codCharge + weightCharge;
    const payable = parcel.amount - totalCharges;

    return {
      delivery: deliveryCharge,
      cod: codCharge,
      weight: weightCharge,
      total: totalCharges,
      payable: payable
    };
  };

  const filteredParcels = parcels.filter(p => {
    const area = areas.find(a => a.id === p.areaId);
    const matchesSearch = p.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || p.phone.includes(searchTerm);
    const matchesMerchant = !merchantFilter || p.merchantId === merchantFilter;
    const matchesSite = !siteFilter || area?.siteType === siteFilter;
    return matchesSearch && matchesMerchant && matchesSite;
  });

  const totals = filteredParcels.reduce((acc, p) => {
    const charges = calculateCharges(p);
    return {
      amount: acc.amount + p.amount,
      delivery: acc.delivery + charges.delivery,
      cod: acc.cod + charges.cod,
      weight: acc.weight + charges.weight,
      payable: acc.payable + charges.payable
    };
  }, { amount: 0, delivery: 0, cod: 0, weight: 0, payable: 0 });

  const handleExport = (type: 'full' | 'merchant') => {
    const data = filteredParcels.map(p => {
      const charges = calculateCharges(p);
      const merchant = merchants.find(m => m.id === p.merchantId);
      const area = areas.find(a => a.id === p.areaId);
      return {
        'Date': p.date,
        'Invoice': p.invoiceNumber,
        'Merchant': merchant?.name,
        'Customer': p.customerName,
        'Phone': p.phone,
        'Area': area?.area,
        'Site Type': area?.siteType,
        'Amount': p.amount,
        'Delivery Charge': charges.delivery,
        'COD Charge': charges.cod,
        'Weight Charge': charges.weight,
        'Total Charge': charges.total,
        'Payable': charges.payable
      };
    });

    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = type === 'full' ? 'accounts_full.csv' : 'accounts_merchant.csv';
    link.click();
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Accounts Panel</h2>
          <p className="text-slate-500">Financial summary and merchant payouts.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => handleExport('merchant')}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Merchant CSV
          </button>
          <button 
            onClick={() => handleExport('full')}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
          >
            <Download className="w-4 h-4" />
            Full Export
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <AccountStat label="Total Amount" value={totals.amount} color="blue" />
        <AccountStat label="Delivery Charges" value={totals.delivery} color="orange" isMinus />
        <AccountStat label="COD Charges" value={totals.cod} color="purple" isMinus />
        <AccountStat label="Weight Charges" value={totals.weight} color="indigo" isMinus />
        <AccountStat label="Final Payable" value={totals.payable} color="green" isBold />
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-4 bg-slate-50/50">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
              placeholder="Search customer or phone..."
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
            value={siteFilter}
            onChange={e => setSiteFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none"
          >
            <option value="">All Sites</option>
            <option value="Inside">Inside</option>
            <option value="Sub Area">Sub Area</option>
            <option value="Outside">Outside</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4">Parcel Details</th>
                <th className="px-6 py-4">Total Amount</th>
                <th className="px-6 py-4">Charges (Del/COD/W)</th>
                <th className="px-6 py-4">Final Payable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParcels.map((parcel) => {
                const charges = calculateCharges(parcel);
                const merchant = merchants.find(m => m.id === parcel.merchantId);
                return (
                  <tr key={parcel.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{parcel.customerName}</div>
                      <div className="text-xs text-slate-500">{parcel.invoiceNumber} • {merchant?.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{formatCurrency(parcel.amount)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span title="Delivery">{formatCurrency(charges.delivery)}</span>
                        <span>+</span>
                        <span title="COD">{formatCurrency(charges.cod)}</span>
                        <span>+</span>
                        <span title="Weight">{formatCurrency(charges.weight)}</span>
                      </div>
                      <div className="text-[10px] font-bold text-red-500 mt-1">Total: -{formatCurrency(charges.total)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="font-bold text-green-600 text-lg">{formatCurrency(charges.payable)}</div>
                        <ArrowRight className="w-4 h-4 text-slate-300" />
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredParcels.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">
                    No records found.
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

function AccountStat({ label, value, color, isMinus, isBold }: any) {
  const colors: any = {
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-100",
    green: "bg-green-50 text-green-700 border-green-100",
  };

  return (
    <div className={cn("p-4 rounded-2xl border shadow-sm", colors[color])}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</p>
      <h4 className={cn("text-xl mt-1", isBold ? "font-black" : "font-bold")}>
        {isMinus && "-"}{formatCurrency(value)}
      </h4>
    </div>
  );
}
