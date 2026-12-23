from agent import investigate, digest
import argparse, json
from pathlib import Path


def report(r, name="custom", cases=None):
    data = dict(
        r=r, name=name, cases=cases or [summary(name, r)], fingerprint=digest(r)
    )
    template = Path(__file__).with_name("dashboard.html").read_text()
    web = Path(__file__).parent / "web"
    template = template.replace(
        "</style>", (web / "jump.css").read_text() + "</style>"
    ).replace(
        "</html>", "<script>" + (web / "jump.js").read_text() + "</script></html>"
    )
    return template.replace("__PAYLOAD__", json.dumps(data).replace("<", r"\u003c"))


def summary(name, r):
    d = r["diagnosis"]
    title = (
        d["domain"].title() + " · " + d["component"]
        if d
        else r["status"].title() + " · " + r["signal"]["entity"]
    )
    return dict(name=name, title=title, status=r["status"])


def write(folder, file, body):
    out = Path(folder)
    if out.is_symlink():
        raise ValueError("Invalid output directory")
    out.mkdir(exist_ok=True)
    dest = out / file
    if dest.is_symlink() or (dest.exists() and dest.stat().st_nlink > 1):
        raise ValueError("Unsafe output file")
    dest.write_text(
        body if isinstance(body, str) else json.dumps(body, indent=2) + "\n"
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("bundle", nargs="?")
    parser.add_argument("--model", action="store_true")
    parser.add_argument(
        "--publish-samples",
        action="store_true",
        help="Refresh the local submission folders",
    )
    args = parser.parse_args()
    if args.bundle and args.publish_samples:
        parser.error("Only standard fixtures can be packaged")
    batch = {}
    for path in (
        [Path(args.bundle)] if args.bundle else sorted(Path("bundles").glob("[0-9]*"))
    ):
        out = Path("reports")
        if (
            path.is_symlink()
            or out.resolve().is_relative_to(path.resolve())
            or path.resolve().is_relative_to(out.resolve())
        ):
            parser.error("Separate input and report folders")
        if not args.bundle and not path.name.isdecimal():
            continue
        try:
            r = investigate(path, args.model)
        except (ValueError, OSError) as exc:
            parser.error(str(exc))
        name = path.name if not args.bundle else "custom"
        batch[name] = r
        print(
            name,
            r["status"],
            (r["diagnosis"] or {}).get("cause", "No definitive cause"),
            r["confidence"],
            r["approval"]["state"],
        )
    cases = [summary(n, r) for n, r in batch.items()]
    for name, r in batch.items():
        write("reports", name + ".json", r)
        write("reports", name + ".html", report(r, name, cases))
        if args.publish_samples:
            for folder, keys in [
                (
                    "approval-packages",
                    [
                        "id",
                        "signal",
                        "diagnosis",
                        "confidence",
                        "confidence_basis",
                        "gaps",
                        "approval",
                        "evidence",
                    ],
                ),
                (
                    "reasoning-traces",
                    [
                        "id",
                        "signal",
                        "trace",
                        "hypotheses",
                        "timeline",
                        "chain",
                        "confidence",
                        "confidence_basis",
                        "gaps",
                        "flags",
                        "evidence",
                    ],
                ),
            ]:
                write(folder, name + ".json", {k: r[k] for k in keys})
    print(
        {
            k: sum(r["usage"][k] for r in batch.values())
            for k in ("tools", "calls", "input_tokens", "output_tokens", "seconds")
        }
    )


if __name__ == "__main__":
    main()
