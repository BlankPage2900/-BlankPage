# Policy v0 — 使用须知与 AI 核实指南

2026-12-14 · 内部审核记录 · [华文草稿](disclaimer-zh.md) · [English draft](disclaimer-en.md) · [Connection Map](../../engineering-blueprint/connection-map.md) · [BP-05](../../engineering-blueprint/bp-05/README.md)

## 状态与结论

| 项目 | 状态 |
|---|---|
| 华文、英文 | 各完成一份初稿，正文均为七节 |
| 双语一致性 | 完成本轮逐段初核，责任范围、风险提示和用户选择未发现实质差异。待独立复核及核准 |
| 产品能力 | 已对照本地源码和既有记录。重要上传有 CSV 实测记录，其他格式仅确认代码路径。本轮未复测运行环境 |
| 上传页文案 | 双语候选稿已修订，界面仍为旧文案。待独立复核、实施与界面复验 |
| 用途 | 帮助用户识别 AI 幻觉、核实结果和理解试用限制。独立隐私说明另行维护 |
| 注册整合 | 未执行。阅读不作同意记录，不授权资料处置 |
| 正式发布 | **HOLD**。没有生效日期、审批回执或发布授权 |

## 双语对照与产品证据

下表编号对应两版相同章节。仅就当前前端和本地后端作判断，不能推及部署环境。

| 节 | 两版共同说明 | 核对依据与边界 |
|---|---|---|
| 1 | 预览任务为示例，Miru 需启用草稿，两位助手均未发送 | [任务框](../../../BlankPage-Web/frontend/src/TaskViews.tsx)、[聊天组件](../../../BlankPage-Web/frontend/src/PlatformViews.tsx)。已补充预览与连接本地服务的区别 |
| 2 | 中断可能丢失进度，未收到回执应先检查再重试 | [上传处理](../../../BlankPage-Web/frontend/src/DatasetWorkspace.tsx)。未承诺自动重试、无损恢复或持续在线 |
| 3 | 重要上传只确认本地双版本，不保证独立备份和后续编辑恢复 | [归档](../../../BlankPage-Web/backend/engineering_archive.py)、[工作文件](../../../BlankPage-Web/backend/engineering_data.py)、[项目接口](../../../BlankPage-Web/backend/api/projects.py)。接口 18 仅限缺失且版本匹配的工作文件，当前页面没有恢复按钮 |
| 4 | 课程、未来 AI 回复与计算结果需核实，示例使用开尔文 | [温度输入](../../../BlankPage-Web/frontend/src/main.tsx)、[计算服务](../../../BlankPage-Web/backend/app.py)。保留工程场景下复核建议 |
| 5 | 退出不删除项目，预览不触发处置，未来自动清理另行授权且可撤销 | [会话](../../../BlankPage-Web/backend/api/session.py)、[预览和 Diary](../../../BlankPage-Web/backend/review_diary.py)、[路线图](../../engineering-blueprint/roadmap.md)。日志到期处理不代表用户文件自动清理已上线 |
| 6 | 连接检查仅请求材料，外部服务和收费以未来条件描述 | [检查按钮](../../../BlankPage-Web/frontend/src/PlatformViews.tsx)、[分析器客户端](../../../BlankPage-Web/frontend/src/analyzerApi.ts)。未声称已接通 AI、发生扣费或支持绑定 |
| 7 及结尾 | 核实成果、遮盖私人资料、反馈疑似 AI 幻觉 | 两版都建议指出具体句子并附上可查证的来源 |

## 尚未解决的产品差异

[上传界面](../../../BlankPage-Web/frontend/src/DatasetWorkspace.tsx)和[华文资源](../../../BlankPage-Web/frontend/src/language.tsx)仍提示工作文件未加密。当前 Windows 本地后端对新标为重要的上传加密工作文件，[独立隐私说明](privacy-zh.md)已作区分。旧文件、普通上传、部分元数据仍可能为明文。需在拟发布构建中复核实际存储、双语提示与失败状态，不能仅凭归档回执确认工作文件或备份安全。

### 2026-12-14 · 加密范围复查

触发条件是本次上传选择“重要”并成功走完对应处理流程。文件扩展名决定解析方式，单凭扩展名不能判断文件已加密。

| 输入或副本 | 本轮可确认的范围 | 证据与限制 |
|---|---|---|
| CSV | 本地 Windows 重要上传有归档、工作文件读写和编辑回归证据 | [归档样例](../../../BlankPage-Web/backend/tests/test_archives.py)、[恢复与编辑样例](../../../BlankPage-Web/backend/tests/test_access_boundaries.py)、[浏览器样例](../../../BlankPage-Web/frontend/tests/session-local.cjs)均使用 CSV。浏览器只核对选择、重置和提示。既有运行结果见[综合回归](../../engineering-blueprint/roadmap.md) |
| TSV、JSON | 前端接受，后端解析成功后共用 CSV 所走的重要上传加密分支 | [解析和写入](../../../BlankPage-Web/backend/engineering_data.py)中的 _read_frame、upload_dataset、_store_frame。未找到两种格式各自的重要上传密文回读记录。普通导入通过不能替代该证据 |
| XLSX | 同一分支，读写另需 openpyxl | 缺依赖时拒绝导入。既有缺依赖提示测试不能证明成功加密。未核实库内部临时文件 |
| 上传入口 | 选择新文件时重要标记重置。勾选后提交至 POST …/datasets/important，服务端传入 important=True。普通上传和导入内置材料不触发该分支 | [上传组件](../../../BlankPage-Web/frontend/src/DatasetWorkspace.tsx)、[项目接口](../../../BlankPage-Web/backend/api/projects.py)。重要上传报错不可当作保护成功。[连接图](../../engineering-blueprint/connection-map.md)另记 Worker 路由差异 |
| 原件、首次处理版本与工作文件 | [Windows DPAPI](../../../BlankPage-Web/backend/engineering_archive.py)分别保护两份归档与工作文件。服务账户能解密。详情中的 verified 对应 read_pair 的双版本核验 | 不能据此确认独立备份、全盘加密或端到端加密。工作文件另有写入回读检查 |
| 历史、衍生及备份 | 旧文件不会因新上传自动迁移。预处理另存的 CSV 不继承标记。对已有加密工作文件执行获准的原地编辑时，回滚文件与首次生成的 .bak 复制当时的密文 | 既有 .bak 不重写。未将此结论延伸至历史备份、图表、元数据或其他副本。独立备份加密和跨设备恢复未核实 |

### 双语候选稿 · 尚未应用

**华文**　在受支持的 Windows 本地测试环境中，勾选“重要”并成功上传后，系统会加密这次上传的工作文件，并加密归档原件和首次处理版本。这两份归档不纳入常规清理。普通上传和历史文件不会因此自动加密。请另行备份，目前没有自助删除入口。

**English**　In supported local Windows test environments, a successful upload marked “Important” encrypts the working file and stores encrypted copies of the original and first processed version. Both archived copies are excluded from routine cleanup. This does not automatically encrypt ordinary uploads or older files. Keep a separate backup. Self-service deletion is currently unavailable.

**变更记录**　原界面笼统称工作文件未加密。候选稿改为明确环境、单次勾选、上传成功、保护对象及历史边界。保留备份提醒和自助删除限制。未改动应用、注册流程或发布清单。

**独立复核待办**　由另一名复核人对照拟发布构建，按四种格式分别记录普通上传和重要上传的结果，核查切换文件、缺依赖、归档失败、历史文件及跨设备限制。逐句核对中英文的条件、例外及失败提示。记录复核人、日期、构建、证据和结论；本次作者自查不能代替该记录。

## 发布前待审

1. 使用须知负责说明用途、限制与风险。[华文隐私说明](privacy-zh.md)和[英文隐私说明](privacy-en.md)仍是独立草稿。另核对实际收集范围、访问权限、保存期限、外部接收方、用户请求及可用联系方式。不得将用户须知当作完整隐私政策或清理授权。
2. 旧版[华文指南](zh-CN.md)和[英文指南](en.md)保留原有历史定位。发布前统一标题及入口，核查其中 AI 能力介绍是否会被误读为已经开放。
3. 对照虚构引用、错误数值和误报任务完成三类例子，检查用户能否找到独立证据。指南只提供核实方法，不能当作模型已通过准确性测试的证据。
4. 依 BP-05 补齐证据并核准同版本双语文案。注册整合和发布另行决定。若能力、供应商或保存规则变化，两版同步复核，记录变更范围与日期。
