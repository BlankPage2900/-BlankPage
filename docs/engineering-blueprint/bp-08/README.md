# BP-08 · Windows 本地重要上传归档

后续工作文件加密和本人恢复结果见[综合回归报告](../roadmap.md)。以下为首次归档验证记录，工作文件明文限制描述的是当时版本。

2026-12-14 · 局部实现与本地验证。发布仍关闭。未读取真实用户资料或迁移历史文件。

## 操作与边界

[上传界面](../../../BlankPage-Web/frontend/src/DatasetWorkspace.tsx)在选择新文件时重置重要选项。明确勾选后使用独立 POST 路径 datasets/important。旧服务无法处理此路径时不改走普通上传。自带材料和普通上传不保留原件。未调整云端 Worker 路由。

[归档模块](../../../BlankPage-Web/backend/engineering_archive.py)以运行服务的 Windows 账户调用 [DPAPI](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata)。每份密文绑定用户、项目、数据集、版本类型及摘要。复用本地 SQLite 的初始化机制新增 engineering_archives 表，与数据集及历史记录同一事务写入，回读解密并比对两份字节。密文不可用时不降级保存。处理文件在数据库事务外写入，异常会尝试撤回，进程突然中断仍可能留下孤立文件。贡献记录另行提交，响应中断时应先刷新核对。

[详情接口](../../../BlankPage-Web/backend/api/projects.py)重新检查归属和归档字节，向界面返回核验状态，不返回原始密文或解密内容。工作副本失效时详情也可能不可用。[预览](../../../BlankPage-Web/backend/retention_review.py)自动纳入两份保护记录，无法核验时阻止生成预览。无定时清理或真实删除。

## 本地复验

- [归档测试](../../../BlankPage-Web/backend/tests/test_archives.py) 4 项，默认关闭、失败回滚、双版本与跨主体拒绝、密文替换及缺失。CSV 含前导零和 CRLF，原件与重新序列化后的版本逐字节分别核验。
- 生命周期 8 项、权限 6 项、清单与课程 3 项通过。清单测试初次因外键括号截断字段而失败，修订解析并核对归档表必须为 protected 后通过。
- TypeScript、Vite 及 Chrome 本地双账户回归通过。勾选重置、刷新、双语归档提示、36 个预览路由和注册关闭通过。临时比对脚本验证 5 次 PNG 下载与预览及 Phase 30 参考文件一致。JS SHA-256 为 e715f315f0f6ee4006832a244e106b6879c5a284a2075acaadf69de990cbce91。

## 未覆盖与撤回

应用层按账户隔离。DPAPI 由服务账户解密，不能保证服务器控制者无法读取。工作副本、摘要、历史及元数据未纳入这次加密。未验证大文件性能、跨机恢复、独立备份、用户取回原件和删除管理。界面草稿见[华文隐私说明](../../policy/v0/privacy-zh.md)与[英文隐私说明](../../policy/v0/privacy-en.md)。不承诺已完成全部保护。

撤回时先停止重要上传入口，保留归档表、服务账户及保护检查。禁止旧版处置工具忽略归档或用旧数据库覆盖现有资料。未演练生产回滚。
