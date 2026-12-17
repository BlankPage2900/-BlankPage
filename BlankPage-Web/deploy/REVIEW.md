# BlankPage · Cloudflare 实测准备

2026-12-14 · **本地试打包通过，未部署，真实推理未测。** 首次 Wrangler OAuth 等待账户持有人确认超时。没有 Worker 版本号、云端地址或远端回执。

## 边界

[独立配置](wrangler.review.jsonc)使用 blankpage-ai-review。保留原站配置，关闭 workers.dev 和版本预览地址，未绑定域名、模型、数据库或密钥。即使将来上传这个版本，也需要单独配置受限访问入口才能远程浏览。

[预览 Worker](src/review.ts)只展示静态前端。访问根路径进入预览。GET /api/review/status 返回 stage=preview、inference=false、registration=false。其余 API 一律拒绝。仅可检查页面与隔离行为，不能用它证明模型、登录、保存或加密已在云端可用。

## 本地证据

Node 22.22.0、Vite 7.3.8、Wrangler 4.173.1。TypeScript 检查和构建通过，JS 文件为 index-DrpTsSsR.js。Wrangler dry-run 只报告 ASSETS。三个[离线测试](review.test.mjs)通过，静态资源使用替身。构建目录只应包含 HTML、JS、CSS、字体及字体许可证。不得上传仓库根目录、.env 或本地数据根。

在 BlankPage-Web/deploy 目录下，使用已安装的工具及新的空构建目录复查。以下不执行部署。

```powershell
node --experimental-strip-types --test review.test.mjs
Push-Location ../frontend
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build --mode review --outDir ../deploy/.wrangler/review-assets
Pop-Location
wrangler deploy --config wrangler.review.jsonc --dry-run
```

## 云端待验

1. 核实账户、独立 Worker 名称、授权测试人员和访问限制。未经授权的浏览器不得取得测试页面或模型响应。确认上限、费用与停用方式。
2. 核实模型的实际使用者及受众条件。当前客户端使用 [Gemini API](https://ai.google.dev/gemini-api/terms)，不用于本轮未成年用户实测。其他模型需另行选定并标识，不能将替代模型结果归到 Gemini。
3. 获准接入后，用合成问题分别验证 Frank 和 Miru 的真实请求、双语回答、角色隔离、错误提示与超时。检查虚构文献、单位错误、无操作却声称已保存等情况。保留脱敏证据，记录模型版本与请求时间。
4. 分开记录前端、Worker、推理及真实业务后端的测试结果。测试结束后核对访问入口是否按计划关闭。原站、注册、真实数据和发布清单均保持不变。
