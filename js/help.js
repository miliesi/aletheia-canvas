// The help of the app: topics, each a list of [title, text, key]. Kept as plain data, so it can be searched and tested.
(function (AC) {
  'use strict';
  const M = '⌘/Ctrl ';
  // What each tool does. The names and the keys come from the tool bar itself, so they cannot drift apart.
  const TOOL_HELP = {
    keep: 'Închis, lacătul păstrează unealta aleasă și după ce ai desenat. Deschis, revii la selectare după fiecare element.', hand: 'Trage ca să muți tabla, fără să atingi elementele.', select: 'Alege, mută și redimensionează elementele. Aici te întorci cu Esc.',
    rect: 'Trage pe tablă ca să-l desenezi. Cu ⇧ apăsat iese pătrat. Colțurile drepte sau rotunjite se aleg din paletă.', diamond: 'Trage pe tablă ca să-l desenezi.', ellipse: 'Trage pe tablă. Cu ⇧ apăsat iese cerc.', shapes: 'Triunghi, hexagon și paralelogram. Alegi forma din paletă.',
    arrow: 'Trage de la un element la altul. Săgeata rămâne prinsă de ele când le muți.', line: 'Trage pe tablă. Se prinde și ea de elementele pe care le atinge.', pen: 'Scrie sau desenează cu degetul, cu mouse-ul ori cu stylusul.', text: 'Apasă pe tablă și scrie.',
    note: 'Apasă pe tablă și scrie. Tab adaugă încă un card alături.', node: 'Apasă pe tablă și scrie tema, apoi adaugă ramuri cu Tab.', zone: 'Trage peste o parte din tablă și dă-i un nume.', image: 'Alege o imagine de pe dispozitiv.', eraser: 'Trage peste desenele de mână pe care vrei să le ștergi.', passage: 'Lipești un pasaj, iar aplicația îl împarte pe versete, propoziții sau cuvinte.',
  };
  function topics(tools, live) {
    return [
      { id: 'start', name: 'Primii pași', items: [
        ['1. Pune o idee pe tablă', 'Alege „Card” din bara de unelte, apasă pe tablă și scrie. Apasă în afara cardului când ai terminat.', 'C'],
        ['2. Mută și leagă', 'Trage cardul unde vrei. Când este selectat, trage de unul dintre punctele aurii până la alt element și apare o săgeată.'],
        ['3. Schimbă înfățișarea', 'Paleta arată culorile, chenarul și fontul elementului selectat.', 'P'],
        ['4. Nu trebuie să salvezi', 'Tabla se păstrează singură în acest browser, după fiecare schimbare. „Salvează” face o copie ca fișier.'],
        ['Table gata pregătite', 'În „Tablele mele” poți porni de la carduri pentru brainstorming, un text biblic, o hartă mentală sau una conceptuală.'],
      ] },
      { id: 'move', name: 'Deplasare și mărire', items: [
        ['Mută tabla', 'Pe tabletă, trage cu un deget pe un loc gol sau cu două degete oriunde. Pe laptop, folosește rotița sau ține apăsat Spațiu și trage.', 'M'],
        ['Mărește și micșorează', 'Apropie sau depărtează două degete. Pe laptop, ⌘/Ctrl și rotița, sau butoanele − și + de lângă paletă.', M + '+ / −'],
        ['Mărime reală', 'Apasă pe procentul dintre − și +.', M + '0'],
        ['Arată toată tabla', 'Butonul cu patru colțuri, de lângă +.', '⇧ 1'],
        ['Harta tablei', 'Butonul cu hartă arată toată tabla în mic. Trage pe ea ca să te deplasezi. Atinge un element ca să-l selectezi și să ajungi la el; cu ⇧ îl adaugi la selecție.'],
      ] },
      { id: 'tools', name: 'Unelte', items: [
        ...tools.filter(Boolean).map(([id, name, key]) => [name, TOOL_HELP[id] || '', key]),
        ['Diagrame biblice', 'Deschide simbolurile și liniile pentru diagrame.', 'G'],
        ['Bara de unelte', 'Ține mouse-ul pe un icon ca să-i vezi numele; litera mică este tasta. Triunghiul închide bara, iar de puncte o tragi la stânga, la dreapta, sus sau jos.'],
      ] },
      { id: 'select', name: 'Selectare și grupare', items: [
        ['Mai multe elemente', 'Pe laptop, ⇧ și clic pe fiecare, sau trage un chenar pe loc gol. Pe tabletă, selectează unul, apasă „Alege mai multe” și atinge-le pe rând.'],
        ['Selectează tot', 'Toate elementele care nu sunt blocate.', M + 'A'],
        ['Grupează', 'Elementele selectate se mișcă împreună.', M + 'G'], ['Separă', 'Desface grupul.', '⇧ ' + M + 'G'],
        ['Zonă cu nume', 'Ce pui înăuntru se mută odată cu zona. Trage de nume ca s-o muți; dublu clic pe nume îl schimbă. Ștergerea zonei lasă elementele pe tablă.', 'Z'],
        ['Blochează', 'Elementul nu mai poate fi mutat sau schimbat din greșeală. Selectează-l ca să-l deblochezi.'],
        ['Dublează', 'O copie a elementelor selectate.', M + 'D'], ['Copiază și lipește', 'Merge și de pe o tablă pe alta. Textul copiat din altă parte devine text pe tablă.', M + 'C / V'],
        ['Șterge', 'Șterge ce este selectat. Poți reveni oricând cu „Anulează”.', 'Delete'],
        ['Mută cu săgețile', 'Câte puțin; cu ⇧ faci pași mai mari.', '← ↑ ↓ →'],
        ['Anulează', 'Săgeata spre stânga, de lângă paletă.', M + 'Z'], ['Refă', 'Săgeata spre dreapta.', '⇧ ' + M + 'Z'],
      ] },
      { id: 'write', name: 'Scris și stil', items: [
        ['Scrie într-un element', 'Dublu clic pe el, sau atinge-l de două ori. Dublu clic pe un loc gol adaugă text.', 'Spațiu'],
        ['Paleta', 'Arată stilurile uneltei alese sau ale elementelor selectate. Ce alegi rămâne și pentru următoarele elemente de același fel.', 'P'],
        ['Font și aliniere', 'Sans, Serif sau Cursiv, în mai multe mărimi, aliniate la stânga, centru, dreapta sau pe ambele margini.'],
        ['Carduri', 'Paleta are înfățișări gata făcute. „Laturi, umbră, antet” adaugă antet, subsol sau etichete laterale; dublu clic pe un antet îi schimbă textul.'],
        ['Textul nu încape', 'În carduri și forme se micșorează singur, cât să încapă. Mărește forma și revine la mărimea lui.'],
        ['Straturi', 'Mută elementul deasupra sau dedesubtul altora. Cu ⇧ ajunge până în față sau în spate.', M + '] / ['],
        ['Comentariu', 'O notă mică, legată de elementul selectat.', '⇧ C'],
        ['Imagini', 'Le poți alege din bară, lipi sau trage direct pe tablă. Lipită pe o ramură selectată, imaginea se leagă de ea.', 'I'],
      ] },
      { id: 'link', name: 'Săgeți și legături', items: [
        ['Leagă două elemente', 'Selectează unul și trage de un punct auriu până la celălalt. Dacă dai drumul pe un punct, săgeata rămâne acolo. Dacă dai drumul în interior, își alege singură latura.'],
        ['Mută capătul unei săgeți', 'Selectează săgeata și trage de capăt la alt element.'],
        ['Scrie pe săgeată', 'Selecteaz-o și apasă „Etichetă” în paletă, sau dă dublu clic pe ea.'],
        ['Legătura se păstrează', 'Când muți sau redimensionezi un element, săgețile lui vin după el.'],
      ] },
      { id: 'mind', name: 'Hartă mentală', items: [
        ['Ramură nouă', 'Cu o ramură selectată. În paletă este butonul „+ Ramură”.', 'Tab'], ['Ramură alături', 'Pe același nivel.', 'Enter'],
        ['Adaugă în timp ce scrii', 'Termină textul și pornește o ramură nouă.', M + 'Enter'],
        ['Mută o ramură', 'Trage-o peste alta și se prinde acolo, cu tot ce ține de ea.'],
        ['Mergi prin hartă', 'Săgețile trec de la o ramură la alta.', '← ↑ ↓ →'], ['Schimbă ordinea', 'Mută ramura mai sus sau mai jos.', '⇧ ↑ / ↓'], ['Selectează toată ramura', 'Cu tot ce ține de ea.', '⇧ B'],
        ['Automată sau liberă', 'În paletă, la „Aliniere”: „Automată” așază singură ramurile, „Liberă” le lasă unde le pui.'],
      ] },
      { id: 'bible', name: 'Text biblic și diagrame', items: [
        ['Pune un pasaj', 'Copiază textul, cu tot cu numerele versetelor, și lipește-l în fereastra „Text biblic”. Alege împărțirea pe versete, propoziții sau cuvinte.', 'B'],
        ['Mută un bloc spre dreapta', 'Arată ce depinde de rândul de deasupra. ⇧ Tab îl aduce înapoi.', 'Tab'],
        ['Împarte un bloc', 'În timp ce scrii, blocul se desparte la cursor.', M + 'Enter'],
        ['Desparte în cuvinte', 'Selectează blocul și apasă butonul din paletă. Fiecare cuvânt se mută apoi separat.'],
        ['Simboluri și linii', 'Alege un simbol, apoi apasă pe tablă sau trage cât să fie de lung.', 'G'],
        ['Aliniere', 'Cuvintele și liniile se aliniază singure când le muți. Ține apăsat Alt ca să le așezi liber.'],
        ['Rotește', 'Câte 15° spre stânga sau spre dreapta.', ', / .'], ['Tot versetul', 'Cu un cuvânt selectat, butonul din paletă le alege pe toate din verset.'],
      ] },
      { id: 'save', name: 'Salvare și table', items: [
        ['Unde sunt tablele mele', 'În acest browser, pe acest dispozitiv. Nu ajung pe GitHub și nu le vede nimeni. Lista lor este în „Tablele mele”: apasă pe siglă, în paletă.'],
        ['Salvează ca fișier', 'O copie de siguranță sau una de trimis. Pe iPad alegi „Salvează în Fișiere”, apoi folderul.', M + 'S'],
        ['Deschide un fișier', 'Din meniul ≡ al paletei, sau trage fișierul pe tablă.', M + 'O'],
        ['Mută tablele pe alt dispozitiv', '„Tablele mele”, apoi „Salvează toate tablele”. Trimite fișierul și deschide-l pe celălalt dispozitiv.'],
        ['Descarcă o imagine', 'Meniul ≡ al paletei are „Descarcă tabla (PNG)” și „Descarcă selecția (PNG)”.'],
        ['Fără internet', 'După prima deschidere, aplicația pornește și fără internet.'],
      ] },
      ...(live ? [{ id: 'live', name: 'Sesiune live', items: [
        ['Pornește o sesiune', 'Deschide tabla, apoi meniul ≡ al paletei și „Sesiune live”. Grupa scanează codul QR sau deschide linkul și își scrie prenumele. Nu cere cont.'],
        ['Conduc eu', 'Doar conducătorul modifică tabla, iar ceilalți îi urmăresc ecranul. Cine se uită în altă parte revine cu „Urmărește”.'],
        ['Lucru liber', 'Fiecare adaugă, modifică și șterge unde vrea. „Anulează” privește doar ce ai făcut tu.'],
        ['Scrieți în același text', 'În „Lucru liber”, ce scrie fiecare apare la ceilalți în timp ce scrie. Mai mulți pot completa deodată aceeași listă, iar rândurile tuturor rămân. Dacă doi schimbă în același timp același cuvânt, rămâne ultima variantă.'],
        ['Cine a scris', 'Butonul cu un om și trei rânduri, lângă harta tablei, arată pe margine prenumele celor care au scris fiecare rând. Apare după ce s-a scris ceva într-o sesiune live. Rândurile scrise în afara unei sesiuni nu au nume. Cardurile și formele poartă și prenumele celui care le-a pus.'],
        ['Sesiune fără nume', 'Când pornești sesiunea, debifează „Pe tablă se vede cine a scris”, de exemplu pentru cereri de rugăciune. Prenumele participanților se văd atunci doar în lista conducătorului.'],
        ['Blochează în timpul sesiunii', 'Ce blochează conducătorul nu poate fi schimbat, deblocat sau șters de ceilalți.'],
        ['Arată din nou codul QR', 'Conducătorul apasă pe numărul de participanți, în dreapta jos. Acolo sunt și numele, linkul și încheierea sesiunii.'],
        ['Copia tablei', 'Rămâne pe dispozitivul fiecăruia. La sfârșit o poți păstra sau șterge. Conducătorul poate porni și o sesiune din care nu rămân copii, dar capturile de ecran nu pot fi împiedicate.'],
        ['S-a pierdut legătura', 'Aplicația încearcă singură din nou. Conducătorul lucrează mai departe, iar schimbările lui ajung la toți când revine legătura. Participanții pot apăsa „Continuă singur”, dacă sesiunea păstrează copii.'],
        ['Cine vede tabla', 'Oricine are linkul, cât timp sesiunea este deschisă. Releul prin care trec mesajele nu le poate citi și nu le păstrează.'],
      ] }] : []),
      { id: 'phone', name: 'Pe telefon', items: [
        ['Uneltele', 'Sunt jos, pe un rând. Trage rândul spre stânga ca să le vezi pe toate.'],
        ['Mută tabla', 'Trage cu un deget. Cu două degete mărești sau micșorezi.'],
        ['Selectează și mută', 'Atinge un element ca să-l selectezi, apoi trage-l. Dacă nu este selectat, trasul mută tabla, nu elementul.'],
        ['Scrie', 'Atinge elementul de două ori, sau selectează-l și apasă „Scrie”. „Gata” închide tastatura.'],
        ['Acțiuni și stil', 'Când selectezi ceva, deasupra uneltelor apar stilul (paleta mică), ștergerea, dublarea, gruparea și celelalte.'],
        ['Hartă mentală', 'În timp ce scrii într-o ramură, „+ Ramură” și „+ Alături” adaugă altele.'],
        ['Meniul', 'Paleta din stânga sus: numele tablei, salvarea și tablele tale.'],
        ['Mai mult loc', 'Pentru texte biblice lungi și diagrame este mai comod pe tabletă sau pe laptop.'],
      ] },
      { id: 'fix', name: 'Când ceva nu merge', items: [
        ['Nu mai văd nimic pe tablă', 'Probabil ai ajuns departe de elemente. Apasă „Arată toată tabla”.', '⇧ 1'],
        ['Tabla mea nu apare pe alt dispozitiv', 'Fiecare browser își păstrează tablele lui. Mut-o ca fișier.'],
        ['Tablele au dispărut', 'Ștergerea datelor browserului le șterge și pe ele. Deschide ultimul fișier salvat, de aceea merită făcut din când în când.'],
        ['Paleta are un „!” roșu', 'Browserul nu a putut salva, poate pentru că este o fereastră privată. Salvează tabla ca fișier înainte să închizi.'],
        ['Un element nu se mișcă', 'Este blocat. Selectează-l și apasă pe lacătul din paletă.'],
        ['Degetul nu mai desenează', 'După ce ai folosit un stylus, degetul doar mută tabla, ca palma să nu lase urme. Reîncarcă pagina ca să desenezi iar cu degetul.'],
      ] },
    ];
  }
  // Case and Romanian marks do not matter when searching: „sageti” finds „săgeți”.
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function search(list, query) {
    const q = plain(query).split(/\s+/).filter(Boolean);
    if (!q.length) return [];
    return list.map(t => ({ ...t, items: t.items.filter(i => { const s = plain(`${t.name} ${i.join(' ')}`); return q.every(w => s.includes(w)); }) })).filter(t => t.items.length);
  }
  AC.help = { topics, search, TOOL_HELP };
})(globalThis.AC = globalThis.AC || {});
