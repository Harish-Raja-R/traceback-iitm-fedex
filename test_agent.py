import unittest, tempfile, shutil, json
from pathlib import Path
from agent import investigate
from run import report


class Tests(unittest.TestCase):
    def case(self, n):
        return investigate(Path("bundles") / str(n))

    def test_outcomes(self):
        for n, domain in enumerate(
            [
                "contract",
                "dependency",
                None,
                None,
                "access",
                "dependency",
                "contract",
                None,
                None,
                "contract",
            ],
            101,
        ):
            r = self.case(n)
            self.assertEqual((r["diagnosis"] or {}).get("domain"), domain)
            self.assertEqual(
                r["status"], {104: "false alarm", 109: "recovered"}.get(n, "active")
            )
            self.assertFalse(r["approval"]["executed"])
            self.assertEqual(
                bool(r["approval"]["recommendation"]), n in [101, 102, 105, 106, 107]
            )
            for ref in r["approval"]["justification"] + [x["ref"] for x in r["chain"]]:
                self.assertIn(ref, r["evidence"])

    def test_noise(self):
        r = self.case(106)
        self.assertTrue(r["flags"])
        for secret in ("fakeSecret999", "person@example.org"):
            self.assertNotIn(secret, report(r) + json.dumps(r))

    def test_late(self):
        self.assertNotIn("changes:1", self.case(110)["diagnosis"]["refs"])

    def test_readonly(self):
        def snapshot():
            return {p: p.read_bytes() for p in Path("bundles").rglob("*.json")}

        before = snapshot()
        self.case(101)
        self.assertEqual(before, snapshot())

    def test_mutations(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp) / "input"
            shutil.copytree("bundles/101", d)
            f = d / "logs.json"
            rows = json.loads(f.read_text())
            rows[0]["required"] = "<script>alert(1)</script>"
            f.write_text(json.dumps(rows))
            self.assertNotIn(rows[0]["required"], report(investigate(d)))
            f.unlink()
            f.symlink_to(Path("bundles/101/logs.json").resolve())
            self.assertIsNone(investigate(d)["diagnosis"])
            (d / "metrics.json").unlink()
            self.assertEqual(investigate(d)["status"], "unknown")

    def test_disconnected(self):
        self.assertEqual(
            [e["entity"] for e in self.case(107)["chain"]],
            ["clean", "gold", "dispatch"],
        )


class Robustness(unittest.TestCase):
    def mutate(self, n, file, fn):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp) / "snapshot"
            shutil.copytree("bundles/" + str(n), d)
            path = d / (file + ".json")
            data = json.loads(path.read_text())
            fn(data)
            path.write_text(json.dumps(data))
            return investigate(d)

    def test_duplicates(self):
        r = self.mutate(101, "logs", lambda rows: rows.extend(rows))
        self.assertEqual(r["confidence"], "high")

    def test_superseded_policy(self):
        r = self.mutate(
            105,
            "changes",
            lambda rows: rows.append(
                dict(rows[-1], minute=575, before="deny", after="allow")
            ),
        )
        self.assertIsNone(r["approval"]["recommendation"])

    def test_conflicting_metrics(self):
        r = self.mutate(101, "metrics", lambda rows: rows.append(dict(rows[2], age=2)))
        self.assertEqual(r["status"], "unknown")
        self.assertIsNone(r["approval"]["recommendation"])

    def test_partial_input(self):
        r = self.mutate(101, "logs", lambda rows: rows.append(None))
        self.assertTrue(r["gaps"])
        self.assertIsNone(r["approval"]["recommendation"])

    def test_new_mechanism(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp) / "snapshot"
            shutil.copytree("bundles/108", d)
            logs = json.loads((d / "logs.json").read_text())
            logs[0].update(setting="worker_limit", expected=4, observed=0)
            (d / "logs.json").write_text(json.dumps(logs))
            (d / "changes.json").write_text(
                json.dumps(
                    [
                        dict(
                            entity="normalize",
                            minute=570,
                            key="worker_limit",
                            before=4,
                            after=0,
                        )
                    ]
                )
            )
            self.assertEqual(investigate(d)["diagnosis"]["domain"], "configuration")

    def test_future_records(self):
        r = self.mutate(
            108, "changes", lambda rows: rows.append(dict(rows[0], minute=601))
        )
        self.assertNotIn("changes:1", r["evidence"])

    def test_recovery_gate(self):
        r = self.mutate(101, "metrics", lambda rows: rows[2].update(age=1))
        self.assertEqual(r["status"], "recovered")
        self.assertIsNone(r["approval"]["recommendation"])


class EvidenceLab(unittest.TestCase):
    def test_withholding(self):
        case = Path("bundles/101")
        original = investigate(case)
        control = investigate(case, withheld={"changes:0"})
        self.assertEqual(control["diagnosis"], original["diagnosis"])
        partial = investigate(case, withheld={"changes:1"})
        self.assertEqual(partial["confidence"], "medium")
        self.assertIsNone(partial["approval"]["recommendation"])
        unknown = investigate(case, withheld={"logs:0"})
        self.assertIsNone(unknown["diagnosis"])
        self.assertNotIn("logs:0", unknown["evidence"])
        self.assertEqual(original["id"], investigate(case)["id"])

    def test_matrix(self):
        from build_site import experiment

        for case in Path("bundles").glob("[0-9]*"):
            matrix = experiment(case)
            self.assertEqual(len(matrix["results"]), 2 ** len(matrix["records"]))
            for variant in matrix["results"]:
                self.assertFalse(set(variant["withheld"]).intersection(variant["refs"]))
