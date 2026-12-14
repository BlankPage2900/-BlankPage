# Phase 21 — Authentication & Session Integration Planning

2026 年 12 月 13 日 · 只读技术规划与风险评估 · 待 Owner 审阅

**建议先接通已有账户登录、身份恢复、登出和只读任务，再接项目、数据集与 PNG。** 沿用服务端会话和同源 Cookie，保留固定 8 小时有效期。注册单列审批，条款未发布期间保持关闭。首个验收目标是同一浏览器换人使用时，后一位用户看不到前一位的任何工作内容。

本报告只依据当前源码、既有验证记录及公开防御指南。未运行应用、测试或业务请求，未读取账户文件、环境值、凭证或会话数据库。所有流程变更和测试均为提案。Phase 19 继续暂停。

## 1. 当前架构与证据等级

实线表示当前代码路径，虚线表示缺失的前端调用。代理路径为仓库内定义，部署状态未知。

```mermaid
flowchart LR
  A[React 登录与账户页] -. 未接线 .-> W[同源 API 入口 / Worker]
  B[Task Panel 与详情] -->|GET| W
  C[项目 数据集 图表页] -. 未接线 .-> W
  W -->|允许的方法和路径| S[Starlette]
  S --> I[会话与身份解析]
  I --> U[账户文件]
  I --> Q[SQLite 会话摘要和过期时间]
  S --> P[项目 数据集 任务 图表]
  P -->|逐次解析用户| I
  P --> D[工程记录与用户项目文件]
```

| 能力 | 已实现 | 当前 React 接线 | 历史实际验证 | 尚未验证 |
|---|---|---|---|---|
| 注册、登录 | API、表单、密码确认提示 | 提交被阻止，按钮禁用 | 本地合成账户注册、重复拒绝、登录 | 正常页面提交、条款确认、真实浏览器经代理建会话 |
| 身份恢复、撤销 | 服务端查询和删除当前会话 | 账户资料、登出及启动恢复未接入 | 本地 HTTP 查询和登出 | 刷新、过期、断网、并发切换和历史恢复 |
| 任务 | 用户列表、详情、筛选和轮询 | 已接线，进入 Creator 模式即可能读取 | 隔离登录会话下 Chrome 筛选、详情、轮询、排除另一账户记录；匿名 401 提示 | 从正式登录页进入任务、退出清理、过期后重新登录 |
| 项目、数据集、图表 | API 与部分界面 | 草稿、文件选择和图表设置仅在本地 | 本地 HTTP 创建和打开项目、导入、CSV 检查、三种 PNG、跨账户拒绝 | UI 全流程、项目切换、响应丢失恢复 |
| 边缘代理 | 方法与路径白名单、请求和响应转发 | 前端使用相对路径 | 模拟上游转发通过 | 实际 HTTPS、Cookie 往返、缓存、持久卷和多实例一致性 |

历史证据见[集成记录第 152–165 行](../../../BlankPage-Web/INTEGRATION.md#L152)及[最终构建报告](../../../BlankPage-Web/FINAL-BUILD-REPORT.md#L35)。[Phase 18 日志](../phase-18/regression.txt)使用模拟响应，仅支持交互结论。以上均未在 Phase 21 重跑。

当前代码依据：[账户表单](../../../BlankPage-Web/frontend/src/PlatformViews.tsx#L15)、[账户页](../../../BlankPage-Web/frontend/src/PlatformScreen.tsx#L89)、[路由与草稿](../../../BlankPage-Web/frontend/src/main.tsx#L157)、[历史记录](../../../BlankPage-Web/frontend/src/navigation.ts)、[任务客户端](../../../BlankPage-Web/frontend/src/taskApi.ts)、[任务视图](../../../BlankPage-Web/frontend/src/TaskViews.tsx)、[Worker](../../../BlankPage-Web/deploy/src/worker.ts)、[应用入口](../../../BlankPage-Web/backend/app.py)。

## 2. 当前 API 清单与数据流

以下均以 /api 为前缀。P 表示 /projects/{project_id}，D 表示 P/datasets。花括号代表资源标识。表中列出业务方法，省略 GET 对应的 HEAD。写请求须通过 Origin 检查，JSON 对象上限 16 KiB。除账户注册、创建会话外，工程数据均须由服务端解析当前身份。注销即使没有有效会话也可按同源规则清除当前 Cookie。

| 方法与路径 | 请求和成功响应 | 前端下一步与失败恢复 |
|---|---|---|
| POST /accounts | username、password、confirm_password → 201 Identity 并签发会话 | 不重复登录。409 提示改名或登录，422 纠正字段。响应丢失先查会话，不自动重新注册 |
| POST /session | username、password → 200 Identity 并签发会话 | 查询会话确认浏览器已保存。401 提示凭证不匹配 |
| GET /session | 200 Identity，缺失或过期为 401 | 冷启动、刷新、标签切换后校验。服务不可达时保留未知状态 |
| DELETE /session | 无请求体 → 200 signed_out 为 true，并清除当前 Cookie | 失败保持本地锁定，按第 3 节核实撤销 |
| GET /tasks、GET /tasks/{task_id} | 列表可选 project_id，返回 Task 数组或单条 Task | 当前 UI 请求未指定项目，列表默认最多 100 条。401 停止轮询，404 清除详情，回到授权列表 |
| GET /projects、POST /projects | GET 返回 Project 数组。POST 传 name 和可选 description → 201 Project | 名称 1–100 字符、描述最多 1000。422 保留非敏感输入，超时先核对列表 |
| GET P、POST P/open | 返回 Project，打开另含 workspace_view | 仅选当前用户项目。404 清空项目上下文并重新读列表，打开失败不展示旧项目 |
| GET D、POST D/import-materials | 返回 Dataset 数组，或无请求体导入内置材料 → 201 Dataset | 首版优先内置材料。超时重读列表核对来源和摘要，无法确认时交用户判断 |
| POST D?filename=… | 二进制 application/octet-stream，CSV、TSV、JSON、XLSX，服务端上限 50 MiB → 201 Dataset | 扩展阶段。413 缩小文件，415 校对媒体类型，422 提示格式或解析问题，XLSX 依赖服务端解析库 |
| GET D/{dataset_id} | Dataset 加 inspection 和 preview，最多前 100 行 | 校验项目归属和列信息。409 文件缺失或不可读，重新选择，不复用旧预览 |
| POST P/graphs | dataset_id、x、y、kind、可选 title → 201 graph_id 和 download_url | X、Y 不同，Y 数值型，类型为 Scatter、Line、Bar。422 保留选择。超时不自动重发，当前无图表列表或幂等查询接口 |
| GET P/graphs/{graph_id} | 200 image/png，私有响应 no-store | 核对同源、项目路径、图表 ID、状态和类型后下载。404 说明不可用，401 恢复身份后重新核验归属 |

相关边界：[学习 API](../../../BlankPage-Web/backend/api/learning.py) 的 GET /learning/curriculum、GET /magazine 可公开读取。GET /learning/progress 和 POST /learning/chapter 依赖身份。GET /materials、GET /bandgap 是独立公开分析器接口。公开读取成功不能说明已登录。

**响应结构。** Identity 仅含 user_id、username，无角色、过期时间或明文凭证。Project 投影含 project_id、name、description、created_at、updated_at、last_opened_at。Dataset 投影含 dataset_id、project_id、name、format、created_at、content_hash、metadata。inspection 含 rows、columns_count、columns，每列含 name、dtype、missing、unique。Task 含 task_id、project_id、module、title、status、approval_status、created_at、updated_at。后端投影会略过缺失字段，客户端应验证必要 ID 和结构。当前任务客户端要求八个字符串字段。

**前后端数据流。** 表单 → 同源请求 → Worker 按路径和方法转发 Cookie、Origin、Content-Type 与请求体 → 服务端校验身份及资源归属 → 返回限定字段或 PNG → 前端确认仍是同一会话批次、项目和资源后再展示。身份只取服务端会话，绝不依赖 UI 模式、URL、传入的用户 ID 或显示名称授权。

契约来源：[会话](../../../BlankPage-Web/backend/api/session.py)、[通用校验](../../../BlankPage-Web/backend/api/common.py)、[工程 API](../../../BlankPage-Web/backend/api/projects.py)、[数据检查](../../../BlankPage-Web/backend/engineering_data.py#L90)、[任务查询](../../../BlankPage-Web/backend/engineering_history.py#L106)。

## 3. 会话生命周期与前端设计

现有服务端使用随机不透明 Cookie，SQLite 只保存 SHA-256 摘要、用户 ID 和到期时间。每次验证检查过期时间并回查账户。新会话签发时删除请求携带的旧会话并清理过期记录。Cookie 的 Max-Age 与服务端固定期限均为 8 小时，路径 /api，HttpOnly，SameSite=Lax，无显式 Domain。Secure 取决于服务端识别的公开来源是否为 HTTPS。读请求和任务轮询都不会续期。

[账户实现](../../../BlankPage-Web/backend/blankpage_shared/accounts.py#L94)对用户名去除两端空白并以 casefold 比较，生成独立用户 ID。密码使用加盐 PBKDF2-HMAC-SHA256、600000 次迭代和恒定时间摘要比较。API 用户名上限 100，密码和确认字段各上限 256，密码不做 trim。注册接口当前不记录条款版本。

下图为拟议客户端状态，不增加刷新令牌或续期端点。

```mermaid
stateDiagram-v2
  [*] --> Checking
  Checking --> Guest: 401
  Checking --> Active: 200 且身份有效
  Checking --> Unknown: 网络错误或响应异常
  Unknown --> Checking: 重试或恢复联网
  Guest --> SigningIn: 登录或获批注册
  SigningIn --> Guest: 凭证或字段错误
  SigningIn --> Checking: 成功或结果不确定
  Active --> Checking: 刷新或身份变更通知
  Active --> Guest: 当前批次私有请求 401 并清理
  Active --> Locked: 点击退出并立即清理
  Locked --> Guest: 撤销已确认
  Locked --> Locked: 离线或撤销结果未知
```

1. **入口与恢复。** 冷启动、刷新、历史恢复时先遮蔽私有区，合并并发 GET /session。200 后按身份加载，401 进入访客，异常时显示重试。保持欢迎、登录、条款、公开课程和分析器可用。工程页面可保留无数据的预览外壳，账户资料、任务、项目和文件须确认身份后才挂载和请求。管理入口不因登录或 Creator 模式而获得权限。
2. **登录。** 提交期间禁止重复提交。只在表单和单次请求中处理密码，错误后保留用户名并清空密码，焦点移至可纠正字段。成功后核对 GET /session 与返回的 user_id。若身份不一致或仍为 401，阻止私有渲染并提示会话未建立。只返回白名单内的站内页面，资源重新鉴权。
3. **注册。** 保留确认密码和条款操作。先确定条款发布、同意记录要求及服务端责任。若需保存同意版本，须另批契约变更。注册成功直接走身份确认。若注册响应丢失且未查到会话，提示尝试登录，不能据此断定账户未创建。
4. **期限。** 首版不主动续期。到期后重新登录签发新会话。接口不返回到期时间，不根据本地计时承诺剩余时长。将来若要空闲超时、滑动续期或全部设备退出，需独立设计服务端机制。
5. **登出。** 立即锁定私有区，递增内存请求批次，取消轮询和请求，清除用户信息、任务、草稿、文件引用、图表及下载对象 URL。替换当前私有历史项，旧历史条目仍需路由守卫。通知其他标签页锁定，再 DELETE /session。收到成功后确认 GET 返回 401。超时或断网显示“本机已隐藏数据，服务器退出尚未确认”。恢复连接先核实身份，若已换人不得自动注销新用户。锁定提示可用不含身份的待确认标志跨刷新保留，完成后清除。不能保证收回已下载文件。
6. **并发。** 建议同源标签页只广播“身份需重查”或“退出待确认”，不传用户资料和凭证。接收后清空旧上下文，重新读取身份。恢复可见、pageshow 及关键写入前再次核验。按用户、项目、请求批次隔离缓存，丢弃旧成功和旧 401。切换账户先完成原会话退出。跨标签并发登录和写入仍有竞态，前端复查无法原子绑定写入身份，须在未来验证后决定是否需要服务端会话版本约束。

### 错误处理

| 场景 | 处理 |
|---|---|
| 登录 401 / 启动 401 / 私有读取 401 | 分别为凭证提示、访客状态、清理并要求重新登录。任务客户端未来需保留状态码，当前抛出的普通 Error 丢失结构化状态 |
| 403 | 区分来源校验与业务权限，保持已确认身份，不循环跳转或放宽来源检查。显示当前操作不可用 |
| 404 | 统一提示资源不可用，避免泄露其他用户资源是否存在。列表无数据与请求失败分别呈现 |
| 400、409、413、415、422 | 按接口提示纠正数据或重新选取资源。API 错误通常含 error，代理或其他错误可能非 JSON，提供通用文案 |
| 超时、离线、5xx、响应不合法 | 不能据此推断已退出。身份核验失败隐藏私有区。业务读取失败提供重试，停止无界轮询。写入结果未知先核对，禁止自动重复提交 |

## 4. 数据隔离与安全风险

以下等级按潜在影响和验证优先级评估，未对运行系统进行安全测试。高优先级事项应在真实用户接入前取得证据。

| 风险 | 优先级 | 已有控制、缺口与建议 |
|---|---|---|
| 会话劫持或泄露 | 高 | 沿用 HttpOnly Cookie 和服务端摘要。确认最终 HTTPS 响应具有 Secure、无宽域共享，代理和日志不保留凭证。密码、Cookie 值和身份响应不写入脚本存储、URL、分析事件或错误报告。当前退出只撤销请求中的会话。[OWASP 会话管理](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) |
| CSRF 与来源配置 | 高 | 写入有 Origin 精确匹配，缺失也会拒绝。Worker 转发浏览器来源，服务端默认可回退到请求基址。核对公开站点与后端所认来源一致，不能假定代理源站地址即公开地址。保留拒绝行为，评估额外防伪机制前先验证现有覆盖。[OWASP CSRF 防护](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) |
| XSS 与不可信内容 | 高 | HttpOnly 无法阻止页面内脚本代发操作。项目名、文件名、单元格、错误信息按文本渲染，下载仅接受预期同源路径。独立核实部署响应的内容安全策略。不得将服务端错误原样作为 HTML。[OWASP XSS 防护](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) |
| 跨用户、跨项目数据访问 | 高 | [项目查询](../../../BlankPage-Web/backend/engineering_projects.py#L148)按项目与所有者匹配。[数据集](../../../BlankPage-Web/backend/engineering_data.py#L201)核对所有者，检查与制图再核对所属项目。PNG 从所属项目目录读取。任务列表按所有者过滤，详情核对所有者，拒绝时 API 统一 404。任务 project_id 只用于筛选，不能视为项目授权。每次读取、生成、下载均保留服务端检查。[OWASP 授权](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) |
| 多标签和旧请求 | 高 | Cookie 在同源标签间共享，React 草稿和任务状态各自独立。切换身份后立即废弃旧批次，历史前进、后退和后台标签恢复前重查。身份不明禁止写入。若并发写入可能落到另一身份，暂停该写入路径验收 |
| 退出后旧数据 | 高 | 私有 API 响应与 PNG 设 no-store，仍须验证代理缓存、浏览器历史快照、对象 URL 和内存。页面隐藏时遮蔽私有内容，恢复前重查。断网退出无法保证服务端撤销，不宣称已安全退出 |
| 账户保护与注册 | 高 | 现有重复用户名返回 409，需评估账户可枚举性与反馈取舍。现有代码不能证明边缘限流、账户保护或条款留存已生效。注册开放前单独确认这些控制及账户文件的备份访问范围 |
| 存储与可用性 | 中 | 账户文件、SQLite 会话、工程数据及 PNG 需要一致持久化。多实例共享、重启、撤销传播未实测。账户创建和会话签发分两步，部分成功时优先核对身份。网络失败不得自动重复生成成果 |

## 5. 后续工作流与实施次序

**Login → Project → Dataset → Graphs → PNG**

| 阶段 | 依赖及范围 | 进入下一阶段的证据 |
|---|---|---|
| 1 身份基础 | 确认同源转发、HTTPS、私有缓存与会话持久化。设计统一身份状态、错误分类、请求取消和路由守卫 | 未确认身份时无私有请求和旧内容。凭证从未出现在应用存储或日志 |
| 2 Login 与 Task | 登录、刷新恢复、登出和撤销先形成闭环。任务轮询改为身份已确认且位于 Creator 时启用，详情同样受控 | 合成用户可登录看自己的任务、完成退出，换人和历史恢复不串数据。注册按条款与账户保护决策独立排期 |
| 3 Project | GET 列表，选择已有项目或 POST 创建，再 POST 打开。使用响应中的 project_id | 重开后项目匹配。切换项目立即清除旧数据集、坐标轴、图表及下载引用 |
| 4 Dataset | 先导入内置材料，再 GET 检查列与预览。为本地文件上传另测大小、类型和错误 | 所属项目一致，预览和数值列可核实，失败可恢复 |
| 5 Graphs 与 PNG | 使用 dataset_id 及检查返回的列创建图表，下载对应项目 PNG。仅覆盖数据集来源 | 图像可打开、类型与签名正确。没有跨账户读取，超时没有重复生成请求 |

角色管理、模型训练、批量预测、任务执行和 UI 改版不属于上述路径。注册不是已有用户登录的前置条件。

## 6. 后续测试计划与验收标准

**全部待授权，尚未执行。** 建议先用模拟响应验证前端状态，再用隔离测试环境和两个合成身份 A、B、A 的两个项目及预置任务核对完整链路。使用可控测试时钟检验到期边界。最终需在获批的 HTTPS 非生产代理链路复核，不能用模拟结果代替。只收集脱敏的状态码、字段类型、属性是否符合预期、截图和请求次数，不保存敏感头或表单值。

| 编号 | 场景 | 通过条件 |
|---|---|---|
| A01 | 访客直接进入任务详情、刷新、后退、预览切换 | 身份未确认前不请求个人任务，访客可回公开区，历史 ID 不能恢复私有内容 |
| A02 | 登录失败、重复点击、成功、刷新和浏览器恢复 | 失败提示可理解，密码清空。单次提交只有一次写入，刷新重新取身份，无重复登录或私有画面闪现 |
| A03 | 注册独立验收 | 条款未批准时入口保持关闭。获批后确认密码不匹配不提交，409 可恢复，201 后直接确认身份，响应丢失不重复建号 |
| A04 | 会话有效期与轮询 | 到期前有效，到期时不再授权，读请求未延长有效期。任何当前批次的私有 401 均停止轮询并清除数据，只出现一次登录提示 |
| A05 | 联网登出、离线登出、刷新及重新联网 | 在线撤销后身份读取为 401。离线先锁定，刷新仍不显示旧内容，重连核实后解除待确认状态，不误注销其他身份 |
| A06 | 两标签页换人、迟到响应和并发操作 | A 的旧任务、草稿和 PNG 不进入 B 的页面。A 的迟到 401 不退出 B。身份变化中的写入不会错误归属 |
| A07 | A、B 资源隔离及 A 的项目切换 | 列表仅含本人记录，非所属项目、任务详情和图表不可读，跨项目数据集不可检查或绘图。无旧缓存和其他用户元数据 |
| A08 | 代理、来源、缓存和文本渲染 | 合法同源请求成功，缺失或不匹配来源的写入被拒绝。403 不触发重登录循环。私有响应不复用，用户输入作为文本展示，下载仅指向预期路径 |
| A09 | 项目创建、导入材料、检查、生成、下载 | 同一身份和项目贯穿全程。三种图形各可下载有效 PNG，列不合规时 422 保留设置，无需重建项目 |
| A10 | 文件错误、断网、5xx、响应损坏和写入超时 | 错误不被呈现为空列表。仅明确允许的读取可重试，写入不自动重发。图表生成结果未知时明确告知无法查询，避免误导 |
| A11 | 已验收功能回归 | 同一身份下保留 Phase 16 的临时草稿和筛选恢复行为，保持 Phase 17 的导航可见性。键盘焦点、返回路径与独立分析器不退化。Phase 19 真机状态不变 |

若发现越权、旧身份数据残留、凭证泄露或错误归属写入，应停止相关路径验收并提交 Owner。未执行项目记为未验证。下一步只建议审阅第一、二阶段的设计及注册前置条件，实施、环境操作和测试另行授权。
