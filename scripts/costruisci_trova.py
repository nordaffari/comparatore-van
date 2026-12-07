"""Genera data/trova.json per "Trova il camper" (trova.html).

Uso: python3 scripts/costruisci_trova.py [cartella dei configuratori]
(predefinita: /mnt/project-files/configuratori)

- Van: da data/guidato.json (gia' ricavati dagli Excel del configuratore).
- Minivan Campster/Vanster/Campstar/Vanstar: configuratore-VanLine.xlsx.
- Profilati (= semintegrali), mansardati, integrali/motorhome: dagli Excel
  del configuratore (F1 modelli, F2 prezzi). Dove F2 non ha il prezzo
  (Dethleffs) si usa data/trova_dethleffs_listini.json, ricavato SOLO dalle
  righe "Prezzo (IVA inclusa)", lunghezza e larghezza dei listini pubblici.
- Lunghezze mancanti: data/trova_lunghezze.json. Correzioni: data/trova_correzioni.json.
- Bagno: van da guidato.json ("separata" = bagno centrale tipo R); gli altri da
  data/trova_bagni.json. Tetto sollevabile: van con la voce "tetto" e minivan.
  Cambio automatico: van da guidato.json, altri dalle righe di F2 (o dai listini Dethleffs).

Tipologie (regole di Andrea, dic. 2026):
- semintegrale slim: Challenger "Profilati Slim" (serie S e X), Sunlight
  "semintegrali slim" (V60/V66/V67s), Dethleffs Just Van (profilati compatti);
- semintegrale largo: tutti gli altri profilati/semintegrali;
- motorhome: integrali, motorhome e tutti i Dethleffs Globebus; mansardato: mansardati.
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
CARTELLA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/mnt/project-files/configuratori")

TIPI = ["minivan", "van540", "van600", "van636", "semi_stretto", "semi_largo", "mansardato", "motorhome"]
MECCANICA = {"Fiat": "Stellantis", "Citroen": "Stellantis", "Peugeot": "Stellantis",
             "Ford": "Ford", "Mercedes": "Mercedes", "VW": "VW", "Renault": "Renault"}

# Marchi esclusi per ora dalla pagina (Andrea, 7 dic 2026)
ESCLUSI = {"Clever"}

CAMBIO_AUTO = re.compile(r"cambio automatic|automatico a \d|\bE?AT8\b|9G-TRONIC", re.I)
QUATTRO = re.compile(r"4x4|4matic|4motion|\bawd\b|trazione integrale", re.I)
QUATTRO_ESCLUDI = re.compile(r"router|antenna|solo con", re.I)
CAMBIO_ESCLUDI = re.compile(r"clima|commutaz|frenata|look|cerchi|infotainment|pacchett|safety|\bsat\b", re.I)
BAGNO_VAN = {"separata": "centrale", "con bagno": "classico"}
# misure dei van per telaio quando non ci sono dati del modello (stime)
MISURE_TELAIO = {"Fiat": (205, 265), "Citroen": (205, 265), "Peugeot": (205, 265), "Ford": (206, 280),
                 "Mercedes": (202, 280), "VW": (204, 280), "Renault": (196, 205)}

FILE_ALTRI = {
    "Challenger": "configuratore-Challenger.xlsx",
    "Dethleffs": "configuratore-dethleffs.xlsx",
    "Sunlight": "configuratore-Sunlight.xlsx",
    "VanLine": "configuratore-VanLine.xlsx",
}


def cm_da_testo(*testi):
    for t in testi:
        x = re.search(r"(\d),(\d\d?)\s*m", t or "")
        if x:
            return int(x.group(1)) * 100 + int(x.group(2).ljust(2, "0"))
    return None


def telaio(*testi):
    t = " ".join(x or "" for x in testi).lower()
    for nome, chiavi in (("Mercedes", ("mercedes", "sprinter", "vito")), ("VW", ("vw", "crafter", "volkswagen")),
                         ("Renault", ("renault", "trafic")), ("Ford", ("ford", "transit", "tourneo")),
                         ("Peugeot", ("peugeot", "boxer")), ("Citroen", ("citroen", "jumper", "stellantis")),
                         ("Fiat", ("fiat", "ducato"))):
        if any(c in t for c in chiavi):
            return nome
    return "n.d."


def tipo_altro(marca, tipologia, larghezza):
    t = (tipologia or "").lower()
    if "minivan" in t or marca == "VanLine":
        return "minivan"
    if t.startswith("van") or t == "camper van":
        return None  # i van arrivano da guidato.json
    if "mansard" in t:
        return "mansardato"
    if "integral" in t and "semi" not in t or "motorhome" in t or "globebus" in t:
        return "motorhome"
    if "slim" in t or "just van" in t or (larghezza and larghezza <= 222):
        return "semi_stretto"
    if "profilat" in t or "semint" in t:
        return "semi_largo"
    return None


def letti(*testi):
    t = " ".join(x or "" for x in testi).lower()
    if re.search(r"bacul|bascul|maxi salone", t):
        return "basculante"
    if re.search(r"isola|nautico|queen", t):
        return "isola"
    if "castello" in t:
        return "castello"
    if re.search(r"gemell|longitudinal|singoli", t):
        return "longitudinali"
    if "dinette" in t:
        return "dinette"
    if re.search(r"trasversal|matrimoniale", t):
        return "trasversale"
    return None


def tipo_castello(*testi):
    """Divide i letti a castello nei quattro tipi chiesti da Andrea (7 dic 2026)."""
    t = " ".join(x or "" for x in testi).lower()
    if re.search(r"matrimoniale a castello|sovrappost|doppio letto trasversale|\bks\b", t):
        return "castello_matr"
    if "f&s" in t:
        return "castello_fs"
    if "longitudinal" in t:
        return "castello_long"
    return "castello_trasv"


def bagno_da(marca, nome, bagni):
    for k in sorted((k for k in bagni if k.startswith(marca + "|")), key=len, reverse=True):
        base = k.split("|", 1)[1]
        if not base or nome == base or nome.startswith(base + " "):
            return bagni[k]
    return None


def da_prefisso(marca, nome, diz):
    for k in sorted((k for k in diz if k.startswith(marca + "|")), key=len, reverse=True):
        base = k.split("|", 1)[1]
        if nome == base or nome.startswith(base + " ") or nome.startswith(base):
            return diz[k]
    return {}


# righe opzionali di F2 che aggiungono posti viaggio: il "+1" si conta sempre (Andrea)
POSTI_OPZ = [(re.compile(r"terza fila.*8 posti", re.I), 8), (re.compile(r"massimo 7 posti", re.I), 7),
             (re.compile(r"quinto e sesto posto", re.I), 6), (re.compile(r"quinto posto|5 posti da sedere", re.I), 5),
             (re.compile(r"terzo posto a sedere nella cabina", re.I), 5)]


def quattro_opzionali(cartella):
    """{nome modello: (costo 4x4, comprende il cambio automatico)} da tutti i configuratori.
    Riga senza "*" = versione 4x4 di serie (costo 0)."""
    out = {}
    for f in sorted(cartella.glob("*.xlsx")):
        f2 = openpyxl.load_workbook(f, data_only=True).worksheets[1]
        hdr = [str(c.value).strip() if c.value else "" for c in f2[1]]
        for r in f2.iter_rows(min_row=2, values_only=True):
            t = str(r[0] or "")
            if not QUATTRO.search(t) or QUATTRO_ESCLUDI.search(t):
                continue
            for i, v in enumerate(r):
                if i and i < len(hdr) and hdr[i] and isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0:
                    v = v if t.startswith("*") else 0
                    if hdr[i] not in out or v < out[hdr[i]][0]:
                        out[hdr[i]] = (v, bool(v) and bool(CAMBIO_AUTO.search(t)))
    return out


def posti_opzionali(cartella):
    """{nome modello: posti viaggio massimi con le opzioni} da tutti i configuratori."""
    out = {}
    for f in sorted(cartella.glob("*.xlsx")):
        f2 = openpyxl.load_workbook(f, data_only=True).worksheets[1]
        hdr = [str(c.value).strip() if c.value else "" for c in f2[1]]
        for r in f2.iter_rows(min_row=2, values_only=True):
            t = str(r[0] or "")
            n = next((n for rx, n in POSTI_OPZ if rx.search(t)), None)
            if n:
                for i, v in enumerate(r):
                    if i and i < len(hdr) and hdr[i] and isinstance(v, (int, float)) and not isinstance(v, bool):
                        out[hdr[i]] = max(out.get(hdr[i], 0), n)
    return out


def posti_e_misure(r, pm, opz):
    """Larghezza, altezza, posti viaggio, letti sempre pronti e trasformabili."""
    v = da_prefisso(r.get("marca_configuratore", r["marca"]), r["nome"], pm)
    larg, alt = MISURE_TELAIO.get(r["telaio"], (205, 265))
    if re.search(r"\bH3\b|tetto alto", r["nome"], re.I):
        alt = 285
    if r["letti"] == "castello_matr" or re.search(r"2 ?Win Vario", r["nome"], re.I):
        pronti, trasf = 4, 1  # matrimoniali a castello, o basculante sopra il letto in coda
    elif r["letti"] == "dinette":
        pronti, trasf = 0, 2
    elif r["tipo"] == "minivan":
        pronti, trasf = 2, 2
    else:
        pronti, trasf = 2, 1  # letto in coda + dinette (il +1 si conta sempre)
    r.update({"larghezza_cm": v.get("larg", larg), "altezza_cm": v.get("alt", alt),
              "viaggio": max(v.get("viaggio", 4), opz.get(r["nome"], 0)),
              "pronti": v.get("pronti", pronti), "trasf": v.get("trasf", trasf)})
    r["bascul_opz"] = bool(v.get("bascul_opz"))
    if v.get("stima") or "larg" not in v:
        r["misure_stimate"] = True


def chiave_lunghezza(marca, nome, lun):
    # "240 Graphite Edition Ford" -> "Challenger|240 Graphite Edition"
    for k in sorted((k for k in lun if k.startswith(marca + "|")), key=len, reverse=True):
        base = k.split("|", 1)[1]
        if nome == base or nome.startswith(base + " "):
            v = lun[k]
            return (v["cm"], True) if isinstance(v, dict) else (v, False)
    return None, False


def leggi_altri(marca, percorso, lun, listini, bagni):
    wb = openpyxl.load_workbook(percorso, data_only=True)
    f1, f2 = wb.worksheets[0], wb.worksheets[1]
    colonne = {str(v.value).strip(): i for i, v in enumerate(f2[1]) if i > 0 and v.value}
    mecc, sez, auto, auto_comb, quattro = [], None, {}, {}, {}
    for r in f2.iter_rows(min_row=2, values_only=True):
        if r[0] and CAMBIO_AUTO.search(str(r[0])) and not CAMBIO_ESCLUDI.search(str(r[0])):
            # riga senza "*" = versione con cambio automatico di serie (costo 0); le righe combinate
            # (telaio, motore, supplementi) valgono solo se il modello non ha la riga del solo cambio
            semplice = not re.search(r"telaio|maggiorazione|supplemento|\+|look|solo con", str(r[0]), re.I)
            for i, v in enumerate(r):
                if i > 0 and isinstance(v, (int, float)) and v >= 0:
                    v = v if str(r[0]).startswith("*") else 0
                    d = auto if semplice else auto_comb
                    d[i] = min(d.get(i, v), v)
        # trazione 4x4: riga senza "*" = di serie (0), con "*" = a richiesta; se la riga comprende
        # anche il cambio automatico lo si segna, cosi' i due costi non si sommano due volte
        if r[0] and QUATTRO.search(str(r[0])) and not QUATTRO_ESCLUDI.search(str(r[0])):
            for i, v in enumerate(r):
                if i > 0 and isinstance(v, (int, float)) and v >= 0:
                    v = v if str(r[0]).startswith("*") else 0
                    if i not in quattro or v < quattro[i][0]:
                        quattro[i] = (v, bool(v) and bool(CAMBIO_AUTO.search(str(r[0]))))
        if r[0] in ("MECCANICHE", "ACCESSORI"):
            sez = r[0]
            continue
        if sez == "MECCANICHE" and r[0]:
            mecc.append(r)
    auto = {**auto_comb, **auto}
    out = []
    for r in f1.iter_rows(min_row=2, values_only=True):
        r = tuple(r[:8]) + (None,) * (8 - len(r[:8]))
        if not (r[0] and r[5]):
            continue
        tip, serie, nome, desc = r[2], str(r[3] or "").strip(), str(r[5]).strip(), str(r[7] or "").strip()
        lst = listini.get(" ".join(re.sub(r"\s*novit.*$", "", re.sub(r"^([TI])(\d)", r"\1 \2", nome)).split()))
        tipo = tipo_altro(marca, f"{tip} {serie}" if marca == "Dethleffs" else tip, lst and lst["larghezza_cm"])
        if not tipo:
            continue
        c = colonne.get(nome)
        prezzo, motore = None, ""
        if c is not None:
            for m in mecc:
                if c < len(m) and isinstance(m[c], (int, float)) and not isinstance(m[c], bool) and m[c] > 0:
                    prezzo, motore = round(m[c]), str(m[0])
                    break
        cm, stima = (lst["lunghezza_cm"], False) if lst else (None, False)
        if not cm:
            cm, stima = chiave_lunghezza(marca, nome, lun)
        if not cm:
            cm = cm_da_testo(desc, serie, nome)
        if not cm:
            x = re.search(r"\b(5\d\d|6\d\d|7\d\d)\b", nome)
            cm = int(x.group(1)) if x else None
        if prezzo is None and lst:
            prezzo = lst["prezzo"]
        rec = {
            "marca": "Pössl" if marca == "VanLine" else marca,
            "nome": nome,
            "serie": serie,
            "tipo": tipo,
            "lunghezza_cm": cm,
            "letti": "soffietto" if tipo == "minivan" else letti(serie, nome, desc),
            "telaio": telaio(nome, serie, motore, lst and lst["telaio"]),
            "prezzo": prezzo,
            "marca_configuratore": marca,
            "bagno": bagno_da(marca, nome, bagni),
            "tetto": tipo == "minivan",
            # i listini pubblici Dethleffs offrono il cambio automatico su tutti i modelli
            "automatico": bool(lst) or (c is not None and c in auto),
            # costo del cambio automatico: dalla riga di F2, altrimenti dai listini pubblici Dethleffs
            # (140 CV automatico 3525 euro su Fiat, VW Crafter automatico 4460 euro)
            "quattro": c is not None and c in quattro,
            "prezzo_quattro": quattro[c][0] if c is not None and c in quattro else None,
            "quattro_con_auto": c is not None and c in quattro and quattro[c][1],
            "prezzo_auto": auto[c] if c is not None and c in auto else (4460 if "VW" in (lst["telaio"] or "") else 3525) if lst else None,
        }
        if stima:
            rec["lunghezza_stimata"] = True
        out.append(rec)
    return out


def costo_tetto(m):
    """Tetto a richiesta di un van: il prezzo di fabbrica piu' basso; se c'e' solo quello montato
    dopo la consegna (aftermarket) si usa quello e lo si segnala."""
    righe = [r for r in m.get("righe", []) if "tetto" in r[2]]
    fab = [r[1] for r in righe if "aftermarket" not in r[0].lower()]
    aft = [r[1] for r in righe if "aftermarket" in r[0].lower()]
    prezzo = min(fab) if fab else min(aft) if aft else 0
    out = {"tetto_opz": m["letti"] != "soffietto" and prezzo > 0, "prezzo_tetto": prezzo if m["letti"] != "soffietto" else 0}
    if not fab and aft:
        out["tetto_aftermarket"] = prezzo
    return out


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
    leggi = lambda n: {k: v for k, v in json.loads((ROOT / "data" / n).read_text()).items() if not k.startswith("_")}
    corr, lun, listini = leggi("trova_correzioni.json"), leggi("trova_lunghezze.json"), leggi("trova_dethleffs_listini.json")
    bagni = leggi("trova_bagni.json")
    pm = leggi("trova_posti_misure.json")
    opz = posti_opzionali(CARTELLA)
    q4 = quattro_opzionali(CARTELLA)
    out, scartati = [], []
    for m in g["modelli"]:
        cm = m["lunghezza_cm"] or (cm_da_testo(m.get("serie"), m.get("descrizione")) if m["lunghezza"] == "minivan" else None)
        lt = tipo_castello(m["nome"], m.get("serie"), m.get("descrizione")) if m["letti"] == "castello" else m["letti"]
        out.append({"marca": m["marca"], "nome": m["nome"], "serie": m.get("serie") or "", "tipo": tipo_van(m, cm),
                    "lunghezza_cm": cm, "letti": lt, "telaio": m["telaio"], "prezzo": m["prezzo"],
                    "bagno": BAGNO_VAN.get(m.get("bagno"), m.get("bagno")),
                    "tetto": m["letti"] == "soffietto" or any("tetto" in r[2] for r in m.get("righe", [])),
                    **costo_tetto(m),
                    "automatico": (m.get("cambio") or {}).get("automatico") is not None,
                    "prezzo_auto": (m.get("cambio") or {}).get("automatico")})
    for marca, f in FILE_ALTRI.items():
        p = CARTELLA / f
        if p.exists():
            out += leggi_altri(marca, p, lun, listini, bagni)
        else:
            print(f"manca {p}")
    validi, visti = [], set()
    for r in out:
        k = (r.get("marca_configuratore", r["marca"]), r["nome"])
        if r["marca"] in ESCLUSI or k in visti:
            continue
        visti.add(k)
        r.update(corr.get(f"{r.get('marca_configuratore', r['marca'])}|{r['nome']}", {}))
        if r["letti"] == "castello":
            r["letti"] = tipo_castello(r["nome"], r["serie"])
        r["meccanica"] = MECCANICA.get(r["telaio"], r["telaio"])
        if r["telaio"] == "VW":  # VW Crafter: cambio automatico di serie (Andrea, 2026-12-07)
            r["automatico"], r["prezzo_auto"] = True, 0
        posti_e_misure(r, pm, opz)
        q = q4.get(r["nome"]) or ((0, False) if QUATTRO.search(r["nome"]) else None)
        r.update({"quattro": bool(q), "prezzo_quattro": q[0] if q else None, "quattro_con_auto": bool(q and q[1])})
        if r["tipo"] not in TIPI or not r["lunghezza_cm"] or not r["prezzo"] or not r["letti"]:
            scartati.append(f"{r['marca']} {r['nome']} (tipo {r['tipo']}, {r['lunghezza_cm']} cm, prezzo {r['prezzo']}, letti {r['letti']})")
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
            print(f"  {t}: {len(n)}, {min(r['lunghezza_cm'] for r in n)}-{max(r['lunghezza_cm'] for r in n)} cm, "
                  f"{min(r['prezzo'] for r in n)}-{max(r['prezzo'] for r in n)} EUR")
    senza_bagno = [f"{r['marca']} {r['nome']}" for r in validi if not r.get("bagno")]
    if senza_bagno:
        print("bagno non classificato:", "; ".join(senza_bagno))
    print("con tetto sollevabile:", sum(r["tetto"] for r in validi), "- con cambio automatico:", sum(r["automatico"] for r in validi))
    stimati = [f"{r['marca']} {r['nome']}" for r in validi if r.get("lunghezza_stimata")]
    if stimati:
        print("lunghezza stimata:", "; ".join(stimati))
    if scartati:
        print("scartati:", "; ".join(scartati))


if __name__ == "__main__":
    main()
