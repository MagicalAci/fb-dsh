/**
 * @feibo/sessions - 飞粿会话管理插件
 * 
 * 功能：
 * - 会话 CRUD
 * - 全员可见的会话列表
 * - Realtime 实时更新
 * - 按需刷新
 */

import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js'

// 配置
const SUPABASE_URL = import.meta.env.SUPABASE_URL || 'https://lmfftomdarsdrxosmwkj.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxtZmZ0b21kYXJzZHJ4b3Ntd2tqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMTczMzcsImV4cCI6MjEwMjY5MzMzN30.ktXdGfDcnsZI8sEx1zM6k0SkQ_JM48JAAkF5t40y20g'

// 类型定义
export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: string
  metadata?: Record<string, unknown>
}

export interface Session {
  id: string
  user_id: string
  user_email: string
  title: string
  description?: string
  model?: string
  messages: Message[]
  is_public: boolean
  created_at: string
  updated_at: string
}

export interface SessionListItem {
  id: string
  user_id: string
  user_email: string
  title: string
  description?: string
  model?: string
  created_at: string
  updated_at: string
}

// Supabase 客户端
let supabase: SupabaseClient | null = null
let realtimeChannel: RealtimeChannel | null = null

function getClient(): SupabaseClient {
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
  return supabase
}

/**
 * 获取所有会话列表（按更新时间倒序）
 */
export async function getSessions(): Promise<SessionListItem[]> {
  const client = getClient()
  
  const { data, error } = await client
    .from('sessions')
    .select('id, user_id, user_email, title, description, model, created_at, updated_at')
    .eq('is_public', true)
    .order('updated_at', { ascending: false })
    .limit(100)
  
  if (error) {
    console.error('Get sessions error:', error)
    throw error
  }
  
  return data || []
}

/**
 * 获取单个会话详情
 */
export async function getSession(id: string): Promise<Session | null> {
  const client = getClient()
  
  const { data, error } = await client
    .from('sessions')
    .select('*')
    .eq('id', id)
    .single()
  
  if (error) {
    console.error('Get session error:', error)
    return null
  }
  
  return data
}

/**
 * 创建新会话
 */
export async function createSession(params: {
  user_id: string
  user_email: string
  title?: string
  model?: string
  messages?: Message[]
}): Promise<Session> {
  const client = getClient()
  
  const session = {
    user_id: params.user_id,
    user_email: params.user_email,
    title: params.title || '新会话',
    model: params.model,
    messages: params.messages || [],
    is_public: true,
  }
  
  const { data, error } = await client
    .from('sessions')
    .insert(session)
    .select()
    .single()
  
  if (error) {
    console.error('Create session error:', error)
    throw error
  }
  
  return data
}

/**
 * 更新会话
 */
export async function updateSession(
  id: string,
  updates: Partial<Pick<Session, 'title' | 'description' | 'model' | 'messages'>>
): Promise<Session> {
  const client = getClient()
  
  const { data, error } = await client
    .from('sessions')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  
  if (error) {
    console.error('Update session error:', error)
    throw error
  }
  
  return data
}

/**
 * 删除会话
 */
export async function deleteSession(id: string): Promise<void> {
  const client = getClient()
  
  const { error } = await client
    .from('sessions')
    .delete()
    .eq('id', id)
  
  if (error) {
    console.error('Delete session error:', error)
    throw error
  }
}

/**
 * 添加消息到会话
 */
export async function addMessage(
  sessionId: string,
  message: Omit<Message, 'id' | 'timestamp'>
): Promise<Session> {
  const session = await getSession(sessionId)
  if (!session) {
    throw new Error('Session not found')
  }
  
  const newMessage: Message = {
    ...message,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  }
  
  return updateSession(sessionId, {
    messages: [...session.messages, newMessage],
  })
}

/**
 * 订阅会话列表实时更新
 */
export function subscribeToSessions(
  onInsert?: (session: SessionListItem) => void,
  onUpdate?: (session: SessionListItem) => void,
  onDelete?: (id: string) => void
): () => void {
  const client = getClient()
  
  realtimeChannel = client
    .channel('sessions-changes')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'sessions',
        filter: 'is_public=eq.true',
      },
      (payload) => {
        onInsert?.(payload.new as SessionListItem)
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'sessions',
      },
      (payload) => {
        onUpdate?.(payload.new as SessionListItem)
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'sessions',
      },
      (payload) => {
        onDelete?.(payload.old.id)
      }
    )
    .subscribe()
  
  return () => {
    if (realtimeChannel) {
      client.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
  }
}

/**
 * 获取用户自己的会话列表
 */
export async function getUserSessions(userId: string): Promise<SessionListItem[]> {
  const client = getClient()
  
  const { data, error } = await client
    .from('sessions')
    .select('id, user_id, user_email, title, description, model, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  
  if (error) {
    console.error('Get user sessions error:', error)
    throw error
  }
  
  return data || []
}

/**
 * 检查会话是否有更新
 */
export async function checkSessionUpdate(
  sessionId: string,
  lastKnownUpdatedAt: string
): Promise<boolean> {
  const client = getClient()
  
  const { data, error } = await client
    .from('sessions')
    .select('updated_at')
    .eq('id', sessionId)
    .single()
  
  if (error || !data) return false
  
  return new Date(data.updated_at) > new Date(lastKnownUpdatedAt)
}

// 统一导出
export const feiboSessions = {
  getSessions,
  getSession,
  createSession,
  updateSession,
  deleteSession,
  addMessage,
  subscribeToSessions,
  getUserSessions,
  checkSessionUpdate,
}

export default feiboSessions
