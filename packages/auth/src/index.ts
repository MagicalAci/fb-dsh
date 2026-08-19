/**
 * @feibo/auth - 飞粿邮箱认证插件
 * 
 * 功能：
 * - 邮箱后缀校验（必须是 @feibo.cn）
 * - 自动注册新用户
 * - 与 Supabase Auth 集成
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'

// 配置
const SUPABASE_URL = import.meta.env.SUPABASE_URL || 'https://lmfftomdarsdrxosmwkj.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxtZmZ0b21kYXJzZHJ4b3Ntd2tqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMTczMzcsImV4cCI6MjEwMjY5MzMzN30.ktXdGfDcnsZI8sEx1zM6k0SkQ_JM48JAAkF5t40y20g'

// 邮箱后缀白名单
const ALLOWED_DOMAINS = ['feibo.cn']

// 类型定义
export interface FeiboUser {
  id: string
  email: string
  avatar_url?: string
  created_at: string
  last_login: string
}

export interface AuthResult {
  success: boolean
  user?: FeiboUser
  error?: string
  session?: {
    access_token: string
    refresh_token: string
  }
}

// Supabase 客户端
let supabase: SupabaseClient | null = null

function getClient(): SupabaseClient {
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
  return supabase
}

/**
 * 校验邮箱后缀
 */
export function validateEmailDomain(email: string): boolean {
  if (!email || typeof email !== 'string') return false
  const domain = email.split('@')[1]?.toLowerCase()
  return ALLOWED_DOMAINS.includes(domain)
}

/**
 * 邮箱格式校验
 */
export function validateEmailFormat(email: string): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: false, error: '邮箱不能为空' }
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { valid: false, error: '邮箱格式不正确' }
  }
  
  if (!validateEmailDomain(email)) {
    return { valid: false, error: '仅支持 @feibo.cn 邮箱注册' }
  }
  
  return { valid: true }
}

/**
 * 认证入口函数
 */
export async function login(email: string): Promise<AuthResult> {
  const validation = validateEmailFormat(email)
  if (!validation.valid) {
    return { success: false, error: validation.error }
  }
  
  const client = getClient()
  
  try {
    // 使用 Magic Link 登录
    const { data, error } = await client.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    })
    
    if (error) {
      return { success: false, error: error.message }
    }
    
    if (data.user) {
      // 更新 profiles
      await client.from('profiles').upsert({
        id: data.user.id,
        email: data.user.email,
        last_login: new Date().toISOString(),
      }).then(({ error: profileError }) => {
        if (profileError) console.error('Profile update error:', profileError)
      })
      
      return {
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email || email,
          created_at: data.user.created_at || new Date().toISOString(),
          last_login: new Date().toISOString(),
        },
        session: data.session ? {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        } : undefined,
      }
    }
    
    return { success: false, error: '登录失败，请重试' }
  } catch (err) {
    console.error('Login error:', err)
    return { success: false, error: '网络错误，请重试' }
  }
}

/**
 * 获取当前用户
 */
export async function getCurrentUser(): Promise<FeiboUser | null> {
  const client = getClient()
  const { data: { user }, error } = await client.auth.getUser()
  
  if (error || !user) return null
  
  return {
    id: user.id,
    email: user.email || '',
    created_at: user.created_at || '',
    last_login: '',
  }
}

/**
 * 登出
 */
export async function logout(): Promise<void> {
  const client = getClient()
  await client.auth.signOut()
}

/**
 * 监听认证状态变化
 */
export function onAuthStateChange(callback: (user: FeiboUser | null) => void): () => void {
  const client = getClient()
  
  const { data: { subscription } } = client.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_IN' && session?.user) {
      callback({
        id: session.user.id,
        email: session.user.email || '',
        created_at: session.user.created_at || '',
        last_login: new Date().toISOString(),
      })
    } else if (event === 'SIGNED_OUT') {
      callback(null)
    }
  })
  
  return () => subscription.unsubscribe()
}

/**
 * 验证 session token
 */
export async function verifySession(accessToken: string): Promise<FeiboUser | null> {
  const client = getClient()
  const { data: { user }, error } = await client.auth.getUser(accessToken)
  
  if (error || !user) return null
  
  return {
    id: user.id,
    email: user.email || '',
    created_at: user.created_at || '',
    last_login: '',
  }
}

// 统一导出
export const feiboAuth = {
  validateEmailFormat,
  validateEmailDomain,
  login,
  logout,
  getCurrentUser,
  onAuthStateChange,
  verifySession,
}

export default feiboAuth
