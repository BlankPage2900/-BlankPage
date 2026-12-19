> Historical snapshot of `BlankPage-Web/deploy/BACKEND-PLAN.md` · Record date 2026-12-14

# BlankPage · Cloudflare 后端接入方案

> 当前正式部署请遵循 [Architecture B](../Deployment/V0-DEPLOYMENT.md)。下文保留历史方案和独立 D1 试验记录。正式 Worker 仅负责 API，未配置后端时默认返回服务不可用。

2026-12-14 · 已新增独立聊天试验版。现有 blankpage Worker 与静态资源保持不变。本次不启用付费服务、不发布、不迁移资料。

## Cloudflare 聊天试验版

正式配置继续使用 wrangler.jsonc。wrangler.pilot.jsonc 单独指向 src/pilot.ts，未绑定域名或数据库。试用入口已改用独立 D1 身份，见 [D1 试用操作说明](../Deployment/D1-PILOT.md)。此版本未经测试。只有 pilot 构建的 Frank 对话页和 Miru 聊天页显示单次发送入口。课程页仍为草稿。注册保持关闭。

在 BlankPage-Web 目录使用 Node 22.22 和现有前端依赖进行本地检查。

```powershell
node deploy/pilot.mjs
node --experimental-strip-types --test deploy/chat.test.mjs deploy/review.test.mjs
Push-Location frontend
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build --mode pilot --outDir ../deploy/.wrangler/chat-assets --emptyOutDir
Pop-Location
```

pilot.mjs 从仓库的两个 SKILL.md 生成 Worker 专用指令。角色内容变动后重新构建。使用 Wrangler 前进入 deploy 目录。禁止把指令包、密钥或 .env 放入静态目录。

### 未完成的云端依赖

- D1 试用入口忽略 API_ORIGIN，不代理 Python 业务或迁移工程账号。原先的 Python 身份方案仅作备选，需要受信 HTTPS 后端和 /api/session/chat 授权检查，不应混用两种身份。
- CHAT_DB 须绑定独立 D1。chat.sql 仅定义配额表，不提供云端账户。默认无记录即拒绝，试验上限为每账号每 UTC 日 10 次，属于本地设计参数。按账号原子预扣，发送失败也占一次。停用账号时应移除对应配额记录。上线前仍需确定总预算、账号生命周期和额度策略。
- GEMINI_API_KEY_MAIN 仅作为 Worker Secret。每次请求向 Google 发送当前文本和角色指令，不发送附件、账号或聊天历史。上线前还须核实供应商留存、费用和用户告知。
- 本地通过模拟 HTTP 和 SQLite 验证，云端 D1、Worker 运行时、真实跨服务会话与 Gemini 联调尚未验证。独立试验不更改正式流量。停用时撤销试验入口与密钥绑定，不恢复已清理数据。

## Free 账户首选方案

优先沿用已部署的 blankpage Worker，在未配置 API_ORIGIN 时仅实现 GET /api/materials 与 GET /api/bandgap。构建时从现有 varshin_use.csv 提取公式、能谷和三个参数，缺值显式标为不可计算。保留注册关闭及其余业务接口不可用状态。有独立后端时沿用代理路径。以下 Containers 方案仅作未来付费备选。

本地以 Node 对照 Python，36 组参数各测 0、77、300、500、1000 K。174 个有限结果误差小于 1e-12 eV。GaP Gamma 缺参数，InP X 在 0 K 分母为零，合计 6 项需返回 422。该对照仅验证计算一致性。未实施 Worker 路由或部署。发布前应验证前端在会话服务不可用时仍能打开分析器，检查免费 CPU 额度和实际请求响应。

## 接入路径

浏览器沿用同域 /api。建议先创建独立测试 Worker，通过 Cloudflare Containers 绑定转发至 Python 8000 端口。由 Worker 管理实例，绑定使用的 Durable Object 负责路由，不能据此假定 Python 文件持久化。测试通过并获发布批准后再决定是否并入 blankpage。

现有 [worker.ts](../../BlankPage-Web/deploy/src/worker.ts) 使用 API_ORIGIN 转发到独立 HTTPS 后端。Containers 绑定方案需要新增转发适配器，不能仅填一个网址。若改用独立 HTTPS 服务，API_ORIGIN 应为受信后端的 HTTPS 根地址，不能指向前端自己。两种模式需明确择一，出错时不自动切到其他服务器。

## 第一阶段 · 只读计算试验

1. 先核对 Workers Paid、预算上限、用量告警、停用责任人与测试访问限制。未批准前不创建资源。限制单实例并设置空闲休眠，记录冷启动。单实例并不限制总费用。
2. 构建上下文为 BlankPage-Web/backend。现有 Dockerfile 使用 Python 3.12 与 uvicorn app:app --host 0.0.0.0 --port 8000。正式试验建议单独精简镜像，仅含计算模块、Varshni 参数表和运行依赖。不要复制仓库根目录、账户、项目、归档或任何凭证。当前环境未做容器构建。
3. 测试 Worker 只允许 GET /api/materials 和 GET /api/bandgap。其他 API 默认拒绝，禁止传入 Cookie 或鉴权头。隔离测试页面须明确标明计算演示，不能把禁用的会话接口当成正常登录。维持原站注册关闭。
4. 对外测试前核对匿名访问限制。授权测试者分别检查 12 种材料、GaAs / Gamma / 300 K 约 1.4225 eV、负温度返回 422、未知接口拒绝、容器休眠后恢复。前端当前超时为 8 秒，超时需提示重试并记录冷启动耗时。
5. 任一非预期数据写入、费用异常、路由越界或请求循环即停止试验，撤回测试路由、停止实例并核对剩余计费资源。保留原站版本及测试回执。

## 第二阶段 · 有状态服务

容器本地磁盘默认临时。现有 accounts.json、sessions.sqlite3、accounts.learning.sqlite3、engineering.sqlite3 和 uploads 都需要可靠的持久层。不能直接将容器内 /app/data 当作长期存储。若优先保留现有架构，可选 Cloudflare Worker 加具备持久卷的独立单进程 Python 服务。全 Cloudflare 路线需要另评估数据库及文件存储迁移、备份恢复、成本与一致性。

Windows DPAPI 归档无法直接在 Linux 容器中使用。保持重要上传入口关闭，禁止降级为明文保存。先用合成数据完成重启恢复、两账户隔离、退出、授权撤销、PNG 下载回归及恢复过滤。BLANKPAGE_PUBLIC_ORIGIN 应与对应前端实际来源完全一致。生产候选为 https://blankpage.evantan2900.workers.dev。实际发布需要独立批准。

## 当前证据

- 线上材料与带隙接口均返回 503。尚无已部署 Python 服务。Wrangler 未登录。
- 本地使用 Chrome、前端构建、Worker 源码和实际 Uvicorn 服务，替换网络传输至回环地址。未登录会话 401，材料 200 共 12 种，带隙 200 返回 1.4224821428571428，页面显示 1.4225 eV。未验证云端绑定、TLS、计费或数据恢复。
- 官方资料：[Containers 接入](https://developers.cloudflare.com/containers/get-started/) · [磁盘生命周期](https://developers.cloudflare.com/containers/faq/) · [价格](https://developers.cloudflare.com/containers/pricing/)
