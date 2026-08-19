import { useState, useEffect } from 'react'
import { LoginPage } from './components/LoginPage'
import { Dashboard } from './components/Dashboard'
import { feiboAuth, type FeiboUser } from '@feibo/auth'

function App() {
  const [user, setUser] = useState<FeiboUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // 检查当前用户状态
    const checkAuth = async () => {
      try {
        const currentUser = await feiboAuth.getCurrentUser()
        setUser(currentUser)
      } catch (error) {
        console.error('Auth check failed:', error)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()

    // 监听认证状态变化
    const unsubscribe = feiboAuth.onAuthStateChange((newUser) => {
      setUser(newUser)
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const handleLoginSuccess = (loggedInUser: FeiboUser) => {
    setUser(loggedInUser)
  }

  const handleLogout = async () => {
    await feiboAuth.logout()
    setUser(null)
  }

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'var(--bg-gradient)',
      }}>
        <div className="loading-spinner" style={{ color: 'white', width: 40, height: 40 }} />
      </div>
    )
  }

  if (!user) {
    return <LoginPage onSuccess={handleLoginSuccess} />
  }

  return <Dashboard user={user} onLogout={handleLogout} />
}

export default App
