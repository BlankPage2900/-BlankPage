> Historical snapshot of `docs/ui-audit/phase-26/audit.txt` · Record date Unknown

# phase-26-audit

````text
Chrome 158.0.8127.108 1024x768, desktop pointer
GET /api/session 401 396 ms
POST /api/session 401 2803 ms
POST /api/session 200 2605 ms
GET /api/session 200 19 ms
GET /api/session 200 37 ms
GET /api/projects 200 38 ms
GET /api/session 200 45 ms
POST /api/projects 201 77 ms
GET /api/session 200 25 ms
GET /api/projects 200 146 ms
GET /api/projects/project-1/datasets 200 59 ms
GET /api/session 200 25 ms
POST /api/projects/project-1/datasets 422 49 ms
GET /api/session 200 25 ms
POST /api/projects/project-1/datasets 201 158 ms
GET /api/projects/project-1/datasets/dataset-2 200 92 ms
DATA P1-up dataset-2 [1,3,7,12]
GET /api/projects/project-1/datasets 200 122 ms
GET /api/projects/project-1/datasets/dataset-2 200 104 ms
GET /api/session 200 16 ms
POST /api/projects/project-1/graphs 201 8146 ms
GET /api/projects/project-1/graphs/graph-3 503 9 ms
SAVE /api/projects/project-1/graphs/graph-3 dataset-2 index reading Line
Retry button visible after 8260 ms
GET /api/projects/project-1/graphs/graph-3 200 55 ms
GET /api/projects/project-1/graphs/graph-3 200 44 ms
PNG P1-up 39944 preview=download 4afb4908d8968b7d3db0ae4fc8867e752ef6a79d2b540566f4762aae12004779
GET /api/projects/project-1/datasets 200 49 ms
GET /api/projects/project-1/datasets/dataset-2 200 71 ms
GET /api/session 200 24 ms
POST /api/projects/project-1/datasets 201 75 ms
GET /api/projects/project-1/datasets/dataset-4 200 41 ms
DATA P1-down dataset-4 [12,8,4,1]
GET /api/projects/project-1/datasets 200 34 ms
GET /api/projects/project-1/graphs/graph-3 200 58 ms
GET /api/projects/project-1/datasets/dataset-4 200 46 ms
GET /api/projects/project-1/graphs/graph-3 200 22 ms
PNG after-switch 39944 preview=download 4afb4908d8968b7d3db0ae4fc8867e752ef6a79d2b540566f4762aae12004779
CHANGED dataset dataset-4 previous download still available true
GET /api/session 200 13 ms
POST /api/projects/project-1/graphs 201 304 ms
SAVE /api/projects/project-1/graphs/graph-5 dataset-4 index reading Line
GET /api/projects/project-1/graphs/graph-5 200 25 ms
GET /api/projects/project-1/graphs/graph-5 200 23 ms
PNG P1-down 43904 preview=download 7400761bbf02a6836e6551304200ece5b80ed501bdcc39f5e46e4de260e23c06
GET /api/projects/project-1/datasets 200 52 ms
GET /api/projects/project-1/datasets/dataset-4 200 42 ms
GET /api/session 200 24 ms
POST /api/projects/project-1/datasets 201 86 ms
GET /api/projects/project-1/datasets/dataset-6 200 38 ms
GET /api/projects/project-1/graphs/graph-5 200 36 ms
GET /api/projects/project-1/datasets 200 51 ms
GET /api/projects/project-1/datasets/dataset-6 200 40 ms
GET /api/session 200 13 ms
POST /api/projects/project-1/graphs 422 34 ms
422 previous result visible true
GET /api/projects/project-1/datasets 200 30 ms
GET /api/projects/project-1/datasets/dataset-2 200 30 ms
GET /api/session 200 10 ms
POST /api/projects/project-1/graphs 201 245 ms
SAVE /api/projects/project-1/graphs/graph-7 dataset-2 index reading Line
GET /api/projects/project-1/graphs/graph-7 200 33 ms
GET /api/projects/project-1/graphs/graph-7 200 30 ms
PNG P1-recovered 39944 preview=download 4afb4908d8968b7d3db0ae4fc8867e752ef6a79d2b540566f4762aae12004779
GET /api/projects/project-1/datasets 200 31 ms
GET /api/projects/project-1/graphs/graph-7 200 47 ms
GET /api/projects/project-1/datasets/dataset-2 200 40 ms
PASS Back retains selected dataset and chart
GET /api/session 200 18 ms
REFRESH project selection cleared, chart count 0
GET /api/session 200 13 ms
GET /api/projects 200 19 ms
GET /api/session 200 13 ms
POST /api/projects/project-1/open 200 43 ms
GET /api/projects/project-1/datasets 200 42 ms
REOPEN datasets 3 previous chart count 0
GET /api/session 200 20 ms
GET /api/projects 200 39 ms
GET /api/session 200 16 ms
POST /api/projects 201 40 ms
GET /api/session 200 14 ms
GET /api/projects 200 22 ms
GET /api/projects/project-8/datasets 200 32 ms
GET /api/session 200 25 ms
POST /api/projects/project-8/datasets 201 66 ms
GET /api/projects/project-8/datasets/dataset-9 200 45 ms
DATA P2-zigzag dataset-9 [2,10,1,8]
GET /api/projects/project-8/datasets 200 37 ms
GET /api/projects/project-8/datasets/dataset-9 200 40 ms
GET /api/session 200 14 ms
POST /api/projects/project-8/graphs 201 297 ms
SAVE /api/projects/project-8/graphs/graph-10 dataset-9 index reading Line
GET /api/projects/project-8/graphs/graph-10 200 31 ms
GET /api/projects/project-8/graphs/graph-10 200 34 ms
PNG P2-zigzag 55454 preview=download 5523d0ece9c05843d0a962ee30f58b23ea76ba13f4fdf84aeeb7e7ea89956361
GET /api/projects/project-8/datasets/dataset-2 404 45 ms
GET /api/projects/project-8/graphs/graph-3 404 46 ms
PASS project boundary: dataset and PNG refused
DELETE /api/session 200 31 ms
GET /api/session 401 9 ms
GET /api/projects/project-1/graphs/graph-3 401 8 ms
POST /api/session 200 1015 ms
GET /api/session 200 13 ms
GET /api/session 200 14 ms
GET /api/projects 200 14 ms
GET /api/projects/project-1/datasets/dataset-2 404 16 ms
GET /api/projects/project-1/graphs/graph-3 404 15 ms
GET /api/projects/project-8/graphs/graph-10 404 15 ms
PASS guest and Beta denied Alpha resources
GET /api/session 200 11 ms
POST /api/projects 201 31 ms
GET /api/session 200 12 ms
GET /api/projects 200 16 ms
GET /api/projects/project-11/datasets 200 27 ms
GET /api/session 200 13 ms
POST /api/projects/project-11/datasets 201 65 ms
GET /api/projects/project-11/datasets/dataset-12 200 35 ms
DATA B-zigzag dataset-12 [8,1,10,2]
GET /api/projects/project-11/datasets 200 29 ms
GET /api/projects/project-11/datasets/dataset-12 200 32 ms
GET /api/session 200 12 ms
POST /api/projects/project-11/graphs 201 234 ms
SAVE /api/projects/project-11/graphs/graph-13 dataset-12 index reading Line
GET /api/projects/project-11/graphs/graph-13 200 24 ms
GET /api/projects/project-11/graphs/graph-13 200 25 ms
PNG B-zigzag 55407 preview=download b9fadae3ba0026b09d8c9f703e9f31f5dc4bf86f88261e5e9113989affccece0
DELETE /api/session 200 22 ms
GET /api/session 401 5 ms
POST /api/session 200 1163 ms
GET /api/session 200 11 ms
GET /api/session 200 14 ms
GET /api/projects 200 21 ms
GET /api/session 200 12 ms
POST /api/projects/project-1/open 200 35 ms
GET /api/projects/project-1/datasets 200 29 ms
GET /api/projects/project-1/datasets/dataset-4 200 35 ms
GET /api/projects/project-11/graphs/graph-13 404 19 ms
GET /api/projects/project-1/graphs/graph-3 200 18 ms
PASS relogin Alpha retained data, original PNG accessible by known path, Beta denied
````
