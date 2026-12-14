# Phase 20 — Engineering Workflow Readiness Audit

2026 年 12 月 13 日 · 只读审计与提案 · 待 Owner 审阅

**目前用户可以阅读课程、编辑临时草稿和配置部分选项。新用户无法从当前界面完成登录、创建项目、导入数据、训练、预测及出图的完整流程。** 最短的工程成果路径是先验证会话和项目，再用现有材料数据集生成 PNG。这条路径无需先完成模型训练。

## 范围与证据

静态核对 frontend/src、[应用路由](../../../BlankPage-Web/backend/app.py)、[代理规则](../../../BlankPage-Web/deploy/src/worker.ts)及[既有模拟回归记录](../phase-18/regression.txt)。未调用服务、访问账户、上传数据或执行任务。没有重新构建或验证线上环境。[Phase 19](../phase-19/STATUS.md) 保持暂停。

前端发现四类请求，均为 GET，分别为材料、带隙计算、任务列表和任务详情。后端应用和代理均声明对应路径。代理依赖可用的 HTTPS API_ORIGIN，本次未检查部署值。下表的“已接线”仅表示请求与处理路径存在，真实服务成功率未知。

| 工作流 | 当前用户能做什么 | 缺口和依赖 |
|---|---|---|
| 账户和会话 | 填写表单、查看条款和密码不匹配提示 | [登录及注册](../../../BlankPage-Web/frontend/src/PlatformViews.tsx#L20)不可提交，注销禁用。[账户、会话接口](../../../BlankPage-Web/backend/api/session.py)已有，前端未调用。条款尚未发布 |
| Frank | 阅读本地课程、章节切换、编辑草稿 | 发送、附件和会话历史不可用。[学习接口](../../../BlankPage-Web/backend/api/learning.py)提供课程、进度、章节与杂志，前端未接入。进度和章节写入依赖用户会话 |
| Miru | 开启本地草稿，进入工程页面 | [聊天入口](../../../BlankPage-Web/frontend/src/PlatformViews.tsx#L112)无消息发送。当前应用未注册 Frank 或 Miru 对话路由，配置提供商本身不足以打通聊天 |
| 项目 | 编辑名称与描述，在同一标签页内切换页面 | [创建和历史](../../../BlankPage-Web/frontend/src/PlatformScreen.tsx#L58)不可提交或恢复。后端已有项目列表、创建、读取和打开接口。打开项目不能直接证明历史版本恢复可用 |
| Dataset | 选择本地文件、展开导入和检查区域 | [文件选择](../../../BlankPage-Web/frontend/src/PlatformViews.tsx#L160)仅更新本地状态。后端已有数据集列表、二进制上传、内置材料导入和检查，要求有效会话及所属项目 |
| Models → Prediction | 浏览训练参数、审阅页和预测入口 | [训练、确认和预测](../../../BlankPage-Web/frontend/src/EngineeringViews.tsx#L119)禁用。当前应用和代理未提供训练、已保存模型或批量预测路由，无法将数据集变为预测结果 |
| Graphs | 切换来源与 Scatter、Line、Bar 类型 | [生成按钮](../../../BlankPage-Web/frontend/src/EngineeringViews.tsx#L165)禁用。[绘图接口](../../../BlankPage-Web/backend/api/projects.py#L134)接受项目数据集 ID、不同的 X/Y 列和数值型 Y，支持 PNG 下载。模型评估及最新预测没有直接对应的输入路径 |
| Band Gap Analyzer | [材料读取与计算](../../../BlankPage-Web/frontend/src/analyzerApi.ts)已接线。既有模拟测试覆盖计算、错误、重试和输入变更 | 独立公式计算，无法据此验证模型训练或数据集预测。[Check connection](../../../BlankPage-Web/frontend/src/PlatformViews.tsx#L127)只请求材料列表 |
| Task Planning → Plan Status | 编辑工程任务和修订草稿，查看计划相关页面 | [起草、批准、运行、暂停、取消和修订](../../../BlankPage-Web/frontend/src/EngineeringViews.tsx#L21)均不可提交。公开路由仅支持读取任务，未提供计划执行与状态写入 |
| Task Panel → Task Details | [任务列表和详情](../../../BlankPage-Web/frontend/src/taskApi.ts)已接线，支持筛选、重置和手动刷新。[列表](../../../BlankPage-Web/frontend/src/TaskViews.tsx#L23)成功后约 5 秒再次请求 | [任务读取](../../../BlankPage-Web/backend/api/projects.py)要求当前用户。401 提示登录，现有 UI 无法完成登录。没有有效会话时无法验证个人任务。空列表和未登录须分别验收 |

## 改善提案与验收顺序

以下均为待审建议。优先级依据工作流依赖，不是缺陷严重程度。任何接口调用测试、产品改动或权限调整另行确认范围。

| 顺序 | 建议范围与收益 | 主要风险 | 将来验收依据 |
|---|---|---|---|
| 1 | 先核对已有账户登录、会话恢复、退出和任务读取，让用户能从 401 恢复 | 用户切换时残留旧任务或草稿。保留当前访问边界 | 合成账户登录后能区分空列表、有任务和服务错误。退出后不再显示前一用户记录 |
| 2 | 接入项目选择和内置材料导入，先验证数据归属，随后再评估文件上传 | 切换项目后沿用旧列或数据集，误把本地文件选择当作上传成功 | 创建并重开项目，导入材料，检查列。切换项目后不能继续使用上一项目的选择 |
| 3 | 从已检查数据集出图并下载 PNG，提供首个可交付成果 | 非数值 Y、同列选择和过期数据引发无效图表 | 合法列可出图和下载，422 后保留选项并可纠正。复核 Phase 16 图表设置与导航 |
| 4 | 分别定义训练和预测、计划执行、对话及课程进度的服务契约。明确模型与任务标识、状态来源和结果归属 | 将任务读取误当作执行能力，或将对话草稿误当作已发送内容 | 分别验证训练产物可供预测、计划可追踪、对话有真实回复、章节选择可恢复。独立公式结果不能充当训练证据 |

建议 Owner 优先审阅第 1 项。若短期目标仅为公开演示，可维持现有预览边界，明确区分本地草稿、只读任务及独立计算。此次没有实施上述提案。
