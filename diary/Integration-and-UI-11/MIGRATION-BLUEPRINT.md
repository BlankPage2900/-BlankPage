> Historical snapshot of `BlankPage-Web/MIGRATION-BLUEPRINT.md` · Record date Unknown

# Phase 2 · BlankPage-Web 迁移蓝图

## 范围与结论

只读迁移源为已确认的 `[user-home]\OneDrive\teachsemin_copy`。`semiconductor 1` 是另一份项目，本阶段未读取或改动。唯一工作目录是 `BlankPage-Web`。继续采用现有 React + TypeScript + Vite 前端、Starlette 后端和 Cloudflare 入口。下表中的目标模块与新端点均为规划，现阶段只存在已列明的接口。

对照以源项目的页面分派、业务函数、任务分派、数据库定义、课程和测试为依据。已比对两端的 `blankpage_shared/bandgap.py`、`blankpage_shared/__init__.py` 和 `varshin_use.csv`，三者逐字节一致。对源 Python 课程常量做静态解析后，课程名称、介绍和六个章节内容也与现有 `curriculum.ts` 完全一致。保留现有预测和课程界面，分别接入现有计算逻辑和计划中的课程服务。

## 功能对应表

| 原项目功能与入口 | BlankPage-Web 对应位置 | 后端连接与保留要求 | 当前状态 |
| --- | --- | --- | --- |
| 欢迎、登录、注册、登出、用户资料 · `web_app.py`、`accounts.register_user/login_user` | Welcome、Sign In、Register、Account；保留现有 Terms 入口，条款文案待确认 | 复用账号验证和密码哈希，新增会话接口。用户身份来自服务端会话 | 欢迎和表单已存在。账号服务未接入 |
| 模式切换、Creator 确认 · `web_app.py`、`engineering_mode.py` | Mode Changer、Settings、Creator 确认；保留右上角全局入口 | 模式切换保留工作状态。AI 同意及权限保留在服务端 | React 界面已存在。模式导航按原路线在 Phase 3 整理 |
| Frank 对话、新建与历史、材料资料、带隙、绘图 · `learning_ui.py`、`learning_main.handle_message`、`learning_teacher.learning_func` | Conversation，现有底部 composer、历史和图表区域 | `learning_llm.ask_llm` 和原工具注册；服务端返回回复和授权图表 ID | 对话界面存在。发送、历史恢复、工具与附件待接入 |
| 课程、序章解锁、章节、测验、进度 · `learning_curriculum.CHAPTERS`、`learning_teacher.assess_topic`、`learning_memory.py` | Frank → Learning Mode → 原有六个材料入口 | 保留现有课程内容，服务端课程 API 提供章节、真实解锁状态、评估与按账号保存的进度 | 静态内容一致。状态和评估待接入 |
| Fun Fact Magazine、知识内容、稿件版本与审核、贡献者 · `published_content.py`、`engineering_magazine.py`、`engineering_knowledge.py`、`engineering_contributor.py` | 两种模式共享 Magazine。作者与管理员功能落点待确认 | 公开读取只返回已发布项目；草稿、审核、版本、贡献记录保留原角色限制 | 阅读入口已存在。发布和管理 API 未接入 |
| Miru 介绍、Chat、外部服务授权 · `engineering_mode._render_miru_chat`、`engineering_permissions.authorize_external_tool` | Creator Mode → Miru Chat | 保留入门状态、出站 Gemini 同意和数据访问限制，消息走服务端 | 界面存在。会话、模型调用和真实授权未接入 |
| 项目目录、新建、打开、切换、关闭、恢复 · `engineering_projects.py`、`engineer_workspace.py`、`engineering_project_browser.py` | Miru → Database／项目目录、Create Project、Workspace History | 以同一项目 ID 串联数据集、模型、预测和图表，保存原 workspace view | 已有目录与历史界面。数据未接入；Database 是否还包括其他视图待确认 |
| 数据导入、平台材料、预览、质量、派生版本、历史 · `engineer_files.py`、`engineering_data.py`、`engineering_workspace_tools.py` | Miru → Dataset、Project Datasets | 复用 CSV/TSV/JSON/XLSX 解析、资源校验、指纹、原始数据保护及版本流程 | 可选择本地文件。上传和处理未接入 |
| 模型训练、参数、确认、进度、结果、验证指标 · `engineering_models.py`、`engineer_data_workflow.py` | Miru → Models、Training Review、Band-gap Model Run | 使用原 estimator 配置、训练确认、校验、工作进程、结果和产物保存 | 表单与结果区域存在。执行未接入 |
| 保存模型预测与 Varshni · `engineer_predictor.predict_dataset`、`bandgap.predict_bandgap_varshni` | Miru → Predictions → Saved Model／Band Gap Analyzer | 已验证的 Varshni 逻辑与接口保留。新增项目模型推理，复用已有校验和输出 | Varshni 已接入。项目模型预测待接入 |
| 图表、数据源、散点／折线／柱状、保存和 PNG 下载 · `engineer_graphs.py`、`material_plot.py` | Miru → Graphs；Frank 聊天附件 | 复用绘图与保存逻辑。下载受项目／账号权限约束 | 图表配置存在。生成与下载待接入 |
| 草稿、审核、批准、运行、暂停、恢复、取消、重试、修订 · `engineer_planning.py`、`engineer_plan_ui.py`、`engineer_task_control.py` | Task Planning、Review、Plan Status；Miru Task Panel 和底部 Task Tracker | 同一任务记录驱动两处，Tracker 读当前任务，Panel 查任务列表及详情；保持确认流程和恢复语义 | 已有规划与详情面板。真实任务状态未接入 |
| 权限与操作限制、统一历史、审计、私有记忆 · `engineering_permissions.py`、`engineering_history.py`、`engineer_memory.py`、`learning_profile.py` | 作为 Settings、Account、Task Panel 和服务层的现有流程支撑 | 每次操作校验角色、项目和资源所有权。保留限制、同意、审计和私有数据访问 | 服务未接入。具体管理界面待产品确认 |
| 应急、恢复、备份与通知 · `engineering_emergency.py` | 管理员操作，页面入口待确认 | 保留 owner 角色、确认、恢复令牌和可选 SMTP。真实恢复由批准的管理流程执行 | 未接入。先验证原行为及权限，保留迁移项 |
| API Management · BlankPage-Web 已有 | 保留右上角 API Management | 保持现有材料接口连接检查。Gemini 配置在服务端，BYOK 和本地 AI 配置不在已实现范围内 | 分析器连接检查已实现 |

## 文件迁移决策

“直接复用”表示先保留行为和函数签名，仍需通过独立目录导入与回归检查。“适配”表示将浏览器接口接到原有核心，避免产生第二套算法。

| 分类 | 文件／模块 | 后续动作 |
| --- | --- | --- |
| 保留现有，已比较 | Web `backend/blankpage_shared/{bandgap,__init__}.py`、`backend/varshin_use.csv` | 唯一计算实现和系数来源。Frank 的同类工具复调此模块 |
| 保留现有，已比较 | Web `frontend/src/curriculum.ts` 与源 `learning_curriculum.py` | 现有 UI 继续可用。接入课程服务时选定一个课程内容源，Python 课程规则以原模块为起点。前端再从 API 或该源生成的资源读取 |
| 保留现有 | `frontend/src/{main,PlatformScreen,PlatformViews,EngineeringViews}.tsx`、`screens.ts`、`styles.css`、Vite、`backend/app.py`、`deploy/src/worker.ts` | 保留工作台、视图、34 屏注册表及预览。按原阶段改导航和连接层。扩展同一个 Starlette 应用及 Worker |
| 直接复用候选 | `blankpage_shared/{accounts,material_data,material_lookup,material_plot,published_content}.py`、`learning_{main,teacher,llm,memory,files,profile,analyzer,data,predictor,plotter}.py` | 识别真实调用者，原核心逻辑迁入后端。验证素材路径、用户上下文及 Frank 工具适配器 |
| 直接复用候选 | `engineering_{data,projects,store,storage,permissions,executor,history,knowledge,magazine,contributor,emergency}.py`、`engineer_{predictor,planning,task_control,memory}.py` | 优先保留 Python 依赖结构；账户、SQLite 与文件根目录由新后端配置；服务端 API 传递请求者身份和项目上下文 |
| 适配混合模块 | `engineering_models.py`、`engineer_data_workflow.py`、`engineer_graphs.py`、`engineering_workspace_tools.py`、`engineer_files.py`、`engineering_mode.py` | 分离 Streamlit 渲染与训练、预测、PNG、上传、数据检查、Miru 聊天服务。保留训练参数校验、结果形状、确认和任务控制 |
| 适配配置 | `blankpage_shared/gemini.py`、两端依赖文件、源部署配置 | 改用服务端环境变量，取消对 Streamlit secrets 的回退依赖。保留现有 Vite、Docker 与 Cloudflare 入口 |
| 重新设计边界，保留现有界面 | `web_app.py`、`blank_page_ui.py`、`learning_ui.py`、`engineer_workspace.py`、`engineer_plan_ui.py`、`engineering_project_browser.py` | Streamlit 布局、session_state、表单回调转换为现有 React 界面、客户端导航、服务端会话与 API。此处的重新设计限接口和状态边界 |
| 兼容与回归范围 | `enginering_excutor.py`、`diary.py`、源 `tests/` | 拼写旧模块已证实为 `engineering_executor` 的 shim，检查引用后只留一个分派器。确认 diary 的实际调用及隐私要求。保留可脱离 Streamlit 的回归；UI 测试换为 React/浏览器验证 |

## 目标目录与连接

```text
BlankPage-Web/
  frontend/                # 保留现有 Vite 应用、组件和演示
    src/                   # 现有页面与共享 HTTP 客户端
  backend/
    app.py                 # 唯一 HTTP 入口
    api/                   # 按服务拆分路由与契约，按阶段新增
    blankpage_shared/       # 已有科学代码；逐步迁入确认可复用的共享模块
    <原业务模块>           # 优先保留可复用模块路径与引用
    varshin_use.csv         # 保持现有内置路径
    materials.csv           # 材料服务接入时，复制经过比较的公开资源
    requirements.txt
    Dockerfile
    tests/                 # 已迁入功能的回归
  deploy/                  # Cloudflare 同源反向代理和部署配置
  artifacts/               # 已忽略的检查点或本地生成文件
```

浏览器从同一来源获取 React 并调用相对路径 `/api/…`。开发环境沿用 Vite 代理。部署时沿用 Cloudflare 路由到 BlankPage-Web 内的 Python 镜像，由同一个 Python 应用访问持久化存储和已授权外部服务。部署引导需覆盖两个进程的统一项目启动流程。运行时路径和依赖只指向 BlankPage-Web、配置的数据卷与声明过的服务。

| 接口范围 | 提案与兼容要求 |
| --- | --- |
| 现有 public GET | `/api/materials` 的列表字段 `formula`、`valleys` 保持；`/api/bandgap` 的 `formula`、`valley`、`temperature` 输入及 `bandgapEv` 返回保持，继续验证 HTTP 422 和 `error` |
| 会话与学习 | 提案 `/api/session`、`/api/accounts`、`/api/frank/…`、`/api/learning/…`、`/api/magazine/…`。登录后服务端从会话解析请求者，浏览器不传可用于冒认的账号 ID；历史、进度和附件服务依原权限 |
| 项目资源 | 提案 `/api/projects/{projectId}/…`，包含 datasets、models、predictions、graphs。上传大小与格式验证、数据集 hash、模型/项目权限校验，错误反馈到原表单 |
| Miru 与任务 | 提案 `/api/miru/…`、`/api/tasks/…`。草稿与执行分开，审批后返回任务 ID；状态从服务端持久化记录更新。长时训练和执行沿用检查点及任务进程；重试和重复确认以任务 ID 及状态防止重复运行 |
| 错误与部署边界 | 新接口逐项约定方法、状态、响应契约。Worker 当前只允许两个 GET/HEAD，并且只转发方法。新增会话、上传、任务、下载时只开放相应路径和方法，转发必要的 body、cookie 和授权响应头，确保私有响应不被缓存。依现有 UI 显示等待、错误、空状态和真实结果 |

## 数据、依赖与风险

| 项目 | 决策与验收点 |
| --- | --- |
| 材料数据 | Varshni CSV 已验证一致。源 `materials.csv` 是独立材料表，接入前核对列、来源和原查找逻辑。Matminer 的 `boltztrap_mp`、`expt_gap_kingsbury` 走明确的下载或受控缓存，记录资源版本并验证冷启动及离线范围 |
| 用户数据、模型、图表 | 区分公开资源与私有运行数据。账号 JSON、SQLite、上传、模型、图表留在授权数据卷，默认新实例用新存储。导入真实历史记录需要单独的范围确认、备份和迁移验证。只加载应用产生或获授权的可信模型文件，核对特征、版本、路径、权限及预测一致性 |
| Python 原生依赖 | 当前运行环境的 scikit-learn 1.5.2 低于声明下限；干净环境安装成功，Windows Application Control 阻止 1.10.0 的原生模块。先在目标镜像／获准环境验证依赖与数值，确认可用版本，再收敛范围。按需要引入 NumPy、Matplotlib、XGBoost、Matminer、Google Gen AI、python-dotenv；XLSX 可选 openpyxl。检查源 setuptools 约束的实际必要性 |
| Streamlit 耦合 | 检查 `st.session_state`、缓存、环境回退、上传对象、UI 回调和进程启动。用服务端会话、显式参数与持久化状态替代。增加脱离源目录和 Streamlit 的导入／启动门槛 |
| 配置与机密 | 秘钥与邮件配置由部署环境注入。分别配置账号存储、工程 SQLite/数据根、Matminer 缓存、Gemini 与可选 SMTP。配置文档只列变量名。维护已有项目、角色、审批及恢复限制 |
| 部署与恢复 | Worker 类型检查和本地 API 测试此前已通过。实际 Cloudflare 转发、私有 API、持久化和任务重启恢复待验证。测试真实的浏览器调用、异常及任务重启后状态 |
| 功能遗漏与 UI 偏差 | 用上面的功能表和既有 `MIGRATION.md` 对照每轮提交。来源有服务但没有对应运行界面的功能保持登记，需确认入口。保留右上角控件、双导航环境、底部 composer 与已批准的视觉结构 |

## 原 Phase 0–10 执行路线与验收门槛

| 阶段 | 后续交付 |
| --- | --- |
| 0 · 仓库检查 | 已报告分支、未跟踪文件和集成来源 |
| 1 · 安全集成与基线验证 | 已建并校验 checkpoint，已验证现有 build 和 Varshni 合同，记录 Windows 与浏览器检查缺口 |
| 2 · 页面和功能盘点／架构蓝图 | 本文件。先审核功能、复用、数据边界和风险 |
| 3 · 导航架构 | 仅在审批后实现 Frank/Miru 独立导航、唯一学习文件夹、共享 Magazine、独立 Task Panel／Tracker。继续保留现有界面 |
| 4 · 页面与功能集成 | 确认并分批把既有视图连接到明确服务契约。以实际可用接口为准 |
| 5 · 交互关系实现 | 按控件、菜单、对话框、表单、状态恢复逐一接线，记录阻塞项 |
| 6 · 后端集成 | 迁入已经确认的业务模块和资源、扩展 Starlette 和 Worker，验证从独立 BlankPage-Web 启动。与 Phase 4/5 的真实服务缺口在阶段报告中明确 |
| 7 · Task Tracker 与 Task Panel | 在同一持久化任务服务上验收实时状态、历史、筛选、控制与恢复 |
| 8 · 响应式与体验 | 检查桌面、窄桌面、平板及移动端，验证会话历史滚动、composer 与导航 |
| 9 · 交互关系审计 | 逐项记录页面、控件、真实动作、目的地、依赖和测试结果 |
| 10 · 浏览器验证与报告 | 覆盖页面、权限、账号隔离、真实数据加载、模型、数值、图表及错误处理 |

如 Phase 4/5 的验收必须依赖尚未迁入的 Phase 6 服务，先把技术依赖与影响写入当期报告，由产品方批准是否调整顺序。本蓝图保留原编号和审批门槛。

## 本阶段检查与审批点

- **检查过的文件**：确认源的入口、已列业务模块签名和配置引用、依赖与测试文件目录；BlankPage-Web 的页面注册、课程、分析器、Starlette、Worker、依赖文件和既有 checkpoint。
- **实际结果**：三项 Varshni 文件 hash 和课程静态内容相符，checkpoint SHA-256 仍与记录一致。Git `main` 仍在原始提交。未运行新应用、浏览器或源回归测试。
- **变更**：只创建本报告。无代码/数据移动、复制、删除或依赖安装，无 Git 写操作。两个原项目目录均未修改。
- **需审核的设计选择**：确认 Miru 的 Database 是否为现有项目目录及其元数据入口；确认管理员、审核与恢复功能的可见入口；未来如需导入真实账号、SQLite、模型或上传，另行确认范围。审批通过前停在 Phase 2。
