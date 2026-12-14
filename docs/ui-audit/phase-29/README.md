# Phase 29 · 首图等待与回归测试稳定性

2026 年 12 月 13 日 · 本地验证完成 · [Phase 27](../phase-27/RESULTS.md) · [Phase 28](../phase-28/README.md)

针对 [F03](../phase-26/README.md)，[绘图页面](../../../BlankPage-Web/frontend/src/GraphWorkspace.tsx)从提交开始计时。等待 5 秒后提示保留当前页面、无需再提交。结束或离开后清除计时器。阈值属于本次交互设计选择，未承诺服务器完成时间。未调整服务端性能或产品网络超时。

## 本地观测

最终构建 index-DYJ5MgzD.js。TypeScript、Vite、[集成测试](../../../BlankPage-Web/frontend/tests/session-local.cjs)与[导航回归](../../../BlankPage-Web/frontend/tests/navigation-regression.cjs)均以退出码 0 完成。沿用临时目录、合成账户、实际本机 API 和无头 Chrome。

| 图表 | POST 请求至响应 | POST 响应至首次 PNG 响应 | PNG 状态 |
|---|---:|---:|---|
| Scatter 首图 | 2090 ms | 10 ms | 模拟 503 |
| Line | 204 ms | 24 ms | 200 |
| Bar | 426 ms | 23 ms | 200 |

模拟预览错误后 8 ms 观测到重试控件。手动重试至图像解码完成 165 ms，未重复提交绘图。另一次受控测试将请求暂留到慢速提示出现，确认按钮禁用、放行后只有一次 POST，提示消失，下载文件与原图摘要相同。

测试分别等待生成与读取响应，记录请求阶段耗时，原有 6.5 秒普通控件等待不再覆盖整个首图生成过程。开发中修正了测试脚本的状态字段读取和延迟请求拦截错误。上述数字为最终一次通过记录，不代表生产延迟或后端提速。

完整回归覆盖登录到 PNG、同名数据来源、失败与刷新恢复、切换项目、跨账户拒绝和离线退出。未改后端、配置或依赖，未部署。实体 iPad 仍暂停。刷新后的历史图表目录未实现。
