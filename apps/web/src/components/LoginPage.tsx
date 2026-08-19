import { useState } from 'react'
import { feiboAuth, type FeiboUser } from '@feibo/auth'

interface LoginPageProps {
  onSuccess: (user: FeiboUser) => void
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // 补全 @feibo.cn 后缀
    const fullEmail = email.includes('@') ? email : `${email}@feibo.cn`

    // 校验邮箱
    const validation = feiboAuth.validateEmailFormat(fullEmail)
    if (!validation.valid) {
      setError(validation.error || '邮箱格式不正确')
      return
    }

    setIsLoading(true)

    try {
      const result = await feiboAuth.login(fullEmail)

      if (result.success && result.user) {
        setSuccess(true)
        setTimeout(() => {
          onSuccess(result.user!)
        }, 1500)
      } else {
        setError(result.error || '登录失败')
      }
    } catch (err) {
      setError('网络错误，请重试')
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.successIcon}>✓</div>
          <h2 style={styles.successTitle}>登录成功</h2>
          <p style={styles.successText}>正在跳转到工作台...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <h1 style={styles.logoTitle}>飞粿 AI 工作台</h1>
          <p style={styles.logoSubtitle}>使用 @feibo.cn 邮箱登录</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor="email" style={styles.label}>邮箱地址</label>
            <div style={{
              ...styles.inputWrapper,
              ...(error ? styles.inputWrapperError : {}),
            }}>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                placeholder="请输入邮箱前缀"
                style={styles.input}
                autoComplete="email"
                autoFocus
              />
              <span style={styles.suffix}>@feibo.cn</span>
            </div>
            {error && (
              <div style={styles.error}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || !email}
            style={{
              ...styles.button,
              ...(isLoading || !email ? styles.buttonDisabled : {}),
            }}
          >
            {isLoading ? (
              <span className="loading-spinner" />
            ) : (
              '登录 / 注册'
            )}
          </button>
        </form>

        <p style={styles.hint}>
          首次登录将自动注册账号
        </p>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '2rem',
    background: 'var(--bg-gradient)',
  },
  card: {
    background: 'white',
    borderRadius: 16,
    padding: '2.5rem',
    width: '100%',
    maxWidth: 400,
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.2)',
    textAlign: 'center',
  },
  logo: {
    marginBottom: '2rem',
  },
  logoTitle: {
    fontSize: '1.8rem',
    fontWeight: 700,
    color: '#1a1a2e',
    margin: '0.5rem 0 0',
  },
  logoSubtitle: {
    color: '#666',
    margin: '0.5rem 0 0',
    fontSize: '0.9rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    textAlign: 'left',
  },
  label: {
    fontWeight: 500,
    color: '#333',
    fontSize: '0.9rem',
  },
  inputWrapper: {
    display: 'flex',
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    overflow: 'hidden',
    transition: 'border-color 0.2s',
  },
  inputWrapperError: {
    borderColor: '#e74c3c',
  },
  input: {
    flex: 1,
    padding: '0.875rem 1rem',
    border: 'none',
    outline: 'none',
    fontSize: '1rem',
    background: '#f9f9f9',
  },
  suffix: {
    padding: '0.875rem 1rem',
    background: '#f0f0f0',
    color: '#666',
    fontSize: '0.9rem',
    borderLeft: '1px solid #e0e0e0',
  },
  error: {
    color: '#e74c3c',
    fontSize: '0.85rem',
    marginTop: '0.25rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  button: {
    marginTop: '0.5rem',
    padding: '1rem',
    background: 'var(--bg-gradient)',
    color: 'white',
    border: 'none',
    borderRadius: 8,
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
    cursor: 'not-allowed',
  },
  hint: {
    textAlign: 'center',
    marginTop: '1.5rem',
    color: '#888',
    fontSize: '0.85rem',
  },
  successIcon: {
    width: 64,
    height: 64,
    margin: '0 auto 1rem',
    background: 'var(--bg-gradient)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2rem',
    color: 'white',
  },
  successTitle: {
    color: '#1a1a2e',
    margin: '0 0 0.5rem',
  },
  successText: {
    color: '#666',
    margin: 0,
  },
}
