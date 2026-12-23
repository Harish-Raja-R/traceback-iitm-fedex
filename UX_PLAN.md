# Traceback experience plan

## Goal and audit

A reviewer should be able to explain why a stale dispatch dashboard can implicate either the carrier or a transformation, which consumers stayed healthy, and when the evidence became available. The current workspace shows only one path. An absent branch can be mistaken for a healthy branch. Case links reset context, the lab repeats case 101 instructions on unrelated cases, and the dashboard forces a return home to explore a different tool. The static sample matrix alone cannot demonstrate a new investigation.

## Priorities and decisions

1. Add an incident replay page with a directed dependency graph, snapshot selector, scrubber, pause, previous and next controls, and an inspector showing the selected service's readings and their source IDs. Show actual UTC sample times, not interpolation. Clearly distinguish observed state, missing data and the latest earlier observation. Carry the selected incident into the lab and report. Use staggered transitions only on changes. Keep keyboard stepping available without motion.
2. Include the audit branch from the synthetic snapshots in the replay. Label it as supplementary context. Never attribute supplementary rows to the investigator. Build only safe typed fields from bundled runs and metrics. The project must work over file URLs without fetching JSON.
3. Support local inspection of a new investigator JSON report via the same map. Limit file size, validate types, handle cycles and missing observations, never execute input, never send or persist its contents. The imported report shows only retrieved observations. Keep the Python command for running a fresh investigation.
4. Add quick navigation across site pages and dashboards. Support Cmd/Ctrl+K, search, escape, arrow keys, enter and touch. Add direct paths to the current case. Preserve standalone report functionality.
5. Adapt lab guidance to available evidence. Make a selected experiment reproducible by URL and restore the correct baseline on reset. Retain a clear distinction between precomputed experiments and model-assisted reports.
6. Integrate the project-themed presentation and update the reviewer guide. Keep the existing reports and approval packages intact. Use no third-party frontend dependencies.

## Design and references

Use midnight navy for the graph, mint for healthy samples, coral for failures, amber for blocked jobs and neutral gray for missing evidence. Always include text labels. Use a left-to-right graph on wide screens and a vertical graph on phones. Avoid decorative activity that could be mistaken for live traffic.

- [Grafana service graphs](https://grafana.com/docs/grafana/latest/datasources/tempo/service-graph/) informed service selection and evidence drill-down.
- [Linear command menu](https://linear.app/docs/editor) informed keyboard access.

## Release checks

Check cases 101 and 102 at the same time, renamed components, recovery, the false alarm and every supplied case. Test malformed files and markup in identifiers, local imports, keyboard navigation, URL restoration, reduced motion and phone widths down to 320 px. Run the Python suite, export verification, dashboard and site tests. Measure rendering locally and disclose scope. Verify a fresh archive before publishing to the existing repository. Keep original slides and all user files outside the new release unless they belong to the project.
