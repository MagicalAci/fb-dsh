import { useState, useEffect, useCallback } from 'react'
import { feiboSessions, type SessionListItem, type Message } from '@feibo/sessions'
import type { FeiboUser } from '@feibo/auth'

interface DashboardProps {
  user: FeiboUser
  onLogout: () => void
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [sessions, setSessions] = useState<SessionListItem[]>([])
  const [currentSession, setCurrentSession] = useState<SessionListItem | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingSessions, setIsLoadingSessions] = useState(true)
  const [showSubscriptions, setShowSubscriptions] = useState(false)

  // 加载会话列表
  useEffect(() => {
    const loadSessions = async () => {
      try {
        const list = await feiboSessions.getSessions()
        setSessions(list)
      } catch (error) {
        console.error('Failed to load sessions:', error)
      } finally {
        setIsLoadingSessions(false)
      }
    }

    loadSessions()

    // 订阅实时更新
    const unsubscribe = feiboSessions.subscribeToSessions(
      (newSession) => {
        setSessions((prev) => [newSession, ...prev.filter((s) => s.id !== newSession.id)])
      },
      (updated) => {
        setSessions((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s))
        )
      },
      (deletedId) => {
        setSessions((prev) => prev.filter((s) => s.id !== deletedId))
      }
    )

    return () => {
      unsubscribe()
    }
  }, [])

  // 加载会话详情
  const loadSession = useCallback(async (sessionId: string) => {
    const session = await feiboSessions.getSession(sessionId)
    if (session) {
      setCurrentSession(session)
      setMessages(session.messages || [])
    }
  }, [])

  // 创建新会话
  const handleNewSession = async () => {
    try {
      const session = await feiboSessions.createSession({
        user_id: user.id,
        user_email: user.email,
        title: '新会话',
      })
      setSessions((prev) => [session as SessionListItem, ...prev])
      setCurrentSession(session as SessionListItem)
      setMessages([])
    } catch (error) {
      console.error('Failed to create session:', error)
    }
  }

  // 发送消息
  const handleSend = async () => {
    if (!input.trim() || !currentSession || isLoading) return

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // 更新会话
      await feiboSessions.updateSession(currentSession.id, {
        messages: [...messages, userMessage],
      })

      // 模拟 AI 响应（实际项目中这里会调用 AI API）
      setTimeout(async () => {
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `这是对 "${userMessage.content}" 的回复。这是一个基于 Supabase 的飞粿 AI 工作台演示。\n\n你可以：\n1. 创建新会话\n2. 查看其他人的会话\n3. 使用 GPT/Claude 订阅（需要配置）`,
          timestamp: new Date().toISOString(),
        }

        const newMessages = [...messages, userMessage, assistantMessage]
        setMessages(newMessages)

        await feiboSessions.updateSession(currentSession.id, {
          messages: newMessages,
        })

        // 更新会话标题（如果第一条消息）
        if (messages.length === 0) {
          const title = userMessage.content.slice(0, 50) + (userMessage.content.length > 50 ? '...' : '')
          await feiboSessions.updateSession(currentSession.id, { title })
          setCurrentSession((prev) => prev ? { ...prev, title } : null)
        }

        setIsLoading(false)
      }, 1000)
    } catch (error) {
      console.error('Failed to send message:', error)
      setIsLoading(false)
    }
  }

  // 格式化时间
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div style={styles.container}>
      {/* 侧边栏 */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>飞粿 AI</h2>
          <button onClick={onLogout} style={styles.logoutBtn} title="退出登录">
            🚪
          </button>
        </div>

        <button onClick={handleNewSession} style={styles.newSessionBtn}>
          + 新会话
        </button>

        <div style={styles.sessionList}>
          {isLoadingSessions ? (
            <div style={styles.loading}>加载中...</div>
          ) : sessions.length === 0 ? (
            <div style={styles.empty}>暂无会话</div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => loadSession(session.id)}
                style={{
                  ...styles.sessionItem,
                  ...(currentSession?.id === session.id ? styles.sessionItemActive : {}),
                }}
              >
                <div style={styles.sessionTitle}>{session.title}</div>
                <div style={styles.sessionMeta}>
                  <span>{session.user_email.split('@')[0]}</span>
                  <span>{formatTime(session.updated_at)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={styles.userInfo}>
          <div style={styles.userAvatar}>{user.email[0].toUpperCase()}</div>
          <div style={styles.userEmail}>{user.email}</div>
        </div>
      </aside>

      {/* 主内容区 */}
      <main style={styles.main}>
        {currentSession ? (
          <>
            {/* 聊天头部 */}
            <header style={styles.chatHeader}>
              <h3 style={styles.chatTitle}>{currentSession.title}</h3>
              <div style={styles.chatMeta}>
                由 {currentSession.user_email} 创建于 {formatTime(currentSession.created_at)}
              </div>
            </header>

            {/* 消息列表 */}
            <div style={styles.messageList}>
              {messages.length === 0 ? (
                <div style={styles.welcome}>
                  <h2>👋 欢迎使用飞粿 AI 工作台</h2>
                  <p>这是一个基于 Claude Harness 的协作 AI 平台。</p>
                  <p>你可以在这里与 AI 对话，所有会话都会被保存并与团队共享。</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    style={{
                      ...styles.message,
                      ...(msg.role === 'user' ? styles.userMessage : styles.assistantMessage),
                    }}
                  >
                    <div style={styles.messageRole}>
                      {msg.role === 'user' ? '👤' : '🤖'}
                    </div>
                    <div style={styles.messageContent}>
                      {msg.content.split('\n').map((line, i) => (
                        <p key={i} style={{ margin: '0.25rem 0' }}>{line}</p>
                      ))}
                    </div>
                  </div>
                ))
              )}
              {isLoading && (
                <div style={styles.assistantMessage}>
                  <div style={styles.messageRole}>🤖</div>
                  <div style={styles.messageContent}>
                    <span className="loading-spinner" style={{ display: 'inline-block' }} />
                    <span style={{ marginLeft: '0.5rem' }}>思考中...</span>
                  </div>
                </div>
              )}
            </div>

            {/* 输入框 */}
            <div style={styles.inputArea}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="输入消息，Enter 发送..."
                style={styles.chatInput}
                disabled={isLoading}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                style={styles.sendBtn}
              >
                发送
              </button>
            </div>
          </>
        ) : (
          <div style={styles.noSession}>
            <h2>选择或创建一个会话</h2>
            <p>点击左侧「新会话」开始新的对话</p>
            <p>或选择一个已有的会话继续</p>
          </div>
        )}
      </main>

      {/* 订阅设置弹窗 */}
      {showSubscriptions && (
        <div style={styles.modal} onClick={() => setShowSubscriptions(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 style={styles.modalTitle}>订阅设置</h2>
            <p style={styles.modalText}>
              订阅功能需要集成 dsh-plugin-subscriptions 插件。
              <br />
              配置后，你可以使用自己的 GPT/Claude/Grok 订阅。
            </p>
            <button onClick={() => setShowSubscriptions(false)} style={styles.modalClose}>
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    height: '100vh',
    background: '#f5f5f5',
  },
  sidebar: {
    width: 280,
    background: 'white',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem',
    borderBottom: '1px solid var(--border)',
  },
  sidebarTitle: {
    fontSize: '1.2rem',
    fontWeight: 700,
    background: 'var(--bg-gradient)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  logoutBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0.5rem',
    borderRadius: 8,
  },
  newSessionBtn: {
    margin: '1rem',
    padding: '0.75rem',
    background: 'var(--bg-gradient)',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    fontSize: '0.95rem',
    fontWeight: 500,
    cursor: 'pointer',
  },
  sessionList: {
    flex: 1,
    overflowY: 'auto',
    padding: '0 0.5rem',
  },
  loading: {
    padding: '2rem',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  empty: {
    padding: '2rem',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  sessionItem: {
    padding: '0.75rem',
    marginBottom: '0.5rem',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  sessionItemActive: {
    background: '#f0f0ff',
    border: '1px solid var(--primary)',
  },
  sessionTitle: {
    fontSize: '0.9rem',
    fontWeight: 500,
    marginBottom: '0.25rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  sessionMeta: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    display: 'flex',
    justifyContent: 'space-between',
  },
  userInfo: {
    padding: '1rem',
    borderTop: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: '50%',
    background: 'var(--bg-gradient)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 600,
  },
  userEmail: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  chatHeader: {
    padding: '1rem 1.5rem',
    background: 'white',
    borderBottom: '1px solid var(--border)',
  },
  chatTitle: {
    fontSize: '1.1rem',
    fontWeight: 600,
    marginBottom: '0.25rem',
  },
  chatMeta: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
  messageList: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.5rem',
  },
  welcome: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-secondary)',
  },
  message: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '1rem',
    maxWidth: '80%',
  },
  userMessage: {
    marginLeft: 'auto',
    flexDirection: 'row-reverse',
  },
  assistantMessage: {
    marginRight: 'auto',
  },
  messageRole: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: '#f0f0f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  messageContent: {
    padding: '0.75rem 1rem',
    background: 'white',
    borderRadius: 12,
    border: '1px solid var(--border)',
    fontSize: '0.95rem',
    lineHeight: 1.6,
  },
  inputArea: {
    padding: '1rem 1.5rem',
    background: 'white',
    borderTop: '1px solid var(--border)',
    display: 'flex',
    gap: '0.75rem',
  },
  chatInput: {
    flex: 1,
    padding: '0.875rem 1rem',
    border: '2px solid var(--border)',
    borderRadius: 8,
    fontSize: '1rem',
    outline: 'none',
  },
  sendBtn: {
    padding: '0.875rem 1.5rem',
    background: 'var(--bg-gradient)',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    fontSize: '1rem',
    fontWeight: 500,
    cursor: 'pointer',
  },
  noSession: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-secondary)',
  },
  modal: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalContent: {
    background: 'white',
    borderRadius: 16,
    padding: '2rem',
    maxWidth: 400,
    width: '90%',
    textAlign: 'center',
  },
  modalTitle: {
    marginBottom: '1rem',
  },
  modalText: {
    color: 'var(--text-secondary)',
    marginBottom: '1.5rem',
    lineHeight: 1.6,
  },
  modalClose: {
    padding: '0.75rem 2rem',
    background: 'var(--bg-gradient)',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
}
