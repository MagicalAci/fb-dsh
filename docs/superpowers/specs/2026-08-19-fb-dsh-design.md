# FB-DSH 设计方案

> 飞粿内部 AI 协作工作台
> 基于 Claude Harness 构建，一切皆插件

---

## 1. 项目概述

**目标**：为飞粿团队（@feibo.cn）提供统一的 AI 协作平台，支持：
- 邮箱后缀认证（无需密码）
- 会话存储与全员可见
- 插件服务端分发
- 每个人使用自己的 GPT 订阅额度

**核心原则**：一切皆插件（Everything is a Plugin）

---

## 2. 技术架构

### 2.1 技术栈

| 层级 | 技术选型 |
|------|----------|
| 核心框架 | Claude Harness (fork & 插件化) |
| 数据存储 | Supabase (PostgreSQL + Auth + Realtime) |
| LLM 来源 | 用户自己的 GPT/Claude/Grok 订阅（OAuth） |
| 部署 | Docker / 云服务器 |
| 包管理 | pnpm (monorepo) |

### 2.2 插件体系

| 插件名称 | 功能 | 分发方式 |
|----------|------|----------|
| `@feibo/auth` | 飞粿邮箱认证（@feibo.cn 校验） | 服务端分发 |
| `@feibo/sessions` | Supabase 会话存储与同步 | 服务端分发 |
| `@feibo/subscriptions-ui` | 优化订阅弹窗 UI（GPT OAuth） | 服务端分发 |
| `dsh-plugin-subscriptions` | GPT/Claude/Grok OAuth 集成 | 服务端分发 |

### 2.3 架构图

```
┌─────────────────────────────────────────────────────────┐
│                     飞粿 DSH 服务端                     │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Supabase                            │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │   │
│  │  │   Auth   │  │ Sessions │  │  Realtime    │   │   │
│  │  │ @feibo.cn│  │  存储    │  │  会话列表更新 │   │   │
│  │  └──────────┘  └──────────┘  └──────────────┘   │   │
│  └─────────────────────────────────────────────────┘   │
│                         │                              │
│  ┌─────────────────────────────────────────────────┐   │
│  │          飞粿插件包 (@feibo/*)                    │   │
│  │  - auth: 邮箱校验 + 自动注册                      │   │
│  │  - sessions: 会话 CRUD + 同步                     │   │
│  │  - subscriptions-ui: 优化订阅 UI                  │   │
│  └─────────────────────────────────────────────────┘   │
│                         │                              │
│  ┌─────────────────────────────────────────────────┐   │
│  │    Claude Harness (forked)                    │   │
│  │    + dsh-plugin-subscriptions                    │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                           │
                    服务端分发插件
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
    ┌─────────┐        ┌─────────┐       ┌─────────┐
    │ 用户 A  │        │ 用户 B  │       │ 用户 C  │
    │ @feibo  │        │ @feibo  │       │ @feibo  │
    └─────────┘        └─────────┘       └─────────┘
         │                 │                 │
         └────────┬────────┴────────┬────────┘
                  │                 │
           GPT OAuth          GPT OAuth
                  │                 │
            ChatGPT.com        ChatGPT.com
```

---

## 3. 插件设计

### 3.1 `@feibo/auth` - 认证插件

**功能**：
- 邮箱格式校验（必须是 `@feibo.cn` 后缀）
- 自动注册新用户（首次登录即注册）
- 登录状态管理
- 与 Supabase Auth 集成

**数据模型**：
```typescript
interface FeiboUser {
  id: string;           // Supabase UUID
  email: string;        // xxx@feibo.cn
  created_at: string;   // 首次登录时间
  last_login: string;   // 最后登录时间
}
```

**登录流程**：
```
1. 用户输入邮箱 xxx@feibo.cn
2. 前端校验后缀格式
3. 调用 @feibo/auth 登录
4. 后端自动在 Supabase 创建用户（如不存在）
5. 返回 session token
6. 后续请求携带 token 鉴权
```

### 3.2 `@feibo/sessions` - 会话管理插件

**功能**：
- 会话 CRUD（创建、读取、更新、删除）
- 会话列表（全员可见）
- 会话详情（全员可查看）
- Realtime 订阅（会话列表实时更新）
- 按需刷新（进入会话后手动刷新）

**数据模型**：
```typescript
interface Session {
  id: string;           // Supabase UUID
  user_id: string;      // 创建者 ID
  user_email: string;   // 创建者邮箱（冗余存储便于展示）
  title: string;        // 会话标题
  messages: Message[];  // 消息列表
  model: string;        // 使用的模型
  created_at: string;
  updated_at: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
```

**协作模式**：
- 会话列表：Realtime 实时更新（新建/删除/重命名）
- 会话详情：进入后按需刷新（检测到更新时提示用户）

### 3.3 `@feibo/subscriptions-ui` - 订阅 UI 优化

**功能**：
- 优化订阅弹窗卡片设计
- 突出 GPT OAuth 登录入口
- 右上角快捷切换 DS API / 订阅模式
- 显示当前订阅状态和额度

**UI 布局**：
```
┌─────────────────────────────────────────┐
│  [DS API]  ← 切换  [GPT 订阅]           │
├─────────────────────────────────────────┤
│                                         │
│   ┌─────────────────────────────────┐   │
│   │  🤖 ChatGPT (Codex)             │   │
│   │  使用您的 GPT Plus/Pro 订阅      │   │
│   │  [登录 ChatGPT]  ← GPT OAuth    │   │
│   │  ───────────────────────────    │   │
│   │  📊 本周使用: 45% | 重置: 周一   │   │
│   └─────────────────────────────────┘   │
│                                         │
│   ┌─────────────────────────────────┐   │
│   │  🧠 Claude (Subscription)       │   │
│   │  [登录 Claude]                  │   │
│   └─────────────────────────────────┘   │
│                                         │
│   ┌─────────────────────────────────┐   │
│   │  🚀 Grok (X Premium)            │   │
│   │  [登录 Grok]                    │   │
│   └─────────────────────────────────┘   │
│                                         │
└─────────────────────────────────────────┘
```

### 3.4 `dsh-plugin-subscriptions` - 订阅集成

**来源**：直接使用 [V1ki/dsh-plugin-subscriptions](https://github.com/V1ki/dsh-plugin-subscriptions)

**支持**：
- ChatGPT (Codex) - GPT Plus/Pro 订阅
- Claude - Claude Pro/Max 订阅
- Grok - X Premium 订阅

**集成方式**：
- 通过 `cordis.patch.yml` 或 profile 配置加载
- 服务端打包后分发
- 用户首次登录后自行配置 OAuth

---

## 4. Supabase 数据设计

### 4.1 表结构

```sql
-- 用户表（扩展 Supabase Auth）
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_login TIMESTAMPTZ DEFAULT now()
);

-- 会话表
CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  user_email TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '新会话',
  model TEXT,
  messages JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 索引
CREATE INDEX idx_sessions_user_id ON public.sessions(user_id);
CREATE INDEX idx_sessions_updated_at ON public.sessions(updated_at DESC);
```

### 4.2 Realtime 配置

```sql
-- 启用 Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;

-- RLS 策略（全员可读，登录用户可写自己的）
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read" ON public.sessions FOR SELECT USING (true);
CREATE POLICY "User insert" ON public.sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User update own" ON public.sessions FOR UPDATE USING (auth.uid() = user_id);
```

---

## 5. 部署架构

### 5.1 部署方式

**推荐**：Docker 容器化部署

```yaml
# docker-compose.yml (示例)
services:
  dsh-server:
    image: feibo/dsh:latest
    ports:
      - "3080:3080"
    environment:
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
      - SUPABASE_SERVICE_KEY=${SUPABASE_SERVICE_KEY}
    volumes:
      - ./plugins:/app/plugins
```

### 5.2 插件分发机制

```
服务端构建时：
1. 编译所有 @feibo/* 插件
2. 打包 dsh-plugin-subscriptions
3. 放置于 /plugins 目录
4. DSH 服务启动时加载

客户端连接时：
1. DSH Web 从服务端获取插件列表
2. 下载并加载插件
3. 用户登录后配置 OAuth
```

---

## 6. 实施计划

### Phase 1: 基础搭建
- [ ] Fork deepseek-harness
- [ ] 配置 Supabase 项目
- [ ] 创建基础插件脚手架

### Phase 2: 认证模块
- [ ] 实现 `@feibo/auth` 插件
- [ ] 集成 Supabase Auth
- [ ] UI 登录页面

### Phase 3: 会话模块
- [ ] 实现 `@feibo/sessions` 插件
- [ ] 配置 Realtime
- [ ] 会话列表/详情页面

### Phase 4: 订阅集成
- [ ] 集成 `dsh-plugin-subscriptions`
- [ ] 实现 `@feibo/subscriptions-ui` 优化
- [ ] DS API / 订阅切换

### Phase 5: 部署 & 测试
- [ ] Docker 镜像构建
- [ ] 部署到测试环境
- [ ] 内测 & 反馈

### Phase 6: 生产上线
- [ ] 生产环境部署
- [ ] 插件更新机制完善
- [ ] 文档 & 培训

---

## 7. 待确认事项

- [ ] Supabase 项目是否已创建？
- [ ] 是否有可用的 Supabase URL 和 Keys？
- [ ] 部署服务器/云资源确定了吗？
- [ ] DS API 作为备选是否需要？

---

**版本**: 1.0
**日期**: 2026-08-19
**状态**: 待用户确认
