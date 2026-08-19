-- FB-DSH 数据库迁移
-- 创建于 2026-08-19

-- ============================================
-- 用户表（扩展 Supabase Auth）
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_login TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 会话表
-- ============================================
CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '新会话',
  description TEXT,
  model TEXT,
  messages JSONB DEFAULT '[]'::jsonb,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 索引
-- ============================================
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_updated_at ON public.sessions(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_public ON public.sessions(is_public) WHERE is_public = true;

-- ============================================
-- 自动更新 updated_at 触发器
-- ============================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_sessions_updated_at
  BEFORE UPDATE ON public.sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- Realtime 配置
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;

-- ============================================
-- RLS 策略（全员可读，登录用户可写自己的）
-- ============================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- profiles 策略
CREATE POLICY "profiles_public_read" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "profiles_user_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- sessions 策略
CREATE POLICY "sessions_public_read" ON public.sessions
  FOR SELECT USING (true);

CREATE POLICY "sessions_user_insert" ON public.sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "sessions_user_update_own" ON public.sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "sessions_user_delete_own" ON public.sessions
  FOR DELETE USING (auth.uid() = user_id);


