"""Local release contract checks. Never loads environment files or calls providers."""
from pathlib import Path
import json
import re
import sys

web = Path(__file__).resolve().parents[1]
dist = Path(sys.argv[1] if len(sys.argv) > 1 else web / "frontend/dist").resolve(strict=True)


def require(condition, message):
    if not condition:
        raise SystemExit(message)


# Compare known Blueprint fields without requiring a YAML package.
require(len(sys.argv) in (1, 2, 3, 5), "Expected [dist [revision [service_id workers_dev_host]]]")
vpc = len(sys.argv) == 5
api_rules = ""
if vpc:
    service_id, host = sys.argv[3:]
    require(service_id.strip() and re.fullmatch(
        r"blankpage-api-gateway\.[a-z0-9][a-z0-9-]*\.workers\.dev", host),
        "Expected reviewed VPC Service ID and gateway hostname")
    api_rules = f"""
      - type: rewrite
        source: /api
        destination: https://{host}/api
      - type: rewrite
        source: /api/*
        destination: https://{host}/api/*"""
lines = [line.rstrip() for line in (web.parent / "render.yaml").read_text(encoding="utf8").splitlines()
         if line.strip() and not line.lstrip().startswith("#")]
require(lines == f"""services:
  - type: web
    name: blankpage-frontend
    runtime: static
    buildCommand: cd BlankPage-Web/frontend && npm ci && npm run build
    staticPublishPath: BlankPage-Web/frontend/dist
    buildFilter:
      paths:
        - BlankPage-Web/frontend/**
        - docs/policy/v0/**
        - render.yaml
    routes:{api_rules}
      - type: rewrite
        source: /*
        destination: /index.html""".splitlines(), "Review Render build, publish or rewrite changes")
config = json.loads(re.sub(r"(?m)^\s*//.*$", "", (web / "deploy/wrangler.jsonc").read_text()))
require(config.get("workers_dev") is vpc and config.get("preview_urls") is False
        and config.get("name") == "blankpage-api-gateway"
        and config.get("vpc_services", []) == (
            [{"binding": "BLANKPAGE_BACKEND", "service_id": service_id}] if vpc else [])
        and "vpc_networks" not in config
        and "assets" not in config and config["main"] == "src/worker.ts"
        and "vars" not in config, "Unexpected production Worker exposure or bindings")

index = (dist / "index.html").read_text(encoding="utf8")
revision = re.search(r'name="blankpage-revision" content="([a-f0-9]{40})"', index)
if len(sys.argv) > 2:
    require(revision and revision.group(1) == sys.argv[2], "Release commit mismatch")
print("Build revision:", revision.group(1) if revision else "unstamped local build")
assets = re.findall(r'(?:href|src)="(/assets/[\w.-]+)"', index)
require(assets and all((dist / item[1:]).is_file() for item in assets), "Missing frontend assets")
markers = (b"GATEWAY_SECRET", b"ACCESS_CLIENT_SECRET", b"CF-Access-Client-Secret",
           b"API_ORIGIN", b"BLANKPAGE_DATA_ROOT", b"trycloudflare.com", b"127.0.0.1:8000",
           b"BEGIN PRIVATE KEY", b"GEMINI_API_KEY")
for item in dist.rglob("*"):
    require(not item.is_symlink() and item.resolve().is_relative_to(dist), "Unsafe publish path")
    if not item.is_file():
        continue
    name = item.relative_to(dist).as_posix()
    require(name in ("index.html", "fonts/LICENSE-Inter.txt") or
            re.fullmatch(r"assets/[\w.-]+\.(js|css|woff2)", name), "Unexpected publish file " + name)
    data = item.read_bytes()
    require(not any(marker in data for marker in markers), "Private configuration marker in " + name)
print("PASS local Render and Worker settings, static files and configuration marker checks")
