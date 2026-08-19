/**
 * 飞粿登录页面组件
 * 
 * 功能：
 * - 邮箱输入框
 * - @feibo.cn 后缀校验
 * - 登录/注册按钮
 */

import { validateEmailFormat } from './index.js'
import type { FeiboUser, AuthResult } from './index.js'

// 样式
const styles = `
  .feibo-login-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 2rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  .feibo-login-card {
    background: white;
    border-radius: 16px;
    padding: 2.5rem;
    width: 100%;
    max-width: 400px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  }

  .feibo-login-logo {
    text-align: center;
    margin-bottom: 2rem;
  }

  .feibo-login-logo h1 {
    font-size: 1.8rem;
    font-weight: 700;
    color: #1a1a2e;
    margin: 0.5rem 0 0;
  }

  .feibo-login-logo p {
    color: #666;
    margin: 0.5rem 0 0;
    font-size: 0.9rem;
  }

  .feibo-login-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .feibo-login-input-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .feibo-login-input-group label {
    font-weight: 500;
    color: #333;
    font-size: 0.9rem;
  }

  .feibo-login-input-wrapper {
    display: flex;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    transition: border-color 0.2s;
  }

  .feibo-login-input-wrapper:focus-within {
    border-color: #667eea;
  }

  .feibo-login-input-wrapper.error {
    border-color: #e74c3c;
  }

  .feibo-login-input {
    flex: 1;
    padding: 0.875rem 1rem;
    border: none;
    outline: none;
    font-size: 1rem;
    background: #f9f9f9;
  }

  .feibo-login-suffix {
    padding: 0.875rem 1rem;
    background: #f0f0f0;
    color: #666;
    font-size: 0.9rem;
    border-left: 1px solid #e0e0e0;
  }

  .feibo-login-error {
    color: #e74c3c;
    font-size: 0.85rem;
    margin-top: 0.25rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .feibo-login-button {
    margin-top: 0.5rem;
    padding: 1rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }

  .feibo-login-button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  }

  .feibo-login-button:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  .feibo-login-button.loading {
    position: relative;
    color: transparent;
  }

  .feibo-login-button.loading::after {
    content: '';
    position: absolute;
    width: 20px;
    height: 20px;
    top: 50%;
    left: 50%;
    margin: -10px 0 0 -10px;
    border: 2px solid white;
    border-top-color: transparent;
    border-radius: 50%;
    animation: feibo-spin 0.8s linear infinite;
  }

  @keyframes feibo-spin {
    to { transform: rotate(360deg); }
  }

  .feibo-login-hint {
    text-align: center;
    margin-top: 1.5rem;
    color: #888;
    font-size: 0.85rem;
  }

  .feibo-login-success {
    text-align: center;
    padding: 2rem;
  }

  .feibo-login-success-icon {
    width: 64px;
    height: 64px;
    margin: 0 auto 1rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2rem;
  }

  .feibo-login-success h2 {
    color: #1a1a2e;
    margin: 0 0 0.5rem;
  }

  .feibo-login-success p {
    color: #666;
    margin: 0;
  }
`

export interface LoginOptions {
  container: HTMLElement
  onSuccess?: (user: FeiboUser, result: AuthResult) => void
  onError?: (error: string) => void
  onLogout?: () => void
}

export class FeiboLoginUI {
  private container: HTMLElement
  private shadowRoot: ShadowRoot
  private onSuccess?: (user: FeiboUser, result: AuthResult) => void
  private onError?: (error: string) => void
  
  private email = ''
  private isLoading = false

  constructor(options: LoginOptions) {
    this.container = options.container
    this.onSuccess = options.onSuccess
    this.onError = options.onError
    
    // 创建 Shadow DOM 隔离样式
    this.shadowRoot = this.container.attachShadow({ mode: 'open' })
    
    // 注入样式
    const styleEl = document.createElement('style')
    styleEl.textContent = styles
    this.shadowRoot.appendChild(styleEl)
    
    // 渲染 UI
    this.render()
    
    // 监听认证状态变化
    this.setupAuthListener()
  }

  private setupAuthListener() {
    import('./index.js').then(({ onAuthStateChange }) => {
      onAuthStateChange((user) => {
        if (user) {
          this.showSuccess(user)
        }
      })
    })
  }

  private render() {
    const html = `
      <div class="feibo-login-container">
        <div class="feibo-login-card">
          <div class="feibo-login-logo">
            <h1>飞粿 AI 工作台</h1>
            <p>使用 @feibo.cn 邮箱登录</p>
          </div>
          
          <form class="feibo-login-form" id="loginForm">
            <div class="feibo-login-input-group">
              <label for="email">邮箱地址</label>
              <div class="feibo-login-input-wrapper" id="inputWrapper">
                <input 
                  type="email" 
                  id="email" 
                  class="feibo-login-input"
                  placeholder="请输入邮箱"
                  autocomplete="email"
                  value="${this.email}"
                >
                <span class="feibo-login-suffix">@feibo.cn</span>
              </div>
              <div class="feibo-login-error" id="errorMsg" style="display: none;">
                <span>⚠️</span>
                <span class="error-text"></span>
              </div>
            </div>
            
            <button 
              type="submit" 
              class="feibo-login-button ${this.isLoading ? 'loading' : ''}"
              id="loginBtn"
            >
              ${this.isLoading ? '' : '登录 / 注册'}
            </button>
          </form>
          
          <p class="feibo-login-hint">
            首次登录将自动注册账号
          </p>
        </div>
      </div>
    `
    
    this.shadowRoot.innerHTML = html
    
    // 绑定事件
    this.bindEvents()
  }

  private bindEvents() {
    const form = this.shadowRoot.getElementById('loginForm') as HTMLFormElement
    const emailInput = this.shadowRoot.getElementById('email') as HTMLInputElement
    const inputWrapper = this.shadowRoot.getElementById('inputWrapper') as HTMLElement
    const errorMsg = this.shadowRoot.getElementById('errorMsg') as HTMLElement
    const errorText = this.shadowRoot.querySelector('.error-text') as HTMLElement
    const loginBtn = this.shadowRoot.getElementById('loginBtn') as HTMLButtonElement

    // 实时校验邮箱
    emailInput?.addEventListener('input', () => {
      this.email = emailInput.value
      inputWrapper.classList.remove('error')
      errorMsg.style.display = 'none'
    })

    // 表单提交
    form?.addEventListener('submit', async (e) => {
      e.preventDefault()
      
      const fullEmail = this.email.includes('@') ? this.email : `${this.email}@feibo.cn`
      const validation = validateEmailFormat(fullEmail)
      
      if (!validation.valid) {
        inputWrapper.classList.add('error')
        errorMsg.style.display = 'flex'
        errorText.textContent = validation.error || '邮箱格式不正确'
        return
      }
      
      // 开始登录
      this.isLoading = true
      loginBtn.classList.add('loading')
      loginBtn.textContent = ''
      
      try {
        const { login } = await import('./index.js')
        const result = await login(fullEmail)
        
        if (result.success && result.user) {
          this.showSuccess(result.user)
          this.onSuccess?.(result.user, result)
        } else {
          inputWrapper.classList.add('error')
          errorMsg.style.display = 'flex'
          errorText.textContent = result.error || '登录失败'
          this.onError?.(result.error || '登录失败')
        }
      } catch (err) {
        inputWrapper.classList.add('error')
        errorMsg.style.display = 'flex'
        errorText.textContent = '网络错误，请重试'
        this.onError?.('网络错误，请重试')
      } finally {
        this.isLoading = false
        loginBtn.classList.remove('loading')
        loginBtn.textContent = '登录 / 注册'
      }
    })
  }

  private showSuccess(user: FeiboUser) {
    const html = `
      <div class="feibo-login-container">
        <div class="feibo-login-card">
          <div class="feibo-login-success">
            <div class="feibo-login-success-icon">✓</div>
            <h2>登录成功</h2>
            <p>欢迎回来，${user.email}</p>
            <p style="margin-top: 1rem; color: #888;">正在跳转到工作台...</p>
          </div>
        </div>
      </div>
    `
    
    this.shadowRoot.innerHTML = html
    
    // 延迟跳转
    setTimeout(() => {
      window.location.reload()
    }, 1500)
  }

  public updateEmail(email: string) {
    this.email = email
  }

  public destroy() {
    // 清理
  }
}
