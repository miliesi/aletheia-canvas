# Aletheia Canvas

Canvas infinit pentru bisericile de casă și grupele de ucenicie Aletheia. Se deschide în browser, fără instalare și fără cont.

Tablele se salvează în browserul fiecăruia și nu ajung pe GitHub. Dacă ștergi datele browserului, pierzi tablele pe care nu le-ai salvat ca fișier.

## Pornire locală

```bash
python3 -m http.server 8791 --bind 127.0.0.1
```

Apoi deschide <http://localhost:8791>.

## Teste

```bash
node --test tests/
```

## Structura

| Fișier | Rol |
|---|---|
| `js/geom.js` | contururi, conectori, traseul săgeților |
| `js/model.js` | elemente, tranzacții, anulare, validarea fișierelor |
| `js/passage.js` | împărțirea textului biblic în versete sau propoziții |
| `js/mindmap.js` | așezarea hărților mentale |
| `js/diagram.js` | simbolurile de diagramă și așezarea cuvintelor |
| `js/render.js` | desenarea pe ecran, în PNG și în miniaturi |
| `js/storage.js` | IndexedDB și formatul de fișier `.aletheia.json` |
| `js/templates.js` | șabloanele pentru table noi |
| `js/app.js` | vedere, mouse, atingere, tastatură, editare, salvare |
| `js/ui.js` | bare, dialoguri, pornire |
| `sw.js` | deschiderea aplicației fără internet |

## Pe celălalt Mac

Starea actuală: proiectul este doar pe Mac mini, fără remote și fără publicare.

După publicare, pe MacBook este de ajuns adresa aplicației. Pentru lucrul la cod se clonează repo-ul `aletheia-canvas`, ramura `main`; nu trebuie instalat nimic în afară de `python3` pentru pornirea locală și Node pentru teste. Proiectul nu folosește Obsidian și nu are pluginuri. `.claude/` este pe dispozitiv și nu se sincronizează.

Tablele se mută cu „Salvează” (iconul din stânga jos) sau „Salvează toate tablele” și „Deschide fișier” pe celălalt Mac.

## Fonturi și surse de inspirație

Inter, Montserrat, Literata și Playwrite România (`assets/OFL-PlaywriteRO.txt`), sub SIL Open Font License 1.1 (<https://openfontlicense.org>). Fișierele din `assets/` sunt subseturi care păstrează nota de licență în metadate.

Navigarea între ramuri, comentariile legate și scrierea cu Spațiu sunt idei preluate din [Canvas Branches](https://github.com/max-jesch/obsidian-canvas-branches); codul este scris separat.

Stilurile de card și de chenar pornesc de la ideile din Canvas Candy (TfTHacker), a cărui licență permite doar uz personal și interzice distribuirea. De aceea aici nu există niciun fișier, desen sau cod preluat din el.
