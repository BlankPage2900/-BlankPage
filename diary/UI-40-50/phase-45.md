> Historical snapshot of `docs/ui-audit/phase-45/README.md` · Record date Unknown

# Phase 45 · 训练接口实现（未完成）

静态复核 [get_dataset 与 load_dataset](../../BlankPage-Web/backend/engineering_data.py#L201) 已按用户查询并可检查 expected_hash。项目匹配须由训练入口额外核对。[项目路由](../../BlankPage-Web/backend/api/projects.py)没有训练入口。[运行表](../../BlankPage-Web/backend/engineering_store.py#L204)存在不代表执行器已接线。

建议服务端根据会话取得用户，重新读取所属项目、数据集和确认摘要，校验协议版本与资源预算，原子消费一次确认，按 [Phase 43](../UI-40-50/2026-12-13-phase-43.md) 派发固定折。重复提交只返回同一任务或拒绝。取消、失败或数据漂移时禁止发布。尚未修改产品源码，未运行实装测试。
