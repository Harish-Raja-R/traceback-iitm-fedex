"""Generate an offline experiment matrix with the same read-only investigator."""

from pathlib import Path
import json
from agent import investigate
from run import write, report, summary


def compact(result):
    return dict(
        cause=(result["diagnosis"] or {}).get("cause"),
        confidence=result["confidence"],
        state=result["approval"]["state"],
        gaps=result["gaps"],
        refs=result["approval"]["justification"],
        basis=result["confidence_basis"],
        steps=result["usage"]["tools"],
        status=result["status"],
    )


def experiment(folder):
    base = investigate(folder)
    records = {
        k: v["record"]
        for k, v in base["evidence"].items()
        if k.startswith(("logs:", "changes:"))
    }
    # Limit the powerset to keep the offline page bounded even for large snapshots.
    records = dict(list(records.items())[:4])
    rows = []
    for mask in range(1 << len(records)):
        removed = [key for i, key in enumerate(records) if mask & (1 << i)]
        result = investigate(folder, withheld=set(removed)) if mask else base
        assert not set(removed).intersection(result["evidence"])
        rows.append(dict(withheld=removed, **compact(result)))
    return dict(records=records, results=rows)


def assets(batch):
    data = {}
    for key, r in batch.items():
        result = experiment(Path("bundles") / key)
        data[key] = dict(
            signal=r["signal"],
            domain=(r["diagnosis"] or {}).get("domain"),
            path=[v["entity"] for v in r["chain"]],
            affected=r["approval"]["affected"],
            **compact(r),
            **result,
        )
    return (
        "const snapshots = "
        + json.dumps(data, indent=1).replace("<", r"\u003c")
        + ";\n"
    )


def history_assets(batch):
    # Only project fixtures contribute supplementary replay context.
    data = {}
    for key, r in batch.items():
        folder = Path("bundles") / key
        rows = []
        for source, fields in [("runs", ["state"]), ("metrics", ["age", "limit"])]:
            f = folder / (source + ".json")
            if f.is_symlink() or folder.is_symlink():
                raise ValueError("Unsafe fixture path")
            for i, row in enumerate(json.loads(f.read_text())):
                if (
                    row["minute"] <= r["signal"]["minute"]
                    and row["entity"] in r["dependencies"]
                ):
                    rows.append(
                        dict(
                            ref=f"{source}:{i}",
                            **{k: row[k] for k in ["entity", "minute", *fields]},
                        )
                    )
        data[key] = dict(graph=r["dependencies"], records=rows)
    return (
        "const histories = "
        + json.dumps(data, separators=(",", ":")).replace("<", r"\u003c")
        + ";\n"
    )


if __name__ == "__main__":
    batch = {
        f.stem: json.loads(f.read_text())
        for f in sorted(Path("reports").glob("[0-9]*.json"))
        if f.stem.isdecimal()
    }
    menu = [summary(n, r) for n, r in batch.items()]
    for n, r in batch.items():
        write("reports", n + ".html", report(r, n, menu))
    write("web", "snapshots.js", assets(batch))
    write("web", "history.js", history_assets(batch))
    print("Refreshed reports and offline experiments")
