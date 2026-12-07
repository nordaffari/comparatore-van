// Trova il camper: si parte da tutti i modelli e si restringe con i filtri
// (tipologia, lunghezza, letti, bagno, meccanica, dotazioni, prezzo). Ogni risultato porta al
// configuratore di nordaffari.com per il prezzo completo.
const $=id=>document.getElementById(id);
const eur=v=>'€ '+String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const metri=cm=>(cm/100).toFixed(2).replace('.',',')+' m';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Link al configuratore originale. Se il configuratore impara a leggere marca e
// modello dall'indirizzo, il cliente arriva direttamente sul modello.
const CONFIGURATORE='https://nordaffari.com/configuratore';
const linkConfiguratore=m=>CONFIGURATORE+'?'+new URLSearchParams({marca:m.marca_configuratore||m.marca,modello:m.nome}).toString();

// Tipologie in ordine di grandezza. lung = lunghezza del disegno, forma = sagoma.
const TIPI=[
  {id:'minivan',nome:'Minivan',lung:96,forma:'minivan'},
  {id:'van540',nome:'Van 5,40',lung:108,forma:'van'},
  {id:'van600',nome:'Van 6,00',lung:120,forma:'van'},
  {id:'van636',nome:'Van 6,36+',lung:132,forma:'van'},
  {id:'semi_stretto',nome:'Semintegrale slim',lung:136,forma:'semi'},
  {id:'semi_largo',nome:'Semintegrale largo',lung:142,forma:'semiL'},
  {id:'mansardato',nome:'Mansardato',lung:146,forma:'mansardato'},
  {id:'motorhome',nome:'Motorhome e integrali',lung:150,forma:'motorhome'},
];
const LETTI={
  trasversale:['Matrimoniale trasversale','in coda, di traverso'],
  longitudinali:['Letti longitudinali','due singoli, unibili'],
  francese:['Letto alla francese','matrimoniale d\'angolo'],
  isola:['Letto a isola','matrimoniale centrale o nautico'],
  basculante:['Letto basculante','scende dal soffitto, maxi salone'],
  castello_trasv:['Letti singoli a castello trasversali','di traverso in coda'],
  castello_fs:['Letti singoli a castello','tipo Challenger F&S'],
  castello_long:['Letti singoli a castello longitudinali','tipo Challenger C256'],
  castello_matr:['Letti matrimoniali a castello','tipo Dethleffs KS Active, Challenger V114 M'],
  dinette:['Dinette in coda','salotto trasformabile'],
  soffietto:['Letto nel tetto','minivan con tetto sollevabile'],
};
const BAGNI={
  senza:['Senza bagno','minivan'],
  classico:['Classico','tendina doccia e porta a battente'],
  impermeabile:['Classico impermeabile','senza tendina doccia'],
  vario:['Vario','parete girevole, doccia separabile'],
  centrale:['Centrale tipo "R"','porte girevoli e maxi doccia sul corridoio'],
  contrapposti:['Bagno e doccia contrapposti','tipo Challenger 337'],
  doccia_separata:['Con doccia separata','tipo Challenger C256'],
  coda:['Bagno in coda con doccia separata','tipo Challenger 250, X150'],
};
// dotazioni: caselle spente di partenza, se spuntate restano solo i modelli che le hanno
const EXTRA={
  tetto:['Con tetto sollevabile','di serie o a richiesta'],
  automatico:['Con cambio automatico','di serie o a richiesta'],
};
const MECCANICA={
  Stellantis:['Stellantis','Fiat, Citroën, Peugeot'],
  Ford:['Ford','Transit, Tourneo'],
  Mercedes:['Mercedes','Sprinter, Vito'],
  VW:['Volkswagen','Crafter'],
  Renault:['Renault','Trafic, Master'],
};
const NOME_TIPO=Object.fromEntries(TIPI.map(t=>[t.id,t.nome]));

// Sagoma laterale in SVG. y=78 e' il suolo; il camper va da x=0 a x=L.
function sagoma(t){
  const L=t.lung, f=t.forma;
  let corpo, extra='';
  if(f==='minivan'||f==='van'){
    const tetto=f==='minivan'?36:22;
    corpo=`M${L} 70 L${L} ${tetto+4} Q${L} ${tetto} ${L-4} ${tetto} L34 ${tetto} Q28 ${tetto} 24 ${tetto+6} L12 44 L3 50 Q0 52 0 56 L0 70 Z`;
    extra+=`<path class="vetro" d="M27 ${tetto+8} L18 44 L34 44 L34 ${tetto+8} Z"/>`;
    extra+=`<rect class="vetro" x="${L*.45}" y="${tetto+8}" width="${L*.22}" height="${f==='minivan'?10:12}" rx="2"/>`;
    if(f==='minivan') extra+=`<path class="tetto" d="M40 ${tetto} L46 ${tetto-12} L${L-14} ${tetto-8} L${L-8} ${tetto}"/>`;
  }else if(f==='semi'||f==='semiL'){
    const tetto=f==='semiL'?12:16;
    corpo=`M${L} 70 L${L} ${tetto+4} Q${L} ${tetto} ${L-4} ${tetto} L52 ${tetto} Q30 ${tetto} 22 34 L12 44 L3 50 Q0 52 0 56 L0 70 Z`;
    extra+=`<path class="vetro" d="M22 37 L16 45 L32 45 L32 37 Z"/>`;
    extra+=`<rect class="vetro" x="${L*.5}" y="${tetto+12}" width="${L*.2}" height="12" rx="2"/>`;
    if(f==='semiL') extra+=`<path class="tetto" d="M${L*.3} 74 L${L*.3} 66 M${L*.86} 74 L${L*.86} 66"/>`;
  }else if(f==='mansardato'){
    corpo=`M${L} 70 L${L} 16 Q${L} 12 ${L-4} 12 L6 12 Q0 12 0 18 L0 30 Q0 34 6 34 L22 34 L12 44 L3 50 Q0 52 0 56 L0 70 Z`;
    extra+=`<path class="vetro" d="M24 36 L17 44 L33 44 L33 36 Z"/>`;
    extra+=`<rect class="vetro" x="6" y="18" width="18" height="8" rx="2"/>`;
    extra+=`<rect class="vetro" x="${L*.52}" y="26" width="${L*.2}" height="12" rx="2"/>`;
  }else{
    corpo=`M${L} 70 L${L} 16 Q${L} 12 ${L-4} 12 L14 12 Q6 12 4 22 L0 52 Q0 54 0 58 L0 70 Z`;
    extra+=`<path class="vetro" d="M12 16 L5 44 L22 44 L22 16 Z"/>`;
    extra+=`<rect class="vetro" x="${L*.5}" y="26" width="${L*.2}" height="12" rx="2"/>`;
  }
  const r1=18, r2=L-(f==='motorhome'||f==='mansardato'||f.startsWith('semi')?30:24);
  return `<svg viewBox="-4 0 ${L+8} 86" aria-hidden="true">
    <path class="carro" d="${corpo}"/>${extra}
    <path class="riga" d="M2 60 L${L-2} 60"/>
    <circle class="ruota" cx="${r1}" cy="74" r="9"/><circle class="ruota" cx="${r2}" cy="74" r="9"/>
  </svg>`;
}

// Slider a due maniglie fatto con due input range sovrapposti.
function doppioRange(el,min,max,step,label,onInput){
  el.innerHTML=`<div class="binario"></div><div class="pieno"></div>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${min}" aria-label="${label} minimo">
    <input type="range" min="${min}" max="${max}" step="${step}" value="${max}" aria-label="${label} massimo">`;
  const [a,b]=el.querySelectorAll('input'), pieno=el.querySelector('.pieno');
  const api={
    get:()=>[+a.value,+b.value],
    set(lo,hi){a.value=Math.max(min,Math.min(lo,max));b.value=Math.min(max,Math.max(hi,min));disegna()},
  };
  function disegna(){
    const lo=+a.value, hi=+b.value, span=max-min||1;
    pieno.style.left=((lo-min)/span*100)+'%';
    pieno.style.width=((hi-lo)/span*100)+'%';
    // la maniglia sinistra sta sopra quando le due sono a fine corsa a destra
    a.style.zIndex=lo>=max-step?3:1;
  }
  a.addEventListener('input',()=>{if(+a.value>+b.value)a.value=b.value;disegna();onInput()});
  b.addEventListener('input',()=>{if(+b.value<+a.value)b.value=a.value;disegna();onInput()});
  disegna();
  return api;
}

let MOD=[], S, R={};

function filtra(salta){
  const [t0,t1]=R.tipo.get(), [l0,l1]=R.len.get(), [p0,p1]=R.prezzo.get();
  return MOD.filter(m=>{
    const ti=TIPI.findIndex(t=>t.id===m.tipo);
    if(salta!=='tipo'&&(ti<t0||ti>t1))return false;
    if(salta!=='len'&&(m.lunghezza_cm<l0||m.lunghezza_cm>l1))return false;
    if(salta!=='prezzo'&&(m.prezzo<p0||m.prezzo>p1))return false;
    if(salta!=='letti'&&!S.letti.has(m.letti))return false;
    if(salta!=='mecc'&&!S.mecc.has(m.meccanica))return false;
    if(salta!=='bagno'&&!S.bagno.has(m.bagno))return false;
    for(const k of S.extra)if(salta!==k&&!m[k])return false;
    return true;
  });
}

// Tipologia e lunghezza si tengono per mano: chi si muove trascina l'altro.
// Scelte le tipologie, la lunghezza si stringe a quella dei loro modelli;
// scelta la lunghezza, le maniglie della tipologia vanno sulla prima e
// sull'ultima tipologia che ha modelli in quell'intervallo, ma senza uscire
// dalla scelta fatta a mano (S.sceltaTipo): riallargando la lunghezza le
// tipologie tolte dalla lunghezza tornano.
function segueLunghezza(){
  const [t0,t1]=S.sceltaTipo=R.tipo.get();
  const cm=MOD.filter(m=>{const i=TIPI.findIndex(t=>t.id===m.tipo);return i>=t0&&i<=t1}).map(m=>m.lunghezza_cm);
  if(t0===0&&t1===TIPI.length-1)R.len.set(...S.dLen);
  else if(cm.length)R.len.set(Math.min(...cm),Math.max(...cm));
}
function segueTipo(){
  const [l0,l1]=R.len.get();
  const idx=MOD.filter(m=>m.lunghezza_cm>=l0&&m.lunghezza_cm<=l1).map(m=>TIPI.findIndex(t=>t.id===m.tipo));
  if(!idx.length)return;
  const [t0,t1]=S.sceltaTipo, dentro=idx.filter(i=>i>=t0&&i<=t1), usa=dentro.length?dentro:idx;
  R.tipo.set(Math.min(...usa),Math.max(...usa));
}

function caselle(el,diz,campo,set,accese=true){
  const presenti=Object.keys(diz).filter(k=>campo?MOD.some(m=>m[campo]===k):MOD.some(m=>m[k]));
  el.innerHTML=presenti.map(k=>`<label data-k="${k}"><input type="checkbox" value="${k}"${accese?' checked':''}><span>${esc(diz[k][0])}<small>${esc(diz[k][1])}</small></span><em></em></label>`).join('');
  el.addEventListener('change',e=>{
    const v=e.target.value;
    e.target.checked?set.add(v):set.delete(v);
    aggiorna();
  });
  return presenti;
}

function aggiorna(){
  const ris=filtra();
  // tipologie: fuori intervallo spariscono, quelle senza modelli con gli altri filtri si spengono
  const [t0,t1]=R.tipo.get();
  const perTipo=filtra('tipo');
  document.querySelectorAll('.tipo').forEach((el,i)=>{
    const n=perTipo.filter(m=>m.tipo===TIPI[i].id).length;
    el.classList.toggle('via',i<t0||i>t1);
    el.classList.toggle('vuoto',n===0);
    el.querySelector('span').textContent=MOD.some(m=>m.tipo===TIPI[i].id)?n:'in arrivo';
  });
  $('v-tipo').textContent=t0===t1?TIPI[t0].nome:`${TIPI[t0].nome} → ${TIPI[t1].nome}`;
  const [l0,l1]=R.len.get(); $('v-len').textContent=`${metri(l0)} – ${metri(l1)}`;
  const [p0,p1]=R.prezzo.get(); $('v-prezzo').textContent=`${eur(p0)} – ${eur(p1)}`;
  // conteggi accanto a ogni casella, con tutti gli altri filtri applicati
  for(const [id,campo,chiave] of [['f-letti','letti','letti'],['f-bagno','bagno','bagno'],['f-mecc','meccanica','mecc']]){
    const base=filtra(chiave);
    $(id).querySelectorAll('label').forEach(l=>{
      const n=base.filter(m=>m[campo]===l.dataset.k).length;
      l.querySelector('em').textContent=n;
      l.classList.toggle('zero',n===0);
    });
  }
  $('f-extra').querySelectorAll('label').forEach(l=>{
    const k=l.dataset.k, n=filtra(k).filter(m=>m[k]).length;
    l.querySelector('em').textContent=n;
    l.classList.toggle('zero',n===0);
  });
  $('v-letti').textContent=`${S.letti.size} di ${S.tuttiLetti.length}`;
  $('v-mecc').textContent=`${S.mecc.size} di ${S.tutteMecc.length}`;
  $('v-bagno').textContent=`${S.bagno.size} di ${S.tuttiBagni.length}`;
  $('v-extra').textContent=S.extra.size?[...S.extra].map(k=>EXTRA[k][0].replace('Con ','')).join(', '):'nessuna richiesta';
  // risultati
  $('n-res').textContent=ris.length;
  const ord=$('o-sort').value;
  ris.sort(ord==='marca'?(a,b)=>a.marca.localeCompare(b.marca)||a.prezzo-b.prezzo
    :ord==='lunghezza'?(a,b)=>a.lunghezza_cm-b.lunghezza_cm||a.prezzo-b.prezzo
    :(a,b)=>a.prezzo-b.prezzo);
  $('lista').innerHTML=ris.length?ris.map(m=>`<article class="mod">
      <h3>${esc(m.marca)} ${esc(m.nome.startsWith(m.marca+' ')?m.nome.slice(m.marca.length+1):m.nome)}${m.serie?`<small>${esc(m.serie)}</small>`:''}</h3>
      <div class="prezzo"><small>da</small><b>${eur(m.prezzo)}</b></div>
      <div class="meta"><span class="pill">${esc(NOME_TIPO[m.tipo])}</span><span class="pill muted">${metri(m.lunghezza_cm)}</span><span class="pill muted">${esc((LETTI[m.letti]||[m.letti])[0])}</span>${m.bagno&&BAGNI[m.bagno]?`<span class="pill muted">${m.bagno==='senza'?'Senza bagno':'Bagno '+esc(BAGNI[m.bagno][0].toLowerCase())}</span>`:''}${m.tetto?'<span class="pill muted">Tetto sollevabile</span>':''}<span class="pill muted">${esc(m.telaio)}</span></div>
      <a class="vai" href="${esc(linkConfiguratore(m))}" target="_blank" rel="noopener">Configura e calcola il prezzo →</a>
    </article>`).join('')
    :'<p class="empty">Nessun camper con questi filtri. Allarga un intervallo o spunta qualche casella in più.</p>';
  salva();
}

// lo stato dei filtri resta nell'indirizzo, cosi' si puo' condividere
function salva(){
  const p=new URLSearchParams();
  const d=(k,[a,b],[mi,ma])=>{if(a!==mi||b!==ma)p.set(k,a+'-'+b)};
  d('tipo',R.tipo.get(),[0,TIPI.length-1]); d('len',R.len.get(),S.dLen); d('prezzo',R.prezzo.get(),S.dPrezzo);
  if(S.letti.size<S.tuttiLetti.length)p.set('letti',[...S.letti].join(','));
  if(S.mecc.size<S.tutteMecc.length)p.set('mecc',[...S.mecc].join(','));
  if(S.bagno.size<S.tuttiBagni.length)p.set('bagno',[...S.bagno].join(','));
  if(S.extra.size)p.set('con',[...S.extra].join(','));
  if($('o-sort').value!=='prezzo')p.set('ord',$('o-sort').value);
  try{history.replaceState(null,'',p.toString()?'#'+p.toString():location.pathname+location.search)}catch(e){}
}
function carica(){
  const p=new URLSearchParams(location.hash.slice(1));
  const r=(k,api)=>{const v=(p.get(k)||'').split('-').map(Number);if(v.length===2&&v.every(Number.isFinite))api.set(v[0],v[1])};
  r('tipo',R.tipo); r('len',R.len); r('prezzo',R.prezzo);
  S.sceltaTipo=R.tipo.get();
  for(const [k,set,id] of [['letti',S.letti,'f-letti'],['bagno',S.bagno,'f-bagno'],['mecc',S.mecc,'f-mecc'],['con',S.extra,'f-extra']]){
    if(!p.has(k))continue;
    const v=new Set(p.get(k).split(','));
    set.clear();
    $(id).querySelectorAll('input').forEach(i=>{i.checked=v.has(i.value);if(i.checked)set.add(i.value)});
  }
  if(p.get('ord'))$('o-sort').value=p.get('ord');
}

fetch('data/trova.json').then(r=>r.json()).then(dati=>{
  MOD=dati;
  $('tipi').innerHTML=TIPI.map(t=>`<div class="tipo">${sagoma(t)}<b>${esc(t.nome)}</b><span></span></div>`).join('');
  const lens=MOD.map(m=>m.lunghezza_cm), prezzi=MOD.map(m=>m.prezzo);
  const dLen=[Math.floor(Math.min(...lens)/10)*10,Math.ceil(Math.max(...lens)/10)*10];
  const dPrezzo=[Math.floor(Math.min(...prezzi)/1000)*1000,Math.ceil(Math.max(...prezzi)/1000)*1000];
  S={letti:new Set(),mecc:new Set(),bagno:new Set(),extra:new Set(),dLen,dPrezzo};
  R.tipo=doppioRange($('r-tipo'),0,TIPI.length-1,1,'Tipologia',()=>{segueLunghezza();aggiorna()});
  R.len=doppioRange($('r-len'),dLen[0],dLen[1],1,'Lunghezza',()=>{segueTipo();aggiorna()});
  R.prezzo=doppioRange($('r-prezzo'),dPrezzo[0],dPrezzo[1],500,'Prezzo',aggiorna);
  $('s-len').innerHTML=`<span>${metri(dLen[0])}</span><span>${metri(dLen[1])}</span>`;
  $('s-prezzo').innerHTML=`<span>${eur(dPrezzo[0])}</span><span>${eur(dPrezzo[1])}</span>`;
  S.tuttiLetti=caselle($('f-letti'),LETTI,'letti',S.letti);
  S.tutteMecc=caselle($('f-mecc'),MECCANICA,'meccanica',S.mecc);
  S.tuttiBagni=caselle($('f-bagno'),BAGNI,'bagno',S.bagno);
  caselle($('f-extra'),EXTRA,null,S.extra,false);
  S.tuttiLetti.forEach(k=>S.letti.add(k)); S.tutteMecc.forEach(k=>S.mecc.add(k)); S.tuttiBagni.forEach(k=>S.bagno.add(k));
  carica();
  $('o-sort').addEventListener('change',aggiorna);
  $('reset').addEventListener('click',()=>{
    R.tipo.set(0,TIPI.length-1); R.len.set(...dLen); R.prezzo.set(...dPrezzo); S.sceltaTipo=R.tipo.get();
    for(const [set,all,id] of [[S.letti,S.tuttiLetti,'f-letti'],[S.bagno,S.tuttiBagni,'f-bagno'],[S.mecc,S.tutteMecc,'f-mecc']]){
      all.forEach(k=>set.add(k)); $(id).querySelectorAll('input').forEach(i=>i.checked=true);
    }
    S.extra.clear(); $('f-extra').querySelectorAll('input').forEach(i=>i.checked=false);
    aggiorna();
  });
  aggiorna();
}).catch(e=>{$('lista').innerHTML='<p class="empty">Dati non disponibili.</p>';console.error(e)});
