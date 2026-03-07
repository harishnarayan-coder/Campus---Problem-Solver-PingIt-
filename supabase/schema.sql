-- ====================================================
-- SMART CAMPUS PROBLEM SOLVER — Supabase Schema
-- Run this in your Supabase SQL Editor
-- ====================================================

-- 1. PROFILES TABLE
-- Stores user profile info linked to auth.users
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. COMPLAINTS TABLE
CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('wifi', 'washroom', 'classroom', 'electrical', 'plumbing', 'other')),
  location TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved', 'rejected')),
  assigned_to TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 3. FEEDBACK TABLE
CREATE TABLE IF NOT EXISTS feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================
-- ROW LEVEL SECURITY (RLS)
-- ====================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
CREATE POLICY "Users can view all profiles" 
  ON profiles FOR SELECT 
  USING (true);

CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE 
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
  ON profiles FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- COMPLAINTS policies
CREATE POLICY "Anyone authenticated can view complaints" 
  ON complaints FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Students can insert complaints" 
  ON complaints FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students can update own complaints" 
  ON complaints FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can update any complaint" 
  ON complaints FOR UPDATE 
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- FEEDBACK policies
CREATE POLICY "Anyone authenticated can view feedback" 
  ON feedback FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert feedback for own complaints" 
  ON feedback FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- ====================================================
-- STORAGE BUCKET (run in Supabase Dashboard → Storage)
-- ====================================================
-- Create a bucket named "complaint-images" with public access

-- ====================================================
-- INDEXES for performance
-- ====================================================
CREATE INDEX IF NOT EXISTS idx_complaints_user_id ON complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_complaint_id ON feedback(complaint_id);

-- ====================================================
-- TRIGGERS
-- ====================================================

-- Fix trigger to map user metadata accurately when signing up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  
  -- Auto confirm email for testing
  UPDATE auth.users SET email_confirmed_at = NOW() WHERE id = NEW.id;
  
  RETURN NEW;
END;
$function$;

-- Drop trigger if it already exists, so we can re-add it cleanly
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill missing profiles for existing users missing them:
-- INSERT INTO public.profiles (id, full_name, email, role)
-- SELECT u.id, COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)), u.email, 'student'
-- FROM auth.users u LEFT JOIN public.profiles p ON u.id = p.id WHERE p.id IS NULL;
