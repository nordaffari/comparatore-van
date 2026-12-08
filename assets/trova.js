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
  tetto:['Con tetto sollevabile','di serie, o a richiesta col costo sommato al prezzo'],
  automatico:['Con cambio automatico','di serie, o a richiesta col costo sommato al prezzo'],
  quattro:['Con trazione 4x4','di serie, o a richiesta col costo sommato al prezzo'],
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
function doppioRange(el,min,max,step,label,onInput,singolo){
  el.innerHTML=`<div class="binario"></div><div class="pieno"></div>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${min}" aria-label="${label} minimo">
    <input type="range" min="${min}" max="${max}" step="${step}" value="${max}" aria-label="${label} massimo">`;
  const [a,b]=el.querySelectorAll('input'), pieno=el.querySelector('.pieno');
  // singolo: una sola maniglia ("almeno N"), il massimo resta a fine corsa
  if(singolo){b.style.display='none';b.tabIndex=-1;a.setAttribute('aria-label',label+': almeno')}
  const api={
    get:()=>[+a.value,+b.value],
    set(lo,hi){if(lo>hi)[lo,hi]=[hi,lo];a.value=Math.max(min,Math.min(lo,max));b.value=singolo?max:Math.min(max,Math.max(hi,min));disegna()},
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
  // Trascinamento gestito qui: si muove la maniglia piu' vicina al dito; se le due
  // sono sovrapposte decide la direzione del primo movimento, cosi' si separano sempre.
  const valoreA=x=>{const r=el.getBoundingClientRect();const v=min+Math.max(0,Math.min(1,(x-r.left)/(r.width||1)))*(max-min);return Math.round((v-min)/step)*step+min};
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();
    const v0=valoreA(e.clientX), lo=+a.value, hi=+b.value;
    let quale=singolo?a:lo===hi?null:(Math.abs(v0-lo)<=Math.abs(v0-hi)?a:b);
    if(!singolo&&lo===hi&&v0!==lo)quale=v0<lo?a:b;
    const muovi=x=>{
      const v=valoreA(x);
      if(!quale){if(v===+a.value)return;quale=v<+a.value?a:b}
      quale.value=quale===a?Math.min(v,+b.value):Math.max(v,+a.value);
      quale.focus({preventScroll:true});
      disegna();onInput();
    };
    muovi(e.clientX);
    el.setPointerCapture(e.pointerId);
    const mv=ev=>muovi(ev.clientX);
    const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up)};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  });
  disegna();
  return api;
}

let MOD=[], S, R={};
// letti sempre pronti possibili: quelli di serie, piu' 2 per tetto e/o basculante a richiesta se le caselle li contano
const prontiPoss=(m,c=S.conta)=>{const b=m.pronti,t=c.has('tetto')&&m.tetto_opz,k=c.has('bascul')&&m.bascul_opz;
  return [b,...(t||k?[b+2]:[]),...(t&&k?[b+4]:[])]};
const prontiDi=(m,c)=>Math.max(...prontiPoss(m,c));
// prezzo con le dotazioni scelte in "Dotazioni": cambio automatico e tetto a richiesta si sommano
const extraDi=(m,tutti)=>{const q=(tutti||S.extra.has('quattro'))&&m.quattro&&m.prezzo_quattro;return [
  // su Panama il 4x4 a richiesta comprende gia' il cambio automatico: non si somma due volte
  ...(q?[[m.quattro_con_auto?'4x4 con cambio automatico':'trazione 4x4',m.prezzo_quattro]]:[]),
  ...((tutti||S.extra.has('automatico'))&&m.prezzo_auto&&!(q&&m.quattro_con_auto)?[['cambio automatico',m.prezzo_auto]]:[]),
  ...((tutti||S.extra.has('tetto'))&&m.tetto_opz&&m.prezzo_tetto?[[m.tetto_aftermarket?'tetto aftermarket':'tetto',m.prezzo_tetto]]:[])]};
const prezzoDi=(m,tutti)=>m.prezzo+extraDi(m,tutti).reduce((t,[,v])=>t+v,0);
const ha=(m,k)=>k==='tetto'?!!m.tetto&&(!m.tetto_opz||S.conta.has('tetto')):!!m[k];

// Slider numerici: chiave, campo (o funzione), passo, arrotondamento dei limiti, formato
const metriCm=cm=>(cm/100).toFixed(2).replace('.',',')+' m';
const RANGES=[
  {k:'len',nome:'Lunghezza',v:m=>m.lunghezza_cm,step:1,arr:10,fmt:metriCm},
  {k:'larg',nome:'Larghezza',v:m=>m.larghezza_cm,step:1,arr:1,fmt:metriCm},
  {k:'alt',nome:'Altezza',v:m=>m.altezza_cm,step:1,arr:1,fmt:metriCm},
  {k:'viaggio',nome:'Posti viaggio',v:m=>m.viaggio,step:1,arr:1,fmt:n=>n+(n===1?' posto':' posti')},
  // di partenza contano anche tetto sollevabile e basculante a richiesta (posti letto massimi);
  // togliendo le due caselle quei modelli perdono 2 letti pronti ciascuna
  {k:'pronti',nome:'Letti sempre pronti',v:m=>prontiDi(m),ok:(m,a,b)=>prontiPoss(m).some(x=>x>=a&&x<=b),singolo:true,step:1,arr:1,fmt:n=>n+(n===1?' letto':' letti')},
  {k:'prezzo',nome:'Prezzo',v:m=>prezzoDi(m),step:500,arr:1000,fmt:v=>eur(v)},
];

function filtra(salta){
  const lim=RANGES.map(r=>[r,R[r.k].get()]);
  return MOD.filter(m=>{
    for(const [r,[a,b]] of lim)if(salta!==r.k&&!(r.ok?r.ok(m,a,b):(x=>x>=a&&x<=b)(r.v(m))))return false
    // senza la spunta del tetto escono tutti i modelli con tetto sollevabile, di serie o a richiesta
    if(!S.conta.has('tetto')&&m.tetto)return false;
    if(salta!=='letti'&&!S.letti.has(m.letti))return false;
    if(salta!=='mecc'&&!S.mecc.has(m.meccanica))return false;
    if(salta!=='bagno'&&!S.bagno.has(m.bagno))return false;
    for(const k of S.extra)if(salta!==k&&!ha(m,k))return false;
    return true;
  });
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
  // tipologie: compaiono e spariscono secondo i modelli rimasti con i filtri
  let visibili=0;
  document.querySelectorAll('.tipo').forEach((el,i)=>{
    const n=ris.filter(m=>m.tipo===TIPI[i].id).length;
    el.classList.toggle('via',n===0);
    el.querySelector('span').textContent=n;
    if(n)visibili++;
  });
  $('v-tipo').textContent=`${ris.length} camper`;
  for(const r of RANGES){
    const [a,b]=R[r.k].get();
    $('v-'+r.k).textContent=r.singolo?(a>S.dom[r.k][0]?'almeno '+r.fmt(a):'qualsiasi'):a===b?r.fmt(a):`${r.fmt(a)} – ${r.fmt(b)}`;
  }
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
    // quanti restano (o resterebbero) con la casella spuntata: conta anche il costo sommato al prezzo
    const k=l.dataset.k, c=S.extra.has(k); S.extra.add(k);
    const n=filtra().length; if(!c)S.extra.delete(k);
    l.querySelector('em').textContent=n;
    l.classList.toggle('zero',n===0);
  });
  // caselle tetto/basculante: quanti modelli entrano (se spuntata) o escono (se tolta) con gli altri filtri attuali
  const ids=new Set(ris);
  $('f-conta').querySelectorAll('label').forEach(l=>{
    const v=l.querySelector('input').value, prima=S.conta;
    S.conta=new Set(prima); prima.has(v)?S.conta.delete(v):S.conta.add(v);
    const altro=filtra(); S.conta=prima;
    const n=prima.has(v)?ris.filter(m=>!altro.includes(m)).length:altro.filter(m=>!ids.has(m)).length;
    l.querySelector('em').textContent=prima.has(v)?n:(n?'+'+n:'0');
    l.classList.toggle('zero',n===0);
  });
  $('v-letti').textContent=`${S.letti.size} di ${S.tuttiLetti.length}`;
  $('v-mecc').textContent=`${S.mecc.size} di ${S.tutteMecc.length}`;
  $('v-bagno').textContent=`${S.bagno.size} di ${S.tuttiBagni.length}`;
  $('v-extra').textContent=S.extra.size?[...S.extra].map(k=>({tetto:'tetto',automatico:'automatico',quattro:'4x4'}[k])).join(', '):'nessuna richiesta';
  // risultati
  $('n-res').textContent=ris.length;
  const ord=$('o-sort').value;
  ris.sort(ord==='marca'?(a,b)=>a.marca.localeCompare(b.marca)||prezzoDi(a)-prezzoDi(b)
    :ord==='lunghezza'?(a,b)=>a.lunghezza_cm-b.lunghezza_cm||prezzoDi(a)-prezzoDi(b)
    :(a,b)=>prezzoDi(a)-prezzoDi(b));
  $('lista').innerHTML=ris.length?ris.map(m=>`<article class="mod">
      <h3>${esc(m.marca)} ${esc(m.nome.startsWith(m.marca+' ')?m.nome.slice(m.marca.length+1):m.nome)}${m.serie?`<small>${esc(m.serie)}</small>`:''}</h3>
      <div class="prezzo"><small>da</small><b>${eur(prezzoDi(m))}</b>${extraDi(m).length?`<small class="incl">incl. ${extraDi(m).map(([n,v])=>`${n} ${eur(v)}`).join(' + ')}</small>`:''}</div>
      <div class="meta"><span class="pill">${esc(NOME_TIPO[m.tipo])}</span><span class="pill muted">${metri(m.lunghezza_cm)} × ${metri(m.larghezza_cm)} × h ${metri(m.altezza_cm)}</span><span class="pill muted">${m.viaggio} posti viaggio</span><span class="pill muted">${m.pronti} letti pronti${m.trasf?` + ${m.trasf} da trasformare`:''}${prontiDi(m)>m.pronti?` (${prontiDi(m)} pronti con ${[S.conta.has('tetto')&&m.tetto_opz?(m.tetto_aftermarket?'tetto aftermarket':'tetto'):'',S.conta.has('bascul')&&m.bascul_opz?'basculante':''].filter(Boolean).join(' e ')} a richiesta)`:''}</span><span class="pill muted">${esc((LETTI[m.letti]||[m.letti])[0])}</span>${m.bagno&&BAGNI[m.bagno]?`<span class="pill muted">${m.bagno==='senza'?'Senza bagno':'Bagno '+esc(BAGNI[m.bagno][0].toLowerCase())}</span>`:''}${m.tetto?`<span class="pill muted">Tetto sollevabile${m.tetto_aftermarket?` Sky Up aftermarket (${eur(m.tetto_aftermarket)}, montato dopo la consegna)`:m.tetto_opz?' a richiesta':''}</span>`:''}${m.quattro?`<span class="pill muted">4x4${m.prezzo_quattro?' a richiesta':''}</span>`:''}<span class="pill muted">${esc(m.telaio)}</span></div>
      <a class="vai" href="${esc(linkConfiguratore(m))}" target="_blank" rel="noopener">Configura e calcola il prezzo →</a>
    </article>`).join('')
    :'<p class="empty">Nessun camper con questi filtri. Allarga un intervallo o spunta qualche casella in più.</p>';
  salva();
}

// lo stato dei filtri resta nell'indirizzo, cosi' si puo' condividere
function salva(){
  const p=new URLSearchParams();
  const d=(k,[a,b],[mi,ma])=>{if(a!==mi||b!==ma)p.set(k,a+'-'+b)};
  for(const r of RANGES)d(r.k,R[r.k].get(),S.dom[r.k]);
  if(S.letti.size<S.tuttiLetti.length)p.set('letti',[...S.letti].join(','));
  if(S.mecc.size<S.tutteMecc.length)p.set('mecc',[...S.mecc].join(','));
  if(S.bagno.size<S.tuttiBagni.length)p.set('bagno',[...S.bagno].join(','));
  if(S.extra.size)p.set('con',[...S.extra].join(','));
  if(S.conta.size<2)p.set('conta',[...S.conta].join(',')||'nessuno');
  if($('o-sort').value!=='prezzo')p.set('ord',$('o-sort').value);
  try{history.replaceState(null,'',p.toString()?'#'+p.toString():location.pathname+location.search)}catch(e){}
}
function carica(){
  const p=new URLSearchParams(location.hash.slice(1));
  const r=(k,api)=>{const v=(p.get(k)||'').split('-').map(Number);if(v.length===2&&v.every(Number.isFinite))api.set(v[0],v[1])};
  for(const x of RANGES)r(x.k,R[x.k]);
  for(const [k,set,id] of [['letti',S.letti,'f-letti'],['bagno',S.bagno,'f-bagno'],['mecc',S.mecc,'f-mecc'],['con',S.extra,'f-extra'],['conta',S.conta,'f-conta']]){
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
  S={letti:new Set(),mecc:new Set(),bagno:new Set(),extra:new Set(),conta:new Set(['tetto','bascul']),dom:{}};
  $('f-conta').addEventListener('change',e=>{e.target.checked?S.conta.add(e.target.value):S.conta.delete(e.target.value);aggiorna()});
  for(const r of RANGES){
    // per i letti pronti il massimo tiene conto del tetto sollevabile a richiesta
    const val=r.k==='pronti'?MOD.flatMap(m=>prontiPoss(m,new Set(['tetto','bascul']))):r.k==='prezzo'?MOD.flatMap(m=>[m.prezzo,prezzoDi(m,true)]):MOD.map(r.v);
    const d=S.dom[r.k]=[Math.floor(Math.min(...val)/r.arr)*r.arr,Math.ceil(Math.max(...val)/r.arr)*r.arr];
    R[r.k]=doppioRange($('r-'+r.k),d[0],d[1],r.step,r.nome,aggiorna,r.singolo);
    $('s-'+r.k).innerHTML=`<span>${r.fmt(d[0])}</span><span>${r.fmt(d[1])}</span>`;
  }
  S.tuttiLetti=caselle($('f-letti'),LETTI,'letti',S.letti);
  S.tutteMecc=caselle($('f-mecc'),MECCANICA,'meccanica',S.mecc);
  S.tuttiBagni=caselle($('f-bagno'),BAGNI,'bagno',S.bagno);
  caselle($('f-extra'),EXTRA,null,S.extra,false);
  S.tuttiLetti.forEach(k=>S.letti.add(k)); S.tutteMecc.forEach(k=>S.mecc.add(k)); S.tuttiBagni.forEach(k=>S.bagno.add(k));
  carica();
  $('o-sort').addEventListener('change',aggiorna);
  const azzera=()=>{
    for(const r of RANGES)R[r.k].set(...S.dom[r.k]);
    for(const [set,all,id] of [[S.letti,S.tuttiLetti,'f-letti'],[S.bagno,S.tuttiBagni,'f-bagno'],[S.mecc,S.tutteMecc,'f-mecc']]){
      all.forEach(k=>set.add(k)); $(id).querySelectorAll('input').forEach(i=>i.checked=true);
    }
    S.extra.clear(); $('f-extra').querySelectorAll('input').forEach(i=>i.checked=false);
    S.conta=new Set(['tetto','bascul']); $('f-conta').querySelectorAll('input').forEach(i=>i.checked=true);
    aggiorna();
  };
  $('reset').addEventListener('click',azzera);
  $('azzera').addEventListener('click',azzera);
  aggiorna();
}).catch(e=>{$('lista').innerHTML='<p class="empty">Dati non disponibili.</p>';console.error(e)});
