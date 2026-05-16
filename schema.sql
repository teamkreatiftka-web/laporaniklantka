-- Jika Anda ingin mengulang dari awal (menghapus semua data test sebelumnya), hilangkan tanda komentar pada baris di bawah ini:
-- DROP TABLE IF EXISTS public.ad_reports;
-- DROP TABLE IF EXISTS public.products;

-- Tabel Products (Master Data)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Jalankan query ini di SQL Editor Supabase Anda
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

-- (Opsional) Jika kolom sebelumnya menggunakan huruf kecil semua karena tidak di-quote, jalankan query alter ini:
-- ALTER TABLE public.ad_reports RENAME COLUMN adspend TO "adSpend";
-- ALTER TABLE public.ad_reports RENAME COLUMN leadsmeta TO "leadsMeta";
-- ALTER TABLE public.ad_reports RENAME COLUMN leadsscalev TO "leadsScalev";

-- Atur Row Level Security (RLS) agar bisa diakses (khusus untuk mode anon/public)
ALTER TABLE public.ad_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous read" ON public.ad_reports;
CREATE POLICY "Allow anonymous read" ON public.ad_reports FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert" ON public.ad_reports;
CREATE POLICY "Allow anonymous insert" ON public.ad_reports FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous update" ON public.ad_reports;
CREATE POLICY "Allow anonymous update" ON public.ad_reports FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow anonymous delete" ON public.ad_reports;
CREATE POLICY "Allow anonymous delete" ON public.ad_reports FOR DELETE USING (true);


-- Atur RLS untuk products
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous read" ON public.products;
CREATE POLICY "Allow anonymous read" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert" ON public.products;
CREATE POLICY "Allow anonymous insert" ON public.products FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous update" ON public.products;
CREATE POLICY "Allow anonymous update" ON public.products FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow anonymous delete" ON public.products;
CREATE POLICY "Allow anonymous delete" ON public.products FOR DELETE USING (true);