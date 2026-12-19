> Historical snapshot of `API-01-stage-3-preflight.md` · Record date 2026-12-19

# BlankPage V0 — API-01 Stage 3 联网测试预检

2026-12-19 · **BLOCKED** · 生产部署 **HOLD**

## 当前进程检查

检查对象为本次 Windows 验证进程。False 表示未设置或为空白，不能据此判断另一个 VS Code 终端的状态。未读取 .env，未重跑 Bootstrap。Stage 2 的离线 PASS 早于密钥轮换，不能证明新凭据已加载。

| 变量非空或条件成立 | 结果 |
|---|---|
| GEMINI_API_KEY_MAIN | False |
| GEMINI_API_KEY_KOMORI | False |
| GATEWAY_SECRET | False |
| BLANKPAGE_DATA_ROOT | False |
| BLANKPAGE_PUBLIC_ORIGIN | False |
| BLANKPAGE_ENABLE_CHAT | False |
| ChatEnabled | False |
| RootExists | True |
| DPAPILoad | True |
| GatewayFormat | True |

当前用户可以解密现有 Gateway-V0\gateway-secret.dpapi。仅在内存检查格式并清零字节缓冲区，未将密钥写入环境或文件。未比较两个缺失的 Gemini 凭据。存储目录存在不代表进程已指向它。

## 入口与前置条件

- [受保护工厂](../../BlankPage-Web/backend/gateway.py#L14) 要求有效的共享密钥、仓库外已有的绝对数据目录和精确 HTTPS 来源。后续获批启动时从 BlankPage-Web/backend 使用 [文档中的命令](../Deployment/V0-DEPLOYMENT.md#L143) `python -m uvicorn gateway:create_app --factory --host 127.0.0.1 --port 8000 --no-access-log`。禁止将开发入口接入隧道。
- [Gemini 模块](../../BlankPage-Web/backend/blankpage_shared/gemini.py#L29) 的 check_configuration 只初始化客户端。generate_content 才会调用提供商。Frank、Miru 共用 MAIN，Komori 使用 KOMORI。[聊天接口](../../BlankPage-Web/backend/api/chat.py#L50) 只接受 Frank 和 Miru，还要求启用聊天、角色文件、登录、授权和确认。不得用公开聊天接口测试 Komori。
- [本地 Worker 源码](../../BlankPage-Web/deploy/src/worker.ts#L63) 设置 X-BlankPage-Gateway。上次确认 v3 未部署，本轮未查询远端。上线前必须独立核实拟测试版本的代码、Secret 绑定、BLANKPAGE_BACKEND、隧道连接和获准路由。仅创建密钥版本不能证明已包含本地转发代码。

## 最小后续顺序（本轮均未执行）

1. 在 Owner 实际运行后端的同一 PowerShell 会话确认轮换后两项凭据非空且不同、网关环境就绪、数据目录和来源正确、聊天已启用。缺失时由 Owner 在获准环境中运行 Bootstrap。先取得新凭据对应的离线 PASS。
2. 核实两个项目的模型权限、免费额度及费用边界，另获联网许可。用私有后端测试入口固定 Agent.FRANK，向 gemini-3.1-flash-lite 发送一条短合成提示，要求响应非空。若需覆盖两个角色，另测 Agent.MIRU。禁止传入用户资料、项目内容或真实聊天记录。
3. 独立固定 Agent.KOMORI，使用相同模型和合成提示单次验证。不得回退到 MAIN。每次只记录通过与否及脱敏错误类别。提供商拒绝或出现收费风险时停止。
4. 网关测试独立审批。在允许启动后端及使用受保护的测试路径后，先对回环地址 GET /api/materials，缺失、错误或重复网关头均应返回 403。再经获准 Worker 路由发送无凭据请求，预期 200 JSON。通过后端侧脱敏观测确认请求实际抵达，排除演示响应、缓存及 SPA 回退。不得把共享密钥发送给浏览器。没有可用的获准路径时保持阻塞。

真实 Gemini 连通性与 Worker 跨端认证均为 **NOT TESTED**。未启动服务、调用 Gemini、部署 v3 或修改生产资源。
