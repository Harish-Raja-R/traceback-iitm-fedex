"""Verify that the three representations of each submitted case agree."""

import json
from pathlib import Path
from agent import digest
from run import report, summary
from build_site import assets, history_assets


def verify():
    cases = {
        p.stem: json.loads(p.read_text())
        for p in sorted(Path("reports").glob("[0-9]*.json"))
    }
    assert set(cases) == {p.name for p in Path("bundles").glob("[0-9]*")}
    menu = [summary(n, r) for n, r in cases.items()]
    for n, r in cases.items():
        assert Path("reports", n + ".html").read_text() == report(r, n, menu), n
        for folder in ["approval-packages", "reasoning-traces"]:
            subset = json.loads(Path(folder, n + ".json").read_text())
            assert subset and all(r[k] == v for k, v in subset.items()), n
        evidence = r["evidence"]
        assert all(digest(v["record"]) == v["sha256"] for v in evidence.values()), n
        assert r["id"] == digest(evidence)[:12]
        refs = set(r["approval"]["justification"])
        for item in r["trace"] + r["hypotheses"]:
            refs.update(item.get("refs", []))
        for item in r["chain"] + r["timeline"]:
            refs.add(item["ref"])
        for ids in r["impact"].values():
            refs.update(ids)
        assert refs <= evidence.keys(), n
        assert r["approval"]["executed"] is False, n
        if r["approval"]["recommendation"]:
            assert (
                r["status"] == "active" and not r["gaps"] and r["diagnosis"]["refs"]
            ), n
    assert Path("web/snapshots.js").read_text() == assets(cases), (
        "Regenerate with python3 build_site.py"
    )
    assert Path("web/history.js").read_text() == history_assets(cases)
    print(len(cases), "consistent report sets")


if __name__ == "__main__":
    verify()
