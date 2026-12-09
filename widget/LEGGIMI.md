# "Trova il camper" dentro la pagina del configuratore

Obiettivo: su `nordaffari.com/configuratore`, in cima, due tab.

- **Parti da marca e modello**: il configuratore che c'è già, invariato.
- **Non conosci i modelli? Parti da qui**: "Trova il camper", cioè i filtri su misure, posti, letti, bagno, meccanica, dotazioni e prezzo, con la richiesta d'offerta via email.

L'esempio funzionante è `configuratore-tab.html` in questa cartella: il primo tab ha un segnaposto al posto del configuratore vero.

## File da caricare sul sito

| File | Dove sta nel repository | Cosa fa |
|---|---|---|
| `trova-widget.css` | `widget/` | Stile, tutto limitato a `#trova-camper`: non cambia nulla nel resto della pagina |
| `trova.js` | `assets/` | Filtri, schede, richiesta d'offerta |
| `trova.json` | `data/` | I 216 modelli con prezzi di listino al pubblico, misure, letti, optional |

Il font è Noto Sans, già usato dal sito.

## Passi sulla pagina del configuratore

1. Nel `<head>`: `<link rel="stylesheet" href="/percorso/trova-widget.css">`
2. Sopra il configuratore: il blocco dei due tab (`<div class="cfg-tab">…</div>`) e il suo CSS, copiati da `configuratore-tab.html` (tra i commenti "da qui" e "fin qui").
3. Avvolgere il configuratore attuale in `<section id="pannello-modello" role="tabpanel">…</section>`.
4. Subito dopo, `<section id="pannello-trova" role="tabpanel" hidden>` con dentro il contenuto di `trova-widget.html`. Nell'attributo `data-dati` va l'indirizzo di `trova.json`.
5. In fondo alla pagina: lo script dei tab (in `configuratore-tab.html`) e `<script src="/percorso/trova.js" defer></script>`.

## Da sapere

- **Indirizzo**: `nordaffari.com/configuratore#trova` apre direttamente il secondo tab, utile per menu, banner e campagne. I filtri del cliente finiscono nell'indirizzo dopo `#trova&…`, così un link copiato riapre la stessa ricerca.
- **Intestazione fissa**: se il sito ha un'intestazione che resta in alto scorrendo, impostare la sua altezza, per esempio `#trova-camper{--trova-top:80px}`, così il riquadro delle tipologie e la colonna dei risultati si fermano sotto di essa.
- **Richiesta d'offerta**: il pulsante apre il programma di posta del cliente con un'email già scritta a `vendite@nordaffari.com` (costante `EMAIL_RICHIESTE` in `trova.js`). Contiene email, nome, telefono e note del cliente, i camper che gli interessano, quelli scartati e i filtri. Per farla arrivare senza passare dal programma di posta del cliente basta collegarla al modulo "Richiedi configurazione" che il configuratore ha già: in `trova.js` la funzione `testoRichiesta()` dà il testo pronto.
- **Link al configuratore**: per ora le schede non portano al configuratore, perché il configuratore non apre un modello dall'indirizzo. Se il configuratore impara a leggere `?marca=…&modello=…`, si può rimettere il pulsante "Configura" su ogni scheda.
- **Prezzi aggiornati**: quando cambiano i listini si rilancia `python3 scripts/costruisci_trova.py` (legge i configuratori Excel) e si ricarica solo `trova.json`.
- **Dopo una modifica a `trova.html`**: rilanciare `python3 scripts/costruisci_widget.py` per rigenerare i file di questa cartella.
