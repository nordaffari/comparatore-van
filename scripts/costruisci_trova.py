"""Genera data/trova.json per "Trova il tuo camper" (trova.html).

Uso: python3 scripts/costruisci_trova.py

Parte da data/guidato.json (i van del configuratore nordaffari) e per ogni
modello ricava la tipologia (minivan, van 5,40, van 6,00, van 6,36,
semi-integrale stretto/largo, mansardato, motorhome), la lunghezza in cm,
il letto, il gruppo della meccanica e il prezzo base di listino.

Gli altri tipi (semi-integrali, mansardati, motorhome) vanno in
data/trova_extra.json, stessa forma dei record in uscita, finche' non
vengono letti direttamente dagli Excel del configuratore.
Correzioni a mano in data/trova_correzioni.json, chiave "Marca|Modello".
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

TIPI = ["minivan", "van540", "van600", "van636", "semi_stretto", "semi_largo", "mansardato", "motorhome"]
MECCANICA = {"Fiat": "Stellantis", "Citroen": "Stellantis", "Peugeot": "Stellantis",
             "Ford": "Ford", "Mercedes": "Mercedes", "VW": "VW", "Renault": "Renault"}


def lunghezza_minivan(m):
    t = " ".join([m.get("serie") or "", m.get("descrizione") or ""])
    x = re.search(r"(\d),(\d\d?)\s*m", t)
    return int(x.group(1)) * 100 + int(x.group(2).ljust(2, "0")) if x else None


def tipo_van(m, cm):
    if m["lunghezza"] == "minivan" or m["letti"] == "soffietto":
        return "minivan"
    if cm is None:
        return None
    if cm <= 560:
        return "van540"
    if cm <= 620:
        return "van600"
    return "van636"


def main():
    g = json.loads((ROOT / "data" / "guidato.json").read_text())
    cp = ROOT / "data" / "trova_correzioni.json"
    corr = {k: v for k, v in json.loads(cp.read_text()).items() if not k.startswith("_")} if cp.exists() else {}
    out, scartati = [], []
    for m in g["modelli"]:
        cm = m["lunghezza_cm"] or (lunghezza_minivan(m) if m["lunghezza"] == "minivan" else None)
        r = {
            "marca": m["marca"],
            "nome": m["nome"],
            "serie": m.get("serie") or "",
            "tipo": tipo_van(m, cm),
            "lunghezza_cm": cm,
            "letti": m["letti"],
            "telaio": m["telaio"],
            "prezzo": m["prezzo"],
        }
        r.update(corr.get(f"{m['marca']}|{m['nome']}", {}))
        out.append(r)
    ep = ROOT / "data" / "trova_extra.json"
    if ep.exists():
        out += [x for x in json.loads(ep.read_text()) if isinstance(x, dict)]
    validi = []
    for r in out:
        r["meccanica"] = MECCANICA.get(r["telaio"], r["telaio"])
        if r["tipo"] not in TIPI or not r["lunghezza_cm"] or not r["prezzo"]:
            scartati.append(f"{r['marca']} {r['nome']}")
            continue
        validi.append(r)
    validi.sort(key=lambda r: (TIPI.index(r["tipo"]), r["prezzo"]))
    for i, r in enumerate(validi):
        r["id"] = i
    (ROOT / "data" / "trova.json").write_text(json.dumps(validi, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(validi)} modelli")
    for t in TIPI:
        n = [r for r in validi if r["tipo"] == t]
        if n:
            print(f"  {t}: {len(n)}, {min(r['lunghezza_cm'] for r in n)}-{max(r['lunghezza_cm'] for r in n)} cm")
    if scartati:
        print("scartati (tipo, lunghezza o prezzo mancanti):", "; ".join(scartati))


if __name__ == "__main__":
    main()
