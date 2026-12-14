# Phase 34 · ML 环境兼容性与安全审查

2026-12-13 · **审查完成，训练环境仍阻塞**。仅检查既有 blankpage-phase1-venv 的元数据和文件摘要。未加载 sklearn，未运行训练，未切换解释器或调整安全策略。

## 本机证据

| 检查 | 结果 |
|---|---|
| Python 标准库 sys、platform | Windows 10.0.26300，AMD64，CPython 3.12.10，MSC v.1943 64 bit |
| importlib.metadata | numpy 2.5.5，pandas 2.3.3，scipy 1.18.1，scikit-learn 1.10.0，joblib 1.6.0，threadpoolctl 3.8.0 |
| [依赖声明](../../../BlankPage-Web/backend/requirements.txt) | scikit-learn 满足 >=1.6,<2，pandas 满足 >=2.2,<3。范围声明不能固定复现实验版本 |
| uv pip check --offline --no-cache --python 指向上述环境 | 默认缓存初始化报错 183，改用无持久缓存模式后检查 26 包，全部声明兼容 |
| _isfinite.cp312-win_amd64.pyd | 文件存在，名称与解释器及架构相符。SHA-256 为 6FDCB4E36EDFC73B70883276C2151705F84D18E040E15D00BCE9537957FA2455 |

[Phase 32](../phase-32/README.md) 的 sklearn.pipeline 导入在 _isfinite 处报告 Application Control 阻止加载。本次未重试。文件摘要只用于定位，无法证明签名可信、实际被拒文件或具体策略规则。当前无证据支持通过重装或调整版本解除阻断。

## 恢复条件与停止规则

1. 由授权环境管理员在本机核对拒绝事件、时间、模块及依赖链、发布者与受信来源，记录脱敏结论。缺少事件关联时保留原因待确认。不得关闭策略、移走二进制重试或自行添加例外。
2. 仅在管理员确认符合既有策略的执行环境后，记录系统、解释器、完整包版本和来源摘要。若环境变化，重新做离线一致性检查。未批准向外部环境传输项目数据。
3. 后续获准后逐项验证 [旧函数依赖](../../../BlankPage-Web/backend/blankpage_shared/bandgap.py#L76) 及新协议所需的 Ridge、OneHotEncoder、ColumnTransformer 和评估组件。逐项记录成功或首个异常，策略拒绝立即停止。旧函数专用 MLP 不作为新协议的必选模型。
4. 导入通过后仍需训练授权。先在隔离环境用合成数据单进程验证拟合、预测、有限输出及可信本地制品重载一致性。失败则保留日志并停止，禁止发布。通过后再审查真实输入与划分。

本次未验证原生加载、拟合、制品或部署。下一步可独立完成[离线数据与评估预检](../phase-35/README.md)。
