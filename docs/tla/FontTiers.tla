---------------------------- MODULE FontTiers ----------------------------
(***************************************************************************)
(* Model of the fontsize web UI "Was sagen die Normen?" chart + audit cards.*)
(* State: the body-text size s, in tenths of an arcminute of x-height.      *)
(* Transitions: the user makes the font one step larger or smaller.         *)
(* Font: x/em = 0.5, H/em = 0.7  =>  H-arcmin = 7*s/50 (s in 1/10 x-arcmin).*)
(* DIN K_LV = 1 (good light, visus 0.7) => DIN body minimum 13' x.          *)
(* All thresholds are written as integer inequalities on s.                 *)
(***************************************************************************)
EXTENDS Integers

CONSTANTS Lo, Hi            \* explored size range (tenths of x-arcmin)

VARIABLE s

Hge(h10) == 7 * s >= 5 * h10     \* cap height >= h10/10 arcmin
Hle(h10) == 7 * s <= 5 * h10     \* cap height <= h10/10 arcmin
Xge(x10) == s >= x10             \* x-height  >= x10/10 arcmin

Norms == {"DIN", "ISO", "HFES", "Legge"}
Rank(v) == CASE v = "below" -> 0 [] v = "min" -> 1 [] v = "comfort" -> 2

(* ---------- What the CHART rows show (current app.js) ------------------ *)
(* Row zones: red < min, light green >= min, dark band [band0, band1].     *)
(* Dot "comfort" only while inside the band; 0.995 tolerance on band0.     *)
ChartMin(n) == CASE n = "DIN"   -> Xge(130)
               []   n = "ISO"   -> Hge(160)
               []   n = "HFES"  -> Hge(160)
               []   n = "Legge" -> Xge(120)
ChartBand(n) == CASE n = "DIN"   -> FALSE                       \* no band
                []   n = "ISO"   -> 7*s*1000 >= 5*200*995 /\ Hle(220)
                []   n = "HFES"  -> 7*s*1000 >= 5*220*995 /\ Hle(300)
                []   n = "Legge" -> s*1000 >= 180*995 /\ s <= 1200
Chart(n) == IF ChartBand(n) THEN "comfort"
            ELSE IF ChartMin(n) THEN "min" ELSE "below"

(* ---------- What the AUDIT CARDS say (calculator.py) ------------------- *)
(* "pass" if actual >= 0.98 * required; ISO/HFES "recommended" required =  *)
(* lower band edge; no upper edge.                                         *)
CardComfort(n) == CASE n = "DIN"   -> FALSE
                  []   n = "ISO"   -> 7*s*100 >= 5*200*98
                  []   n = "HFES"  -> 7*s*100 >= 5*220*98
                  []   n = "Legge" -> s*100 >= 180*98

(* ---------- The TIER strip ("Stufen") ---------------------------------- *)
TMin   == Xge(130)                         \* max of all minima = DIN 13' x
TRec   == TMin /\ Hge(220)                 \* ISO/HFES overlap 22' H
TRes   == TRec /\ Xge(180)                 \* Legge 0.3 deg
TResEnd== Hle(300)                         \* strip "mit Reserve" ends at HFES 30' H
Tier == IF TRes /\ TResEnd THEN "reserve"
        ELSE IF TRes THEN "beyond"          \* strip goes back to light green
        ELSE IF TRec THEN "recommended"
        ELSE IF TMin THEN "legible" ELSE "below"
TierRank(t) == CASE t = "below" -> 0 [] t = "legible" -> 1
               [] t = "recommended" -> 2 [] t = "reserve" -> 3 [] t = "beyond" -> 3

(* ---------- State machine ---------------------------------------------- *)
Init == s \in Lo..Hi
Next == \/ s < Hi /\ s' = s + 1
        \/ s > Lo /\ s' = s - 1
Spec == Init /\ [][Next]_s

(* ---------- Invariants (what a reader of the chart may assume) --------- *)
\* I1: chart dot and audit card agree on "in the comfort range".
ChartCardAgree == \A n \in Norms : (Chart(n) = "comfort") <=> CardComfort(n)

\* I2: a higher tier never leaves a standard's comfort range that a lower
\*     tier was in -> if tier >= recommended, ISO and HFES are "comfort".
TierImpliesComfort == TierRank(Tier) >= 2 =>
                        (Chart("ISO") = "comfort" /\ Chart("HFES") = "comfort")

\* I3: the strip is red exactly when every row is red (otherwise the strip
\*     says "zu klein" while some standards say "ok").
StripRedMeansAllRed == (Tier = "below") <=> (\A n \in Norms : Chart(n) = "below")

\* I6: the strip says "legible" (or better) exactly when every row meets
\*     its own minimum.
LegibleMeansAllMin == (TierRank(Tier) >= 1 /\ Tier # "partial") <=> (\A n \in Norms : ChartMin(n))

\* I4 (action property): making the text larger never makes a row worse.
RowMonotone == [][ s' > s => \A n \in Norms : Rank(Chart(n)') >= Rank(Chart(n)) ]_s

\* I5 (action property): making the text larger never lowers the tier.
TierMonotone == [][ s' > s => TierRank(Tier') >= TierRank(Tier) ]_s
=============================================================================
