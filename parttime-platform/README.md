# 兼职接单平台 - 部署指南

一个基于 Next.js + Supabase 的兼职接单平台 MVP 版本，支持雇主发布任务、求职者申请接单。

## 功能特性

### 求职者功能
- 浏览任务列表（支持分类、地点、报酬筛选）
- 查看任务详情
- 申请接单（提交申请理由）
- 查看申请状态（待审核/已通过/已拒绝）
- 接收任务状态变更通知

### 雇主功能
- 发布兼职任务（标题、描述、报酬、地点、分类、截止时间）
- 查看收到的接单申请列表
- 审核申请（通过/拒绝）
- 标记任务完成
- 接收新申请通知

### 通用功能
- 邮箱注册/登录
- 个人中心（信息修改）
- 消息通知中心

## 技术栈

- **前端框架**: Next.js 14 (App Router) + React 18 + TypeScript
- **UI组件**: Tailwind CSS
- **后端服务**: Supabase (Auth + Database + Realtime)
- **部署**: Vercel

## 项目结构

```
parttime-platform/
├── app/                    # Next.js App Router 页面
│   ├── (auth)/            # 认证页面
│   │   ├── login/
│   │   └── register/
│   ├── (main)/            # 主应用页面
│   │   ├── tasks/
│   │   │   ├── [id]/      # 任务详情
│   │   │   └── create/     # 发布任务
│   │   ├── my-tasks/      # 我的任务（雇主）
│   │   ├── my-applications/  # 我的申请（求职者）
│   │   ├── notifications/ # 消息通知
│   │   └── profile/       # 个人中心
│   ├── layout.tsx
│   └── globals.css
├── components/            # React 组件
│   └── ui/                # UI 基础组件
├── lib/                   # 工具库
│   └── supabase/          # Supabase 客户端
├── types/                 # TypeScript 类型定义
└── package.json
```

---

## Supabase 配置步骤

### 1. 创建 Supabase 项目

1. 访问 [supabase.com](https://supabase.com) 并登录
2. 点击 "New Project" 创建新项目
3. 填写项目信息：
   - Organization: 选择或创建组织
   - Name: `parttime-platform`
   - Database Region: 选择离你最近的区域
   - Password: 设置强密码（保存好）
4. 等待项目创建完成（约 2 分钟）

### 2. 获取 API 密钥

1. 进入项目后，点击左侧菜单 **Settings** > **API**
2. 找到以下信息并复制：
   - `Project URL`: 形如 `https://xxxxx.supabase.co`
   - `anon public` key: 形如 `eyJhbGc...`

### 3. 创建数据库表

在 Supabase Dashboard 中，点击左侧 **SQL Editor**，执行以下 SQL：

```sql
-- 1. 创建 users 表
CREATE TABLE IF NOT EXISTS public.users (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('employer', 'worker')),
    name TEXT,
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. 创建 tasks 表
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    reward NUMERIC(10, 2) NOT NULL,
    location TEXT NOT NULL,
    category TEXT NOT NULL,
    deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. 创建 applications 表
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(task_id, worker_id)
);

-- 4. 创建 notifications 表
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. 创建索引
CREATE INDEX IF NOT EXISTS idx_tasks_employer ON public.tasks(employer_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_applications_task ON public.applications(task_id);
CREATE INDEX IF NOT EXISTS idx_applications_worker ON public.applications(worker_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
```

### 4. 配置 Row Level Security (RLS)

继续在 SQL Editor 中执行：

```sql
-- 启用 RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- users 表策略
CREATE POLICY "Users can view their own profile"
    ON public.users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON public.users FOR UPDATE
    USING (auth.uid() = id);

-- tasks 表策略
CREATE POLICY "Anyone can view open tasks"
    ON public.tasks FOR SELECT
    USING (status = 'open' OR employer_id = auth.uid());

CREATE POLICY "Employers can create tasks"
    ON public.tasks FOR INSERT
    WITH CHECK (auth.uid() = employer_id);

CREATE POLICY "Employers can update their own tasks"
    ON public.tasks FOR UPDATE
    USING (auth.uid() = employer_id);

CREATE POLICY "Employers can delete their own tasks"
    ON public.tasks FOR DELETE
    USING (auth.uid() = employer_id);

-- applications 表策略
CREATE POLICY "Workers can view their own applications"
    ON public.applications FOR SELECT
    USING (worker_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.tasks WHERE id = task_id AND employer_id = auth.uid()
    ));

CREATE POLICY "Workers can create applications"
    ON public.applications FOR INSERT
    WITH CHECK (auth.uid() = worker_id);

CREATE POLICY "Employers can update applications for their tasks"
    ON public.applications FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM public.tasks WHERE id = task_id AND employer_id = auth.uid()
    ));

-- notifications 表策略
CREATE POLICY "Users can view their own notifications"
    ON public.notifications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications"
    ON public.notifications FOR INSERT
    WITH CHECK (true);
```

### 5. 配置 Email 认证（可选）

1. 在 Supabase Dashboard 中，点击 **Authentication** > **Providers**
2. 启用 **Email** 提供商
3. 配置邮件模板（可选）：
   - Confirmation template: 新用户注册确认邮件
   - Reset password template: 密码重置邮件

### 6. 配置 Supabase Realtime（可选）

如果需要实时通知功能：

1. 在 Supabase Dashboard 中，点击 **Database** > **Replication**
2. 启用 `notifications` 表的 replication

---

## 本地运行

### 环境要求

- Node.js 18+
- npm 或 yarn

### 安装步骤

1. **克隆项目**
```bash
git clone <your-repo-url>
cd parttime-platform
```

2. **安装依赖**
```bash
npm install
```

3. **配置环境变量**
```bash
cp .env.local.example .env.local
```

编辑 `.env.local` 文件，填入你的 Supabase 配置：
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

4. **启动开发服务器**
```bash
npm run dev
```

5. **访问应用**

打开浏览器访问 [http://localhost:3000](http://localhost:3000)

### 首次使用

1. 访问注册页面，创建账号并选择角色（雇主/求职者）
2. 雇主可以发布任务，求职者可以浏览和申请任务

---

## Vercel 部署

### 方式一：GitHub 部署（推荐）

1. **推送代码到 GitHub**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/parttime-platform.git
git push -u origin main
```

2. **创建 Vercel 项目**
- 访问 [vercel.com](https://vercel.com) 并登录
- 点击 "Add New..." > "Project"
- 选择 "Import Git Repository"
- 选择你的 GitHub 仓库
- 点击 "Deploy"

3. **配置环境变量**
- 在 Vercel 项目设置中，进入 "Environment Variables"
- 添加以下变量：
  - `NEXT_PUBLIC_SUPABASE_URL` = 你的 Supabase URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = 你的 Anon Key

4. **部署完成**
- 部署成功后，Vercel 会提供访问 URL
- 点击访问即可使用

### 方式二：Vercel CLI 部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录
vercel login

# 部署
cd parttime-platform
vercel

# 按照提示设置项目名称和环境变量
```

---

## 使用说明

### 求职者

1. **注册账号** - 选择"我要找工作"角色
2. **浏览任务** - 在首页筛选感兴趣的兼职
3. **申请任务** - 点击任务详情，填写申请理由
4. **等待审核** - 在"我的申请"中查看申请状态
5. **完成任务** - 审核通过后与雇主联系完成工作

### 雇主

1. **注册账号** - 选择"我要发布任务"角色
2. **发布任务** - 填写任务详细信息
3. **管理申请** - 在"我的任务"中查看申请列表
4. **审核申请** - 通过或拒绝求职者的申请
5. **完成任务** - 工作完成后标记任务为已完成

---

## 注意事项

1. **安全建议**
   - 生产环境建议启用 Supabase 的邮件验证
   - 定期备份数据库
   - 不要在前端暴露服务密钥

2. **性能优化**
   - Vercel 免费版有月度访问限制
   - 可考虑升级到付费版获得更多资源

3. **后续扩展建议**
   - 添加实名认证
   - 集成微信/支付宝支付
   - 添加在线聊天功能
   - 添加任务评价系统
   - 添加用户信用评分

---

## License

MIT License
