# BP-01 · 本地登录至 PNG 基线复验

2026-12-13 · **本次隔离本地复验通过**。[运行记录](run.txt)包含 23 条 PASS 输出，进程退出码 0。输出行数不等于独立测试用例数。未执行 BP-02 或之后任务，未变更[路线图](../roadmap.md)或 Phase。

## 环境与证据

- 临时构建当前前端，TypeScript --noEmit 和 Vite 7.3.8 成功。Node 22.22.0、Chrome 158.0.8127.108。JS、CSS 与字体 SHA-256 和 [Phase 30 构建清单](../../ui-audit/phase-30/build.txt)相同。初次沙箱内 Vite 读取配置受阻，获准后在沙箱外按相同流程重跑成功。未调整 Windows 策略。
- 复用 [Python 测试入口](../../../BlankPage-Web/frontend/tests/session-local.py)及 [Playwright 套件](../../../BlankPage-Web/frontend/tests/session-local.cjs)，指向本机回环 Starlette，临时数据根、独立浏览器上下文及随机合成凭证。账户由夹具创建，没有通过公开注册开户。测试结束后临时目录随上下文退出。运行记录已省略临时路径和相应构建提示。
- Python 入口 SHA-256 为 43CE2552D9AD5C5EDD7CC0D34C0540262C5ED8A665BBE86511FB4B05EFEB1301。原 CJS 为 DF72315196F1A2EC026747E537B590000508EAD0A6F0BD00FC2402ACE1C0FC47。仅在临时副本补充跨账户正向下载与逐字节断言，原脚本未变更。文末保留复验方法。

## 观察结果

| 验收项 | 实测 |
|---|---|
| Alpha | 登录、创建项目、导入材料并上传数据，Scatter、Line、Bar 均下载，签名与 1440 × 800 尺寸符合预期，三图摘要互异 |
| 同名数据来源 | signal.csv 的 index 取 0 至 3，reading 分别为 [1,3,7,12] 和 [12,8,4,1]。上升图与明确选择的旧图下载均为 39,944 字节。下降与刷新后手动重生成均为 43,904 字节 |
| Beta | 另建同名项目 Alpha sample，原数据集不可见。上传独立的下降样本，数据集 ID 与 Alpha 不同，当前来源标识匹配，生成并下载 43,904 字节折线图 |
| 内容核对 | 以上五次定向下载与各自预览及 [上升](../../ui-audit/phase-30/up.png)、[旧图](../../ui-audit/phase-30/previous.png)、[下降](../../ui-audit/phase-30/down.png)、[重开](../../ui-audit/phase-30/reopened.png)参考字节相同。Beta 使用下降参考。相同输入得到相同图像，隔离另由归属检查验证 |
| 切换与退出 | Beta 请求 Alpha 的 PNG 返回 404。第二标签页暂扣 Alpha 任务响应，换号再放行，未出现 Alpha 任务。返回、离线退出锁定与重试、会话失效、草稿清空及预览模式检查通过 |
| 错误恢复 | 真实本地读写与浏览器注入故障分开。模拟 409、422、预览 503、断网和项目权限错误等；预览重试未重发生成请求。浏览器宽度包括 1024、390、320 |

未覆盖生产环境、真实 iPad、实际 XLSX 导入、ML 训练、真实云服务、静态加密、备份恢复、自动清理或公开注册。账号间 PNG 拒绝验证方向为 Beta 读取 Alpha。延迟跨账户验证对象为任务列表。不得将此次结果扩展为全部隐私能力已通过。

## 本次临时复验步骤

以下为执行记录，供后续获准复验使用。只在既有本地工具环境、同一测试文件版本及临时目录下适用。

```powershell
$ErrorActionPreference='Stop'
$env:PATH="$env:TEMP\blankpage-node\node-v22.22.0-win-x64;$env:PATH"
$env:NODE_PATH="$env:TEMP\blankpage-ux-1212\node_modules"
Set-Location BlankPage-Web/frontend
@'
import os,sys,tempfile,subprocess,hashlib
from pathlib import Path
tests=Path('tests').resolve()
with tempfile.TemporaryDirectory(prefix='bp01-check-') as td:
 root=Path(td)
 out=root/'dist'
 def run(*args):subprocess.run(args,check=True)
 run('node','--version')
 run('node','node_modules/typescript/bin/tsc','--noEmit')
 run('node','node_modules/vite/bin/vite.js','build','--outDir',str(out))
 for p in sorted((out/'assets').iterdir()):print(p.name,hashlib.sha256(p.read_bytes()).hexdigest())
 js=(tests/'session-local.cjs').read_text(encoding='utf8')
 js=js.replace('const context = await browser.newContext',"""console.log('Chrome', browser.version())
    const context = await browser.newContext""")
 js=js.replace('async function exportHash(name) {',"""let n=0
    async function exportHash(name) {""").replace("return require('node:crypto').createHash", """const label=['up','previous','down','reopened','down'][n++]
      const fs=require('node:fs')
      const ref=fs.readFileSync(path.resolve('../../docs/ui-audit/phase-30',label+'.png'))
      assert.ok(bytes.equals(ref),'reference '+label)
      const previewBytes=await chart.evaluate(async img=>Array.from(new Uint8Array(await (await fetch(img.src)).arrayBuffer())))
      assert.ok(bytes.equals(Buffer.from(previewBytes)))
      console.log('PASS',n===5?'Beta':'Alpha',label,'download = preview = Phase 30',bytes.length,require('node:crypto').createHash('sha256').update(bytes).digest('hex'))
      return require('node:crypto').createHash""")
 mark="    await sidebar('Projects').click()\n    await page.getByRole('rowheader').filter({hasText:'Beta only'}).waitFor()"
 assert js.count(mark)==1
 js=js.replace(mark,"""    const betaSignal=await signal([12,8,4,1])
    assert.notEqual(betaSignal,down)
    await sidebar('Graphs').click()
    await configure(betaSignal)
    await generate.click()
    await button('Download PNG').waitFor({timeout:20000})
    assert.equal(await exportHash('Download PNG'),downHash)
    assert.equal(n,5)
    assert.ok((await page.locator('#graph-origin').innerText()).includes(betaSignal.slice(-6)))
"""+mark)
 file=root/'check.cjs'
 file.write_text(js,encoding='utf8')
 src=tests/'session-local.py'
 py=src.read_text(encoding='utf8').replace('str(tests / "session-local.cjs")','str(file)')
 sys.argv=[str(src),str(out)]
 exec(compile(py,str(src),'exec'),{'__name__':'__main__','__file__':str(src),'file':file})
'@ | & "$env:TEMP/blankpage-phase1-venv/Scripts/python.exe" -I -B -u -
exit $LASTEXITCODE
```
