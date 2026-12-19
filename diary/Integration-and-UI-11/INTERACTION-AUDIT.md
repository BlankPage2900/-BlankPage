> Historical snapshot of `BlankPage-Web/INTERACTION-AUDIT.md` · Record date Unknown

# Phase 9 · 完整交互关系审计

目标为核对现有控件与目的地、识别服务接线缺口并记录测试证据。审计范围是 BlankPage-Web 的 React 页面、路由、API 客户端、Starlette 路由和 Cloudflare Worker。相同组件生成的控件放在同一行时，逐一列出标签或具体集合。通过表示该动作已在浏览器观察到。已实现表示代码存在、但该动作尚未逐项在浏览器确认。阻塞表示当前页面不能完成对应业务动作。部分表示局部 UI 有效而完整业务仍未接通。

## 入口、导航与演示

| ID | 来源 | 控件 | 动作／目的地 | 依赖 | 状态／证据 |
| --- | --- | --- | --- | --- | --- |
| N01 | 页首 | BlankPage | Welcome | 前端路由 | 已实现 |
| N02 | 手机侧栏 | Navigation | 展开、滚动与收起侧栏；选择入口后自动收起 | 前端状态 | 通过，Phase 8 |
| N03 | Frank | Conversation | 打开 Frank Conversation | 前端路由 | 已实现。默认页面已打开，侧栏点击未单独复测 |
| N04 | Frank | Learning Mode | 展开或折叠，不自动进入章节 | 前端状态 | 通过，Phase 3 |
| N05 | Frank 课程 | 序章、历史与基础、晶体管、数字半导体、记忆体、各种应用 | 对应课程页面 | 内置原课程 | 历史章侧栏选择通过；六个页面均在 Phase 9 演示打开 |
| N06 | Frank / Miru | Fun Fact Magazine | 共用 Magazine，保留导航环境 | 前端路由 | 两个入口通过，Phase 3 |
| N07 | Miru | Creator Mode | Miru 介绍 | 前端路由 | 通过，Phase 3 |
| N08 | Miru | Database | Project Directory | 前端路由；项目数据另见 D01 | 导航通过，Phase 3 |
| N09 | Miru | Dataset、Models、Predictions、Graphs | 各自独立页面 | 前端路由 | 四项导航通过，Phase 3 |
| N10 | Miru | Task Panel | 任务列表 | 前端路由；内容见 T03 | 通过，Phase 7／8 |
| N11 | 全局 | API Management、Mode Changer、Settings、Account | 各自的设置、切换或账号页面 | 前端路由 | 前三项通过；Account 页面可达，工具栏点击尚未逐项复测 |
| N12 | 浏览器 | 后退、前进 | 恢复来源页面、模式及任务 ID | 浏览器历史 | 通过，Phase 5／7 |
| N13 | 演示 | Jump to screen | 选择注册表中任一页面 | 页面注册表 | 已实现，下拉直达未逐项复测 |
| N14 | 演示 | 左／右键 | 顺序切页及边界循环 | 页面注册表 | 36 个页面依次可达，Phase 9；本轮未单独验证首尾循环 |
| N15 | 演示 | Previous、Next | 上一页、下一页 | 页面注册表 | 已实现；本轮未确认两个按钮各自的目的页 |
| N16 | 演示 | Play、Pause | 开始或停止定时切页 | 前端计时器 | 按钮状态切换通过，自动推进与暂停后的时序未完整验证 |
| N17 | 演示 | Exit preview | 返回普通应用 | 相对链接 | 已实现，未复测 |

## 账号、设置、AI 与学习

| ID | 来源 | 控件 | 动作／目的地 | 依赖 | 状态／证据 |
| --- | --- | --- | --- | --- | --- |
| A01 | Welcome | Sign In、Register | 打开对应表单 | 前端路由 | 已实现；页面可达 |
| A02 | Sign In / Register | Username、Password、Confirm password、同意条款 | 输入及本地必填属性 | 浏览器表单 | 已实现，未浏览器逐项验证 |
| A03 | Sign In / Register | Sign In、Create Account 提交 | 登录或创建账号 | `/api/session`、`/api/accounts` | 阻塞，API 已存在，提交按钮禁用 |
| A04 | Sign In / Register | Register、Sign In 互换、Back | 到另一表单或 Welcome | 前端路由 | 已实现 |
| A05 | Register / Terms | Terms & Conditions、Close | 打开条款并返回原表单 | 前端路由；条款内容待确认 | 已实现，未验证 Close 保留输入 |
| A06 | Account | Username、Sign out | 读取账号和登出 | `GET/DELETE /api/session` | 阻塞，React 未接线 |
| A07 | Account / API Management / Settings | Back | 返回进入设置前的工作页面 | 浏览器导航状态 | Settings 返回通过，Phase 5；Account 和 API Management 各自返回未复测 |
| A08 | Settings | Open Frank、Open Miru、Open account | 原 Frank 页面、Creator 确认、账号页 | 前端模式与路由 | 已实现，未逐项复测 |
| A09 | Settings / Administration | Open administration、Back to Settings | 管理、审核、恢复说明及返回 | 前端路由 | 通过，Phase 3／5 |
| A10 | Administration | 管理、Review、Recovery | 已预留说明；实际管理员操作待接入 | owner、审核、恢复服务 | 阻塞；未提供可执行按钮 |
| A11 | Mode Changer | Conversation Mode、Learning Mode | Frank 对话或上一章节 | 前端模式状态 | Conversation 切换通过，Phase 3；Learning 恢复上一章未单独复测 |
| A12 | Mode Changer / Creator 确认 | Creator Mode、Confirm、Cancel | 打开确认、切换 Miru 或恢复来源 | 前端模式与历史 | 确认通过，Phase 3；确认页取消通过，Phase 5 |
| A13 | Mode Changer | Cancel | 返回打开切换器前的页面 | 浏览器导航状态 | 已实现，区别于 Creator 确认页取消 |
| A14 | API Management | Check connection | 读取材料目录、报告数量或错误 | `GET /api/materials` | 正常连接与 12 项材料通过，Phase 5；该页面自己的错误提示未独立复测 |
| F01 | Frank 对话 | Recent conversations、New Conversation | 展开历史区、清空本地草稿 | React 草稿；历史会话 API | 部分，仅本地折叠和清空 |
| F02 | Frank 对话／课程、Miru Chat | Ask Frank / Ask Miru、Send | 本地编辑草稿、发送及写入会话 | AI、会话、课程评估 | 部分，草稿可编辑，Send 禁用 |
| F03 | 课程 | 章节内容、学习进度与解锁 | 阅读原内容；按账号保存进度 | 课程和进度端点、评估 | 部分，静态内容可达，进度未接入 UI |
| F04 | Magazine | Back | 返回原 Frank／Miru 页面 | 页面来源状态 | Miru 返回通过，Phase 3；Frank 返回未单独验证 |
| F05 | Magazine | 文章与 Fun Facts | 渲染发布内容 | `GET /api/magazine` | 阻塞，端点存在，React 未接线 |
| M01 | Miru 介绍 | Get started、Open Workspace、Back to Frank | Chat、项目目录、原 Frank 页面 | 前端路由 | 已实现，未逐项复测 |
| M02 | Miru Chat | Enable Miru chat | 显示本地草稿输入 | 本地状态；真实授权待接入 | 部分，不会授予服务端权限 |
| M03 | Miru Chat | Task Planning | 打开规划页面 | 前端路由 | 已实现 |

## 项目、数据与科学工具

| ID | 来源 | 控件 | 动作／目的地 | 依赖 | 状态／证据 |
| --- | --- | --- | --- | --- | --- |
| D01 | Project Directory | Start a New Project、Workspace History | 打开创建或历史页面 | 前端路由 | 已实现；页面可达 |
| D02 | Project Directory | Open workspace | 打开已选项目 | 项目读取和 open API | 阻塞，目录及打开按钮未接线 |
| D03 | Create Project | Project name、Description、Create Project | 编辑并创建项目 | `POST /api/projects` | 部分，字段可编辑，提交禁用 |
| D04 | Create Project | Back to Workspace | 返回目录 | 前端历史 | 已实现 |
| D05 | Workspace History | Reopen、Restore、Don’t Restore | 恢复项目，或放弃并返回目录 | 保存的项目和历史；返回为前端 | 部分，前两项禁用，Don’t Restore 已接线 |
| D06 | Dataset / Project Datasets | Saved dataset、Use project file | 选择并使用已保存数据集 | 项目数据集 API | 阻塞，控件禁用 |
| D07 | Dataset / Project Datasets | Project datasets、Back to Dataset | 双向跳转 | 前端路由 | 已实现 |
| D08 | Dataset Import | Import dataset、Upload a dataset | 折叠表单、选择 CSV/TSV/JSON/XLSX 并显示文件名 | 浏览器文件控件 | 已实现，选择实际文件未复测 |
| D09 | Dataset Import | Add uploaded dataset、Add BlankPage materials dataset | 上传或导入公开材料数据 | Phase 6 数据集 API | 阻塞，API 已存在，按钮禁用 |
| D10 | Dataset | Column details、Quality checks | 展开检查区域 | 前端折叠；实际结果依赖 inspection API | 部分，内容区域已存在，真实结果未接线 |
| D11 | Dataset | Create version without duplicate rows | 创建去重派生版本 | 预处理、确认与权限 API | 阻塞 |
| L01 | Models | Project dataset、Target column、Feature columns、Model type | 配置模型 | 数据集目录、模型目录、字段 API | 阻塞，选择器禁用 |
| L02 | Models / Band-gap Model Run | Training parameters | 展开参数区 | 前端折叠；参数契约 | 部分，尚无估计器参数输入接线 |
| L03 | Models / Band-gap Model Run | Review training plan、Confirm request and review parameters | 创建真实训练计划 | 模型训练与确认 API | 阻塞，两项禁用 |
| L04 | Models | Training review and results、Band-gap model run | 打开已有结果／模型页面 | 前端路由 | 已实现，页面可达 |
| L05 | Training Review / Band-gap Model Run | Back to Models | 返回模型页 | 前端历史 | 已实现 |
| L06 | Training Review | Confirm & Run | 提交已确认的训练 | 训练 worker 与审核 API | 阻塞 |
| R01 | Prediction | Saved model run、Prediction dataset、Run dataset prediction | 选择模型和数据并执行推理 | 保存模型和预测 API | 阻塞 |
| R02 | Prediction / Band Gap Analyzer | Use the Varshni equation、Back to Predictions | 双向跳转、保留分析器结果 | 前端历史、已挂载分析器 | 通过，Phase 5 |
| R03 | Analyzer | Material、Valley、Temperature (K) | 依材料更新 valley，录入温度 | `GET /api/materials`、React 表单 | 默认材料／valley 和 300 K 流程通过；切换各材料与 valley 未逐项验证 |
| R04 | Analyzer | Calculate | 显示真实带隙结果或错误 | `GET /api/bandgap` | 浏览器通过，GaAs 返回 1.4225 eV；负温度 HTTP 422 早期已测 |
| R05 | Analyzer | Retry loading materials | 请求失败时禁用计算，重试后恢复 | `GET /api/materials` | Phase 9 浏览器通过：隔离实例首次 503，重试 200，随后真实计算显示 1.4225 eV |
| G01 | Graphs | Graph source、Chart type、Chart settings | 选择来源和图形类型、折叠设置 | 浏览器控件 | 部分，本地控件可用；无真实资源绑定 |
| G02 | Graphs | Source data、X axis、Y axis、Generate and save graph | 选择实际数据、保存和下载 PNG | 数据及图表 API | 阻塞，控件禁用；Phase 6 数据集出图和下载已在 API 层验证 |

## 任务

| ID | 来源 | 控件 | 动作／目的地 | 依赖 | 状态／证据 |
| --- | --- | --- | --- | --- | --- |
| T01 | Miru 侧栏 | Task Tracker | 优先显示正在执行的任务；点击打开该任务详情 | `GET /api/tasks` 与认证 | 通过，Phase 7 隔离会话及自动刷新；未登录提示通过 |
| T02 | Task Panel | Task Planning、Plan Status and Controls | 打开规划或执行状态界面 | 前端路由 | 已实现，页面可达；执行未接入 |
| T03 | Task Panel | Refresh tasks、Task status 的 All／Active／Completed／Incomplete | 读取账号任务、选择分组 | `GET /api/tasks` 与认证 | 真实列表、All 和 Completed 已验证；Active／Incomplete 与手动刷新未逐项复测 |
| T04 | Task Panel | 任务标题 | 打开对应 Task Details | 任务 ID 与认证 | 通过，Phase 10 从列表打开了指定已完成任务并核对了任务 ID |
| T05 | Task Details | Back、Refresh task、Open Task Panel（无 ID 时） | 返回来源、刷新记录、选择任务 | 浏览器历史、`GET /api/tasks/{id}` | Back、Refresh 通过；无 ID 引导可见，按钮未复测 |
| T06 | Task Planning | Plan project、Dataset for the plan、Model for the plan、Plan | 选择规划资源或已批准计划 | 项目／模型和任务工作服务 | 阻塞，控件禁用 |
| T07 | Task Planning | Engineering task、Draft task plan | 输入目标并生成计划 | Miru 规划 API、Gemini | 部分，草稿可编辑，提交禁用 |
| T08 | Task Planning | Plan review、Plan status、Back | 打开审核、状态或返回来源 | 前端路由 | 已实现，页面可达；返回路径未逐项复测 |
| T09 | Plan Review | Approve and run plan、Discard draft、Back to task planning | 审批执行、丢弃草稿或返回 | 审批服务；返回为前端 | 部分，审批与丢弃禁用，返回已接线 |
| T10 | Plan Status | Approved plan、Current plan、Execution controls、Plan revision、Requested changes | 选计划、折叠面板、编辑修订草稿 | 工作状态／浏览器控件 | 部分，计划选择禁用，折叠和草稿输入存在 |
| T11 | Plan Status | Pause、Resume plan、Cancel plan、Review retry | 控制或重试执行 | 任务 worker、审批和状态 API | 阻塞，全部禁用 |
| T12 | Plan Status | Allow pause for revision、Keep original plan running、Draft revised plan、Approve revised plan and resume、Discard revision | 处理计划修订 | 任务和修订 API | 阻塞，全部禁用 |
| T13 | Plan Status | Back | 返回来源页面 | 浏览器历史 | 已实现，未单独复测 |

## 测试记录与后续范围

- 当前 TypeScript 和 Vite 生产构建通过。Chrome 从 Welcome 用右键逐页访问了全部 36 个演示条目。该检查覆盖页面可达，不等于每个控件均通过。
- Phase 9 在临时的隔离 Starlette 实例中验证分析器重试。第一次材料请求特意返回 503，点击 Retry 时由既有真实材料处理函数返回 200，再通过原预测路由算出 GaAs 1.4225 eV。测试实例已关闭，故障注入没有进入应用代码或主数据目录。
- API 存在但界面仍未接线的优先项包括账号／会话、课程进度与公开杂志、项目目录与数据集、以及数据集 PNG。训练、保存模型推理、真实 AI 会话和任务执行控制还需要后端实现与验证。
- 本轮仅新增审计表并更新集成报告。没有应用代码、依赖、原项目或 Git 状态变化。完整浏览器和构建报告仍由 Phase 10 完成，须明确批准后开始。
