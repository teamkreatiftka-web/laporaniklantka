'use client';

import React, { useState, useMemo } from 'react';
import { useAdData, ComputedData, useProducts, Product } from '@/lib/data';
import { formatRupiah, formatNumber, formatDate } from '@/lib/formatters';
import { exportToExcel, exportToPDF } from '@/lib/export';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, AreaChart, Area, BarChart, Bar, Legend, PieChart, Pie, Cell } from 'recharts';
import { Plus, LayoutDashboard, Table as TableIcon, Settings, Download, Edit2, Trash2, Calendar, TrendingUp, DollarSign, Activity, Package, LogOut, Lock } from 'lucide-react';
import { isWithinInterval, parseISO, subDays, startOfMonth, subMonths, endOfMonth, isSameDay } from 'date-fns';

type Tab = 'overview' | 'data' | 'products';
type FilterPreset = 'today' | '7days' | 'thisMonth' | 'lastMonth' | 'all';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem('admin_auth') === 'true') {
        setIsAuthenticated(true);
      }
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginUsername === 'admin' && loginPassword === 'admin123') {
      setIsAuthenticated(true);
      setLoginError('');
      if (typeof window !== 'undefined') localStorage.setItem('admin_auth', 'true');
    } else {
      setLoginError('Username atau password salah');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    if (typeof window !== 'undefined') localStorage.removeItem('admin_auth');
  };

  const { data, computedData, addRecord, updateRecord, deleteRecord, isLoaded: isAdLoaded } = useAdData();
  const { products, addProduct: saveProduct, updateProduct: editProduct, deleteProduct: removeProductDB, isProductsLoaded } = useProducts();
  
  const isLoaded = isAdLoaded && isProductsLoaded;
  
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [filterPreset, setFilterPreset] = useState<FilterPreset>('7days');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [deleteProductConfirmId, setDeleteProductConfirmId] = useState<string | null>(null);

  const [productFormData, setProductFormData] = useState({
    name: '',
    price: 0
  });

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    adSpend: 0,
    leadsMeta: 0,
    leadsScalev: 0,
    products: [] as {name: string, price: number, quantity: number}[],
    notes: ''
  });

  const filteredData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return computedData.filter(item => {
      const itemDate = parseISO(item.date);
      itemDate.setHours(0, 0, 0, 0);

      switch (filterPreset) {
        case 'today':
          return isSameDay(itemDate, today);
        case '7days':
          return itemDate >= subDays(today, 6);
        case 'thisMonth':
          return itemDate >= startOfMonth(today);
        case 'lastMonth':
          return isWithinInterval(itemDate, {
            start: startOfMonth(subMonths(today, 1)),
            end: endOfMonth(subMonths(today, 1))
          });
        case 'all':
          return true;
        default:
          return true;
      }
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [computedData, filterPreset]);

  const overviewStats = useMemo(() => {
    const totalAdSpend = filteredData.reduce((sum, item) => sum + item.adSpend, 0);
    const totalOmset = filteredData.reduce((sum, item) => sum + item.omset, 0);
    const totalClosing = filteredData.reduce((sum, item) => sum + item.totalClosing, 0);
    const totalGrossProfit = totalOmset - totalAdSpend;
    const roas = totalAdSpend > 0 ? totalOmset / totalAdSpend : 0;
    const pctGross = totalOmset > 0 ? (totalGrossProfit / totalOmset) * 100 : Number.NaN;
    
    const totalLeadsMeta = filteredData.reduce((sum, item) => sum + item.leadsMeta, 0);
    const totalLeadsScalev = filteredData.reduce((sum, item) => sum + item.leadsScalev, 0);

    return { totalAdSpend, totalOmset, totalClosing, totalGrossProfit, roas, pctGross, totalLeadsMeta, totalLeadsScalev };
  }, [filteredData]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateRecord(editingId, formData);
    } else {
      addRecord(formData);
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleEdit = (item: ComputedData) => {
    setFormData({
      date: item.date,
      adSpend: item.adSpend,
      leadsMeta: item.leadsMeta,
      leadsScalev: item.leadsScalev,
      products: item.products || [],
      notes: item.notes || ''
    });
    setEditingId(item.id);
    setIsFormOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProductId) {
      editProduct(editingProductId, productFormData);
    } else {
      saveProduct(productFormData);
    }
    setIsProductFormOpen(false);
    setEditingProductId(null);
  };

  const handleEditProduct = (item: Product) => {
    setProductFormData({
      name: item.name,
      price: item.price
    });
    setEditingProductId(item.id);
    setIsProductFormOpen(true);
  };

  const addProduct = () => {
    setFormData({ ...formData, products: [...formData.products, { name: '', price: 0, quantity: 1 }] });
  };

  const updateProduct = (index: number, field: string, value: any) => {
    const newProducts = [...formData.products];
    newProducts[index] = { ...newProducts[index], [field]: value };
    setFormData({ ...formData, products: newProducts });
  };

  const removeProduct = (index: number) => {
    const newProducts = [...formData.products];
    newProducts.splice(index, 1);
    setFormData({ ...formData, products: newProducts });
  };

  if (!isLoaded) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 mb-4">
              <Lock className="h-6 w-6 text-indigo-600" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard Admin</h2>
            <p className="mt-2 text-sm text-gray-600">Login untuk mengakses Laporan Iklan GTM</p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            <div className="space-y-4 rounded-md shadow-sm">
              <div>
                <label className="text-sm font-medium text-gray-700">Username</label>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="relative block w-full rounded-lg border-0 py-2.5 px-3 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 mt-1"
                  placeholder="Masukkan username"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="relative block w-full rounded-lg border-0 py-2.5 px-3 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6 mt-1"
                  placeholder="Masukkan password"
                />
              </div>
            </div>

            {loginError && (
              <div className="text-red-500 text-sm text-center font-medium bg-red-50 p-2 rounded-lg">
                {loginError}
              </div>
            )}

            <div>
              <button
                type="submit"
                className="group relative flex w-full justify-center rounded-lg bg-indigo-600 px-3 py-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors"
              >
                Sign in
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-lg font-bold text-indigo-700 leading-tight">Dashboard Laporan Iklan</h1>
          <p className="text-xs text-gray-500 mt-1">GTM</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'overview' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Overview</span>
          </button>
          <button
            onClick={() => setActiveTab('data')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'data' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <TableIcon className="w-5 h-5" />
            <span>Data Harian</span>
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'products' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <Package className="w-5 h-5" />
            <span>Kelola Produk</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white border-b border-gray-200 p-4 md:px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-4">
            {/* Mobile menu could go here */}
            <h2 className="text-xl font-semibold capitalize">{activeTab === 'overview' ? 'Business Overview' : activeTab === 'data' ? 'Laporan Data Harian' : 'Kelola Produk'}</h2>
          </div>
          
          <div className="flex items-center space-x-3">
             {activeTab !== 'products' && (
               <select 
                value={filterPreset} 
                onChange={(e) => setFilterPreset(e.target.value as FilterPreset)}
                className="bg-gray-50 border border-gray-200 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2"
              >
                <option value="today">Hari Ini</option>
                <option value="7days">7 Hari Terakhir</option>
                <option value="thisMonth">Bulan Ini</option>
                <option value="lastMonth">Bulan Lalu</option>
                <option value="all">Semua Waktu</option>
              </select>
             )}
            <button 
              onClick={() => setIsSetupOpen(true)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors"
            >
              <Settings className="w-4 h-4 mr-2" />
              Setup Database
            </button>
            <button 
              onClick={() => {
                if (activeTab === 'products') {
                  setProductFormData({ name: '', price: 0 });
                  setEditingProductId(null);
                  setIsProductFormOpen(true);
                } else {
                  setFormData({ date: new Date().toISOString().split('T')[0], adSpend: 0, leadsMeta: 0, leadsScalev: 0, products: [], notes: '' });
                  setEditingId(null);
                  setIsFormOpen(true);
                }
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              {activeTab === 'products' ? 'Tambah Produk' : 'Input Data'}
            </button>
            <div className="h-6 w-px bg-gray-300 mx-1 hidden md:block"></div>
            <button 
              onClick={handleLogout}
              className="bg-red-50 hover:bg-red-100 text-red-600 px-3 py-2 rounded-lg text-sm font-medium flex items-center transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4 md:mr-2" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </header>

        <div className="p-4 md:p-8">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <KpiCard title="Total Biaya Iklan" value={formatRupiah(overviewStats.totalAdSpend)} icon={<DollarSign className="w-4 h-4 text-red-500"/>} />
                <KpiCard title="Total Omset" value={formatRupiah(overviewStats.totalOmset)} icon={<DollarSign className="w-4 h-4 text-green-500"/>} />
                <KpiCard title="Total Closing" value={overviewStats.totalClosing.toString()} icon={<Activity className="w-4 h-4 text-blue-500"/>} />
                <KpiCard title="Gross Profit" value={formatRupiah(overviewStats.totalGrossProfit)} icon={<TrendingUp className="w-4 h-4 text-emerald-500"/>} highlight={overviewStats.totalGrossProfit >= 0 ? 'text-emerald-600' : 'text-red-600'} />
                <KpiCard title="ROAS" value={formatNumber(overviewStats.roas)} icon={<Activity className="w-4 h-4 text-purple-500"/>} highlight={overviewStats.roas >= 2 ? 'text-emerald-600' : ''} />
                <KpiCard title="% Gross" value={isNaN(overviewStats.pctGross) ? '-' : formatNumber(overviewStats.pctGross, '%')} icon={<TrendingUp className="w-4 h-4 text-indigo-500"/>} />
              </div>

              {/* Charts grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Main GP Chart */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                  <h3 className="text-base font-semibold mb-6">Pendapatan Bersih (Gross Profit) Harian</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorPos" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorNeg" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="date" tickFormatter={(val) => formatDate(val).slice(0, 5)} tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={(val) => `Rp ${val/1000}k`} tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} />
                        <RechartsTooltip 
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload as ComputedData;
                              return (
                                <div className="bg-white p-3 border border-gray-200 shadow-xl rounded-lg text-sm">
                                  <p className="font-semibold mb-2">{formatDate(data.date)}</p>
                                  <p className="text-gray-600">Omset: <span className="font-medium text-gray-900">{formatRupiah(data.omset)}</span></p>
                                  <p className="text-gray-600">Biaya: <span className="font-medium text-gray-900">{formatRupiah(data.adSpend)}</span></p>
                                  <div className="h-px bg-gray-200 my-2"></div>
                                  <p className="text-gray-600">GP: <span className={`font-medium ${data.grossProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatRupiah(data.grossProfit)}</span></p>
                                  <p className="text-gray-600">ROAS: <span className="font-medium text-gray-900">{formatNumber(data.roas)}</span></p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <ReferenceLine y={0} stroke="#9ca3af" />
                        <Area 
                          type="monotone" 
                          dataKey="grossProfit" 
                          stroke={overviewStats.totalGrossProfit >= 0 ? "#10b981" : "#ef4444"} 
                          fill={overviewStats.totalGrossProfit >= 0 ? "url(#colorPos)" : "url(#colorNeg)"} 
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Leads Pie Chart */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                  <h3 className="text-base font-semibold mb-6">Proporsi Leads (Meta vs Scalev)</h3>
                  <div className="h-[200px] w-full flex items-center justify-center">
                    {overviewStats.totalLeadsMeta === 0 && overviewStats.totalLeadsScalev === 0 ? (
                      <p className="text-gray-400 text-sm">Belum ada data leads</p>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'Meta Ads', value: overviewStats.totalLeadsMeta },
                              { name: 'Scalev', value: overviewStats.totalLeadsScalev }
                            ]}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                            <Cell fill="#3b82f6" />
                            <Cell fill="#f97316" />
                          </Pie>
                          <RechartsTooltip formatter={(value) => [`${value} leads`, '']}/>
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Bar chart Platform Comparison */}
                <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm mt-2">
                  <h3 className="text-base font-semibold mb-6">Perbandingan Performa Platform</h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="h-[250px]">
                       <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={filteredData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                            <XAxis dataKey="date" tickFormatter={(val) => formatDate(val).slice(0, 5)} tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                            <YAxis tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                            <RechartsTooltip cursor={{fill: '#f3f4f6'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}} />
                            <Legend />
                            <Bar dataKey="leadsMeta" name="Leads Meta" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="leadsScalev" name="Leads Scalev" fill="#f97316" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-500">
                          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                            <tr>
                              <th className="px-6 py-3">Platform</th>
                              <th className="px-6 py-3 text-right">Total Leads</th>
                              <th className="px-6 py-3 text-right">Conv. Rate</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="bg-white border-b">
                              <td className="px-6 py-4 font-medium text-gray-900">Meta Ads</td>
                              <td className="px-6 py-4 text-right">{overviewStats.totalLeadsMeta}</td>
                              <td className="px-6 py-4 text-right font-medium">
                                {overviewStats.totalLeadsMeta > 0 
                                  ? formatNumber((overviewStats.totalClosing / (overviewStats.totalLeadsMeta + overviewStats.totalLeadsScalev) * overviewStats.totalLeadsMeta) / overviewStats.totalLeadsMeta * 100, '%') 
                                  : '-'}
                              </td>
                            </tr>
                            <tr className="bg-white">
                              <td className="px-6 py-4 font-medium text-gray-900">Scalev</td>
                              <td className="px-6 py-4 text-right">{overviewStats.totalLeadsScalev}</td>
                              <td className="px-6 py-4 text-right font-medium">
                                {overviewStats.totalLeadsScalev > 0 
                                  ? formatNumber((overviewStats.totalClosing / (overviewStats.totalLeadsMeta + overviewStats.totalLeadsScalev) * overviewStats.totalLeadsScalev) / overviewStats.totalLeadsScalev * 100, '%') 
                                  : '-'}
                              </td>
                            </tr>
                            <tr className="bg-gray-50 font-semibold border-t border-gray-200">
                              <td className="px-6 py-4 text-gray-900">Total Gabungan</td>
                              <td className="px-6 py-4 text-right text-gray-900">{overviewStats.totalLeadsMeta + overviewStats.totalLeadsScalev}</td>
                              <td className="px-6 py-4 text-right text-indigo-600">
                                {(overviewStats.totalLeadsMeta + overviewStats.totalLeadsScalev) > 0 
                                  ? formatNumber(overviewStats.totalClosing / (overviewStats.totalLeadsMeta + overviewStats.totalLeadsScalev) * 100, '%')
                                  : '-'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <p className="text-xs text-gray-400 mt-4 italic">* Conversion Rate platform dihitung dengan mengasumsikan proporsi closing sesuai dengan proporsi leads yang masuk.</p>
                    </div>
                  </div>
                </div>

                {/* Trend Harian Omset vs Biaya Inklan */}
                <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm mt-2">
                  <h3 className="text-base font-semibold mb-6">Tren Omset vs Biaya Iklan Harian</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="date" tickFormatter={(val) => formatDate(val).slice(0, 5)} tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={(val) => `Rp ${val/1000}k`} tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} />
                        <RechartsTooltip 
                          contentStyle={{borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}
                          formatter={(value: number) => formatRupiah(value)}
                          labelFormatter={(label) => formatDate(label as string)}
                        />
                        <Legend verticalAlign="top" height={36}/>
                        <Line type="monotone" dataKey="omset" name="Total Omset" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981', strokeWidth: 0}} activeDot={{r: 6}} />
                        <Line type="monotone" dataKey="adSpend" name="Biaya Iklan" stroke="#f43f5e" strokeWidth={3} dot={{r: 4, fill: '#f43f5e', strokeWidth: 0}} activeDot={{r: 6}} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
                <h3 className="font-semibold text-gray-800">Data Harian</h3>
                <div className="flex space-x-2">
                  <button onClick={() => exportToExcel(filteredData)} className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors flex items-center text-sm font-medium" title="Export Excel">
                    <Download className="w-4 h-4 mr-1"/> Excel
                  </button>
                  <button onClick={() => exportToPDF(filteredData)} className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors flex items-center text-sm font-medium" title="Export PDF">
                    <Download className="w-4 h-4 mr-1"/> PDF
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-600">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 sticky left-0 bg-gray-50">Tanggal</th>
                      <th className="px-4 py-3 text-right">Biaya Iklan</th>
                      <th className="px-4 py-3 text-right">Leads Meta</th>
                      <th className="px-4 py-3 text-right">Leads Scalev</th>
                      <th className="px-4 py-3 text-right">Closing</th>
                      <th className="px-4 py-3 text-right">Omset</th>
                      <th className="px-4 py-3 text-right">Gross Profit</th>
                      <th className="px-4 py-3 text-right">ROAS</th>
                      <th className="px-4 py-3 text-right">% Gross</th>
                      <th className="px-4 py-3">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredData.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-4 py-8 text-center text-gray-500">Belum ada data untuk periode ini</td>
                      </tr>
                    ) : (filteredData.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-900 sticky left-0 bg-white group-hover:bg-gray-50 whitespace-nowrap">{formatDate(item.date)}</td>
                        <td className="px-4 py-3 text-right">{formatRupiah(item.adSpend)}</td>
                        <td className="px-4 py-3 text-right">{item.leadsMeta}</td>
                        <td className="px-4 py-3 text-right">{item.leadsScalev}</td>
                        <td className="px-4 py-3 text-right font-medium">{item.totalClosing}</td>
                        <td className="px-4 py-3 text-right text-gray-900">{formatRupiah(item.omset)}</td>
                        <td className={`px-4 py-3 text-right font-medium ${item.grossProfit < 0 ? 'text-red-600 bg-red-50/50' : 'text-emerald-600'}`}>{formatRupiah(item.grossProfit)}</td>
                        <td className={`px-4 py-3 text-right font-medium ${item.roas !== null && item.roas >= 2 ? 'text-emerald-600 bg-emerald-50/50' : ''}`}>{formatNumber(item.roas)}</td>
                        <td className="px-4 py-3 text-right">{item.pctGross !== null ? formatNumber(item.pctGross, '%') : '-'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-2">
                            <button onClick={() => handleEdit(item)} className="text-gray-400 hover:text-indigo-600 p-1"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => setDeleteConfirmId(item.id)} className="text-gray-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === 'products' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden max-w-4xl mx-auto">
              <div className="p-4 border-b border-gray-200 bg-gray-50/50">
                <h3 className="font-semibold text-gray-800">Master Data Produk</h3>
                <p className="text-sm text-gray-500 mt-1">Daftar produk yang akan muncul sebagai pilihan saat mengisi laporan harian.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-600">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3">Nama Produk</th>
                      <th className="px-6 py-3 text-right">Harga Satuan (Rp)</th>
                      <th className="px-6 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-gray-500">Belum ada data produk. Klik &quot;Tambah Produk&quot;.</td>
                      </tr>
                    ) : (products.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900">{item.name}</td>
                        <td className="px-6 py-4 text-right text-gray-900">{formatRupiah(item.price)}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center space-x-3">
                            <button onClick={() => handleEditProduct(item)} className="text-gray-400 hover:text-indigo-600"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => setDeleteProductConfirmId(item.id)} className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal Form */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden shrink-0 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editingId ? 'Edit Data Harian' : 'Input Data Harian'}</h2>
            </div>
            <div className="overflow-y-auto p-6">
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
                    <input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Biaya Iklan (Rp)</label>
                    <input type="number" min="0" required value={formData.adSpend === 0 ? '' : formData.adSpend} onChange={e => setFormData({...formData, adSpend: Number(e.target.value)})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Leads Meta Ads</label>
                    <input type="number" min="0" required value={formData.leadsMeta === 0 ? '' : formData.leadsMeta} onChange={e => setFormData({...formData, leadsMeta: Number(e.target.value)})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Leads Scalev</label>
                    <input type="number" min="0" required value={formData.leadsScalev === 0 ? '' : formData.leadsScalev} onChange={e => setFormData({...formData, leadsScalev: Number(e.target.value)})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" />
                  </div>
                  <div className="col-span-2 border border-gray-200 p-4 rounded-lg bg-gray-50/50 my-2">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-sm font-semibold text-gray-700">Rincian Penjualan</p>
                      <button type="button" onClick={addProduct} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200 font-medium">+ Tambah Produk</button>
                    </div>
                    {formData.products.length === 0 ? (
                      <p className="text-xs text-gray-500 italic mb-2">Belum ada produk untuk tanggal ini.</p>
                    ) : (
                      <div className="space-y-3 mb-3">
                        {formData.products.map((prod, index) => (
                           <div key={index} className="flex space-x-2 items-start">
                             <div className="flex-1">
                                <select required value={prod.name} onChange={e => {
                                  const pname = e.target.value;
                                  const matchedProduct = products.find(p => p.name === pname);
                                  const pprice = matchedProduct ? matchedProduct.price : 0;
                                  updateProduct(index, 'name', pname);
                                  updateProduct(index, 'price', pprice);
                                }} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs p-2 border bg-white">
                                  <option value="">Pilih Produk</option>
                                  {products.map(p => (
                                    <option key={p.id} value={p.name}>{p.name}</option>
                                  ))}
                                  {prod.name && !products.find(p => p.name === prod.name) && <option value={prod.name}>{prod.name} (Lama)</option>}
                                </select>
                             </div>
                             <div className="w-24 text-xs content-center pt-2 text-gray-500 font-medium whitespace-nowrap text-right pr-2">
                               {formatRupiah(prod.price)}
                             </div>
                             <div className="w-16">
                               <input type="number" placeholder="Qty" min="1" required value={prod.quantity === 0 ? '' : prod.quantity} onChange={e => updateProduct(index, 'quantity', Number(e.target.value))} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs p-2 border" />
                             </div>
                             <button type="button" onClick={() => removeProduct(index)} className="p-2 text-gray-400 hover:text-red-500 mt-1"><Trash2 className="w-4 h-4" /></button>
                           </div>
                        ))}
                      </div>
                    )}
                    <div className="col-span-3 border-t border-gray-200 pt-3">
                      <p className="text-xs text-gray-500">Estimasi Total Omset: <span className="font-semibold text-indigo-600">{formatRupiah(formData.products.reduce((acc, p) => acc + (p.price * p.quantity), 0))}</span></p>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan (Opsional)</label>
                    <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" rows={2} />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100 mt-6">
                  <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
                  <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">Simpan Data</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Setup Database */}
      {isSetupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden shrink-0 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Setup Database Supabase</h2>
            </div>
            <div className="p-6 overflow-y-auto">
              <p className="text-sm text-gray-600 mb-4">
                Copy kode SQL di bawah ini dan jalankan di <strong>SQL Editor</strong> pada project Supabase Anda untuk membuat tabel <code>ad_reports</code>. Jika sudah selesai, Anda bisa mulai mengisi data.
              </p>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 font-mono text-xs overflow-x-auto text-gray-800 mb-6">
                <pre>{`-- Jika Anda mengalami error "Could not find the 'adSpend' column":
-- (Itu karena Postgres mengubah nama kolom menjadi huruf kecil, jalankan 3 baris di bawah ini:)
ALTER TABLE public.ad_reports RENAME COLUMN adspend TO "adSpend";
ALTER TABLE public.ad_reports RENAME COLUMN leadsmeta TO "leadsMeta";
ALTER TABLE public.ad_reports RENAME COLUMN leadsscalev TO "leadsScalev";

-- ------------------------------------------------------------------
-- Atau jika tabel belum ada / ingin reset data dari nol (Hati-hati: data akan hilang!)
-- DROP TABLE IF EXISTS public.ad_reports;
-- DROP TABLE IF EXISTS public.products;

CREATE TABLE IF NOT EXISTS public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ad_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    "adSpend" NUMERIC NOT NULL DEFAULT 0,
    "leadsMeta" INTEGER NOT NULL DEFAULT 0,
    "leadsScalev" INTEGER NOT NULL DEFAULT 0,
    products JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Atur Row Level Security (RLS)
ALTER TABLE public.ad_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous read" ON public.ad_reports;
CREATE POLICY "Allow anonymous read" ON public.ad_reports FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anonymous insert" ON public.ad_reports;
CREATE POLICY "Allow anonymous insert" ON public.ad_reports FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow anonymous update" ON public.ad_reports;
CREATE POLICY "Allow anonymous update" ON public.ad_reports FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow anonymous delete" ON public.ad_reports;
CREATE POLICY "Allow anonymous delete" ON public.ad_reports FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow anonymous read" ON public.products;
CREATE POLICY "Allow anonymous read" ON public.products FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anonymous insert" ON public.products;
CREATE POLICY "Allow anonymous insert" ON public.products FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow anonymous update" ON public.products;
CREATE POLICY "Allow anonymous update" ON public.products FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow anonymous delete" ON public.products;
CREATE POLICY "Allow anonymous delete" ON public.products FOR DELETE USING (true);`}</pre>
              </div>

              <h3 className="text-md font-semibold mb-2">Opsional: Script Import Data (1-15 Mei 2026)</h3>
              <p className="text-sm text-gray-600 mb-4">Jalankan script ini di SQL Editor untuk memasukkan data asli Anda dari tanggal 1 hingga 15 Mei 2026, beserta daftar produk ke master data.</p>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 font-mono text-xs overflow-x-auto text-gray-800">
                <pre>{`-- 0. Buat tabel jika belum ada
CREATE TABLE IF NOT EXISTS public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ad_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    "adSpend" NUMERIC NOT NULL DEFAULT 0,
    "leadsMeta" INTEGER NOT NULL DEFAULT 0,
    "leadsScalev" INTEGER NOT NULL DEFAULT 0,
    products JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 1. Masukkan data ke tabel products
INSERT INTO public.products (name, price) VALUES
('Harga 99RB', 99000),
('Harga 129RB', 129000),
('Harga 149RB', 149000);

-- 2. Masukkan data ke tabel ad_reports
INSERT INTO public.ad_reports (date, "adSpend", "leadsMeta", "leadsScalev", products, notes) VALUES
('2026-05-04', 240299, 0, 5, '[{"name": "Harga 99RB", "price": 99000, "quantity": 4}]', 'Data GTM'),
('2026-05-05', 1079886, 0, 19, '[{"name": "Harga 99RB", "price": 99000, "quantity": 13}]', 'Data GTM'),
('2026-05-06', 1647895, 0, 17, '[{"name": "Harga 149RB", "price": 149000, "quantity": 3}, {"name": "Harga 99RB", "price": 99000, "quantity": 10}]', 'Data GTM'),
('2026-05-07', 2858602, 0, 23, '[{"name": "Harga 149RB", "price": 149000, "quantity": 3}, {"name": "Harga 99RB", "price": 99000, "quantity": 15}]', 'Data GTM'),
('2026-05-08', 567950, 0, 5, '[{"name": "Harga 99RB", "price": 99000, "quantity": 4}]', 'Data GTM'),
('2026-05-13', 0, 0, 1, '[{"name": "Harga 99RB", "price": 99000, "quantity": 1}]', 'Data GTM'),
('2026-05-14', 333180, 0, 7, '[{"name": "Harga 99RB", "price": 99000, "quantity": 4}]', 'Data GTM'),
('2026-05-15', 156716, 0, 4, '[{"name": "Harga 149RB", "price": 149000, "quantity": 1}, {"name": "Harga 99RB", "price": 99000, "quantity": 1}]', 'Data GTM');`}</pre>
              </div>

              <div className="mt-6 flex justify-end">
                <button type="button" onClick={() => setIsSetupOpen(false)} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Tutup & Lanjutkan</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Hapus Data */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden shrink-0 flex flex-col p-6 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Hapus Data Ini?</h3>
            <p className="text-sm text-gray-500 mb-6">Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.</p>
            <div className="flex justify-center space-x-3">
              <button onClick={() => setDeleteConfirmId(null)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
              <button 
                onClick={() => {
                  deleteRecord(deleteConfirmId);
                  setDeleteConfirmId(null);
                }} 
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Form Produk */}
      {isProductFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden shrink-0 flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200">
               <h2 className="text-lg font-semibold">{editingProductId ? 'Edit Produk' : 'Tambah Produk'}</h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
                  <input type="text" required value={productFormData.name} onChange={e => setProductFormData({...productFormData, name: e.target.value})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Harga Satuan (Rp)</label>
                  <input type="number" min="0" required value={productFormData.price === 0 ? '' : productFormData.price} onChange={e => setProductFormData({...productFormData, price: Number(e.target.value)})} className="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2.5 border" />
                </div>
                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100 mt-6">
                  <button type="button" onClick={() => setIsProductFormOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
                  <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Simpan</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Hapus Produk */}
      {deleteProductConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden shrink-0 flex flex-col p-6 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <Trash2 className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Hapus Produk Ini?</h3>
            <p className="text-sm text-gray-500 mb-6">Produk tidak akan muncul lagi di pilihan dropdown form input data.</p>
            <div className="flex justify-center space-x-3">
              <button onClick={() => setDeleteProductConfirmId(null)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
              <button 
                onClick={() => {
                  removeProductDB(deleteProductConfirmId);
                  setDeleteProductConfirmId(null);
                }} 
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function KpiCard({ title, value, highlight, icon }: { title: string, value: string, highlight?: string, icon?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
      <div className="flex items-center space-x-2 mb-3">
        <div className="p-2 bg-gray-50 rounded-lg">{icon}</div>
        <h4 className="text-sm font-medium text-gray-500 line-clamp-1">{title}</h4>
      </div>
      <p className={`text-2xl font-bold tracking-tight ${highlight || 'text-gray-900'}`}>{value}</p>
    </div>
  );
}
