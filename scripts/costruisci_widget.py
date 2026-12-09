#!/usr/bin/env python3
"""Ricava da trova.html i file per inserire "Trova il camper" in un'altra pagina del sito
(per esempio come secondo tab di nordaffari.com/configuratore):

  widget/trova-widget.css   stile limitato a #trova-camper (non tocca il resto della pagina)
  widget/trova-widget.html  il blocco HTML da incollare dove deve comparire
  widget/configuratore-tab.html  esempio con i due tab "Parti da marca e modello" / "Non conosci i modelli?"

Rilanciarlo dopo ogni modifica a trova.html. Lo script assets/trova.js e i dati data/trova.json
restano quelli della pagina normale.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "widget"
SITO = re.compile(r"site-head|\.logo|\.top\b|\.menu\b|\.cta\b|\.hero|\.briciole|^h1|site-foot|^body\b|^\.wrap\b")


def regole(css):
    """Divide il CSS in (selettore, corpo) di primo livello, @media compresi."""
    i, out = 0, []
    while i < len(css):
        j = css.find("{", i)
        if j < 0:
            break
        sel = css[i:j].strip()
        k, liv = j + 1, 1
        while liv:
            liv += {"{": 1, "}": -1}.get(css[k], 0)
            k += 1
        out.append((sel, css[j + 1:k - 1]))
        i = k
    return out


def scopa(css):
    righe = []
    for sel, corpo in regole(re.sub(r"/\*.*?\*/", "", css, flags=re.S)):
        if sel.startswith("@media"):
            dentro = scopa(corpo)
            if dentro.strip():
                righe.append(f"{sel}{{{dentro}}}")
            continue
        parti = []
        for s in (x.strip() for x in sel.split(",")):
            if SITO.search(s):
                continue
            if s in (":root", "main"):
                parti.append("#trova-camper")
            else:
                parti.append("#trova-camper " + s)
        if parti:
            righe.append(f"{','.join(parti)}{{{corpo.strip()}}}")
    return "\n".join(righe)


# Esempio dei due tab in cima alla pagina del configuratore. Il primo pannello e' un segnaposto:
# sul sito ci va il configuratore che c'e' gia'.
ESEMPIO = """<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Configuratore con due tab (esempio)</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;700;900&display=swap">
<link rel="stylesheet" href="trova-widget.css">
<style>
body{margin:0;background:#F9FAFB;font:16px/1.5 "Noto Sans",system-ui,sans-serif;color:#101828}
.pagina{max-width:1180px;margin:0 auto;padding:24px 20px}
h1{font-weight:900;font-size:clamp(26px,4vw,34px);margin:0 0 4px;color:#005D85}
.intro{margin:0 0 20px;color:#4A5565}
/* --- da qui: i due tab, da copiare sulla pagina del configuratore --- */
.cfg-tab{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 20px}
.cfg-tab button{font:inherit;text-align:left;display:grid;gap:2px;padding:14px 18px;border-radius:12px;cursor:pointer;
  border:2px solid #005D85;background:#fff;color:#005D85}
.cfg-tab button b{font-weight:900;font-size:17px}
.cfg-tab button span{font-size:13px;color:#4A5565}
.cfg-tab button[aria-selected=true]{background:#005D85;color:#fff}
.cfg-tab button[aria-selected=true] span{color:rgba(255,255,255,.85)}
.cfg-tab button:focus-visible{outline:3px solid #FFC107;outline-offset:2px}
@media (max-width:640px){.cfg-tab button span{display:none}.cfg-tab button{padding:12px 14px}.cfg-tab button b{font-size:15px}}
/* --- fin qui --- */
.segnaposto{border:2px dashed #E5E7EB;border-radius:12px;padding:40px 20px;text-align:center;color:#6A7282;background:#fff}
</style>
</head>
<body>
<div class="pagina">
<h1>Configura il tuo nuovo camper</h1>
<p class="intro">Segui i passaggi e componi la tua configurazione ideale, in modo semplice e intuitivo.</p>

<div class="cfg-tab" role="tablist" aria-label="Come vuoi partire">
  <button type="button" role="tab" id="tab-modello" aria-controls="pannello-modello" aria-selected="true">
    <b>Parti da marca e modello</b><span>Sai già cosa cerchi: scegli marca, serie e modello</span></button>
  <button type="button" role="tab" id="tab-trova" aria-controls="pannello-trova" aria-selected="false">
    <b>Non conosci i modelli? Parti da qui</b><span>Scegli misure, letti, bagno e prezzo: ti mostriamo i camper adatti</span></button>
</div>

<section id="pannello-modello" role="tabpanel" aria-labelledby="tab-modello">
  <div class="segnaposto">Qui resta il configuratore attuale di nordaffari.com</div>
</section>

<section id="pannello-trova" role="tabpanel" aria-labelledby="tab-trova" hidden>
<!--WIDGET-->
</section>
</div>

<script>
// Tab: "#trova" nell'indirizzo apre il secondo tab (anche con i filtri salvati dopo "#trova&...")
(function(){
  var tab={modello:document.getElementById('tab-modello'),trova:document.getElementById('tab-trova')};
  var pan={modello:document.getElementById('pannello-modello'),trova:document.getElementById('pannello-trova')};
  function mostra(k,scrivi){
    for(var x in tab){tab[x].setAttribute('aria-selected',x===k);pan[x].hidden=x!==k}
    if(scrivi){if(k==='trova'){if(location.hash.indexOf('#trova')!==0)history.replaceState(null,'','#trova')}
      else history.replaceState(null,'',location.pathname+location.search)}
  }
  tab.modello.onclick=function(){mostra('modello',true)};
  tab.trova.onclick=function(){mostra('trova',true)};
  mostra(location.hash.indexOf('#trova')===0?'trova':'modello',false);
})();
</script>
<script src="../assets/trova.js" defer></script>
</body>
</html>
"""


def main():
    h = (ROOT / "trova.html").read_text()
    css = h[h.index("<style>") + 7:h.index("</style>")]
    corpo = h[h.index('<main class="wrap">') + len('<main class="wrap">'):h.index("</main>")]
    OUT.mkdir(exist_ok=True)
    stile = ("/* Trova il camper: stile limitato a #trova-camper. Generato da scripts/costruisci_widget.py */\n"
             "#trova-camper{font:16px/1.5 var(--font);color:var(--ink)}\n"
             + scopa(css).replace("#trova-camper .tipologie{position:sticky;top:0;",
                                  "#trova-camper .tipologie{position:sticky;top:var(--trova-top,0px);")
             .replace("#trova-camper .risultati{position:sticky;top:12px;max-height:calc(100vh - 24px);",
                      "#trova-camper .risultati{position:sticky;top:calc(var(--trova-top,0px) + 12px);"
                      "max-height:calc(100vh - 24px - var(--trova-top,0px));") + "\n")
    (OUT / "trova-widget.css").write_text(stile)
    blocco = ("<!-- Trova il camper: incollare dove deve comparire. Servono anche\n"
              "     <link rel=\"stylesheet\" href=\"…/widget/trova-widget.css\"> nel <head>\n"
              "     e <script src=\"…/assets/trova.js\" defer></script> in fondo alla pagina.\n"
              "     data-dati = indirizzo di data/trova.json. -->\n"
              '<div id="trova-camper" data-dati="data/trova.json">' + corpo + "</div>\n")
    (OUT / "trova-widget.html").write_text(blocco)
    (OUT / "configuratore-tab.html").write_text(ESEMPIO.replace("<!--WIDGET-->", blocco.replace('data-dati="data/trova.json"', 'data-dati="../data/trova.json"')))
    print("scritti", *(p.name for p in OUT.iterdir()))


if __name__ == "__main__":
    main()
