import { useEffect, useState } from 'react'
import type { Session } from './session'
import type { Screen, Navigate } from './screens'
import type { Dataset, Column } from './DatasetWorkspace'
import { useRequest } from './ReleaseViews'

type Plan = {id:string; status:string; title:string; state:string;cancelling:boolean;plan:{action:string;notes:string;dataset:string;name:string;version:string;features?:string[];target?:string;model?:string};
  result:{dataset?:string;predictions?:number[];model?:string;mae?:number;best_model?:string;results?:Record<string,number>}}
type Model = {id:string;created:string;config:Plan['plan'];metrics:{mae:number}}
type Records = {plans:Plan[];models:Model[];compare?:boolean}

export function ProjectOperations({session,project,screen,selected,select,go}:{
  session:Session;project:string;screen:Screen;selected:string;select:(id:string)=>void;go:Navigate
}) {
  const {api,run,busy,feedback,zh} = useRequest(session)
  const base = 'projects/'+encodeURIComponent(project)
  const [records,setRecords] = useState<Records>({plans:[],models:[]})
  const [datasets,setDatasets] = useState<Dataset[]>([])
  const [columns,setColumns] = useState<string[]>([])
  const [dataset,setDataset] = useState(selected)
  const [title,setTitle] = useState('')
  const [notes,setNotes] = useState('')
  const [model,setModel] = useState('')
  const [target,setTarget] = useState('')
  const [features,setFeatures] = useState<string[]>([])
  const [action,setAction] = useState(screen === 'prediction' ? 'predict' : screen === 'bandgap-model' ? 'compare' :
    screen === 'models' ? 'train' : 'duplicates')
  const [review,setReview] = useState('')
  const names: Record<string,string> = zh ? {
    duplicates:'去除重复行', missing:'去除有缺失值的行',median:'数值缺失用中位数填充',
    train:'线性回归', compare:'带隙模型比较', predict:'批量预测'
  } : {duplicates:'Remove duplicate rows',missing:'Drop rows with missing data',median:'Fill numeric gaps with medians',
    train:'Linear regression', compare:'Compare band-gap models', predict:'Batch prediction'}
  async function inspect(id:string) {
    setDataset(id); setFeatures([]); setColumns([]); setTarget('')
    if (!id) return
    const info = await api<{inspection:{columns:Column[]}}>(base+'/datasets/'+encodeURIComponent(id))
    setColumns(info.inspection.columns.filter(c=>/^(u?int|float)/i.test(c.dtype)).map(c=>c.name))
  }
  async function refresh() {setRecords(await api<Records>(base+'/plans'))}
  function load(){void run(async()=>{
    await refresh()
    const rows = await api<Dataset[]>(base+'/datasets')
    setDatasets(rows)
    await inspect(rows.some(r=>r.dataset_id===dataset) ? dataset : '')
  })}
  useEffect(load,[])
  const training = action === 'train' || action === 'compare'
  const y = action === 'compare' ? 'expt_gap' : target
  const valid = dataset && (action !== 'compare' || records.compare) && (training ? columns.includes(y) && features.length>0 && features.length<=16 :
    action !== 'predict' || records.models.some(m=>m.id===model))
  function decide(task:string, decision:string) {
    void run(async()=>{
      try { await api(base+'/plans',{task,decision}) } finally { await refresh() }
    })
  }
  function draftPlan(){
    if (!window.confirm(zh?'将任务标题和角色指令发给 Google Gemini 生成建议？可能计费，Google 可能保留内容。请勿发送私人资料。':
      'Send the task title and role instructions to Google Gemini for suggestions? Charges may apply. Google may retain content. Avoid private data.')) return
    void run(async()=>{
      const result = await api<{reply:string}>('chat',{owner:session.user?.user_id,agent:'Miru',confirm:true,
        text:(zh?'简要列出工程计划及检查步骤：':'Draft a short engineering plan and validation steps for: ')+title})
      setNotes(result.reply.slice(0,3000))
    })
  }
  return <section className="project-operations">
    <div className="text-actions">
      <button onClick={()=>go('dataset')}>{zh?'数据集':'Datasets'}</button>
      <button onClick={()=>go('analyzer')}>{zh?'带隙分析':'Use the Varshni equation'}</button>
      <button onClick={()=>go('task-panel')}>{zh?'任务面板':'Task Panel'}</button>
      <button disabled={busy} onClick={load}>{zh?'刷新':'Refresh plans'}</button>
    </div>
    {feedback}
    <fieldset disabled={busy} className="control-grid">
      <label>{zh?'数据集':'Project dataset'}<select value={dataset} onChange={e=>void run(()=>inspect(e.target.value))}>
        <option value="">{zh?'选择数据':'Choose dataset'}</option>
        {datasets.map(d=><option value={d.dataset_id} key={d.dataset_id}>{d.name} · {d.dataset_id.slice(-6)}</option>)}</select></label>
      <label>{zh?'操作':'Operation'}<select value={action} onChange={e=>{setAction(e.target.value);setFeatures([])}}>
        {Object.entries(names).filter(([id])=>id!=='compare'||records.compare||action==='compare').map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      {action==='compare' && records.compare===false && <p role="alert">{zh?'服务器无法加载模型比较库。':'The server could not load the comparison library.'}</p>}
      {training && <>
        {action==='train' ? <label>{zh?'目标':'Target column'}<select value={target} onChange={e=>{setTarget(e.target.value);setFeatures([])}}>
          <option value="">—</option>{columns.map(c=><option key={c}>{c}</option>)}</select></label> :
          <p>expt_gap · Random Forest / HistGradientBoosting / MLP / Baseline · 20–2000 {zh?'行':'rows'}</p>}
        <fieldset><legend>{zh?'数值特征':'Numeric features'} (1–16)</legend>
          {columns.filter(c=>c!==y).map(c=><label key={c} className="check-field"><input type="checkbox" checked={features.includes(c)}
            onChange={e=>setFeatures(e.target.checked?[...features,c]:features.filter(f=>f!==c))}/>{c}</label>)}</fieldset>
        <p>{zh?'训练 70%，验证 30%，按平均绝对误差评估。':'70% training, 30% validation. Results use mean absolute error.'}</p>
      </>}
      {action==='predict' && <label>{zh?'已保存模型':'Saved model'}<select value={model} onChange={e=>setModel(e.target.value)}>
        <option value="">—</option>{records.models.map(m=><option key={m.id} value={m.id}>{m.config.target} · {m.id.slice(-6)} · MAE {m.metrics.mae.toPrecision(4)}</option>)}</select></label>}
      <label>{zh?'任务标题':'Task title'}<input maxLength={200} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <button disabled={!title.trim() || !!notes} onClick={draftPlan}>{zh?'请 Miru 起草建议':'Draft suggestions with Miru'}</button>
      <label>{zh?'审核备注（不会执行）':'Review notes (never executed)'}<textarea maxLength={3000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
      <button disabled={!valid} onClick={()=>void run(async()=>{
        const task = await api<{id:string}>(base+'/plans',{title,notes,dataset,action,model,target,features})
        setReview(task.id); await refresh()
      })}>{zh?'准备审核':'Prepare for review'}</button>
    </fieldset>
    <h3>{zh?'计划与结果':'Plans and results'}</h3>
    {records.plans.map(({id,status,plan,title,result,state,cancelling})=><details className="workspace-detail" key={id} open={review===id || undefined}>
      <summary>{title} · {status}</summary>
      <p>{names[plan.action]} · {plan.name} · {plan.dataset.slice(-6)} · SHA256 {plan.version.slice(0,12)}</p>
      {plan.features && <p>{plan.features.join(', ')} → {plan.target} {plan.model}</p>}
      {plan.notes && <p style={{whiteSpace:'pre-wrap'}}>{plan.notes}</p>}
      <button disabled={busy} onClick={()=>void run(async()=>{
        await inspect(plan.dataset)
        setTitle(title);setNotes(plan.notes);setAction(plan.action);setTarget(plan.target??'')
        setFeatures(plan.features??[]);setModel(plan.model??'')
        document.querySelector<HTMLSelectElement>('.project-operations select')?.focus()
      })}>{zh?'复制为新草稿':'Copy to new draft'}</button>
      {status==='Awaiting Approval' && (cancelling ? <>
        <p>{zh?'取消后无法恢复。':'Cancellation cannot be undone.'}</p>
        <button disabled={busy} onClick={()=>decide(id,'confirm-cancel')}>{zh?'确认取消':'Confirm cancellation'}</button>
        <button disabled={busy} onClick={()=>decide(id,'withdraw')}>{zh?'保留计划':'Keep plan'}</button>
      </> : state==='paused' ? <button disabled={busy} onClick={()=>decide(id,'resume')}>{zh?'继续审核':'Resume review'}</button> : <>
        <p>{zh?'仅执行上面的操作。清理将另存为普通工作副本。':'Only the reviewed operation will run. Cleaning creates a separate, unencrypted working copy.'}</p>
        <button disabled={busy} onClick={()=>decide(id,'approve')}>{zh?'批准并运行':'Approve and run'}</button>
        <button disabled={busy} onClick={()=>decide(id,'reject')}>{zh?'拒绝':'Reject'}</button>
        <button disabled={busy} onClick={()=>decide(id,'pause')}>{zh?'暂停审核':'Pause review'}</button>
        <button disabled={busy} onClick={()=>decide(id,'cancel')}>{zh?'取消计划':'Cancel plan'}</button>
      </>)}
      {result.dataset && <button onClick={()=>{select(result.dataset!);go('dataset')}}>{zh?'打开副本':'Open cleaned copy'}</button>}
      {result.model && <p>{result.model} · MAE {result.mae}</p>}
      {result.best_model && <p>{zh?'最佳模型':'Best model'} · {result.best_model}</p>}
      {Object.entries(result.results??{}).map(([key,value])=><p key={key}>{key} · MAE {value}</p>)}
      {result.predictions && <>
        <p>{result.predictions.length} {zh?'行，前十项':'rows, first ten'} · {result.predictions.slice(0,10).join(', ')}</p>
        <button onClick={()=>{
          const link = document.createElement('a')
          link.href=URL.createObjectURL(new Blob(['prediction\n'+result.predictions!.join('\n')],{type:'text/csv'}))
          link.download='predictions.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
        }}>{zh?'下载预测':'Download predictions'}</button>
      </>}
    </details>)}
  </section>
}
