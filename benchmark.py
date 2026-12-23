"""Build an isolated fan-out load fixture and time the symbolic investigation."""

import json, shutil, tempfile, time, statistics
from pathlib import Path
from agent import investigate


def benchmark(fn=investigate):
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp) / "input"
        shutil.copytree("bundles/102", root)
        graph = json.loads((root / "graph.json").read_text())
        metrics = json.loads((root / "metrics.json").read_text())
        for i in range(200):
            entity = f"consumer-{i}"
            graph[entity] = ["carrier"]
            metrics.extend(
                dict(entity=entity, minute=minute, age=20, limit=15)
                for minute in range(580, 601)
            )
        (root / "graph.json").write_text(json.dumps(graph))
        (root / "metrics.json").write_text(json.dumps(metrics))
        samples = []
        for _ in range(7):
            started = time.perf_counter()
            result = fn(root)
            samples.append((time.perf_counter() - started) * 1000)
            assert len(result["approval"]["affected"]) == 206
        return round(statistics.median(samples), 2)


if __name__ == "__main__":
    print("Median milliseconds:", benchmark())
