# Traceback
**Start with [the project ZIP](https://github.com/Harish-Raja-R/traceback-iitm-fedex/archive/refs/heads/main.zip). Extract it and open index.html in a browser.** The animated introduction, incident replay, case library, evidence lab, challenge and investigation dashboards work offline. GitHub's source viewer cannot run the HTML.

![Traceback landing page](Landing.png)

## A 90-second demonstration

1. Open **index.html** and start with the 47-minute dispatch lag. The intro plays once per browser session, with Skip, Escape and reduced-motion support.
2. Open **Replay**. Move to 09:40 UTC and select audit. INC-101 still has fresh scans. Click **Compare INC-102** to hold the timestamp fixed. The carrier fails and both branches stall. Select the audit node to see the supporting record IDs.
3. In **Evidence lab**, select INC-101. Uncheck the theme change. The diagnosis holds. Uncheck the fields change. Confidence falls and the proposal is withheld. Uncheck the failed job log. The mechanism is unresolved. Download the comparison to inspect both outcomes.
4. In **Challenge**, ask a reviewer to find the fewest log and change records needed to reproduce a supported diagnosis. The scoring compares all available subsets, holding the execution history, metrics and topology fixed.
5. Open **Workspace** and follow the failure path. Check a source record and download a review receipt. The advisory workflow stops here.

The new pages are a static multi-page application. The lab and challenge replay 53 precomputed deterministic investigations. Browser interaction never sends data to a model or modifies a snapshot. The local model-assisted reports are separate and may use a different query order. To regenerate the experiment matrix and refresh the standalone reports, run `python3 build_site.py` after generating the full batch. To run optional site tests with Playwright and Chrome, use `node tests/site.cjs`.

![Traceback workspace](Preview.png)

## Inspect a new investigation

![Dependency replay](Replay.png)

Use **Find** or **Cmd/Ctrl + K** to jump to another case or tool. Arrow keys move the selection. Enter opens it and Escape closes search. The evidence lab saves the chosen case and withheld records in the URL fragment. A local file link works only on machines with the same extracted path.

Run `python3 run.py /path/to/snapshot`, open replay.html and choose **Import report** for reports/custom.json. The map uses only run and metric records from that report. It accepts JSON up to 2 MB, 60 services in an acyclic graph, 12,000 rows and one UTC day of integer-minute samples. Inputs stay in browser memory. This view cannot generate a new diagnosis from raw data. The Python investigator performs that work.

Bundled replay uses additional synthetic telemetry from the original snapshots. Each timestamp displays only exact samples. An unknown run state means no matching execution at that instant, even if lag data exists. The graph describes dependencies. It does not prove causation. The timing controls step through samples at a fixed playback speed.

See [the design plan](UX_PLAN.md) for the audit and reference patterns. Run `node tests/replay.cjs` with Playwright and Chrome to check imports, comparison, lab restoration, keyboard navigation and layout. The original recorded walkthrough predates the time scrubber.

## Explore a failure

Open reports/101.html in a browser after extracting the repository. Press **Replay path** to follow the failed producer through the blocked jobs. Select a stage for its execution record. Hover over the chart to compare measurement times, or focus a point and press Enter to inspect its source. Use the motion toggle in the header to disable animation. The UI also respects system reduced-motion preferences.

Views load on demand and preserve local searches and unsaved review notes while switching tabs within the same report. Navigating to another case or reloading discards draft notes. The report works offline with no external scripts, fonts or analytics.

## IITM–FedEx submission

- [Source code](agent.py) and [report generator](run.py)
- [Design document](Design.pdf), [interactive PowerPoint](Traceback-Project.pptx), [slide PDF](Traceback-Project.pdf) and [demo video](Demo.webm)
- [Approval packages](approval-packages/) and [investigation reasoning traces](reasoning-traces/) for all ten incidents
- [Usage declaration](USAGE.md), [sample inputs](bundles/) and [full reports](reports/)

The approval and trace folders preserve the submitted model run. Each trace records tool choices, evidence, competing hypotheses and conclusions. The reports directory contains the matching human-readable HTML and full JSON outputs.

## Run
Use macOS or Linux with Python 3.11+ (tested with 3.15.3). From the project root run

```sh
python3 run.py
```

This regenerates all ten JSON and HTML reports with the deterministic planner, replacing the saved model-assisted examples. For the demonstrated configuration, install Ollama and run `ollama pull qwen3:8b` once if needed. Start Ollama via the app or `ollama serve`. Then run

```sh
python3 run.py --model
python3 -m unittest -v
```

The model selects probes from a constrained list using structural observations. Python owns traversal, tool access, diagnosis, confidence and recommendations. A timeout or invalid selection falls back to deterministic ordering with a flag. The agent never applies a fix. Click a citation to inspect its sanitized record. Approve, Reject and Return download a local JSON receipt bound to a SHA-256 digest of the report. These are demonstration decisions without authentication or persistent workflow state. No approval is available when a recommendation is withheld.

## Try a new incident
Copy bundles/101 to a separate folder outside reports and run `python3 run.py /path/to/copy --model`. Inspect reports/custom.html and custom.json. Try removing the log record (use an empty array), changing component names consistently or moving a change past the failure. Run `python3 lab.py` only to regenerate the ten original fixtures. That separate generator overwrites those fixtures and is never called by the investigator.

Each bundle contains six UTF-8 JSON files under 2 MB each. Use integer minutes on the same clock, unique component IDs, and arrays ordered by time. Use sanitized synthetic data only.

| File | Contract |
|---|---|
| alert.json | Object with entity, minute, value (lag in minutes), limit |
| graph.json | Object mapping each entity to its list of upstream IDs |
| runs.json | Array of entity, minute, unique run and state (ok, failed or blocked) |
| metrics.json | Array of entity, minute, age and limit |
| logs.json | Array of entity, minute, run, error and optional structured fields. Use required and available for contracts, status and remaining for throttling, status and principal for access, or setting, expected and observed for configuration drift |
| changes.json | Array of entity, minute, key, before and after. Fields changes use key fields and arrays. Access changes use principal as key and allow or deny as values. Configuration changes use the setting name as key |

## Output contract
Each JSON report includes id, signal, status, severity, diagnosis (nullable component, domain, cause and refs), chain (ordered execution states), dependencies, impact (breach references per component), confidence, gaps, flags, hypotheses, timeline, trace, evidence, usage and approval. Evidence keys use filename stem and zero-based array offset. Each entry has a sanitized record and its digest. Trace lists query purpose, filters, retrieved IDs and model choices. Approval includes state, affected components, justification IDs, executed=false and an optional recommendation with target, change, risk, validation and rollback. The HTML view is derived from the same object.

## Demo route
101 shows a missing required field. 102 has the same alert and an exhausted quota. 103 lacks a detailed error. 104 contradicts the signal. 105 links a denial to a policy change. 106 contains a fake token and an injection attempt. 107 renames components. 108 has an unfamiliar worker error. 109 recovers. 110 has a change that comes too late. These are authored regression fixtures, not independent generalization evidence.

## Boundaries
The default policy assumes the monitored target is critical and any sampled breach counts. It uses the start of the latest breach episode and latest preceding run. It assumes aligned clocks, valid typed inputs, one incident per bundle and complete dependency metadata. Sparse sampling can miss transient events. Malformed JSON or missing required fields may stop the CLI. Missing auxiliary files are flagged. Unknown mechanisms remain unresolved. Masking is heuristic and cannot guarantee removal of arbitrary secrets. Use a separate read-only mount and trusted output directory for evaluation. No live cloud connector, automatic repair, arbitrary SQL, or free-text parsing is included.

## Verification and performance

- Run `python3 -m unittest -v` for 15 regression tests, including duplicate logs, superseded policies, conflicting telemetry, malformed data, configuration drift, future records and recovery.
- Run `python3 benchmark.py` for the 200-consumer fan-out workload. See [measurements](USAGE.md).
- Run `python3 run.py --model --publish-samples` to refresh all local reports, traces and approval packages together. This overwrites the included sample outputs. No network publication occurs.
- Run `python3 verify.py` before packaging to check trace references, digests, report consistency and approval state. Run this on the matching exported batch, since ordinary demo runs only refresh reports.

The interactive report is self-contained. Use the case search, select any execution on the failure path to view its record, and open Investigation for alternative explanations. Review receipts are local files. No comments are sent to a server.

## Optional UI checks

With Node.js, Playwright and Google Chrome installed, run `node tests/dashboard.cjs` for desktop, mobile and interaction tests. Run `node tests/render-benchmark.cjs` to measure 50 warm tab changes after initializing all five views. The measurement includes forced layout and excludes paint, animation duration and model inference. Neither tool is needed to open a report.

## Attribution
Implementation and synthetic fixtures were generated with OpenAI Codex assistance. Review and disclose AI assistance under the organizer's rules. Python standard library (PSF), optional Ollama (MIT) and Qwen3 8B (Apache 2.0, https://huggingface.co/Qwen/Qwen3-8B) are external components. Model weights are not bundled. See USAGE.md for measured usage. 
