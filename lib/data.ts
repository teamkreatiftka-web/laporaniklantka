import { useState, useEffect } from 'react';
import { supabase } from './supabase';

export interface ProductSale {
  name: string;
  price: number;
  quantity: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface AdData {
  id: string;
  date: string; // YYYY-MM-DD
  adSpend: number;
  leadsMeta: number;
  leadsScalev: number;
  products?: ProductSale[];
  closing149k?: number;
  closing99k?: number;
  closing49k?: number;
  notes: string;
}

export interface ComputedData extends AdData {
  totalClosing: number;
  omset: number;
  grossProfit: number;
  roas: number | null;
  pctGross: number | null;
  crMeta: number | null;
  crScalev: number | null;
}

export const computeData = (data: AdData): ComputedData => {
  const products = data.products || [];
  const closing149k = data.closing149k || 0;
  const closing99k = data.closing99k || 0;
  const closing49k = data.closing49k || 0;

  const totalClosing = products.reduce((sum, p) => sum + p.quantity, 0) + closing149k + closing99k + closing49k;
  const omset = products.reduce((sum, p) => sum + (p.price * p.quantity), 0) + (closing149k * 149000) + (closing99k * 99000) + (closing49k * 49000);
  
  const grossProfit = omset - data.adSpend;
  const roas = data.adSpend > 0 ? omset / data.adSpend : null;
  const finalPctGross = omset > 0 ? (grossProfit / omset) * 100 : null;
  const crMeta = data.leadsMeta > 0 ? (totalClosing / data.leadsMeta) * 100 : null;
  const crScalev = data.leadsScalev > 0 ? (totalClosing / data.leadsScalev) * 100 : null;

  return {
    ...data,
    totalClosing,
    omset,
    grossProfit,
    roas,
    pctGross: finalPctGross,
    crMeta,
    crScalev,
  };
};

export function useAdData() {
  const [data, setData] = useState<AdData[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const fetchData = async () => {
    setIsLoaded(false);
    try {
      const { data: records, error } = await supabase
        .from('ad_reports')
        .select('*')
        .order('date', { ascending: false });
        
      if (error) {
        console.error('Error fetching from Supabase', error);
      } else if (records) {
        setData(records as AdData[]);
      }
    } catch (e) {
      console.error('Error in Supabase fetch', e);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addRecord = async (record: Omit<AdData, 'id'>) => {
    try {
      const { data: newRecord, error } = await supabase
        .from('ad_reports')
        .insert([record])
        .select()
        .single();
        
      if (error) {
        console.error("Supabase Insert Error:", error);
        throw error;
      }
      if (newRecord) {
        setData(prev => [newRecord as AdData, ...prev]);
      }
    } catch (e: any) {
      console.error('Failed to add record', e);
      alert(`Gagal menambah data. Pastikan Anda sudah menjalankan Setup SQL di Supabase.\n\nDetail error: ${e.message || JSON.stringify(e)}`);
    }
  };

  const updateRecord = async (id: string, record: Omit<AdData, 'id'>) => {
    try {
      const { data: updatedRecord, error } = await supabase
        .from('ad_reports')
        .update(record)
        .eq('id', id)
        .select()
        .single();
        
      if (error) {
        console.error("Supabase Update Error:", error);
        throw error;
      }
      if (updatedRecord) {
        setData(prev => prev.map(item => item.id === id ? (updatedRecord as AdData) : item));
      }
    } catch (e: any) {
      console.error('Failed to update record', e);
      alert(`Gagal mengubah data. Detail: ${e.message || JSON.stringify(e)}`);
    }
  };

  const deleteRecord = async (id: string) => {
    try {
      const { error } = await supabase
        .from('ad_reports')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
      setData(prev => prev.filter(item => item.id !== id));
    } catch (e) {
      console.error('Failed to delete record', e);
      alert('Gagal menghapus data.');
    }
  };

  return {
    data,
    computedData: data.map(computeData).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    addRecord,
    updateRecord,
    deleteRecord,
    isLoaded
  };
}

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isProductsLoaded, setIsProductsLoaded] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setIsProductsLoaded(false);
    try {
      const { data: records, error } = await supabase
        .from('products')
        .select('*')
        .order('name', { ascending: true });
        
      if (error) {
        console.error('Error fetching products', error);
      } else if (records) {
        setProducts(records as Product[]);
      }
    } catch (e) {
      console.error('Error in Supabase fetch products', e);
    } finally {
      setIsProductsLoaded(true);
    }
  };

  const addProduct = async (record: Omit<Product, 'id'>) => {
    try {
      const { data: newRecord, error } = await supabase
        .from('products')
        .insert([record])
        .select()
        .single();
        
      if (error) throw error;
      if (newRecord) {
        setProducts(prev => [...prev, newRecord as Product].sort((a, b) => a.name.localeCompare(b.name)));
      }
    } catch (e: any) {
      console.error('Failed to add product', e);
      alert(`Gagal menambah produk. Pastikan tabel products sudah dibuat.`);
    }
  };

  const updateProduct = async (id: string, record: Partial<Product>) => {
    try {
      const { data: updatedRecord, error } = await supabase
        .from('products')
        .update(record)
        .eq('id', id)
        .select()
        .single();
        
      if (error) throw error;
      if (updatedRecord) {
        setProducts(prev => prev.map(item => item.id === id ? (updatedRecord as Product) : item));
      }
    } catch (e: any) {
      console.error('Failed to update product', e);
      alert(`Gagal mengubah produk.`);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
      setProducts(prev => prev.filter(item => item.id !== id));
    } catch (e) {
      console.error('Failed to delete product', e);
      alert('Gagal menghapus produk.');
    }
  };

  return {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    isProductsLoaded
  };
}
