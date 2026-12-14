# BP-02 · 注册关闭状态对齐

2026-12-13 · 本地实现及隔离回归通过。未发布条款、开放注册或部署。未启动 BP-03、BP-06 或暂停阶段。

采用固定关闭状态，暂不提供可直接绕过条款版本校验的运行时开启选项。[后端](../../../BlankPage-Web/backend/api/session.py)在同源检查后直接拒绝开户，不解析注册资料、不创建账号或发放会话。[Worker](../../../BlankPage-Web/deploy/src/worker.ts)在请求转发前同样拒绝。两者对正常同源 POST /api/accounts 返回 403、registration_closed、双语说明和 no-store。[注册表单](../../../BlankPage-Web/frontend/src/PlatformViews.tsx)保留预览和禁用按钮，[条款弹窗](../../../BlankPage-Web/frontend/src/main.tsx)明确尚未发布。已有用户的登录路径不变。

## 验收证据

- [本地 API 测试](../../../BlankPage-Web/frontend/tests/registration-closed.py)在独立临时目录通过内部夹具建立已有用户。匿名和登录态各提交新用户名、已有用户名。4/4 拒绝，逐次比对账户原始字节和会话表所有行，无变化且无 Set-Cookie。已有用户能登录，原会话仍可读取。
- [Worker 测试](../../../BlankPage-Web/frontend/tests/registration-worker.mjs)在无上游配置和有模拟上游配置时均拒绝开户，转发次数为零。登录转发一次。Worker TypeScript 检查通过，未连接 Cloudflare。
- [Chrome 测试](../../../BlankPage-Web/frontend/tests/session-local.cjs)验证勾选框默认未选、条款可打开返回、完整填写并勾选后提交仍禁用，按 Enter 不开户。重跑 [BP-01 临时扩展](../bp-01/README.md)，前端类型检查、Vite 构建、双账号流程及五次定向 PNG 对比通过。
- [运行记录](run.txt)去掉临时构建目录路径与警告，附独立检查的 PASS 行。Registration successful 来自内部合成账户夹具，未通过公开注册接口。未验证生产代理或真实云端。

## 独立检查命令

从仓库根目录运行，依赖本次已有本地工具路径。

```powershell
Set-Location BlankPage-Web/frontend
$node="$env:TEMP/blankpage-node/node-v22.22.0-win-x64/node.exe"
& $node --experimental-strip-types tests/registration-worker.mjs
if ($LASTEXITCODE) {exit $LASTEXITCODE}
& $node node_modules/typescript/bin/tsc --noEmit --target ES2022 --module ESNext --skipLibCheck ../deploy/src/worker.ts
if ($LASTEXITCODE) {exit $LASTEXITCODE}
& "$env:TEMP/blankpage-phase1-venv/Scripts/python.exe" -I -B tests/registration-closed.py
exit $LASTEXITCODE
```

## 回退边界

若文案或预览交互异常，可单独回退界面并保持提交禁用。后端或 Worker 异常时维持拒绝开户，先核验另一层及直接服务入口，禁止直接恢复旧版可开户处理函数。未进行部署回滚演练。待 BP-06 满足版本同意与发布授权后，才可另行设计开放路径。
