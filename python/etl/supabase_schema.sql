-- ============================================================================
-- BTEB DIPLOMA RESULT & RE-SCRUTINY PORTAL - SUPABASE POSTGRESQL SCHEMA
-- Fully Indexed, RLS-Hardened, Data API Exposed, and PostgREST Compatible
-- ============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ----------------------------------------------------------------------------
-- TABLE 1: institutes
-- Stores all 492+ Polytechnic Institutes across 64 districts in Bangladesh
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.institutes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(32) UNIQUE,
    name TEXT NOT NULL,
    district VARCHAR(128) NOT NULL DEFAULT 'Bangladesh',
    total_rolls INTEGER DEFAULT 0,
    semesters_present TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- TABLE 2: candidates
-- Core candidate table indexed by 6-digit roll number (182,860 unique students)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.candidates (
    roll VARCHAR(16) PRIMARY KEY,
    institute_name TEXT NOT NULL,
    institute_code VARCHAR(32),
    district VARCHAR(128),
    cgpa NUMERIC(4, 2),
    semester_gpas JSONB NOT NULL DEFAULT '{}'::jsonb,
    referred_subjects TEXT[] NOT NULL DEFAULT '{}',
    overall_status TEXT NOT NULL DEFAULT 'PASSED',
    status_type VARCHAR(32) NOT NULL DEFAULT 'passed',
    total_records INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- TABLE 3: semester_results
-- Detailed individual semester examination gazette records (1st - 8th Semesters)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.semester_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    roll VARCHAR(16) NOT NULL REFERENCES public.candidates(roll) ON DELETE CASCADE,
    semester VARCHAR(32) NOT NULL,
    regulation VARCHAR(64) NOT NULL,
    curriculum VARCHAR(128) NOT NULL DEFAULT 'DIPLOMA IN ENGINEERING',
    exam_name TEXT NOT NULL,
    exam_held VARCHAR(128),
    memo_no VARCHAR(128),
    notice_date VARCHAR(64),
    pdf_file TEXT NOT NULL,
    pdf_page INTEGER NOT NULL,
    status VARCHAR(32) NOT NULL,
    cgpa NUMERIC(4, 2),
    gpas JSONB NOT NULL DEFAULT '{}'::jsonb,
    ref_subjects TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- TABLE 4: rescrutiny_records
-- Official Khata Challenge / Re-scrutiny evaluation records (2024 & 2025 gazettes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rescrutiny_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    roll VARCHAR(16) NOT NULL REFERENCES public.candidates(roll) ON DELETE CASCADE,
    session VARCHAR(32) NOT NULL,
    exam_name TEXT NOT NULL,
    sub_title TEXT,
    published_date VARCHAR(64),
    notice_date VARCHAR(64),
    memo_no VARCHAR(128),
    board VARCHAR(128) DEFAULT 'Bangladesh Technical Education Board, Dhaka',
    status TEXT NOT NULL DEFAULT 'Result Unchanged (Valid as Published)',
    status_code VARCHAR(32) NOT NULL DEFAULT 'UNCHANGED',
    pdf_file TEXT NOT NULL,
    pdf_page INTEGER NOT NULL,
    institute_raw TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- HIGH-PERFORMANCE INDEXES (B-Tree, GIN & Trigram)
-- ============================================================================

-- Candidates indexes
CREATE INDEX IF NOT EXISTS idx_candidates_inst_code ON public.candidates(institute_code);
CREATE INDEX IF NOT EXISTS idx_candidates_district ON public.candidates(district);
CREATE INDEX IF NOT EXISTS idx_candidates_status_type ON public.candidates(status_type);
CREATE INDEX IF NOT EXISTS idx_candidates_cgpa ON public.candidates(cgpa) WHERE cgpa IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_candidates_gpas_gin ON public.candidates USING gin (semester_gpas);
CREATE INDEX IF NOT EXISTS idx_candidates_ref_subs_gin ON public.candidates USING gin (referred_subjects);
CREATE INDEX IF NOT EXISTS idx_candidates_inst_trgm ON public.candidates USING gin (institute_name gin_trgm_ops);

-- Institutes indexes
CREATE INDEX IF NOT EXISTS idx_institutes_code ON public.institutes(code);
CREATE INDEX IF NOT EXISTS idx_institutes_district ON public.institutes(district);
CREATE INDEX IF NOT EXISTS idx_institutes_name_trgm ON public.institutes USING gin (name gin_trgm_ops);

-- Semester Results indexes
CREATE INDEX IF NOT EXISTS idx_semester_results_roll ON public.semester_results(roll);
CREATE INDEX IF NOT EXISTS idx_semester_results_sem ON public.semester_results(semester);
CREATE INDEX IF NOT EXISTS idx_semester_results_status ON public.semester_results(status);

-- Re-scrutiny Records indexes
CREATE INDEX IF NOT EXISTS idx_rescrutiny_roll ON public.rescrutiny_records(roll);
CREATE INDEX IF NOT EXISTS idx_rescrutiny_session ON public.rescrutiny_records(session);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES & PERMISSIONS
-- Hardened for public read-only access via Supabase Data / PostgREST API
-- ============================================================================

-- 1. Enable RLS on all tables
ALTER TABLE public.institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semester_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rescrutiny_records ENABLE ROW LEVEL SECURITY;

-- 2. Create Public Read Policies using 'TO anon, authenticated' (Supabase Best Practice)
CREATE POLICY "Allow public read access to institutes"
    ON public.institutes
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Allow public read access to candidates"
    ON public.candidates
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Allow public read access to semester_results"
    ON public.semester_results
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Allow public read access to rescrutiny_records"
    ON public.rescrutiny_records
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- 3. Grant Explicit Select Access to Data API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;

-- ============================================================================
-- HELPER STORED FUNCTIONS (RPC)
-- ============================================================================

-- Full Student Result Lookup RPC (Combines candidate, semester results, and re-scrutiny records in one call)
CREATE OR REPLACE FUNCTION public.get_candidate_full_result(p_roll TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
STABLE
AS $$
DECLARE
    v_candidate RECORD;
    v_sem_results JSONB;
    v_rescrutiny JSONB;
BEGIN
    SELECT * INTO v_candidate
    FROM public.candidates
    WHERE roll = p_roll;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('found', false, 'roll', p_roll, 'message', 'Candidate roll not found in published gazettes');
    END IF;

    SELECT COALESCE(jsonb_agg(to_jsonb(sr)), '[]'::jsonb) INTO v_sem_results
    FROM public.semester_results sr
    WHERE sr.roll = p_roll;

    SELECT COALESCE(jsonb_agg(to_jsonb(rr)), '[]'::jsonb) INTO v_rescrutiny
    FROM public.rescrutiny_records rr
    WHERE rr.roll = p_roll;

    RETURN jsonb_build_object(
        'found', true,
        'data', jsonb_build_object(
            'roll', v_candidate.roll,
            'institute', v_candidate.institute_name,
            'institute_code', v_candidate.institute_code,
            'district', v_candidate.district,
            'cgpa', v_candidate.cgpa,
            'semester_gpas', v_candidate.semester_gpas,
            'referred_subjects', v_candidate.referred_subjects,
            'overall_status', v_candidate.overall_status,
            'status_type', v_candidate.status_type,
            'semester_results', v_sem_results,
            'rescrutiny_records', v_rescrutiny
        )
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_candidate_full_result(TEXT) TO anon, authenticated;
