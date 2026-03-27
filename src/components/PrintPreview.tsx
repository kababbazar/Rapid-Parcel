import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import { Parcel, Merchant, Area } from '../types';
import { formatCurrency } from '../lib/utils';
import Barcode from 'react-barcode';
import { QRCodeSVG } from 'qrcode.react';

interface PrintPreviewProps {
  parcels: Parcel[];
  merchants: Merchant[];
  areas: Area[];
  type: 'POS' | 'Invoice';
  onClose: () => void;
}

type POSSize = '57mm' | '80mm' | '110mm';

export default function PrintPreview({ parcels, merchants, areas, type, onClose }: PrintPreviewProps) {
  const [posSize, setPosSize] = useState<POSSize>('80mm');

  const handlePrint = () => {
    window.print();
  };

  const companyInfo = {
    name: "Rapid Parcel",
    address: "Dhaka Uttara-1230",
    phones: ["+880 1888-011676", "+880 1601-164597"]
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4 print:p-0 print:bg-white print:block">
      <div className="bg-white w-full max-w-4xl h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden print:h-auto print:w-auto print:shadow-none print:rounded-none">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-bold text-slate-900">Print Preview</h3>
            <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold uppercase tracking-wider">
              {type} Mode
            </span>
          </div>
          <div className="flex items-center gap-3">
            {type === 'POS' && (
              <div className="flex bg-slate-100 p-1 rounded-xl mr-4">
                {(['57mm', '80mm', '110mm'] as POSSize[]).map(size => (
                  <button
                    key={size}
                    onClick={() => setPosSize(size)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${posSize === size ? 'bg-white text-orange-500 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            )}
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-2.5 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/20"
            >
              <Printer className="w-4 h-4" />
              Print Now
            </button>
            <button 
              onClick={onClose}
              className="p-2.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-12 bg-slate-50 print:p-0 print:bg-white">
          <div className={`mx-auto flex flex-col gap-8 items-center ${type === 'POS' ? 'w-fit' : 'w-full'}`}>
            {parcels.map((parcel, index) => {
              const merchant = merchants.find(m => m.id === parcel.merchantId);
              const area = areas.find(a => a.id === parcel.areaId);
              
              if (type === 'POS') {
                return (
                  <POSLayout 
                    key={parcel.id} 
                    parcel={parcel} 
                    merchant={merchant} 
                    area={area} 
                    size={posSize} 
                    company={companyInfo} 
                  />
                );
              } else {
                return (
                  <InvoiceLayout 
                    key={parcel.id} 
                    parcel={parcel} 
                    merchant={merchant} 
                    area={area} 
                    company={companyInfo} 
                  />
                );
              }
            })}
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page {
            margin: 0;
          }
          body {
            background: white;
          }
        }
      `}</style>
    </div>
  );
}

function POSLayout({ parcel, merchant, area, size, company }: any) {
  const widthMap = {
    '57mm': '215px',
    '80mm': '300px',
    '110mm': '415px'
  };

  return (
    <div 
      className="bg-white p-4 shadow-sm border border-slate-100 print:border-0 print:shadow-none mb-8 last:mb-0"
      style={{ width: widthMap[size as POSSize], fontFamily: 'monospace' }}
    >
      <div className="text-center border-b border-dashed border-slate-300 pb-2 mb-2">
        <h4 className="font-black text-lg uppercase">{company.name}</h4>
        <p className="text-[10px]">{company.address}</p>
        <p className="text-[10px]">{company.phones.join(' | ')}</p>
      </div>

      <div className="text-center py-2">
        <Barcode value={parcel.invoiceNumber} width={1.5} height={40} fontSize={12} />
      </div>

      <div className="space-y-1 text-xs py-2 border-b border-dashed border-slate-300">
        <div className="flex justify-between">
          <span className="font-bold">Date:</span>
          <span>{parcel.date}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-bold">Merchant:</span>
          <span className="truncate max-w-[150px]">{merchant?.pageName || merchant?.name}</span>
        </div>
      </div>

      <div className="py-3 space-y-1">
        <p className="font-black text-sm uppercase">Customer Info:</p>
        <p className="font-bold">{parcel.customerName}</p>
        <p>{parcel.phone}</p>
        <p className="text-[10px] leading-tight">{parcel.address}</p>
        <p className="font-bold text-[10px]">{area?.area} ({area?.district})</p>
      </div>

      <div className="border-t border-dashed border-slate-300 pt-2 mt-2">
        <div className="flex justify-between items-center">
          <span className="font-black text-lg">TOTAL:</span>
          <span className="font-black text-xl">{formatCurrency(parcel.amount)}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center gap-2">
        <QRCodeSVG value={parcel.invoiceNumber} size={60} />
        <p className="text-[8px] text-slate-400">Thank you for using Rapid Parcel!</p>
      </div>
    </div>
  );
}

function InvoiceLayout({ parcel, merchant, area, company }: any) {
  return (
    <div 
      className="bg-white p-8 shadow-sm border border-slate-100 print:border-0 print:shadow-none relative overflow-hidden flex flex-col"
      style={{ width: '8in', height: '5in', pageBreakAfter: 'always' }}
    >
      {/* Decorative Background Element */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/5 rounded-full -mr-32 -mt-32" />
      
      <div className="flex justify-between items-start relative z-10">
        <div>
          <h1 className="text-3xl font-black text-orange-500 tracking-tighter uppercase">Rapid Parcel</h1>
          <div className="mt-2 text-xs text-slate-500 space-y-0.5">
            <p>{company.address}</p>
            <p>{company.phones.join(' • ')}</p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-slate-800 uppercase">Shipping Invoice</h2>
          <p className="text-sm font-bold text-orange-500 mt-1">{parcel.invoiceNumber}</p>
          <p className="text-xs text-slate-400 mt-1">{parcel.date}</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-12 flex-1">
        <div className="space-y-4">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">From (Merchant)</span>
            <p className="text-lg font-bold text-slate-900 mt-1">{merchant?.pageName || merchant?.name}</p>
            <p className="text-sm text-slate-600">{merchant?.phone}</p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">To (Customer)</span>
            <p className="text-lg font-bold text-slate-900 mt-1">{parcel.customerName}</p>
            <p className="text-sm text-slate-600 font-bold">{parcel.phone}</p>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">{parcel.address}</p>
            <p className="text-xs font-bold text-slate-700 mt-1">{area?.area}, {area?.district}</p>
          </div>
        </div>

        <div className="flex flex-col justify-between items-end">
          <div className="text-right space-y-4">
            <div className="flex flex-col items-end">
              <Barcode value={parcel.invoiceNumber} width={1.5} height={50} fontSize={12} />
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 min-w-[200px]">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Weight</span>
                <span className="font-bold">{parcel.weight} KG</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-sm font-bold text-slate-900">Total Amount</span>
                <span className="text-2xl font-black text-orange-500">{formatCurrency(parcel.amount)}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[8px] font-bold text-slate-400 uppercase">Scan to Track</p>
              <p className="text-[10px] text-slate-500">rapidparcel.com/track</p>
            </div>
            <QRCodeSVG value={`https://rapidparcel.com/track/${parcel.invoiceNumber}`} size={64} />
          </div>
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-medium">
        <p>© 2026 Rapid Parcel Logistics. All rights reserved.</p>
        <p>This is a computer generated invoice.</p>
      </div>
    </div>
  );
}
