# CH-01 — Proposed owner decision record

Parent [CH-00](CH-00.md) · Specification [CH-01](CH-01.md) ·
Current [V0 operating rules](../policy/v0/README.md)

**All four entries are proposals. No approval, effective date or execution permission is recorded.**
The project owner sets policy. Each user separately controls Google access,
memory consent and cleanup authorization for their own data.

| Decision | Proposed default | Consequence | Owner question | Status |
|---|---|---|---|---|
| CH-01-A · Retention | Per-object 240 hours, hourly UTC review while running, catch-up on restart | A platform preview may list an object before it is eligible. Offline time can delay Trash. | Approve the additional scan, its scope and the treatment of existing copies? | PENDING |
| CH-01-B · Frank Memory | Off by default. Explicit topic consent with a proposed 90-day review or renewal reminder. | Requires a V0 exception. No automatic deletion at review. Withdrawal immediately stops use. | Approve the review interval and define non-response and retention after withdrawal? | PENDING |
| CH-01-C · Account binding | One active private Google identity per BlankPage user, with exclusive binding and fresh authorization on reconnect | A different account cannot inherit old files or jobs. Lost Google access can leave remote actions unresolved. | Approve exclusive binding and the no-transfer recovery policy? | PENDING |
| CH-01-D · Encryption and recovery | Per-user encryption, local DPAPI, user-held offline recovery package. Review replaced backups after 30 days. | No automatic destruction. Loss of both key paths prevents recovery. | Approve package format, custody, independent backup destination and review interval? | PENDING |

### Review history

Owner follow-up received for A–D. The earlier 90-day expiry proposal is
superseded by a review reminder. The former 30-day backup window is a review
point only. These revisions are not approval to activate any policy.

## A · Ten days and the current platform cycle

**Existing V0 behavior.** OD-02 specifies a platform-wide ten-day preview
on fixed boundaries with separate authorization for disposal. This policy
does not prove a live scheduler is running. Its existing scope is unchanged.

**Proposed Cloud Hub behavior.** Add a separate
per-object review for enrolled Cloud Hub temporary data. A preview never
authorizes disposal. A file created one hour before a platform boundary
still has 239 hours left at that boundary. At exactly 240 hours it can be
evaluated. Neither upload nor synchronization resets the original UTC clock.
Offline time counts toward elapsed age. It cannot shorten 240 hours. On
restart review overdue items against trusted UTC, never round age up by scan
count or act on uncertain clocks. No automatic permanent deletion is permitted.

Apply the proposed rule only to newly enrolled temporary objects. Inventory
older objects and linked local copies separately. No retroactive enrollment,
migration or local deletion. A Cloud Hub Trash result covers only that copy.
Until approved, retain the existing operating rule and do not execute cloud cleanup.

Use the [CH-01 eligibility checks](CH-01.md#5-retention-trash-and-recovery)
before every mutation. Unknown ownership, classification, creation time,
references or permission blocks it. Original Materials and Important Uploads
remain protected even under a temporary parent. Require valid, revocable
cleanup authority. Move eligible individual objects to native Drive Trash only.
Never empty Trash automatically. Preserve OD-04 user confirmation and recovery
rights. Disclose provider expiry separately from the application's timer.

## B · Consent, access and withdrawal

V0 currently prohibits permanent profiles and treats teaching records as
temporary. No persistent writes until the project owner changes that rule
and the affected user opts in. Offer topic-specific facts such as a chosen
learning goal or an explicitly saved explanation preference. Exclude raw chat,
inferred interests, credentials, Diary events, uploads and Miru records.
Do not auto-convert course progress. Teaching remains available without consent.

Temporary teaching context serves the current interaction under existing V0
limits. Persistent memory is a separately approved fact for later sessions.
Show the exact fact, purpose, topic and retention terms before saving. Allow
the user to inspect, correct and request deletion. Bind each use to the user,
Frank, purpose, topic and current explicit consent. Never automatically turn
Diary events or temporary context into memory. No cross-agent fallback.

Propose a review reminder 90 days after opt-in or affirmative renewal.
The reminder alone neither expires consent nor authorizes deletion or renewal.
Non-response and an ultimate retention limit still require a decision.

At withdrawal, deny Frank retrieval and writes immediately, invalidate cached
context and cancel queued writes. Keep user rights available separately.
Require effective disposal authority at execution.
Without it, or with Drive disconnected, mark removal pending, show the user
how to remove the copy directly and never silently reconnect. Do not promise
erasure until verified. Keep no long-term backup of Frank Memory.

## C · Disconnect, reconnect and change of account

Bind the validated BlankPage session to a verified stable Google account
identifier and app-created private root. Email and folder names are insufficient.
Reject reuse across BlankPage accounts. Verify ownership and sharing for each
operation. Record a binding generation so stale jobs cannot resume.

On disconnect, disable the binding immediately, invalidate local grants and
queued jobs, and initiate provider revocation when possible. Report unresolved
revocation or in-flight work separately. Never use disconnected access for
cleanup. Disconnect never automatically deletes existing Drive files.

After a new authorization, verify the same identity, root and object ownership
before resuming. Reconcile interrupted work before allowing new operations.
For a changed account, require explicit unlinking and a fresh empty binding.
Never transfer grants, roots, objects or consents. With lost access, use
Google account recovery and BlankPage reauthentication. Verify recovery and
ownership again before permitting access. Support cannot bypass
either check. Quarantine conflicts for owner review without exposing content.

## D · Encryption, backups and restore

Retain existing Windows DPAPI protection and restricted local storage. Use
an established authenticated-encryption library for private cloud payloads.
Bind ciphertext to user, object and version. Store only opaque identifiers
and ciphertext in Drive. Keep OAuth client credentials, tokens, key material
and recovery secrets outside ordinary Drive folders, Git, logs and Diary.
The backend may decrypt only for an authorized operation. This design does
not promise protection from full control of the running backend.

Propose a separate key per user, locally wrapped under the Windows service
identity, with an encrypted recovery package held offline by that user.
No platform master recovery password. Require a synthetic recovery drill
before accepting private uploads. If the Windows identity and user recovery
package are both lost, stop recovery. Never fall back to plaintext.

Under OD-03, retain separate encrypted backups of necessary protected originals
and designated processed versions. Exclude routine temporary data, Diary,
memory and OAuth grants. The proposed 30-day window concerns superseded backup
copies only. It never permits automatic removal of protected files or their
last recoverable versions. Flag expired protected backup copies for authorized
review. Define the independent backup destination before activation.

Restore into isolation. Reverify identity, key access, integrity, versions,
holds and deletion records. Maintain minimal suppression metadata across every
recoverable window, including provider and offline copies. Never restore a
deleted object into service or claim full erasure while copies are unverified.

### Proposed offline recovery package and drill

DPAPI protects the local operational copy only. Cross-device recovery must
work without the original Windows profile. Propose one versioned UTF-8 JSON
envelope per user, stored offline outside Drive, containing a format version,
opaque user and key IDs, key revision, creation time, approved encryption
suite identifier and a library-generated authenticated wrapped key bundle.
Authenticate the metadata with the bundle. Include no plaintext key, account
credentials, OAuth grants or user documents. The user stores the independent
recovery secret separately. Library, suite and custody approval precede use.

1. Reauthenticate the user and verify account ownership and recovery authority.
2. On an isolated replacement host, validate the format, binding and revision.
   Unlock in memory with the separate recovery secret. Stop on any mismatch.
3. Verify a protected test copy, integrity, versions and suppression records.
   Rewrap the operational key under the new Windows identity with DPAPI.
4. Test readback in isolation and reconcile pending deletions before enabling
   access. Reauthorize Drive separately. On failure retain every original
   backup and quarantine the restore. Never automatically permanently delete
   protected backups or expire the last recoverable copy.

## Recording owner review

For each ID, append the owner's explicit outcome, any changed terms, evidence
reference, decision date and effective scope. Record rejected and deferred
items as such. Silence, an earlier architecture review or Google consent
cannot close a decision. Reconcile affected policy and notices before use.
