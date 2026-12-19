> Historical snapshot of `docs/engineering-blueprint/consistency-audit.md` · Record date 2026-12-13

# BlankPage 工程基准一致性审计

2026-12-13 · 仅文档审查与静态代码核对。未批准 Batch 1，未执行清理、运行服务或访问用户、云端及供应商账号。Phase 44 与 Phase 19 保持暂停，原路线 43/50，剩余 7 阶段。

**结论**　采用[当前路线图](../Blueprint/2026-12-14-roadmap.md)作为工程基准。三份蓝图方向一致，但预览与处置的权限边界没有在架构图中落实。当前双语条款可以继续内部审阅，缺少作为已运行服务说明发布的证据。不得据此打开注册或宣称全平台清理已生效。

## 基准标识与判定范围

22 个固定 ID，三批。路线图文件 SHA-256 为 `7F0B2425532D5D5BE52288E9EB1902DC1F5CF1BD56FD43D0B0549D4258100850`。以此标识本次审阅版本，不建立 Git 标签，不变更原文件。下表用于复核当时的文件版本。

| 对照文件 | SHA-256 |
|---|---|
| [总报告](../Blueprint/2026-12-13-README.md) | `5C1DDE8AFEE6CE7C8717BECADB73FDF5A086FB3F6C0A7068E8BF4233ABF3AD2F` |
| [存储设计](../Blueprint/storage.md) | `A31ABFF5BA33C87C7849FC81D4BDDCC997DCC0A13B7E4375F7FEC4E4A17C2F1D` |
| [内部政策](../Policy-review/2026-12-14-README.md) | `BB9A881C57622617BED3ED615AE156B4FAE7712D189388EDD26946EECB0DC465` |
| [中文草案](../../docs/policy/v0/zh-CN.md) | `F33442640C6222F9FFDD5A0D9D714FDA4BFF9B786769B9AB67D7A72B6FB8434C` |
| [英文草案](../../docs/policy/v0/en.md) | `712D25FCBF37473C93419CCDF03AF301EDF3C77AAC9EF06EBD1617F28D254052` |

路线图规定未来验收条件，实际能力须另有实现和测试证据。政策与权限仍以 Owner 明确决定为准。下列编号仅用于审计定位，不新增任务或 Phase。未发现实现指本次检查范围内未找到完整链路。

## 一、三份蓝图交叉检查

| 关联任务 | 判定与证据 | 建议统一口径及复核方式 |
|---|---|---|
| BP-10、11 | **图示冲突**。[总图](../Blueprint/2026-12-13-README.md#L54)与[职责表](../Blueprint/2026-12-13-README.md#L69)把 Timer 连到处置器。[存储工作流](../Blueprint/storage.md#L41)从预览连续进入执行。文字虽有限定获批动作，但缺少[独立入口](../Blueprint/2026-12-14-roadmap.md#L56) | 两条路径分别终止。定时触发只到只读清单。另一入口验证预览版本、主体、对象、动作与授权期限才可执行。确认定时、完成事件及重试都无法调用处置器 |
| BP-10、11 | **保护检查不完整**。[存储设计](../Blueprint/storage.md#L47)列出逐对象复查与按用户独立处理，未要求保护集合变化时整批停止 | 按[基准](../Blueprint/2026-12-14-roadmap.md#L58)对全批按用户及项目留存保护数量、ID 集、版本、摘要。预览、执行前、每组前后和结束时核对。普通副本失败可分项对账，保护异常或无法核验立即全批停止，禁止自动重试。用同数量替换验证 |
| BP-12、05、22 | **证据未闭合**。[存储盘点](../Blueprint/storage.md#L21)已覆盖本地、云端、第三方与备份，但工作流结果缺少已请求、已受理等中间态 | 按[四类边界](../Blueprint/2026-12-14-roadmap.md#L60)逐副本记录证据与未决状态。仅受理、权限丢失、不可控及超时不能计为完成。BP-05、22 引用同一版本的覆盖记录 |
| BP-04、15 | **补充规则**。[总报告](../Blueprint/2026-12-13-README.md#L104)有语言检查与失败处理，未区分主动要求第三语言和模型意外输出 | 第三语言请求用中英文礼貌说明范围，无需当成技术失败重试。异常输出才走校验与回退。Miru、Frank、Komori 及未来代理须脱离界面独立验证 |
| BP-19、20、21 | **决策待定**。[总报告](../Blueprint/2026-12-13-README.md#L123)提出仅启用期间保留，[路线图](../Blueprint/2026-12-14-roadmap.md#L75)未决定关闭后立即清除还是限期隔离。关闭与重置不能混用 | 关闭即停用与拒绝迟到事件。另列本人按角色重置、备份过滤和重新加入规则。处置期限保留为待定，不能提前写入 V0。基本教学与协调不受进度影响 |
| BP-17、22 | **范围差异**。[存储回退方案](../Blueprint/storage.md#L76)着重云计算。路线图要求每项任务独立回滚 | 对每个发布项分别核对授权、版本、责任人与回滚演练。恢复先隔离并过滤已清理版本，依据缺失不恢复。无需先接入 Drive |
| BP-01 至 06、07 至 12 | **依赖可行，不能按批次串行封闭**。[路线图执行顺序](../Blueprint/2026-12-14-roadmap.md#L7)允许先起草 BP-05，最终核准依赖第二批的 BP-10 至 12 | 保留编号和分批。BP-05 草案不等于核准，BP-06 等待正式证据。BP-22 是逐功能条件，BP-16 通过不能让 BP-18 自动上线 |

一致项包括平台原件与明确保留上传分开保护、Frank 无 V0 永久画像、V1 进度独立授权、Drive 仅作候选保留副本、云端临时盘不能作为持久主库。未发现这些方向要求重排路线。

## 二、条款与实际能力

对照[中文第 4 节](../../docs/policy/v0/zh-CN.md#L35)、[英文第 4 节](../../docs/policy/v0/en.md#L35)及[内部政策](../Policy-review/2026-12-14-README.md#L25)。两版均说明草案尚未验证，均提示资料未必保留满十天。风险来自正文与末尾免责声明之间的落差，两种语言都需要处理。

| 用户可能理解的承诺 | 当前证据与缺口 | 发布前必须区分 |
|---|---|---|
| 每十天都会清完 | [学习表](../../BlankPage-Web/backend/learning_memory.py#L17)未见记录时间。[会话过期与退出](../../BlankPage-Web/backend/api/session.py#L59)仅涉及会话。未见全平台计时、授权、处置及回读闭环 | 十天是政策周期。预览时间、批准时间与实际完成时间分别记录。须决定未获批准或离线时如何告知逾期。不能把每十天生成清单算成履行删除承诺 |
| 标记重要即已保护 | [上传及图表路径](../../BlankPage-Web/backend/api/projects.py#L197)与[内容摘要校验](../../BlankPage-Web/backend/engineering_data.py#L214)未证明保留登记、版本保护或用户管理入口。两版第 44 行用标记或接受作例外，第 47 行又要求确认 | 区分请求、待核验冻结、确认保护与失败。待核验期间不得误清理。明确确认适用版本、必要副本、撤回和申请删除渠道；不自动保护派生聊天或图表 |
| 适用副本均由平台控制 | [PNG 本地写入](../../BlankPage-Web/backend/api/projects.py#L155)、[备份路径](../../BlankPage-Web/backend/engineering_data.py#L364)、[浏览器草稿](../../BlankPage-Web/frontend/src/main.tsx#L205)有不同边界。用户自行下载与离线设备无法仅靠后端回读核验 | 分别说明自有、云端、第三方 AI 及不可控副本。列出备份保留窗口、恢复过滤范围和用户可执行的操作，尚未核实的项目不得承诺 |
| 外部 AI 已清除内容 | [Gemini 模块](../../BlankPage-Web/backend/blankpage_shared/gemini.py#L65)的 client cleanup 指客户端资源处理。[发送按钮](../../BlankPage-Web/frontend/src/PlatformViews.tsx#L100)禁用。不能推出供应商已删除、已接入生产或绝无外发 | 仅针对实际上线的服务披露用途、传输范围、保留条件和确认方式。未核实具体供应商账号、方案与配置。发出请求、受理、完成分列 |
| 清理即永久删除 | [存储方案](../Blueprint/storage.md#L48)区分停用、隔离、垃圾桶与确认移除。未查到覆盖所有副本的回执。现行限制禁止自动永久删除 | 通知注明动作、范围、可恢复性和未决副本。外部服务自有到期机制单列。不能将暂不可访问标为已擦除 |
| 当前即可使用双语聊天、注册及保留管理 | [条款弹窗](../../BlankPage-Web/frontend/src/main.tsx#L525)仍未发布；[开户处理](../../BlankPage-Web/backend/api/session.py#L97)未见同意版本检查。双语文件可互链，未证明界面、代理、后端消息均可切换 | 对照第 1 节标明角色定位与实际开放范围，分开说明未开放功能。正式开放前核验 UI、Worker、开户 API 与文案版本一致 |

## 三、供审阅的双语说明（未改条款）

建议在内部草案第 4 节开头放置能力说明，并同时修改其后使用现在时的范围描述。以下只适用于当前评审状态，正式发布时须替换为经验证的实际范围。

**中文**　BlankPage V0 的政策目标是每十天清理一次普通临时资料。目前尚未验证全平台清理流程。到期清单只列出待处理资料，实际处置需要另行授权。请及时备份重要内容，不要依赖平台为每份资料保留完整十天，也不要假定十天后所有副本都会消失。

重要上传资料的保留和删除申请流程尚未完成验证。请勿将上传成功视为长期保留确认。外部云端和 AI 服务的处理能力及保留期限取决于实际服务和授权。发出或受理删除请求不代表删除完成。移入垃圾桶的文件仍可能恢复。用户自行下载的副本由用户管理。

**English**　BlankPage V0 aims to clean up ordinary temporary data once every ten days. Platform-wide cleanup has not yet been verified. A preview lists items due for review. Acting on those items requires separate authorization. Back up important content promptly. Do not rely on every item remaining available for ten full days or assume all copies disappear after ten days.

The processes for preserving important uploads and requesting deletion have not yet been verified. A successful upload does not confirm long-term preservation. What external cloud and AI providers can do and how long they keep data depend on the services and permissions involved. Sending or accepting a deletion request does not confirm deletion. Files moved to trash may still be recoverable. You manage copies you download yourself.

## 四、复核结论与未决决定

1. 先同步总图与存储流程的权限分界，再核对保护集合与停止条件。现阶段可通过文档走查确认，不产生实施授权。
2. Owner 仍需定义每十天到期但未获处置授权的处理与通知规则、保护申请何时生效、备份窗口和有效请求渠道。不能把周期目标擅自降为只预览，也不能默认授予处置权。
3. 保留 BP-05 与 BP-06 的现有依赖。未来用 BP-12 逐副本证据复核两版文案，未完成项保持待确认，按 BP-22 逐项核准。本审计没有产生 BP-12 的实测证据。
