> Historical snapshot of `docs/engineering-blueprint/connection-map.md` · Record date 2026-12-14

# BlankPage 前后端连接图

2026-12-14 · 工程端只读审查 · [路线图](../Blueprint/2026-12-14-roadmap.md) · [发布清单](../Blueprint/release-review.md)

**36 个页面中，10 个页面的主要操作已接本地后端，2 个部分接入。** 另有 11 个未接、6 个使用静态课程、5 个仅本地交互、2 个关闭。Starlette 共 24 组显式方法与路径，其中 17 组有页面调用，6 组未见页面调用，1 组明确拒绝注册。未发现正常运行的前端用模拟接口返回业务结果。

本次仅核对源码与既有证据，未发请求、启动服务或重跑测试。已接表示找到从客户端到本地处理函数的对应关系，不代表完整验收或生产可用。全部 22 项保持 hold，Phase 44、19 暂停。下述缺口不授予实施、真实数据处置或上线权限。

## 页面与动作

按 [screens.ts](../../BlankPage-Web/frontend/src/screens.ts) 的 30 个固定 ID 和 [curriculum.ts](../../BlankPage-Web/frontend/src/curriculum.ts) 的 6 个章节展开。编号引用下表接口。按页面主要动作归类，共享会话检查与已登录 Creator 的 Task Tracker 不重复计入每页。入口分派见 [main](../../BlankPage-Web/frontend/src/main.tsx) 与 [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx)。已登录且已选项目时才有完整数据集和绘图操作。无项目或展示模式可能只出现禁用控件。

| 序 | 页面 ID | 连接 | 前端组件文件 | 操作、接口及边界 |
|---|---|---|---|---|
| 01 | `welcome` | 本地 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 登录、注册及 Frank 导航 |
| 02 | `sign-in` | 已接 | [session](../../BlankPage-Web/frontend/src/session.tsx) | 02、03 登录与会话恢复，预览模式禁用提交 |
| 03 | `register` | 关闭 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 表单不提交，01 明确拒绝开户 |
| 04 | `terms` | 关闭 | [main](../../BlankPage-Web/frontend/src/main.tsx) | 条款未发布提示，无同意版本或回执 |
| 05 | `conversation` | 未接 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | Frank 本地草稿，缺发送、附件、历史服务 |
| 06 | `course-prologue` | 静态 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 序章含导言，内置章节与草稿，未调用 05–07 |
| 07 | `course-history` | 静态 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 历史，内置章节与草稿，未调用 05–07 |
| 08 | `course-transistors` | 静态 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 晶体管，内置章节与草稿，未调用 05–07 |
| 09 | `course-digital` | 静态 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 数字技术，内置章节与草稿，未调用 05–07 |
| 10 | `course-memory` | 静态 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 存储器，内置章节与草稿，未调用 05–07 |
| 11 | `course-applications` | 静态 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 应用，内置章节与草稿，未调用 05–07 |
| 12 | `magazine` | 未接 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 文章占位，08 已存在 |
| 13 | `miru-intro` | 本地 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 介绍及工作区跳转 |
| 14 | `miru-chat` | 未接 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | Miru 本地草稿，发送及附件禁用 |
| 15 | `planning` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 计划草稿，未绑定任务或生成服务 |
| 16 | `plan-review` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 无版本校验、审批或执行请求 |
| 17 | `plan-status` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 控制、取消、修订和产物未接 |
| 18 | `workspace` | 已接 | [ProjectViews](../../BlankPage-Web/frontend/src/ProjectViews.tsx) | 03、09、12 列表与打开，未单独请求 11 |
| 19 | `create-project` | 已接 | [ProjectViews](../../BlankPage-Web/frontend/src/ProjectViews.tsx) | 03、10 创建项目并选中 |
| 20 | `workspace-history` | 部分 | [ProjectViews](../../BlankPage-Web/frontend/src/ProjectViews.tsx) | 03、09、12 按 last_opened_at 过滤重开，未恢复完整视图 |
| 21 | `dataset` | 已接 | [DatasetWorkspace](../../BlankPage-Web/frontend/src/DatasetWorkspace.tsx) | 03、13–17 上传、导入、检查，18 无按钮 |
| 22 | `project-files` | 已接 | [DatasetWorkspace](../../BlankPage-Web/frontend/src/DatasetWorkspace.tsx) | 03、13–17 同一组件，项目内列表与样本，非通用文件管理 |
| 23 | `models` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 无训练配置提交和模型目录请求 |
| 24 | `training-review` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 缺训练结果、指标和取消接口 |
| 25 | `bandgap-model` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 无模型运行接口，不能用 24 代替 |
| 26 | `prediction` | 未接 | [EngineeringViews](../../BlankPage-Web/frontend/src/EngineeringViews.tsx) | 缺保存模型的批量预测，提供分析器跳转 |
| 27 | `analyzer` | 已接 | [main](../../BlankPage-Web/frontend/src/main.tsx) | 23、24 材料、能谷与温度计算 |
| 28 | `graphs` | 已接 | [GraphWorkspace](../../BlankPage-Web/frontend/src/GraphWorkspace.tsx) | 03、13、17、19、20 选列、生成、预览与下载 |
| 29 | `task-panel` | 已接 | [TaskViews](../../BlankPage-Web/frontend/src/TaskViews.tsx) | 21 读取和过滤，不能创建任务 |
| 30 | `task-details` | 已接 | [TaskViews](../../BlankPage-Web/frontend/src/TaskViews.tsx) | 22 按任务 ID 读详情 |
| 31 | `settings` | 本地 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 模式、账户与管理导航 |
| 32 | `administration` | 未接 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 仅说明，缺管理身份校验、审核与恢复操作入口 |
| 33 | `api-management` | 部分 | [PlatformViews](../../BlankPage-Web/frontend/src/PlatformViews.tsx) | 23 只检查材料服务，未管理 AI 供应商 |
| 34 | `account` | 已接 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 03、04 只读用户名和退出，无资料编辑 |
| 35 | `mode` | 本地 | [PlatformScreen](../../BlankPage-Web/frontend/src/PlatformScreen.tsx) | 切换界面模式，不授予新权限 |
| 36 | `creator-confirm` | 本地 | [main](../../BlankPage-Web/frontend/src/main.tsx) | 确认弹窗与导航，无服务端角色变更 |

## 接口与处理函数

按 [Starlette 主入口](../../BlankPage-Web/backend/app.py) 挂载的路由统计，GET 自动附带的 HEAD 不另计。方法与路径同时匹配才计入。公开表示该处理函数未要求登录。会话表示从服务端确认用户，项目表示追加项目归属校验。写操作按 [common.py](../../BlankPage-Web/backend/api/common.py) 的 JSON 或显式 Origin 检查处理。前端还使用 [taskApi](../../BlankPage-Web/frontend/src/taskApi.ts) 和 [analyzerApi](../../BlankPage-Web/frontend/src/analyzerApi.ts)。

| ID | 方法及路径 | 后端处理函数 | 页面调用 | 权限 | 输入与输出 |
|---|---|---|---|---|---|
| 01 | `POST /api/accounts` | [create_account](../../BlankPage-Web/backend/api/session.py) | 关闭 | 同源 | 固定 403 registration_closed，不写账户 |
| 02 | `POST /api/session` | [start_session](../../BlankPage-Web/backend/api/session.py) | 已接 | 同源 | username、password → 用户摘要及会话 Cookie |
| 03 | `GET /api/session` | [read_session](../../BlankPage-Web/backend/api/session.py) | 已接 | 会话 | Cookie → user_id、username |
| 04 | `DELETE /api/session` | [end_session](../../BlankPage-Web/backend/api/session.py) | 已接 | 同源 | 撤销当前令牌并清 Cookie → signed_out |
| 05 | `GET /api/learning/curriculum` | [curriculum](../../BlankPage-Web/backend/api/learning.py) | 未接 | 公开 | 课程常量 → 标题、导言、章节及主题 |
| 06 | `GET /api/learning/progress` | [progress](../../BlankPage-Web/backend/api/learning.py) | 未接 | 会话 | 本人学习库 → chapter、positions、unlocked |
| 07 | `POST /api/learning/chapter` | [chapter_selection](../../BlankPage-Web/backend/api/learning.py) | 未接 | 会话 | chapter → 选章并返回进度，受解锁条件限制 |
| 08 | `GET /api/magazine` | [magazine](../../BlankPage-Web/backend/api/learning.py) | 未接 | 公开 | 已发布杂志及审核通过的共享趣闻 → magazines、fun_facts |
| 09 | `GET /api/projects` | [project_list](../../BlankPage-Web/backend/api/projects.py) | 已接 | 会话 | 本人项目 → 项目摘要数组 |
| 10 | `POST /api/projects` | [new_project](../../BlankPage-Web/backend/api/projects.py) | 已接 | 会话 | name、description → 新项目摘要，201 |
| 11 | `GET /api/projects/{project_id}` | [read_project](../../BlankPage-Web/backend/api/projects.py) | 未接 | 项目 | 项目 ID → 单项摘要 |
| 12 | `POST /api/projects/{project_id}/open` | [open_project](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | 更新打开时间 → 项目摘要和 workspace_view |
| 13 | `GET /api/projects/{project_id}/datasets` | [dataset_list](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | 项目 ID → 数据集摘要数组 |
| 14 | `POST /api/projects/{project_id}/datasets` | [upload_dataset](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | filename 查询参数、文件字节 → 数据集摘要，201 |
| 15 | `POST /api/projects/{project_id}/datasets/important` | [upload_important](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | 同 14，另存加密双版本及加密工作文件，201 |
| 16 | `POST /api/projects/{project_id}/datasets/import-materials` | [import_materials](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | materials.csv → 导入后的数据集摘要，201 |
| 17 | `GET /api/projects/{project_id}/datasets/{dataset_id}` | [inspect_dataset](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | 数据集 ID → 摘要、archive、inspection、最多 100 行预览 |
| 18 | `POST /api/projects/{project_id}/datasets/{dataset_id}/restore-working` | [restore_working](../../BlankPage-Web/backend/api/projects.py) | 未接 | 项目 | 本人补回缺失且版本匹配的加密工作副本 → restored |
| 19 | `POST /api/projects/{project_id}/graphs` | [chart](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | dataset_id、x、y、kind、可选 title → graph_id、download_url，201 |
| 20 | `GET /api/projects/{project_id}/graphs/{graph_id}` | [download_chart](../../BlankPage-Web/backend/api/projects.py) | 已接 | 项目 | graph_id → 项目 PNG 文件，no-store |
| 21 | `GET /api/tasks` | [task_list](../../BlankPage-Web/backend/api/projects.py) | 已接 | 会话 | 可选 project_id → 本人任务摘要列表 |
| 22 | `GET /api/tasks/{task_id}` | [read_task](../../BlankPage-Web/backend/api/projects.py) | 已接 | 会话 | task_id → 本人任务状态及审批状态等摘要 |
| 23 | `GET /api/materials` | [materials](../../BlankPage-Web/backend/app.py) | 已接 | 公开 | 材料参数表 → formula 和 valleys 列表 |
| 24 | `GET /api/bandgap` | [bandgap](../../BlankPage-Web/backend/app.py) | 已接 | 公开 | formula、valley、temperature → 参数及 bandgapEv |

## 存储、身份和数据流

| 流程 | 数据流和持久化 | 关键限制 |
|---|---|---|
| 登录与退出 | [会话服务](../../BlankPage-Web/backend/api/session.py)读取 accounts.json，令牌摘要与过期时间存入 sessions.sqlite3 的 web_sessions。浏览器使用 HttpOnly、SameSite=Lax、路径 /api 的 Cookie，HTTPS 时 Secure，时长 8 小时 | 客户端 localStorage 保存退出协调状态及[语言偏好](../../BlankPage-Web/frontend/src/language.tsx)。重要写入前复核当前会话，退出后撤销令牌。界面模式不等于账号权限 |
| 项目 → 数据集 | [项目服务](../../BlankPage-Web/backend/engineering_projects.py)写 engineering_projects。[数据服务](../../BlankPage-Web/backend/engineering_data.py)写 engineering_datasets 和 engineering_dataset_history。[SQLite](../../BlankPage-Web/backend/engineering_store.py)位于数据根 engineering.sqlite3，[工作目录](../../BlankPage-Web/backend/engineering_storage.py)按用户摘要和项目分隔 | 列表按本人过滤，详情复核项目、文件位置和内容摘要。普通上传不自动保存独立原件 |
| 重要上传 → 恢复 | [归档](../../BlankPage-Web/backend/engineering_archive.py)使用 Windows 服务账户 DPAPI，engineering_archives 保存原件和首个处理版本。新重要工作文件另行加密 | 服务账户可解密，旧文件、元数据和 PNG 不自动加密。18 要求同一用户和项目、文件缺失且摘要匹配，不提供通用快照恢复 |
| 数据集 → 图 | 17 读取数据，19 经 [dataset_charts](../../BlankPage-Web/backend/dataset_charts.py) 绘图，项目目录保存 graph ID 对应 PNG，20 读取文件 | 绘图后再次检查会话和项目。生成、读取与下载均有范围限制 |
| 工程任务 | [工程历史](../../BlankPage-Web/backend/engineering_history.py)读取 engineering_tasks。页面只消费任务摘要和详情 | [后端权限模块](../../BlankPage-Web/backend/engineering_permissions.py)已有操作权限及批准逻辑。未见上述 Web 路由提供计划批准、训练执行、任务写入或取消 |
| 学习与内容 | [学习进度](../../BlankPage-Web/backend/learning_memory.py)使用 accounts.learning.sqlite3 的 course_progress。[公开内容](../../BlankPage-Web/backend/blankpage_shared/published_content.py)读取 engineering_magazines、engineering_knowledge | 本地章节导航未消费后端解锁状态。接入前需核对章节 ID、访客行为、账号切换及公开字段范围 |
| 分析器 | [Varshni 计算](../../BlankPage-Web/backend/blankpage_shared/bandgap.py)读取 varshin_use.csv。导入项目材料使用另一份 materials.csv | 23 成功只证明材料列表可读，不能据此判断训练或 AI 可用 |
| 预览与日志 | [Diary](../../BlankPage-Web/backend/review_diary.py)使用 engineering_review_diary、engineering_previews，详见 [47 类资产清单](../Blueprint/bp-07-assets.md) | 未见页面路由触发周期补跑、日志到期或实际清理。重要上传按钮不授予清理权限 |

## 模拟、预览与本地证据

- [Phase 11](../Integration-and-UI-11/PHASE-11.md)采用请求拦截与合成数据。36 个页面 × 5 个视口给出 180 个渲染组合，包含分析器、连接检查和任务场景，不能推出 180 次接口验收。
- [导航回归脚本](../../BlankPage-Web/frontend/tests/navigation-regression.cjs)在测试中替代会话、任务和项目列表等响应。展示参数 `?preview=1` 切换部分组件和会话行为，不保证所有请求均被拦截。内置课程、未绑定草稿、禁用按钮均不计为 Mock API。
- [BP-01 复验](../Blueprint/2026-12-13-bp-01.md)使用临时数据根、合成账户、浏览器和真实本机 Starlette。已有登录、项目、数据集、绘图、下载、换号及退出证据。账户由夹具创建，公开注册未验证为可用。[第二轮回归](../Blueprint/2026-12-14-roadmap.md)中的恢复后 PNG 检查是后端测试，未复测浏览器下载。
- [Vite 配置](../../BlankPage-Web/frontend/vite.config.ts)将开发环境 /api 代理至本机 8000 端口。[Worker 源码](../../BlankPage-Web/deploy/src/worker.ts)没有允许重要上传 15 的 POST（匹配只读路径，预期 405），也没有恢复 18 的路径（预期 404）。01 仍拒绝注册。转发头列表未包含 X-BlankPage-Language，双语错误传递待核对。均为源代码判断，未探测线上环境。

## 待核对的连接与影响范围

1. **现有主流程**　保留登录 → 项目 → 数据集 → PNG → 重新打开项目的基线。区分 12 返回的视图与客户端实际恢复的状态。核对 15、18 的环境差异、恢复入口及版本限制，避免将重要上传降级为普通上传。
2. **已有服务未消费**　05–08 影响六个课程页面及杂志。11 可由项目列表和打开操作覆盖部分需求，需先判断是否需要独立详情请求。18 涉及数据集管理、归档和本人确认。
3. **缺少 Web 操作**　Frank、Miru 尚缺发送、上下文、历史及失败处理。计划、模型、训练和预测缺少贯通的提交、授权、执行及结果读取链。21、22 只读，不应作为执行成功的依据。
4. **独立治理条件**　注册依赖条款核准、版本化同意及单独发布授权。管理、供应商设置和真实训练各有独立权限条件。尚不能将注册 → AI → 项目保存 → 重开列为已通过场景。视觉、真实设备与产品验收另行记录。
