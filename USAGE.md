# Evaluation run
The ten bundled JSON reports were generated together on macOS with Python 3.15.3 and local Ollama 0.40.24 Qwen3 8B (qwen3:8b, model ID 500a1f067a9f). Seed 42, temperature 0, thinking off, maximum 32 generated tokens per selection, JSON mode. Exact system prompt and serialized observation construction appear in agent.py under PROMPT and choose. Synthetic generation uses no randomness.

The recorded batch used 130 logical read queries and nine local model calls, 1,083 prompt tokens and 63 output tokens. Summed investigation time was 3.21 seconds with a warm model. Peak Python process RSS was 30,408,704 bytes on macOS. This excludes Ollama memory, initial model loading and report rendering. The model file is approximately 5.2 GB. Per-case measurements are under usage. Timings vary. No paid inference or remote runtime services were used.

Totals cover the demonstrated evaluation batch only. Development reruns, Codex authoring and build tools are excluded. ReportLab produced the PDFs. Playwright and Chrome captured the local demonstration. These tools are not required at runtime.

## Offline load test
The independent benchmark adds 200 downstream consumers and 4,200 telemetry rows to case 102. Median elapsed time over seven runs was 139.98 ms at commit 2e65458 and 28.26 ms with entity indexing and reverse traversal. Both runs identified 206 affected components. This synthetic workload excludes model inference and rendering. Run python3 benchmark.py to repeat the new measurement.

## Evidence lab and challenge
A separate offline build of the ten supplied fixtures computes 53 evidence combinations, including baselines, using 743 logical read queries. There are zero model calls, tokens or external service requests in this matrix. The case library uses the supplied report metadata. Interactive changes select existing runs from web/snapshots.js. The selectable set is capped at four retrieved log or change records per case. Minimum sufficient sets refer to that set and the implemented investigator only.
