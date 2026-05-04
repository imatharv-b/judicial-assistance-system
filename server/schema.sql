-- ============================================
-- Judicial Case Prioritization System v2.0
-- Supabase PostgreSQL Schema
-- ============================================

-- 1. Courts Table
CREATE TABLE IF NOT EXISTS public.courts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  court_type TEXT CHECK (court_type IN ('high_court', 'district_court', 'supreme_court', 'bench')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Users Table
CREATE TABLE IF NOT EXISTS public.users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('clerk', 'judge')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add court_id to users if it doesn't exist
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS court_id UUID REFERENCES public.courts(id);

-- 3. Cases Table
CREATE TABLE IF NOT EXISTS public.cases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  case_number TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Criminal', 'Civil', 'Corporate', 'Family')),
  filing_date TEXT NOT NULL,
  petitioner TEXT NOT NULL,
  respondent TEXT NOT NULL,
  statutes TEXT[] DEFAULT '{}',
  priority INTEGER DEFAULT 50,
  urgency TEXT DEFAULT 'medium' CHECK (urgency IN ('high', 'medium', 'low')),
  confidence INTEGER DEFAULT 80,
  keywords TEXT[] DEFAULT '{}',
  summary TEXT DEFAULT '',
  flags TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  why_priority TEXT[] DEFAULT '{}',
  precedents JSONB DEFAULT '[]'::jsonb,
  next_hearing TEXT,
  est_resolution TEXT,
  confirmed BOOLEAN DEFAULT FALSE,
  override_score INTEGER DEFAULT NULL,
  override_reason TEXT DEFAULT NULL,
  document_path TEXT,
  document_text TEXT,
  ai_powered BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add new columns to cases if they don't exist
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS court_id UUID REFERENCES public.courts(id);
ALTER TABLE public.cases ADD COLUMN IF NOT EXISTS evidence_images TEXT[] DEFAULT '{}';

-- 4. Auto-generate case numbers
CREATE OR REPLACE FUNCTION generate_case_number()
RETURNS TRIGGER AS $$
DECLARE
  case_count INTEGER;
  current_year TEXT;
BEGIN
  IF NEW.case_number IS NULL THEN
    SELECT count(*) INTO case_count FROM public.cases;
    current_year := to_char(CURRENT_DATE, 'YYYY');
    NEW.case_number := 'CAS-' || current_year || '-' || LPAD((case_count + 1)::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if it exists before creating it
DROP TRIGGER IF EXISTS trigger_generate_case_number ON public.cases;
CREATE TRIGGER trigger_generate_case_number
BEFORE INSERT ON public.cases
FOR EACH ROW EXECUTE FUNCTION generate_case_number();

-- 5. Enable Realtime
-- First try to drop publication if it exists to avoid errors, or just ignore errors on create
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'cases'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.cases;
  END IF;
EXCEPTION
  WHEN undefined_object THEN
    -- Ignore if supabase_realtime doesn't exist
END
$$;

-- 6. Seed Courts
INSERT INTO public.courts (name, code, city, state, court_type) VALUES
  ('Bombay High Court', 'BHC', 'Mumbai', 'Maharashtra', 'high_court'),
  ('Nagpur Bench - Bombay HC', 'BHC-NAG', 'Nagpur', 'Maharashtra', 'bench'),
  ('Pune District Court', 'PDC', 'Pune', 'Maharashtra', 'district_court'),
  ('Supreme Court of India', 'SCI', 'New Delhi', 'Delhi', 'supreme_court')
ON CONFLICT (code) DO NOTHING;
