# Chart invariants (TLA+)

The "Was sagen die Normen?" chart, the audit cards and the tier strip are modelled
as a state machine over the body-text size (state) with "one step larger/smaller"
transitions. The invariants are what a reader of the chart may assume:

| Property | Meaning |
|---|---|
| `ChartCardAgree` | A chart row and its audit card agree on "comfort range met" |
| `TierImpliesComfort` | Tier "recommended" or higher ⇒ ISO 9241-303 and ANSI/HFES 100 are in their comfort range |
| `StripRedMeansAllRed` | Tier strip is red exactly when every standard's row is red |
| `LegibleMeansAllMin` | Tier "legible" or higher exactly when every row meets its minimum |
| `RowMonotone` | Making text larger never makes a standard's row worse |
| `TierMonotone` | Making text larger never lowers the tier |

* `FontTiers.tla` — the chart as it was (violates 4 of 6; kept as regression evidence).
* `FontTiersFixed.tla` — the current design: comfort bands count from their lower
  edge with no upper cliff (the band is only marked as "preferred"), one 98 %
  tolerance for cards and chart, and a "partial" strip zone between the first and
  the last minimum.

Run (needs Java and `tla2tools.jar` from https://github.com/tlaplus/tlaplus/releases):

```sh
for p in ChartCardAgree TierImpliesComfort StripRedMeansAllRed LegibleMeansAllMin RowMonotone TierMonotone; do
  java -cp tla2tools.jar tlc2.TLC -config $p.cfg -deadlock FontTiersFixed.tla | grep -E "violated|No error"
done
```

`ui-sweep.mjs` checks the same invariants against the real web UI: it switches to
"Größe prüfen", sweeps 10–30 pt in 0.1 pt steps and reads chart rows, tier strip and
audit cards from the DOM. Start `python -m fontsize gui --web --port 8799`, then
`PLAYWRIGHT_CORE=<path to playwright-core/index.mjs> [CHROME=<browser binary>] node ui-sweep.mjs`
(expects `{"violations":0}`).
