import math
from typing import Dict, List, Tuple, Optional  # Optional hinzugefügt

# ---------------------------------------------------------------------------
# Minimaler Sehwinkel α_min  (Dezimalbogenminuten)
#
#   Die folgenden Werte stammen NICHT aus der DIN 1450!
#   Sie sind praxisorientierte Bildschirm-Ableitungen, wie sie
#   der Online-Rechner „leserlich.info“ verwendet:
#
#       Schautext           14,00′
#       Konsultationstext     7,00′
#       Lesetext             9′10″
#
#   Die DIN 1450 selbst fordert (für Druckmedien):
#
#       Signalisationstext  24′
#       Konsultationstext   18′
#       Lesetext            16′
#
# ---------------------------------------------------------------------------

MIN_ANGLES = {
    "Schautext": 14.00,
    "Konsultationstext": 7.00,
    "Lesetext": 9.10,
}

# K_LV aus DIN 1450 Tabelle A.1
K_LV_TABLE = {
    1.0: {"good": 1.0, "medium": 1.1, "poor": 1.2},
    0.7: {"good": 1.2, "medium": 1.3, "poor": 1.4},
    0.5: {"good": 1.4, "medium": 1.5, "poor": 1.6},
    0.4: {"good": 1.75, "medium": 1.75, "poor": 1.75},
}


def get_K_LV(visus: float, lighting: str) -> float:
    for level in sorted(K_LV_TABLE.keys(), reverse=True):
        if visus >= level:
            return K_LV_TABLE[level][lighting]
    return K_LV_TABLE[min(K_LV_TABLE)][lighting]


def calc_one(
    abstand_cm: float,
    visus: float,
    m_s_ratio: float,
    ppi: float,
    textart: str,
    beleuchtung: str,
) -> Dict[str, str]:
    """Berechnet die Werte für genau einen Texttyp."""
    α_min = MIN_ANGLES[textart]
    α_rad = math.radians(α_min / 60)
    M_mm = 2 * abstand_cm * 10 * math.tan(α_rad / 2) * get_K_LV(visus, beleuchtung)

    pt = M_mm / m_s_ratio / 0.3528
    px = pt * (ppi / 72)
    Mpx = M_mm * (ppi / 25.4)

    return {
        "Textart": textart,
        "Mittellänge": f"{round(M_mm, 2)} mm",
        "Mittellänge (px)": f"{round(Mpx, 1)} px",
        "Schriftgröße (pt)": f"{round(pt, 1)} pt",
        "Schriftgröße (px)": f"{round(px, 1)} px",
        "Sehwinkel": f"{str(α_min).replace('.', ',')}′",
    }


def calc_type_sizes(
    abstand_cm: float,
    visus: float,
    m_s_ratio: float,
    ppi: float,
    textarten: Optional[List[str]],  # ← Optional statt |
    beleuchtung: str,
) -> Tuple[Dict[str, str], List[Dict[str, str]]]:
    """
    textarten : Liste der gewünschten Textarten.
                None oder leere Liste ⇒ alle Typen aus MIN_ANGLES.
    """
    if not textarten:
        textarten = list(MIN_ANGLES.keys())
    settings = {
        "Abstand": f"{abstand_cm} cm",
        "Visus": f"{visus}", # Die Schriftgrößenempfehlungen der DIN 1450 beziehen sich auf eine normale Sehschärfe von mindestens 70 % (Visus ≥ 0,7). Bei geringerer Sehschärfe kann die jeweilige Schriftgröße mit einem dem Visus entsprechenden Faktor multipliziert werden, um eine ausreichende Schriftgröße zu erreichen. Allerdings kann die Schriftgröße nicht beliebig vergrößert werden, da die Begrenzung des Gesichtsfeldes sowie Spaltenbreiten, Formate und technische Lesehilfen hier Grenzen setzen. Daher hat sich ein Faktor von 1,4 (Visus ≥ 0,5) bis maximal 1,75 (Visus ≥ 0,4) als praktikabel erwiesen.
        "X-Height": f"{m_s_ratio}", # Mittellängen-Schriftgrößen-Verhältnis
        "Bildschirmauflösung": f"{ppi} ppi",
        "Textarten": ", ".join(textarten),
        "Beleuchtung": beleuchtung,
    }
    results = [
        calc_one(abstand_cm, visus, m_s_ratio, ppi, t, beleuchtung) for t in textarten
    ]
    return settings, results


def print_report(settings: Dict[str, str], results: List[Dict[str, str]]) -> None:
    print("\n–– Schriftgrößenrechner ––\n")
    print("Eingaben:")
    for k, v in settings.items():
        print(f"  {k:>25}: {v}")
    print("\nErgebnisse pro Textart:")
    for r in results:
        print(" ", "-" * 35)
        for k, v in r.items():
            print(f"   {k:>20}: {v}")
    print("\n" + "–" * 40 + "\n")


if __name__ == "__main__":
    settings, results = calc_type_sizes(
        abstand_cm=70,
        visus=0.7,
        m_s_ratio=0.47,         # x-height
        ppi=96,
        textarten=None,         # None ⇒ Schautext, Konsultationstext, Lesetext
        beleuchtung="good",     # good | medium | poor
    )
    print_report(settings, results)

""" 
    Die Schriftgrößenempfehlungen der DIN 1450 beziehen sich auf eine normale Sehschärfe 
    von mindestens 70% (Visus ≥ 0,7). Bei geringerer Sehschärfe kann die jeweilige Schriftgröße 
    mit einem dem Visus entsprechenden Faktor multipliziert werden, 
    um eine ausreichende Schriftgröße zu erreichen. Allerdings kann die Schriftgröße nicht 
    beliebig vergrößert werden, da die Begrenzung des Gesichtsfeldes sowie Spaltenbreiten, 
    Formate und technische Lesehilfen hier Grenzen setzen. 
    
    Daher hat sich ein Faktor von 1,4 (Visus ≥ 0,5) bis maximal 1,75 (Visus ≥ 0,4) als praktikabel erwiesen.
"""

""" 
    Lesetext ist fortlaufender Text, der komfortabel gelesen werden soll, z.B. in Büchern, Zeitschriften, 
    Gebrauchsinformationen und Korrespondenzen oder auf Ausstellungstafeln.
    
    Konsultationstext erläutert oder ergänzt Lesetext, z.B. in Marginalien, Fußnoten, Listen, 
    Bildunterschriften oder Legenden, und kann in kleineren Größen als Lesetext gesetzt werden.
    
    Als Schautext werden Überschriften und Hervorhebungen bezeichnet, 
    die der Gestaltung und Gliederung von Texten dienen, z.B. in Magazinen, 
    Anzeigen oder auf Plakaten, für die keine gesonderten Vorgaben gelten – außer einer 
    gegenüber Lesetext um mindestens 50% vergrößerten Schriftgröße.
"""


"""
    FONT	X-HEIGHT RATIO
    Arial	            0.519
    Arial Unicode MS	0.518
    Calibri	            0.466
    Cambria	            0.466
    Candara	            0.463
    Code2000	        0.444
    Comics Sans MS	    0.532
    Courier	            0.425
    Courier New	        0.423
    Garamond	        0.384
    Georgia	            0.481
    Helvetica	        0.523
    Tahoma	            0.545
    Times New Roman	    0.448
    Trebuchet MS	    0.523
    Verdana	            0.545
"""