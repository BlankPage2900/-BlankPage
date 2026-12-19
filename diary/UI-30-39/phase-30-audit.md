> Historical snapshot of `docs/ui-audit/phase-30/audit.txt` · Record date Unknown

# phase-30-audit

````text
TIMING Scatter POST 2705 ms, POST response to PNG HTTP 503 9 ms
TIMING preview error to retry control 10 ms
TIMING preview retry to decoded PNG 180 ms
PASS Scatter PNG 45283 bytes
TIMING Line POST 417 ms, POST response to PNG HTTP 200 22 ms
PASS Line PNG 49776 bytes
TIMING Bar POST 493 ms, POST response to PNG HTTP 200 46 ms
PASS Bar PNG 23067 bytes
PASS graph input guards, 422, retry without replay, preview widths and navigation
PASS XLSX unavailable message and lost upload response recovery
PASS Chrome 158.0.8127.108
PASS reference and preview byte equality up 39944
PASS Y axis cleared and restored
OBSERVED width 390 main overflow 0
OBSERVED width 320 main overflow 0
PASS reference and preview byte equality previous 39944
PASS reference and preview byte equality down 43904
PASS same-name provenance, keyboard downloads, 422, interrupted POST and recovery 4afb4908d8968b7d3db0ae4fc8867e752ef6a79d2b540566f4762aae12004779 7400761bbf02a6836e6551304200ece5b80ed501bdcc39f5e46e4de260e23c06
PASS reference and preview byte equality reopened 43904
PASS controlled slow response, waiting message and single submission
PASS refresh guidance, explicit reopen and identical regenerated PNG
PASS materials, CSV, TSV, JSON, column statistics, paging, 409 recovery, 422 and narrow layouts
OBSERVED delayed response delivered
PASS interrupted generation did not populate second project
PASS dataset project switching and saved dataset reopen
PASS project create, duplicate, recent, reopen, list retry, lost response and narrow layouts
PASS guest gate, Login 401/403, session restoration, task ownership and details
PASS cross-account PNG denial
PASS dataset isolation across accounts with same project name
PASS simulated project 401, 403 and 404
PASS project isolation and same project name under a different owner
PASS sign-out, Back, two tabs, account switch and cross-account 404
PASS offline logout lock, retry, session loss, registration disabled and preview isolation
````
