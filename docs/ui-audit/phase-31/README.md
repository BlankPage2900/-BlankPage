# Phase 31 · 模型训练与预测就绪度审计

2026 年 12 月 13 日 · 只读评估 · [上一阶段](../phase-30/README.md)

**暂缓启动训练。** 已有可复用的数据集和算法代码，当前环境无法导入训练依赖。模型保存、重新加载和批量预测尚未形成可执行流程。

## 能力与证据

| 环节 | 已有能力 | 缺口 |
|---|---|---|
| 项目和数据集 | Phase 30 已验证本地工作流。[读取函数](../../../BlankPage-Web/backend/engineering_data.py#L214)检查所有者及文件摘要，可传入确认时的摘要 | 训练仍须验证项目归属、数据版本和列，不能只用预览行 |
| 公式 | [Varshni 函数](../../../BlankPage-Web/backend/blankpage_shared/bandgap.py#L9)按材料、能谷和温度查参计算 | 公式计算不能证明模型训练、推理或实验精度 |
| 算法 | [compare_bandgap_models](../../../BlankPage-Web/backend/blankpage_shared/bandgap.py#L62)定义随机森林、直方图梯度提升、MLP 和均值基线，按验证 MAE 比较 | 未发现应用调用方。仅返回行数、分数和候选名称，不返回拟合管线 |
| 存储和任务 | [表定义](../../../BlankPage-Web/backend/engineering_store.py#L204)含模型确认、运行配置和指标。[任务模块](../../../BlankPage-Web/backend/engineering_history.py)可记录状态 | 未发现模型制品保存、按运行 ID 加载、训练执行器或批量预测写回调用链。未检查任何真实数据库 |
| API 和代理 | [应用入口](../../../BlankPage-Web/backend/app.py)、[工程路由](../../../BlankPage-Web/backend/api/projects.py)、[Worker](../../../BlankPage-Web/deploy/src/worker.ts)覆盖项目、数据集、绘图与任务读取 | 未接入训练确认、启动、模型读取和批量预测 |
| 前端 | [Models、Training Review 和 Prediction](../../../BlankPage-Web/frontend/src/EngineeringViews.tsx#L92)已有页面，独立分析器可用 | 模型控件禁用，未绑定项目数据、训练参数、执行和结果 |

## 运行环境

使用现有 blankpage-phase1-venv 的 Python -I -B 读取包元数据并检查导入。Python 3.12.10，scikit-learn 1.10.0，NumPy 2.5.5，pandas 2.3.3，SciPy 1.18.1，joblib 1.6.0，threadpoolctl 3.8.0。

首个 sklearn 导入退出码 1。错误为 `DLL load failed while importing _isfinite: An Application Control policy has blocked this file.` 后续估计器导入未执行。仅能判断该 Windows 环境受阻。未绕过策略。

[依赖清单](../../../BlankPage-Web/backend/requirements.txt)包含 scikit-learn。[Dockerfile](../../../BlankPage-Web/backend/Dockerfile)指定 Python 3.12，未构建或验证。当前环境没有 Matminer 和 openpyxl。比较函数本身接受表格，不直接导入 Matminer。openpyxl 缺失影响 XLSX。

## 数据与评估

[materials.csv](../../../BlankPage-Web/backend/materials.csv) 共 288 行、9 列，12 种化学式、3 种能谷、8 个温度点。288 个化学式、能谷、温度组合均唯一。SHA-256 为 `d5b1139c126f79e57531cb15fd486276d88dac8bee9dcbefa7118ca4ac81d656`。

1. **目标不匹配。** 函数固定使用 expt_gap，内置表没有此列。Band_Gap_eV 有 287 个有限值，InP / X / 0 K 缺失。Model 标记为 Varshni 的有 280 行，GaP_Gamma_special 有 8 行。不能把这些值直接当作实测带隙。排除目标后，只剩 Temperature_K 一个数值列，无法区分同温度的材料和能谷。
2. **随机分行无法评价新材料。** 仅做划分演示。排除空值后用 NumPy RandomState(0) 置换 287 行，前 87 行验证，其余 200 行训练。验证集 12 种化学式、36 个化学式与能谷组合全部出现在训练集。87/87 行属于已见组合。没有拟合模型。若目标为新材料，按化学式分组留出。若目标为已知材料的温度变化，按温度留出并区分插值与外推。
3. **特征和基线。** 未见排除目标自身及派生列的约束。中位数填补要求合适的数值输入。类别编码和预处理应仅在训练分区拟合。best_model 排除基线，即使所有候选更差也会返回名称。应单列是否优于基线，避免自动推荐。
4. **资源。** 森林配置 1000 棵树、n_jobs=-1，MLP 最高 1000 次迭代。首次验证宜限额、小样本、单一候选与均值基线，记录分区、种子、版本、耗时和失败原因。

## 后续顺序与验收依据

| 顺序 | 工作 | 验收依据 |
|---|---|---|
| 1 | 核实获准隔离环境，明确数据来源、预测对象和单位 | 关键依赖可导入，数据排除原因可解释，划分符合任务。公式近似演示与实验预测分开评价 |
| 2 | 获实施授权后做最小合成回归验证 | 候选与基线共用留出集，拒绝目标泄漏、全空目标及样本或分组不足，指标可复现 |
| 3 | 验证模型保存与恢复 | 绑定身份、项目、数据集摘要、特征与配置。仅加载系统生成且归属和完整性已核验的制品。重启后同输入结果一致，拒绝跨项目和跨账户访问 |
| 4 | 接入预测、任务和图表 | 校验特征名、类型和单位，结果可追溯模型与输入版本。失败不覆盖旧成果，原有登录至 PNG 流程继续通过 |

未发起训练、预测、部署或业务请求，未读取凭证和用户数据，未修改源码、依赖、权限和系统策略。没有模型精度或生产就绪结论。Phase 19 继续暂停。
