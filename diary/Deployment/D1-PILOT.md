> Historical snapshot of `BlankPage-Web/deploy/D1-PILOT.md` · Record date Unknown

# 在自己的电脑上试登录

双击 BlankPage-Web 里的 Start-Local.cmd。等窗口显示 OwnerDemo，打开 http://localhost:8787/ ，用 OwnerDemo 和下一行的登录码进入。保持窗口打开，关闭后账号和登录状态都会清空。每次启动都会换码。请勿分享窗口截图。

这个入口用内存 SQLite 和网站现有登录代码，只测登录，不调用 Gemini。新电脑需要 Node 22.22 或兼容版本，并先在 frontend 运行 npm ci。

如果电脑允许运行 Cloudflare 模拟器，在 frontend 执行 npm run dev:d1 可使用本地 D1。两个入口都用 8787 端口，一次只开一个。均不会发布网站。以下独立云站方案仅作备选，本机测试无需操作。
# BlankPage · D1 独立试用站

仅供 Owner 部署和验收。云端 D1 尚未验收。保留现有 blankpage 站点。需要先把本次代码放进所选 GitHub 分支，包括仓库根目录下的 .agents/skills/frank/SKILL.md 和 .agents/skills/miru/SKILL.md。禁止提交 .env、登录码、真实账号 SQL 和 API 密钥。

## 1. 数据库与账号

在 Cloudflare 新建独立 D1 数据库，建议名 blankpage-pilot。在 D1 Console 依次执行同目录 chat.sql 和 pilot-auth.sql 的内容。复制该库的 Database ID。

在自己的电脑打开私人终端，从 Git 仓库根目录运行以下命令。不要在云端构建日志或共享终端运行。

```powershell
node BlankPage-Web/deploy/pilot-account.mjs OwnerDemo 0
```

保存第一段 64 位随机登录码到密码管理器。仅复制第二段两条 INSERT 到 D1 Console 执行。账号名为 OwnerDemo。0 表示仅登录，不给聊天额度。要创建独立聊天试用账号，可另用不同用户名与 1 到 10 的每日请求上限。仅使用生成的随机码，不要自行将短密码做摘要写入数据库。不要贴出登录码或上传终端截图。

## 2. 独立配置

在 deploy/wrangler.pilot.jsonc 中将 d1_databases 注释行替换为以下内容，填入真实数据库名称和 ID。保留逗号。若要通过 workers.dev 自行访问，手动把该文件的 workers_dev 改为 true。启用后登录页可被公众访问，建议限制试用站访问。保留 preview_urls 为 false。不要改正式 wrangler.jsonc。

```jsonc
"d1_databases": [
  { "binding": "CHAT_DB", "database_name": "blankpage-pilot", "database_id": "替换为实际 Database ID" }
],
```

## 3. 构建

在 Cloudflare 新建独立 Worker blankpage-chat-pilot，连接同一仓库。以下两条命令均从仓库根目录开始，分别填入 Build command 和 Deploy command。请确保部署的是包含上述配置的分支。不要用原 blankpage 项目覆盖发布。

```sh
cd BlankPage-Web/frontend && npm ci && npm run build -- --mode pilot --outDir ../deploy/.wrangler/chat-assets --emptyOutDir
```

```sh
cd BlankPage-Web/deploy && npx wrangler deploy --config wrangler.pilot.jsonc
```

试用站无需 API_ORIGIN。登录无需 Gemini。测试对话时才在该 Worker 的 Secrets 中设置 GEMINI_API_KEY_MAIN，禁止加 VITE_ 前缀或放入 React。登录 Cookie 仅用于 HTTPS，八小时到期，不自动续期。过期会话在后续成功登录时清理，未实现独立定时清理。

## 4. Owner 验收

- 未登录访问 #conversation 必须要求登录。注册保持关闭，条款可查看。
- 先输入错误登录码，再用正确登录码。登录后应进入 Frank，刷新仍保持登录。切换语言检查提示。
- 登出后返回、刷新及其他标签页不得显示账号内容。未授权聊天的账号不得调用 Gemini。
- 聊天单独验收。仅使用虚构内容。取消应保留草稿。确认发送可能计费，失败也可能消耗当日额度。额度按 UTC 日期重置。
- 工程项目、上传、PNG、学习进度同步和 ML 未接入此 D1 试用站。D1 账号不与本地数据库互通。
- 停用时关闭独立试用站入口并撤销试用密钥。禁用账号执行 UPDATE pilot_accounts SET enabled=0 WHERE username='OwnerDemo'，同时删除该账号的 pilot_sessions 和 chat_budget 记录。不要回滚正式站或恢复已清理数据。
