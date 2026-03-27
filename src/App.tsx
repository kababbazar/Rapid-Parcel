/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import IntroScreen from './components/IntroScreen';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import DataEntry from './components/panels/DataEntry';
import MerchantEntry from './components/panels/MerchantEntry';
import AreaManagement from './components/panels/AreaManagement';
import Accounts from './components/panels/Accounts';
import UsersPanel from './components/panels/Users';
import Login from './components/Login';
import PrintPreview from './components/PrintPreview';
import { Merchant, Area, Parcel, User as AppUser } from './types';
import { Moon, Sun, Bell, User as UserIcon, LogOut, Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { cn } from './lib/utils';
import { supabaseService } from './services/supabaseService';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  
  // Auth State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  
  // Data State
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  
  // Print State
  const [printData, setPrintData] = useState<{ parcels: Parcel[], type: 'POS' | 'Invoice' } | null>(null);

  // Load data from Supabase (with localStorage fallback)
  const fetchData = async () => {
    setIsSyncing(true);
    try {
      const [m, a, p, u] = await Promise.all([
        supabaseService.getMerchants(),
        supabaseService.getAreas(),
        supabaseService.getParcels(),
        supabaseService.getUsers()
      ]);
      
      setMerchants(m.length > 0 ? m : merchants);
      setAreas(a.length > 0 ? a : areas);
      setParcels(p.length > 0 ? p : parcels);
      setUsers(u.length > 0 ? u : users);

      // Sample Data if everything is empty
      if (m.length === 0 && a.length === 0 && p.length === 0 && merchants.length === 0) {
        const sampleMerchant: Merchant = {
          id: 'm1',
          name: 'Fashion Hub',
          pageName: 'Fashion Hub Official',
          phone: '01711223344',
          address: 'Banani, Dhaka',
          deliveryCharges: { inside: 60, subArea: 100, outside: 150 },
          codCharges: { inside: 0, outside: 1 },
          weightCharges: { inside: 10, subArea: 15, outside: 20 },
        };
        const sampleArea: Area = {
          id: 'a1',
          siteType: 'Inside',
          district: 'Dhaka',
          area: 'Uttara Sector 10',
          postCode: '1230',
          homeDelivery: true,
        };
        setMerchants([sampleMerchant]);
        setAreas([sampleArea]);
      }

      setIsOnline(true);
      toast.success('Data synced with Supabase');
    } catch (error) {
      console.error('Failed to fetch from Supabase:', error);
      setIsOnline(false);
      
      // Fallback to localStorage
      const savedMerchants = localStorage.getItem('rp_merchants');
      const savedAreas = localStorage.getItem('rp_areas');
      const savedParcels = localStorage.getItem('rp_parcels');
      const savedUsers = localStorage.getItem('rp_users');

      if (savedMerchants) setMerchants(JSON.parse(savedMerchants));
      if (savedAreas) setAreas(JSON.parse(savedAreas));
      if (savedParcels) setParcels(JSON.parse(savedParcels));
      if (savedUsers) setUsers(JSON.parse(savedUsers));
      
      toast.error('Using offline data. Please check Supabase connection.');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    const savedDarkMode = localStorage.getItem('rp_dark_mode');
    const savedCurrentUser = localStorage.getItem('rp_current_user');
    if (savedDarkMode) setDarkMode(JSON.parse(savedDarkMode));
    if (savedCurrentUser) setCurrentUser(JSON.parse(savedCurrentUser));
  }, []);

  // Save data to localStorage (as backup)
  useEffect(() => {
    localStorage.setItem('rp_merchants', JSON.stringify(merchants));
    localStorage.setItem('rp_areas', JSON.stringify(areas));
    localStorage.setItem('rp_parcels', JSON.stringify(parcels));
    localStorage.setItem('rp_dark_mode', JSON.stringify(darkMode));
    localStorage.setItem('rp_users', JSON.stringify(users));
    if (currentUser) {
      localStorage.setItem('rp_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('rp_current_user');
    }
    
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [merchants, areas, parcels, darkMode, users, currentUser]);

  // CRUD Handlers with Supabase Sync
  const addMerchant = async (m: Merchant) => {
    setMerchants([...merchants, m]);
    try {
      await supabaseService.saveMerchant(m);
    } catch (e) {
      toast.error('Failed to sync merchant to cloud');
    }
  };

  const updateMerchant = async (m: Merchant) => {
    setMerchants(merchants.map(item => item.id === m.id ? m : item));
    try {
      await supabaseService.saveMerchant(m);
    } catch (e) {
      toast.error('Failed to sync merchant update');
    }
  };

  const deleteMerchant = async (id: string) => {
    setMerchants(merchants.filter(m => m.id !== id));
    try {
      await supabaseService.deleteMerchant(id);
    } catch (e) {
      toast.error('Failed to delete merchant from cloud');
    }
  };

  const bulkDeleteMerchants = async (ids: string[]) => {
    setMerchants(merchants.filter(m => !ids.includes(m.id)));
    try {
      await Promise.all(ids.map(id => supabaseService.deleteMerchant(id)));
    } catch (e) {
      toast.error('Failed to sync bulk delete');
    }
  };

  const addArea = async (a: Area) => {
    setAreas([...areas, a]);
    try {
      await supabaseService.saveArea(a);
    } catch (e) {
      toast.error('Failed to sync area to cloud');
    }
  };

  const updateArea = async (a: Area) => {
    setAreas(areas.map(item => item.id === a.id ? a : item));
    try {
      await supabaseService.saveArea(a);
    } catch (e) {
      toast.error('Failed to sync area update');
    }
  };

  const deleteArea = async (id: string) => {
    setAreas(areas.filter(a => a.id !== id));
    try {
      await supabaseService.deleteArea(id);
    } catch (e) {
      toast.error('Failed to delete area from cloud');
    }
  };

  const bulkDeleteAreas = async (ids: string[]) => {
    setAreas(areas.filter(a => !ids.includes(a.id)));
    try {
      await Promise.all(ids.map(id => supabaseService.deleteArea(id)));
    } catch (e) {
      toast.error('Failed to sync bulk delete');
    }
  };

  const bulkAddAreas = async (newAreas: Area[]) => {
    setAreas([...areas, ...newAreas]);
    try {
      await supabaseService.saveAreas(newAreas);
      toast.success(`${newAreas.length} areas added successfully`);
    } catch (e) {
      toast.error('Failed to sync areas to cloud');
    }
  };

  const addParcel = async (p: Parcel) => {
    setParcels([p, ...parcels]);
    try {
      await supabaseService.saveParcel(p);
    } catch (e) {
      toast.error('Failed to sync parcel to cloud');
    }
  };

  const updateParcel = async (p: Parcel) => {
    setParcels(parcels.map(item => item.id === p.id ? p : item));
    try {
      await supabaseService.saveParcel(p);
    } catch (e) {
      toast.error('Failed to sync parcel update');
    }
  };

  const deleteParcel = async (id: string) => {
    setParcels(parcels.filter(p => p.id !== id));
    try {
      await supabaseService.deleteParcel(id);
    } catch (e) {
      toast.error('Failed to delete parcel from cloud');
    }
  };

  const bulkDeleteParcels = async (ids: string[]) => {
    setParcels(parcels.filter(p => !ids.includes(p.id)));
    try {
      await Promise.all(ids.map(id => supabaseService.deleteParcel(id)));
    } catch (e) {
      toast.error('Failed to sync bulk delete');
    }
  };

  // User Handlers
  const addUser = async (u: AppUser) => {
    setUsers([...users, u]);
    try {
      await supabaseService.saveUser(u);
    } catch (e) {
      toast.error('Failed to sync user to cloud');
    }
  };

  const updateUser = async (u: AppUser) => {
    setUsers(users.map(item => item.id === u.id ? u : item));
    try {
      await supabaseService.saveUser(u);
    } catch (e) {
      toast.error('Failed to sync user update');
    }
  };
  const deleteUser = (id: string) => setUsers(users.filter(u => u.id !== id));
  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('dashboard');
    toast.info('Logged out successfully');
  };

  if (showIntro) {
    return <IntroScreen onComplete={() => setShowIntro(false)} />;
  }

  if (!currentUser) {
    return (
      <>
        <Toaster position="top-right" richColors />
        <Login 
          users={users} 
          onLogin={setCurrentUser} 
          onRegister={addUser} 
        />
      </>
    );
  }

  return (
    <div className={cn(
      "flex h-screen overflow-hidden transition-colors duration-300",
      darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
    )}>
      <Toaster position="top-right" richColors />
      
      <Sidebar 
        collapsed={sidebarCollapsed} 
        setCollapsed={setSidebarCollapsed} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={currentUser.role}
        onLogout={handleLogout}
      />

      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Top Navbar */}
        <header className={cn(
          "h-20 flex items-center justify-between px-8 border-b transition-colors",
          darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
        )}>
          <div className="flex items-center gap-4">
            <div className="lg:hidden">
              {/* Mobile menu toggle could go here */}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Rapid Parcel</span>
              <span className="text-slate-300">/</span>
              <span className="text-sm font-bold capitalize">{activeTab.replace('-', ' ')}</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              {isOnline ? (
                <Cloud className="w-4 h-4 text-green-500" />
              ) : (
                <CloudOff className="w-4 h-4 text-red-500" />
              )}
              <span className={isOnline ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                {isOnline ? 'Cloud Synced' : 'Offline Mode'}
              </span>
              <button 
                onClick={fetchData}
                disabled={isSyncing}
                className="ml-2 p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors disabled:opacity-50"
              >
                <RefreshCw className={cn("w-3 h-3", isSyncing && "animate-spin")} />
              </button>
            </div>

            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={cn(
                "p-2.5 rounded-xl transition-all",
                darkMode ? "bg-slate-800 text-yellow-400 hover:bg-slate-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            
            <div className="flex items-center gap-4 pl-6 border-l border-slate-200 dark:border-slate-800">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold">{currentUser.name}</p>
                <p className="text-[10px] font-bold text-orange-500 uppercase tracking-tighter">
                  {currentUser.role === 'admin' ? 'System Administrator' : 'Staff User'}
                </p>
              </div>
              <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-orange-500/20">
                <UserIcon className="w-6 h-6" />
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard parcels={parcels} />}
            {activeTab === 'data-entry' && (
              <DataEntry 
                parcels={parcels} 
                merchants={merchants} 
                areas={areas} 
                onAdd={addParcel}
                onUpdate={updateParcel}
                onDelete={deleteParcel}
                onBulkDelete={bulkDeleteParcels}
                onPrint={(p, t) => setPrintData({ parcels: p, type: t })}
              />
            )}
            {activeTab === 'merchants' && (
              <MerchantEntry 
                merchants={merchants} 
                onAdd={addMerchant}
                onUpdate={updateMerchant}
                onDelete={deleteMerchant}
                onBulkDelete={bulkDeleteMerchants}
              />
            )}
            {activeTab === 'areas' && (
              <AreaManagement 
                areas={areas} 
                onAdd={addArea}
                onUpdate={updateArea}
                onDelete={deleteArea}
                onBulkDelete={bulkDeleteAreas}
                onBulkAdd={bulkAddAreas}
              />
            )}
            {activeTab === 'accounts' && (
              <Accounts 
                parcels={parcels} 
                merchants={merchants} 
                areas={areas} 
              />
            )}
            {activeTab === 'users' && currentUser.role === 'admin' && (
              <UsersPanel 
                users={users}
                onUpdate={updateUser}
                onDelete={deleteUser}
              />
            )}
          </div>
        </div>

        {/* Print Preview Modal */}
        {printData && (
          <PrintPreview 
            parcels={printData.parcels}
            merchants={merchants}
            areas={areas}
            type={printData.type}
            onClose={() => setPrintData(null)}
          />
        )}
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: ${darkMode ? '#1e293b' : '#e2e8f0'};
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: ${darkMode ? '#334155' : '#cbd5e1'};
        }
      `}</style>
    </div>
  );
}
