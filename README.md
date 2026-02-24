# 物理学科学习助手 (Physics Learning Assistant)

一个集「可手动开关的 RAG 检索、独立的力学/电磁学可视化模块、智谱AI驱动的多场景对话」于一体的物理学习助手。

## 功能特性

- 🔀 **对话模块**: 基于智谱 AI 的智能对话，支持上下文记忆（可配置，默认5轮）
- 🔍 **RAG 模块**: 可手动开关的知识库检索，支持上传 .txt/.md/.pdf 文件
- 📊 **独立可视化模块**: 无需对话即可访问的力学和电磁学可视化演示
  - 力学: 平抛运动、受力分析、牛顿定律
  - 电磁学: 电场线、电路模拟、欧姆定律

## 技术栈

### 后端
- Python 3.10+
- FastAPI 0.115.0
- 智谱 AI SDK (zhipuai 2.1.5)
- Pydantic 2.9.2
- NumPy (用于可视化数据计算)

### 前端
- React 18.3.1
- @zhama/a2ui 0.13.0 (A2UI Protocol React 实现)
- Vite 5.2.0
- ECharts 5.5.0
- React Router DOM 6.26.2
- Zustand 4.5.0 (状态管理)
- MathJax 3.2.2 (公式渲染)

## 项目结构

```
physics_a2ui/
├── backend/                 # 后端服务
│   ├── api/                # API 路由
│   │   ├── chat.py         # 对话接口
│   │   ├── rag.py          # RAG 接口
│   │   └── visual.py       # 可视化接口
│   ├── core/               # 业务逻辑
│   │   ├── llm_client.py   # LLM 客户端
│   │   ├── rag_service.py  # RAG 服务
│   │   ├── rag_interface.py # RAG 接口抽象
│   │   └── visual_gen.py   # 可视化数据生成
│   ├── config/             # 配置管理
│   ├── utils/              # 工具函数
│   ├── main.py             # FastAPI 入口
│   ├── requirements.txt    # Python 依赖
│   └── .env.example        # 环境变量示例
│
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── api/            # API 客户端
│   │   ├── components/     # React 组件
│   │   │   ├── visual/     # 可视化组件
│   │   │   ├── ChatMessage.jsx
│   │   │   ├── RagSwitch.jsx
│   │   │   └── UploadComponent.jsx
│   │   ├── pages/          # 页面组件
│   │   │   ├── HomePage.jsx
│   │   │   ├── visual/     # 可视化页面
│   │   │   └── ErrorPage.jsx
│   │   ├── store/          # Zustand 状态管理
│   │   ├── styles/         # 样式文件
│   │   ├── App.jsx         # 主应用组件
│   │   ├── main.jsx        # 入口文件
│   │   └── router.jsx      # 路由配置
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
│
└── openspec/               # OpenSpec 规范文档
```

## 快速开始

### 1. 环境准备

确保已安装:
- Python 3.10 或更高版本
- Node.js 18 或更高版本
- npm 或 yarn

### 2. 后端设置

```bash
# 进入后端目录
cd backend

# 安装依赖
pip install -r requirements.txt

# 复制环境变量文件
cp .env.example .env

# 编辑 .env 文件，填入智谱 AI API 密钥
# ZHIPU_API_KEY=your_api_key_here

# 启动后端服务
python main.py
```

后端服务将在 http://localhost:8000 启动

API 文档: http://localhost:8000/docs

### 3. 前端设置

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 复制环境变量文件
cp .env.example .env

# 启动开发服务器
npm run dev
```

前端应用将在 http://localhost:5173 启动

### 4. 构建生产版本

```bash
# 前端构建
npm run build

# 构建产物在 dist/ 目录
```

## 使用说明

### 对话功能
1. 在首页对话区域输入物理问题
2. AI 会基于训练知识或知识库内容回答
3. 可以点击示例问题快速开始

### RAG 检索
1. 点击右侧 RAG 开关启用检索功能
2. 上传知识库文件 (.txt/.md/.pdf)
3. 启用后，AI 回复会包含上传资料的内容

### 可视化模块
1. 点击导航栏的「可视化」进入可视化首页
2. 选择「力学」或「电磁学」分类
3. 选择具体场景（平抛运动、电场线等）
4. 调整参数观察实时变化
5. 可导出当前配置为 JSON 文件

### 对话 + 可视化
1. 在对话中询问物理概念（如「平抛运动」）
2. AI 可能推荐相关可视化
3. 点击推荐按钮跳转到可视化页面

## 配置说明

### 后端配置 (.env)

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| ZHIPU_API_KEY | 智谱 AI API 密钥 | - |
| ZHIPU_MODEL | 使用的模型 | glm-4-flash |
| HOST | 服务器地址 | 0.0.0.0 |
| PORT | 服务器端口 | 8000 |
| CONTEXT_MEMORY_LENGTH | 上下文记忆轮数 | 5 |
| RAG_ENABLED | RAG 默认状态 | false |
| UPLOAD_MAX_SIZE_MB | 上传文件最大大小 | 10 |

### 前端配置 (.env)

| 配置项 | 说明 | 默认值 |
|--------|------|--------|
| VITE_API_BASE_URL | 后端 API 地址 | http://localhost:8000/api |
| VITE_ENABLE_RAG | RAG 功能开关 | true |
| VITE_ENABLE_VISUALIZATION | 可视化功能开关 | true |

## 扩展开发

### 新增可视化场景

1. **后端**: 在 `core/visual_gen.py` 添加数据生成函数
2. **后端**: 在 `api/visual.py` 添加 API 路由
3. **前端**: 创建新的可视化组件
4. **前端**: 在页面组件中注册新场景

### 接入具体 RAG 服务

1. 实现 `RAGInterface` 接口
2. 在 `config/settings.py` 配置 RAG 服务类型
3. 替换 MockRAG 为实际实现

## 许可证

MIT License

## 致谢

- 智谱 AI 提供 LLM 服务
- @zhama/a2ui 提供 A2UI Protocol 实现
- ECharts 提供图表渲染
