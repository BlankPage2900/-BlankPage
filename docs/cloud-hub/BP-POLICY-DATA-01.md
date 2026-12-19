# BlankPage V0 — Data Retention & Deletion Policy

## Cloud Hub Batch 3

**Owner decision record · 2026-12-19 · Policy documentation only**

The Owner approved the following three decisions for the scope stated here.
The earlier batches and Draft 0.1 below are preserved as recorded. Their
open-status references reflect the time of each review. The current status
of D-07 through D-09 is recorded here. D-05 and D-06 retain their separate
lifecycles. The earlier D-09 question about OAuth token policy is not
resolved by the narrower V0 recovery decision. CH-01-A through CH-01-D
remain pending. No collection, access, deletion, recovery or deployment is
authorized by this documentation update.

### D-07 — Deletion, Backup and Data Lifecycle

**OWNER APPROVED · 2026-12-19**

Protected data must never be automatically deleted. Verify the requester,
ownership, classification, deletion scope, authorization and dependencies
before any action. If ownership, classification, scope or dependencies are
uncertain, suspend deletion for Owner review. A request concerning one copy
does not authorize removal of unrelated data.

| Category | Required outcome |
|---|---|
| Original Materials | On the user's explicit, verified request, permanently remove the cloud original and all covered system-controlled copies. Trash alone is insufficient. Never modify or delete files on the user's local computer. Keep the independent Markdown version unless separately deleted. |
| Markdown (D-05) | Only its own deletion request starts the ten-calendar-day pending state. Exclude ordinary use. Allow restoration by the same Internal User ID re-uploading a matching content hash without reconversion. Permanently delete the pending version at expiry unless legitimately restored. |
| Temporary files (D-06) | Follow the Malaysia Time batch notice and authorization process and all eligibility checks. Move eligible files to Google Drive Trash only. Never automatically empty Google Drive Trash. No general erasure rule overrides D-06. |

Apply the corresponding disposition to covered system-controlled copies
and backups wherever technically supported. Preserve minimal deletion records
independently of restorable content. Before returning a restore to service,
reconcile object identities and versions against those records. Never
republish deleted data. Block release if reconciliation cannot be verified.
Preventing reappearance does not prove physical erasure.

Immutable snapshots, offline media or provider-managed retention may
prevent selective erasure. Record outstanding copies and limitations,
escalate unresolved scope to the Owner and do not claim complete deletion.
No backup purge or restore control has been implemented or verified here.
Any conflict with protected-copy safeguards requires review before action.

### D-08 — Owner-only Memory Management

**OWNER APPROVED · 2026-12-19**

BlankPage's Owner manages system Memory, including maintenance, correction
and deletion. Ordinary users cannot directly view, edit, correct or delete
system Memory. V0 provides no user-facing Memory editor or deletion controls.
This supersedes earlier direct user management proposals. Keep existing
Memory names and agent boundaries. Consent and withdrawal remain distinct
from management rights. This decision does not enable persistent Memory,
grant general access to private source records or resolve CH-01-B.

### D-09 — V0 Security and Recovery Scope

**OWNER APPROVED · 2026-12-19**

V0 Early Access targets approximately 10 users. V1 targets approximately
20 additional users, up to approximately 30 users in total. These are
planning targets only. Early Access is not opened by this decision.

Defer Recovery Package generation, user-managed recovery and self-service
recovery of lost packages. Advanced encryption-key recovery is deferred
to future V1/V2 evaluation. None is a V0 deliverable. The Owner may
manually assist with a forgotten-password reset without retrieving or
exposing the original password. Password reset does not recover encryption
keys, restore files or reauthorize Google access. Existing credential
protection requirements remain in force.

### Batch 3 implementation boundary

See the [tracker](CH-00.md), [architecture](CH-01.md) and
[connector plan](CH-04-google-drive-connector-plan.md). The earlier
operating rules and connector lack a verified path for D-05 permanent
removal across all copies. The Day 11 response cutoff and evidence of
delivery remain unspecified. No implementation authority follows from
these policy decisions.

---

## Cloud Hub Batch 2

**D-04, D-05 and D-06 · OWNER APPROVED · 2026-12-19**

The Owner explicitly approved all three policy decisions on 2026-12-19.
Batch 2 governs the design where it amends the [Batch 1 baseline](#cloud-hub-batch-1--version-02).
The original approval record below is unchanged. This approval covers
documentation only. Existing operating controls stay in force. No access,
collection, cleanup, OAuth setup or implementation is authorized.
D-07, D-08 and D-09 remain pending. All four
[CH-01 decisions](CH-01-decisions.md) retain their pending status.

### D-04 — Owner-only User Activity Diary

**OWNER APPROVED · 2026-12-19**

Maintain an independent User Diary for each immutable Internal User ID.
The ID identifies the subject of the activity, not a reader. Only the
project Owner may access the records. Ordinary users cannot view, edit or
delete any Diary records, including their own. The backend may append only
validated summaries. Retain these records long-term, outside Temporary cleanup.

Limit entries to Internal User ID, timestamp, feature category, action type
and execution status. Examples include login, Frank learning activity, Miru
task execution, project creation, file processing and Markdown generation.
Do not copy prompts, private conversations, file contents, filenames,
passwords, API keys, OAuth tokens or other sensitive details. Omit any field
that cannot be safely reduced to the permitted metadata.

Keep this activity summary distinct from System Diary issue evidence,
Owner Engineering Diary development records, Frank Memory and User Activity
History. No automatic cross-copying or implied permission to inspect source data.

**Precedence.** D-04 replaces the earlier user-readable Diary access rule.
Do not put Owner-only records in a user's Drive, assume a hidden UI enforces
privacy, or reclassify existing entries. Confirm storage custody, notice,
access enforcement and treatment of existing records before collection.

### D-05 — Original Materials and Markdown lifecycle

**OWNER APPROVED · 2026-12-19**

| User action | Cloud original | Independent cloud Markdown |
|---|---|---|
| Convert | Preserve original bytes without modification. | Create a distinct version with its own identity and lifecycle. |
| Download active Markdown | No effect. | Return the stored file to the user's computer without AI processing or conversion. |
| Confirm original deletion | Permanently delete only the authorized cloud original. Moving it to Trash alone is insufficient. | Keep the current Markdown and its existing state. No new deadline starts. |
| Delete Markdown | No effect. | Immediately enter a disclosed backend pending-deletion state for ten calendar days. |
| Restore through eligible re-upload | Verify the re-uploaded original independently. | Restore the matching pending version without reconversion. Cancel its pending deletion only on verified restoration. |
| Reach the Markdown deadline without restoration | No effect. | End reuse and permanently delete the pending version under the separately authorized D-05 procedure. |

Verify the authenticated owner, immutable Internal User ID, exact object and
version, current binding, dependencies, holds and deletion authority. An
original deletion request must never affect files on the user's computer.
Never cascade either deletion to the other version. Do not infer permission
to dispose of Important Uploads or claim deletion of unrelated backups.

Start the Markdown window at the confirmed Markdown deletion event. Disclose
the deadline and the reuse terms to the user. Hide pending content from
ordinary listing, downloads, search, processing, AI context and project jobs.
Allow reuse only when the same Internal User ID re-uploads matching original
bytes before the deadline. Compare a backend-computed content hash with a
protected, user-scoped source fingerprint. A filename match alone never
qualifies. Never search across users or retain the original just for matching.
Reject ambiguous versions. Serialize restoration against finalization so a
stale purge cannot destroy a restored version.

Pending content must never become an indefinite, undisclosed cache. If
finalization fails, keep it inaccessible, report the unresolved deletion,
escalate for review and verify the outcome before claiming success.
The D-05 clock is independent of upload batches, extensions and notices.

**Deletion conflict.** The original requires explicit permanent deletion
and the Markdown deadline requires delayed permanent deletion following a
user request. Both differ from ordinary Trash handling. The latter requires
an explicit exception to the baseline prohibition on automated permanent
destruction. D-07 remains pending. Confirm deletion scope, confirmation
requirements, recovery copies, treatment of protected overlaps and the
precise local-time cutoff for the tenth calendar day before implementation.

### D-06 — Calendar-day Temporary retention

**OWNER APPROVED · 2026-12-19**

For eligible Temporary uploads, D-06 replaces D-02's per-file 240-hour
eligibility test. Use Malaysia Time (UTC+8) consistently for
upload dates, notice dates, extensions and reminders. Record the timezone
and date used for each batch. Do not guess a missing timezone or use the
browser's clock. Group all eligible files for one immutable Internal User ID
and one local upload date together, regardless of project, hour or minute.
The upload date is Day 0 and does not count. The next local date is Day 1.
Never combine users. Unclassified files and protected categories are excluded.

| Platform date | Day | Event |
|---|---:|---|
| December 12 | 0 | Upload date, excluded from the count |
| December 13 | 1 | First counted calendar day |
| December 21 | 9 | Last day before the notice |
| December 22 | 10 | Notify the user at approximately 04:00 that cleanup is scheduled |
| December 23 | 11 | Send the second notification if the user has not responded |

Day 10 is a notice and decision point. It may arrive before 240 elapsed
hours. Do not combine the two clocks or use a platform-wide OD-02 preview
as consent. Catch up missed notices after downtime without assuming delivery.

1. **Continue retaining the batch.** Extend the entire batch by another
   ten calendar days and issue a fresh notice at the next deadline. Invalidate
   earlier choices. For late replies, the proposed extension starts on the
   later of the current due date and the local response date.
2. **Allow deletion.** An authenticated explicit deletion choice authorizes
   the eligibility checks below for this batch.
3. **No response after the second notification.** Continued non-response
   after both notifications counts as authorization to proceed with eligible
   Temporary cleanup. This supersedes the earlier indefinite reminder proposal.
   A failed or unverified notification cannot establish non-response. Record
   this basis separately from an explicit choice. Do not infer permission
   from Day 10 alone or from the calendar rolling over to Day 11.

**Mandatory checks for either authorization path.** Bind the decision and
notification evidence to the same user, batch membership and revision.
Recheck ownership, classification, authorization, binding, version, protection,
holds and dependencies immediately before each action. Honor any extension.
Block uncertain items and files needed by an active project or running task.
Do not include new or changed files. Move only verified eligible files
individually to Google Drive Trash. Never automatically empty Trash or
permanently delete Temporary files. Record sanitized outcomes.

**Open implementation details.** No exact Day 11 send time or response cutoff
after the second notification was specified. Do not assume immediate disposal.
Confirm delivery evidence, the late-extension rule, treatment of older batches
and non-uploaded artifacts, and coordination with OD-02 and CH-01-A.
Markdown pending deletion, the
three diaries, protected files and other excluded records never enter D-06.

---

## Cloud Hub Batch 1 — Version 0.2

**BP-POLICY-DATA-01 · OWNER APPROVED**

**Approval record — 2026-12-19.** The Owner replied “approve” to the
complete Batch 1 review of Draft 0.2. D-01, D-02 and D-03 changed from
PENDING OWNER APPROVAL to OWNER APPROVED as policy. Separately reserved
decisions remain open. No new collection, access,
compression, migration or disposal is authorized here. The
[operating V0 policy](../policy/v0/README.md) remains authoritative.
See the [tracker](CH-00.md), [architecture](CH-01.md),
[decision log](CH-01-decisions.md) and [connector plan](CH-04-google-drive-connector-plan.md).

**Decision history.** Draft 0.1 is preserved below. Batch 1 expands D-01
from the temporary inventory to all classifications, D-02 from eligibility
scope to the full temporary lifecycle, and D-03 from log duration to Owner
review. D-04 through D-09 and CH-01-A through CH-01-D remain open. The
previously confirmed Engineering Diary classification still stands. It does
not confer approval on the batch or prove that access restrictions are enforced.

### D-01 — Data Classification

**OWNER APPROVED**

Only positively classified ordinary Temporary Data enters D-02. A folder,
file extension, age or association with a temporary job cannot demote a
protected record. When classes overlap, apply the strongest protection and
block cleanup until ownership and classification are resolved.

| Category | Boundary and purpose | Batch 1 retention and disposal rules |
|---|---|---|
| User Identity & Profile | Account owner and authorized identity services | Govern through the account lifecycle. Exclude from temporary cleanup. |
| User Memories | Separate by user, agent, topic and purpose. Persistent Frank Memory stays off by default and requires explicit consent. | Inspection, correction and removal requests remain available. Withdrawal suspends retrieval and writes. A proposed 90-day review does not authorize deletion. D-08 remains open. |
| User Activity History | User-scoped activity records, separate from context and logs | No disposal by compression or D-02. Reconcile existing V0 activity rules before activation. |
| System Error Logs | Restricted diagnostic events about failures | No automatic deletion. Owner review under D-03. |
| Security Audit Logs | Restricted authentication, authorization and security evidence | No automatic deletion. Owner review under D-03. |
| Owner Engineering Diary | Owner-only development history, technical decisions, tests and reports | Long-term, excluded from automated cleanup. |
| System Diary | Owner-only, sanitized issue evidence and feedback, partitioned by Internal User ID or system-wide scope | Long-term, excluded from D-02. Only the Owner may review and approve eventual cleanup. |
| User Diary | A private diary belonging to one user. No cross-user access or automatic forwarding to the Owner. | Excluded from D-02. Duration and manual removal remain open under D-04. |
| Original Materials | Preserve original bytes separately from processing outputs | Never automatically trash, overwrite or delete. Manual handling remains under D-05. |
| Important Uploads | Protect immediately on designation, including designated processed versions | Never automatically trash or delete. D-05 covers manual handling and recovery. |
| Project Configuration | Owner-scoped project settings and restoration metadata | Retain with the project. No routine temporary disposal. |
| Generated Results | Saved outputs and results referenced by a project | Protect by default. Only a separately identified disposable working copy may qualify under D-02. |
| Account Binding Records | Backend-only account associations and binding revisions | Govern by disconnect and recovery policy. Keep tokens separate. D-09 remains open. |
| Temporary Data | Explicitly disposable intermediates, conversion outputs, extraction artifacts, working graphs, short-lived caches and test artifacts | D-02 applies per eligible object. Exclude retained evidence and protected dependencies. |
| Raw Context | User-scoped source context for a proposed compression job | Preserve until verified replacement and separate authority for source removal. No automatic disposal by age. |
| Compressed Context | Derived context linked to its source version and authorized purpose | Separate from Frank Memory and Activity History. Inherit source privacy and applicable limits. No renewed retention by compression. |

#### Context compression proposal

At approximately three days, consider eligible Raw Context for compression.
This is a processing checkpoint only. It neither triggers deletion nor changes
the 240-hour rule. Check the same user, purpose and source version, complete
coverage, integrity and successful readback of the compressed output. Record
the sanitized verification result. On failure, partial output, changed source
or uncertain verification, keep the original and flag the issue for review.
Escalate conflicts with applicable retention limits rather than silently
extending them. Even successful verification requires separate authorization
before source removal. Compression must never delete Activity History or
other protected records, or promote either context form into Frank Memory.

### D-02 — Temporary Retention

**OWNER APPROVED**

1. Measure 240 elapsed hours from the trusted creation timestamp of each
   eligible ordinary temporary object. An hourly History Timer scan is
   proposed. Offline time counts. Resume overdue checks without rounding
   age up or resetting timestamps on retries or synchronization.
2. Keep OD-02's existing platform-wide ten-day preview separate. A preview
   never authorizes disposal. D-06 must settle the relationship before use.
3. A separate executor must recheck ownership, account binding, classification,
   age, current revocable authority, version, holds, importance and active
   references or process dependencies. Unknown, inaccessible, promoted or
   disputed items are blocked. Prevent concurrent or duplicate actions.
4. Move only individually verified eligible Drive files to native Trash.
   Never trash entire parent folders, infer local deletion from a cloud
   result, automatically empty Trash or permanently destroy data.
5. Record sanitized time, scope, action, reason and verified outcome. Reconcile
   interrupted actions before retry. Distinguish recoverable Trash from
   permanent deletion and disclose provider expiry. D-07 remains open.

### D-03 — System Logs and Owner Review

**OWNER APPROVED**

System Error Logs and Security Audit Logs have no automatic deletion schedule.
Only the Owner may review and approve cleanup. Separate review intervals,
retention limits and authorized manual procedures remain unresolved. Keep
operational logs distinct from curated System Diary cases. Do not copy full
logs into any diary. Retain only necessary evidence with restricted access.

#### System Diary

The System Diary supports Owner investigation of incorrect AI responses,
user-reported AI problems, engineer reports and feedback, backend failures,
API errors and AI service incidents. This is a logical Owner-only namespace
outside all user Drive roots. Its physical location and controls are undecided.

```text
system-diary/
  users/
    <internal-user-id-A>/
      AI-Errors/
      User-Reports/
      Feedback/
    <internal-user-id-B>/
      AI-Errors/
      User-Reports/
      Feedback/
  system-wide/
    Backend-Errors/
    API-Errors/
    AI-Service-Errors/
```

- Resolve the affected Internal User ID server-side. Never partition by
  display name, email or a submitter-supplied identity. Keep unrelated users'
  evidence separate. System-wide incidents contain no private user payloads.
- Where available, record an opaque issue ID, UTC timestamp, affected module,
  issue category, report source (user, engineer or service), sanitized
  description and review status. Mark unknown details as unknown. A short,
  relevant sanitized excerpt may support review when justified.
- Never automatically copy complete conversations, uploaded files, raw
  requests or responses. Before storage, redact passwords, API keys, OAuth
  codes and tokens, cookies, credentials, private links and other secrets.
  If safe redaction is uncertain, omit the content and record only safe metadata.
- Submission gives no browsing or review rights. Users cannot inspect other
  users' reports. Only the Owner may inspect the complete archive or approve
  cleanup. No such access extends to a user's private Diary, files or memory.
  No automatic copying between the three diaries, into memory or into Git.
- Preserve necessary evidence long-term. Exclude all System Diary cases
  from the 240-hour cycle, including closed cases. Owner review must check
  unresolved investigations, evidence dependencies and holds before any
  separately authorized cleanup. Approval alone does not implement deletion.

#### Review boundary

Before activation, reconcile V0 rules for temporary activity, context and
review events, distinguish private User Diary entries from operational
records, and verify Owner-only access to both protected archives. Git
tracking alone does not enforce Owner-only access. No approval is inferred.

---

## Historical record — Draft 0.1

**Document ID:** BP-POLICY-DATA-01  
**Version:** Draft 0.1  
**Status:** DRAFT — Pending Owner Review  
**Scope:** BlankPage V0 / Cloud Hub

---

## 1. Purpose

Define how BlankPage stores, retains, protects, archives and deletes data.

The primary objectives are:

1. Protect important user data from accidental deletion.
2. Separate temporary processing data from persistent user data.
3. Keep Owner-only engineering records private.
4. Establish predictable retention rules.
5. Prevent unauthorized or irreversible deletion.
6. Ensure all automated cleanup operations are auditable.

## 2. Data Classification

### 2.1 Owner Engineering Diary

**Status: CONFIRMED**

Purpose:
- Record BlankPage development history.
- Preserve technical decisions and architecture changes.
- Preserve implementation and testing reports.
- Maintain project engineering evidence.

Rules:
- Owner-only access.
- Ordinary users must never access these records.
- Long-term retention.
- Excluded from automated cleanup.
- Not subject to the 240-hour temporary-data policy.
- Separate from ordinary User Diary storage.

### 2.2 Original Materials

**Status: PROPOSED — Pending Owner Approval**

Purpose:
- Preserve original files uploaded by users.
- Maintain an unchanged copy of source materials.

Proposed rules:
- Never automatically delete.
- Preserve original file contents.
- Do not overwrite originals during processing.
- Require explicit authorization for manual deletion.

### 2.3 Important Uploads

**Status: PROPOSED — Pending Owner Approval**

Purpose:
- Preserve files explicitly designated as important by users.

Proposed rules:
- Never automatically delete.
- Preserve user-designated importance.
- Exclude from temporary cleanup.
- Require explicit authorization for manual deletion.

### 2.4 Frank Memory

**Status: PROPOSED — Pending Owner Approval**

Purpose:
- Preserve explicitly authorized long-term learning context for Frank.

Proposed rules:
- Disabled by default.
- Requires explicit, topic-specific user consent.
- Users can inspect and correct stored memories.
- Consent withdrawal suspends future access and writes.
- Not subject to the 240-hour temporary cleanup policy.
- No automatic deletion merely because a review period expires.

### 2.5 User Diary

**Status: PROPOSED — Pending Owner Approval**

Purpose:
- Store private diary records belonging to individual users.

Proposed rules:
- Strict per-user isolation.
- Never accessible to other users.
- Separate from Owner Engineering Diary.
- Excluded from temporary cleanup unless a separate retention policy is approved.

### 2.6 Temporary Data

**Status: PROPOSED — Pending Owner Approval**

Potential contents:
- Intermediate processing files.
- Temporary conversion outputs.
- Disposable extraction artifacts.
- Temporary graph-generation files.
- Short-lived cache data.
- Temporary test artifacts.

Proposed retention:
- 240 hours per eligible object.

Cleanup requirements:
1. Verify ownership.
2. Verify classification.
3. Verify retention eligibility.
4. Check that the object has not been promoted to an important category.
5. Check that no active process depends on it.
6. Move eligible objects to Google Drive Trash.
7. Record sanitized cleanup evidence.
8. Never automatically empty Trash.

Uncertain classification or ownership must block deletion.

### 2.7 System Logs

**Status: PENDING OWNER DECISION**

Potential contents:
- Authentication events.
- Application errors.
- Storage operation metadata.
- Cleanup execution records.
- Security audit events.

Logs must not contain plaintext credentials, access tokens or unnecessary sensitive user content.

A separate retention period must be established.

### 2.8 OAuth Credentials and Tokens

**Status: PROPOSED — Pending Security Review**

Rules:
- Never expose credentials to frontend code.
- Store tokens using an approved encryption mechanism.
- Revoke or invalidate credentials following account disconnection or authorization withdrawal.
- Do not include credentials in Engineering Diary or ordinary logs.
- Token retention and recovery rules must follow the approved CH-01-D security policy.

---

## 3. Retention Rules Summary

| Data category | Automatic deletion | Retention |
|---|---|---|
| Owner Engineering Diary | No | Long-term |
| Original Materials | No | Until authorized deletion |
| Important Uploads | No | Until authorized deletion |
| Frank Memory | No automatic expiry | Consent-based |
| User Diary | No automatic expiry proposed | Pending |
| Temporary Data | Proposed | 240 hours |
| System Logs | Pending | Pending |
| OAuth Tokens | Lifecycle-based | Security policy |

## 4. Automated Cleanup Architecture

The cleanup service must operate independently of the application upload and processing pipelines.

It must:

- Use per-object retention timestamps.
- Support delayed or missed cleanup cycles.
- Recheck ownership and classification before action.
- Skip ambiguous or inaccessible records.
- Avoid permanent deletion.
- Maintain sanitized audit records.
- Prevent duplicate or concurrent cleanup operations.

The existing platform-wide ten-day review cycle and per-object 240-hour eligibility rule must remain conceptually separate until their final interaction is approved.

## 5. Data Deletion Safety

No automated process may permanently destroy user data.

The proposed deletion sequence is:

1. Identify eligible temporary objects.
2. Verify authorization and ownership.
3. Verify classification and retention deadline.
4. Move eligible objects to Trash.
5. Record the operation.
6. Allow manual recovery through Trash where supported.

Permanent deletion requires a separate, explicitly approved policy.

## 6. Outstanding Owner Decisions

The following decisions remain unresolved:

- **D-01:** Confirm the complete list of Temporary data.
- **D-02:** Confirm whether the 240-hour rule applies to every temporary artifact or only selected categories.
- **D-03:** Determine System Logs retention.
- **D-04:** Define User Diary retention and manual deletion behavior.
- **D-05:** Define Original Materials and Important Uploads manual deletion and recovery behavior.
- **D-06:** Approve the relationship between platform-wide ten-day review and per-object 240-hour cleanup.
- **D-07:** Approve permanent deletion and Trash recovery boundaries.
- **D-08:** Finalize Frank Memory consent withdrawal and retention details.
- **D-09:** Finalize OAuth token revocation, encryption and recovery policy.

## 7. Approval Boundary

This document is a policy draft.

No new deletion behavior is authorized by this document.

Existing retention behavior remains authoritative until the Owner explicitly approves the corresponding policy changes.

Implementation must not begin until the relevant policy decisions are approved.

---

**End of Draft 0.1**
