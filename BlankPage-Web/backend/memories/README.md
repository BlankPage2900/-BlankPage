# Frank memory boundary

See [CH-01](../../../docs/cloud-hub/CH-01.md) and [CH-03](../../../docs/cloud-hub/CH-03.md).
This package is dormant. No routes, adapters, timers, credentials or data are
registered. Existing chat and course progress do not import it.

Only a trusted backend may supply a current Frank grant. Derive it from
independent authorization checks at operation time. Supply no grant for
withdrawal, disconnection, an unavailable provider, another agent or an
unverified account. A scope comparison alone cannot establish identity,
ownership, consent or authorization. Never construct a grant from client data.

Future adapters must check the fact's owner, namespace, version and parent
within the operation. A removal request is not a deletion. After withdrawal,
use a separately authenticated owner rights workflow for inspection and
removal without reinstating Frank access. No Diary import or Miru fallback.
