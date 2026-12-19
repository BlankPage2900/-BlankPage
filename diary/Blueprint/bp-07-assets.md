> Historical snapshot of `docs/engineering-blueprint/bp-07/assets.csv` · Record date Unknown

# bp-07-assets

````csv
location,principal,category,classification,basis
accounts.json,account,identity,operational,account store
account atomic staging,system,temporary,review,crash remnants may contain all accounts
session cookie,browser,session,operational,expiry and revocation independent
in-memory workspace,browser,temporary,review,drafts and object URLs
sessions.sqlite3/web_sessions,user_id,session,operational,expiry independent
accounts.learning.sqlite3/course_progress,user_id,learning,review,no timestamp
engineering_permissions,user_id,authorization,operational,revocation state
engineering_creator_intro,user_id,preference,review,no inferred age
engineering_projects,owner_user_id,project,review,links assets and workspace
engineering_workspace_snapshots,owner_user_id,snapshot,review,may duplicate private state
engineering_approvals,owner_user_id,authorization,operational,single-use evidence
engineering_datasets,owner_user_id,dataset,review,processed bytes only
engineering_dataset_history,owner_user_id,history,review,details may contain backup paths
engineering_knowledge,creator_user_id,knowledge,review,reviewer and publication links
engineering_magazines,creator_user_id,publication,review,reviewer and publication links
engineering_magazine_revisions,creator_user_id,revision,review,version lineage
engineering_contributions,creator_user_id,contribution,review,source link and attribution
engineering_contributor_profiles,user_id,profile,review,public listing status
engineering_emergency_logs,user_id,audit,review,nullable principal
engineering_recovery_tokens,target_user_id,authorization,operational,expiry independent
engineering_model_confirmations,user_id,authorization,review,check related tasks
engineering_model_runs,user_id,model,review,outputs and artifacts
engineering_operation_logs,user_id,audit,review,redaction and retention
engineering_tasks,owner_user_id,task,review,active dependencies
engineering_task_checkpoints,task_id,checkpoint,review,join tasks before access
engineering_unified_history,owner_user_id,history,review,chat and engineering mixed
engineering_history_access_audit,accessing_user_id,audit,review,actor differs from owner
engineering_operation_restrictions,owner_user_id,authorization,operational,restriction state
uploads/project,owner+project,files,review,normalized uploads and derived data
uploads/project/graph,owner+project,PNG,review,no reliable creation registry
uploads/project/backup,owner+project,backup,review,bak and rollback copies
uploads/project/staging,owner+project,temporary,review,active writes and orphan files
uploads/_global,owner,files,review,separate scope
uploads/artifacts,owner,exports,review,resolve task references
engineering_archives,owner_user_id,original and initial processed,protected,explicit Windows local upload only
engineering_review_diary,owner_user_id,preview event,review,expiry independent of recovery evidence
engineering_previews,owner_user_id,review manifest,review,one revision per project and cycle
SQLite journal and WAL,system,transaction,operational,no independent file cleanup
source and curriculum,platform,original,protected,platform assets
browser localStorage,browser,preference,review,language and session coordination
browser cache and downloads,device,copy,uncontrolled,offline or user controlled
memory.json,unknown,legacy,unknown,default path only
host backup,operator,backup,unknown,restore window unconfirmed
external AI,provider,external,unknown,retention and actual use unverified
Drive,provider,external,unknown,no binding confirmed
Cloudflare,provider,external,unknown,no deployment evidence
process logs,operator,logs,unknown,sinks and retention unconfirmed
````
