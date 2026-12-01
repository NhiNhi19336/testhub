#!/usr/bin/env python3
"""TestHub report stage. Stdlib only.

Reads a run result JSON (stdin or argv[1]) and writes:
  - <out>/report.html   human report
  - <out>/report.junit.xml  for CI (Jenkins/GitLab/GitHub Actions)
Prints a one-line summary JSON to stdout.

Run shape:
  {"suite": str, "startedAt": iso, "finishedAt": iso,
   "cases": [{"name","type","target","status","ms",
              "steps":[{"name","ok","info","ms"}], "error"?}]}
"""
import sys, json, html, xml.sax.saxutils as sx
from pathlib import Path
from datetime import datetime, timezone


def load():
    if len(sys.argv) > 1 and sys.argv[1] not in ("-", ""):
        return json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    return json.loads(sys.stdin.read())


def out_dir():
    d = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("reports")
    d.mkdir(parents=True, exist_ok=True)
    return d


def tally(cases):
    c = {"total": len(cases), "pass": 0, "fail": 0, "skip": 0, "ms": 0}
    for x in cases:
        c[x.get("status", "fail")] = c.get(x.get("status", "fail"), 0) + 1
        c["ms"] += int(x.get("ms", 0))
    c["rate"] = round(100 * c["pass"] / c["total"], 1) if c["total"] else 0.0
    return c


def junit(run, t):
    esc = sx.escape
    rows = []
    for x in run["cases"]:
        name = esc(x.get("name", "?"))
        cls = esc(x.get("type", "case"))
        ms = int(x.get("ms", 0)) / 1000.0
        body = ""
        st = x.get("status")
        if st == "fail":
            msg = esc(x.get("error") or "assertion failed")
            detail = "\n".join(
                f"{'OK ' if s.get('ok') else 'XX '}{s.get('name','')} :: {s.get('info','')}"
                for s in x.get("steps", [])
            )
            body = f'<failure message="{msg}">{esc(detail)}</failure>'
        elif st == "skip":
            body = "<skipped/>"
        rows.append(f'    <testcase classname="{cls}" name="{name}" time="{ms:.3f}">{body}</testcase>')
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<testsuite name="{esc(run.get("suite","suite"))}" tests="{t["total"]}" '
        f'failures="{t["fail"]}" skipped="{t["skip"]}" time="{t["ms"]/1000.0:.3f}">\n'
        + "\n".join(rows) + "\n</testsuite>\n"
    )
    return xml


def report_html(run, t):
    e = html.escape
    def badge(s):
        c = {"pass": "#1f9d55", "fail": "#d64545", "skip": "#9a6700"}.get(s, "#555")
        return f'<span style="background:{c};color:#fff;padding:2px 8px;border-radius:6px;font-size:12px">{s.upper()}</span>'
    cards = ""
    for x in run["cases"]:
        steps = "".join(
            f'<li>{"✅" if s.get("ok") else "❌"} <b>{e(str(s.get("name","")))}</b> '
            f'<span style="color:#667">{e(str(s.get("info","")))}</span> '
            f'<span style="color:#99a">{int(s.get("ms",0))}ms</span></li>'
            for s in x.get("steps", [])
        )
        err = f'<div style="color:#d64545;margin-top:6px">{e(str(x.get("error","")))}</div>' if x.get("error") else ""
        cards += (
            f'<div style="border:1px solid #e3e3ea;border-radius:12px;padding:14px;margin:10px 0">'
            f'<div style="display:flex;justify-content:space-between;align-items:center">'
            f'<div><b>{e(str(x.get("name","?")))}</b> '
            f'<span style="color:#889;font-size:12px">{e(str(x.get("type","")))} · {e(str(x.get("target","")))}</span></div>'
            f'<div>{badge(x.get("status","fail"))} <span style="color:#99a">{int(x.get("ms",0))}ms</span></div></div>'
            f'<ul style="margin:8px 0 0;padding-left:18px;line-height:1.7">{steps}</ul>{err}</div>'
        )
    gen = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%SZ")
    return f"""<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TestHub · {e(run.get('suite','report'))}</title>
<style>body{{font:15px/1.5 system-ui,Segoe UI,Roboto,sans-serif;max-width:860px;margin:0 auto;padding:24px;color:#1b1b22;background:#fafafb}}
h1{{font-size:20px;margin:0 0 4px}}.kpi{{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}}
.kpi div{{flex:1;min-width:120px;border:1px solid #e3e3ea;border-radius:12px;padding:12px;text-align:center;background:#fff}}
.kpi b{{display:block;font-size:24px}}</style></head><body>
<h1>TestHub report · {e(run.get('suite','suite'))}</h1>
<div style="color:#889;font-size:13px">generated {gen} · started {e(str(run.get('startedAt','')))}</div>
<div class="kpi">
<div><b>{t['total']}</b>total</div>
<div style="color:#1f9d55"><b>{t['pass']}</b>pass</div>
<div style="color:#d64545"><b>{t['fail']}</b>fail</div>
<div style="color:#9a6700"><b>{t['skip']}</b>skip</div>
<div><b>{t['rate']}%</b>rate</div>
<div><b>{t['ms']}</b>ms</div></div>
{cards}
<div style="color:#aab;font-size:12px;margin-top:20px">TestHub · functional QA runner</div>
</body></html>"""


def main():
    run = load()
    run.setdefault("cases", [])
    run.setdefault("suite", "suite")
    t = tally(run["cases"])
    d = out_dir()
    (d / "report.html").write_text(report_html(run, t), encoding="utf-8")
    (d / "report.junit.xml").write_text(junit(run, t), encoding="utf-8")
    summary = {"suite": run["suite"], **t,
               "html": str(d / "report.html"), "junit": str(d / "report.junit.xml")}
    print(json.dumps(summary, ensure_ascii=False))
    sys.exit(1 if t["fail"] else 0)


if __name__ == "__main__":
    main()
