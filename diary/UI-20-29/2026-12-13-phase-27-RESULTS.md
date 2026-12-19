> Historical snapshot of `docs/ui-audit/phase-27/RESULTS.md` · Record date 2026-12-13

# Phase 27 · 图表来源与下载状态

2026 年 12 月 13 日 · 本地实施及隔离验证完成 · [原方案](../UI-20-29/2026-12-13-phase-27.md) · [Phase 26 证据](../UI-20-29/2026-12-13-phase-26.md)

F01 已在前端处理。[生成请求](../../BlankPage-Web/frontend/src/GraphWorkspace.tsx)记录项目、完整数据集 ID、名称、轴和图型。仅在返回有效的保存结果后替换旧记录。相同后六位的来源改用完整 ID。下载按钮附近显示实际来源，设置改变、读取未确认、生成失败及提交结果未知时只提供 Download previous PNG。生成期间禁止点击下载。切换项目、登出和更换账户沿用工作区清理机制。

## 验证

TypeScript、Vite 和[本地集成套件](../../BlankPage-Web/frontend/tests/session-local.cjs)通过，构建 index-Dniy6NY1.js。使用临时数据库、两个合成账户及回环 API。没有修改后端或部署。

| 检查 | 结果 |
|---|---|
| G01 同名 signal.csv | 选下降数据后普通下载消失，键盘下载旧图与原上升图逐字节一致，重新生成才获得下降图 |
| G02 设置往返 | 改 X、图型及切回均按预期切换按钮，未多发绘图 POST。Y 轴选择与同列禁用通过 |
| G03 异常 | 422 后切页返回仍提示旧图。中断 POST 后显示结果未知，手动重试成功。预览 503 只重读 PNG |
| G04 隔离 | 切换项目清除旧图，另一账户读取 PNG 返回 404。未单独注入跨账户迟到的绘图响应 |
| G05 交付 | Scatter、Line、Bar 均生成并下载 1440×800 PNG。两份折线图摘要与 Phase 26 的正确文件一致 |
| G06 可达性 | 键盘 Enter 下载通过，1024、390、320 宽度检查通过。未做实体设备或屏幕阅读器验证 |

上升图 SHA-256 为 `4afb4908d8968b7d3db0ae4fc8867e752ef6a79d2b540566f4762aae12004779`。下降图为 `7400761bbf02a6836e6551304200ece5b80ed501bdcc39f5e46e4de260e23c06`。来源记录限当前工作区内存。没有新增历史目录。
