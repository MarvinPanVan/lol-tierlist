{
let DATA=TL.DATA;const CUR=DATA;
const ROOT=TL.ROOT,PAGE=TL.PAGE,INIT_ROLE=TL.ROLE,INIT_CHAMP=TL.CHAMP||'';
const SITE=new URL(ROOT||'./',location.href).href,IMGBASE=SITE+'img/champ/';
const RICON={top:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h11l-3.5 3.5H6.5v4L3 14z" fill="currentColor"/><path d="M7.5 17h9.5V7.5" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".45"/></svg>',
jungle:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 2.5c2.6 3.2 3.4 7.6 2.4 13.5M10.2 2.5c1.6 3 2 7 1.2 11.5M14.2 3c1 2.4 1.3 5.4.6 8.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
mid:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M3 9.5V3h6.5M17 10.5V17h-6.5" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".45"/></svg>',
adc:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 17H6l3.5-3.5h4v-4L17 6z" fill="currentColor"/><path d="M12.5 3H3v9.5" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".45"/></svg>',
support:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2 16.5 5v4.6c0 4-2.7 6.9-6.5 8.2-3.8-1.3-6.5-4.2-6.5-8.2V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 6.2v7.6M6.4 9.6h7.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'};
const ROLES=[['top','Top'],['jungle','Jungle'],['mid','Mid'],['adc','ADC'],['support','Support']];
const TIERS=[['Z','Outlier'],['S',''],['A',''],['B',''],['C',''],['D','']];
let RX=false;   // the off-role row (R) shows its strongest four until opened
const RKS=[['e','Emerald+'],['d','Diamond+'],['m','Master+']],RGS=[['all','All'],['euw','EUW'],['kr','KR'],['na','NA']];
const RN=Object.fromEntries(RKS),GN={all:'All regions',euw:'EUW',kr:'KR',na:'NA'};
const META=CUR._meta;let ARCH=null;const PP=()=>(ARCH&&ARCH.prev_patch)||META.prev_patch;const NX=()=>(ARCH?ARCH.next:META.next)||{patch:'',date:'',roles:{}};
// the next patch can already be live while the list still shows the last one (26.24 on 12 Dec 2026: OP.GG had no numbers): then nothing says "coming"
const NXLIVE=()=>!ARCH&&(META.nlive||[]).includes(NX().patch);   // the patch an archived list compares with
// header links and 'Who beats X?' switch the list in place; only scroll when the list is not on screen at all (Marvin, 20 Nov 2026: the jump looked goofy)
const toBoard=()=>{const r=$('board-sec').getBoundingClientRect();if(r.top>innerHeight-60||r.bottom<60)$('board-sec').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
const DOC=PAGE==="method"||PAGE==="patch";
// pages carry one role; the rest of the patch loads on demand (and quietly after the first render)
let FULLP=null;
function ensureFull(){if(!CUR._meta.part)return Promise.resolve();return FULLP||(FULLP=fetch(SITE+'data/'+META.patch+'.json').then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>{for(const [r] of ROLES)if(!CUR[r])CUR[r]=j[r];CUR._meta.part=false;}).catch(()=>{FULLP=null;}));}
const NEXT=META.next.roles;
const GRADE=META.grade;
const SITES=[
["OP.GG","https://op.gg/lol/champions","Korea","Global, EUW, KR and NA at Emerald+, Diamond+ and Master+, plus last patch","Clean numbers and sample totals, the base of every list"],
["U.GG","https://u.gg/lol/tier-list","NA","Diamond+ and Master+, all roles","Matches OP.GG; letters follow win rate"],
["Blitz","https://blitz.gg/lol/tierlist","NA","Diamond+, all roles","Matches OP.GG; letters follow win rate"],
["dpm.lol","https://dpm.lol/tierlist","EU","Diamond+, all roles","Numbers match; letters lean on popularity"],
["League of Graphs","https://www.leagueofgraphs.com/champions/tier-list/diamond","EU (France)","Diamond+, all roles","Numbers drift; odd letters; half weight"],
["METAsrc","https://www.metasrc.com/lol/tier-list","Global","Diamond+, all roles, until 26.23","Letters followed pick rate (0.94), not wins (−0.18); dropped"],
["Mobalytics","https://mobalytics.gg/lol/tier-list/high-elo","NA/EU","Expert high-elo list; stats only for all ranks","Expert list follows popularity"],
["lol.ps","https://lol.ps/statistics","Korea","KR Emerald+ top lane","Matched OP.GG KR within 0.13 points"],
["Lolalytics","https://lolalytics.com/lol/tierlist/","NA/EU","Top 20 per role, Emerald+","About 1.6 points high; tiers reward popularity"],
["Deeplol","https://www.deeplol.gg/","Korea","KR Emerald+ top lane","Matched OP.GG KR; not added"],
["WeGame, 101.qq.com",null,"China","Not public","No Chinese data"]];
const $=id=>document.getElementById(id);
const fmt=v=>{if(v==null)return 'n/a';const r=Math.round(v*10)/10;return (r>0?'+':r<0?'−':'')+Math.abs(r).toFixed(1);};
const colT=t=>{t=(t||'').replace('+','');return {Z:'--Z',S:'--S',A:'--A',B:'--B',C:'--C',D:'--D',P:'--P'}[t]||'--E';};
const narrow=()=>matchMedia('(max-width:980px)').matches;
let role='top',rank='e',reg='all',pick=null,q='',mode='tiers',sortK='cur',sortD=-1;
// layout in the address (?show=table|chart|counter, nothing for Tiers), so a reload or a shared link opens the same
// layout. Tiers and Table are also remembered between visits, the chart and counter finder never (21 Nov 2026).
const MODES=['tiers','table','chart','counter'];
const storedMode=()=>{try{return localStorage.getItem('tl-mode')==='table'?'table':'tiers';}catch(e){return 'tiers';}};
const urlMode=()=>{const sh=new URLSearchParams(location.search).get('show');return MODES.includes(sh)?sh:storedMode();};
mode=urlMode();
// rank and region in the address too (?rank=diamond|master, ?region=euw|kr|na; nothing for Emerald+, all regions), so a
// shared link shows the sender's numbers, not the friend's own saved view (review 6 Dec 2026). A link's view is used for
// that visit only; the saved view changes only when the visitor taps rank or region themselves.
const RKW={e:'emerald',d:'diamond',m:'master'},RKQ={emerald:'e',diamond:'d',master:'m'};
const urlView=()=>{const sp=new URLSearchParams(location.search);if(!sp.has('rank')&&!sp.has('region'))return null;return [RKQ[sp.get('rank')]||'e',GN[sp.get('region')]?sp.get('region'):'all'];};
// the query a shared link carries: the view always (so it never falls back to the friend's saved one), plus an old patch
const viewQ=(full)=>{const u=new URLSearchParams();if(ARCH)u.set('patch',ARCH.patch);u.set('rank',RKW[rank]);u.set('region',reg);if(full&&mode!=='tiers')u.set('show',mode);if(full&&mode==='counter'&&CPE)u.set('vs',slug(CPE));return '?'+u.toString();};
// write the layout and view into the address and drop the #board-sec jump mark, without a new history step
const syncURL=()=>{try{const u=new URL(location.href);if(mode==='tiers')u.searchParams.delete('show');else u.searchParams.set('show',mode);
  // the view stays in the address unless it is the default one and also the visitor's own saved one, so a link's view
  // survives a reload even when it is Emerald+ all regions and the visitor normally uses another
  let sv='e|all';try{sv=localStorage.getItem('tl-view')||'e|all';}catch(e){}
  if(rank==='e'&&reg==='all'&&sv==='e|all'){u.searchParams.delete('rank');u.searchParams.delete('region');}else{u.searchParams.set('rank',RKW[rank]);u.searchParams.set('region',reg);}
  if(mode==='counter'&&CPE)u.searchParams.set('vs',slug(CPE));else u.searchParams.delete('vs');
  if(u.hash==='#board-sec')u.hash='';if(u.href!==location.href)history.replaceState(null,'',u);}catch(e){}};
function setMode(m){mode=m;try{if(m==='tiers'||m==='table')localStorage.setItem('tl-mode',m);}catch(e){}syncURL();renderControls();renderBoard();}
try{const s=localStorage.getItem('tl-view');if(s){const [a,b]=s.split('|');if(RN[a])rank=a;if(GN[b])reg=b;}else if(localStorage.getItem('tl-lens')==='hi')rank='d';}catch(e){}
{const uv=urlView();if(uv)[rank,reg]=uv;}
// every view (rank x region) is scored the same way; older limited archives only have Emerald+, all regions
const R=()=>LIM()?'e':rank,G=()=>LIM()?'all':reg;
const VK=(r=R(),g=G())=>g==='all'?r.toUpperCase():g+(r==='e'?'':r);          // key in d.v
const STK=(r=R(),g=G())=>g==='all'?{e:'g',d:'dia',m:'m'}[r]:VK(r,g);          // dataset behind the games, pick and ban numbers
const VNM=(r=R(),g=G())=>LIM()?'Global Emerald+':g==='all'?RN[r]:GN[g]+' '+RN[r];
const DSRC=(r=R(),g=G())=>(g==='all'?'Global ':GN[g]+' ')+RN[r];   // the OP.GG dataset behind games, pick and ban
const stat=(d,k=STK())=>{const x=d.st&&d.st[k];return x?{n:x[0],pick:x[1],ban:x[2],wr:x[3]}:k==='g'?{n:d.games,pick:d.pick,ban:d.ban,wr:d.wr}:null;};
const vw=(d,k=VK())=>{const x=d.v&&d.v[k];return x?{s:x[0],se:x[1],t:x[2],r:x[3]||(x[2]==='P'||x[2]==='R'?1:0)}:k==='E'?{s:d.score,se:d.se,t:d.t,r:d.rare||(d.t==='P'?1:0)}:null;};
const SV=(d,k)=>{const x=vw(d,k);return x?x.s:null;};
const tierOf=(d,k)=>{const x=vw(d,k);return x?x.t:null;};
const isRare=(d,k)=>{const x=vw(d,k);return !!(x&&x.r);};   // under 1.5% pick in this view and not the champion's main role: listed in the off-role row
const isLow=d=>{const x=vw(d);return !!x&&x.se>=.8;};
const LOWN=1500;
const slug=c=>c.toLowerCase().replace(/[^a-z0-9]/g,'');
const ALIAS={mf:'Miss Fortune',tf:'Twisted Fate',j4:'Jarvan IV',asol:'Aurelion Sol',ww:'Warwick',gp:'Gangplank',tk:'Tahm Kench',lb:'LeBlanc',ks:"K'Sante",xz:'Xin Zhao',yi:'Master Yi',mundo:'Dr. Mundo',morde:'Mordekaiser',nunu:'Nunu & Willump',renata:'Renata Glasc',kog:"Kog'Maw",kha:"Kha'Zix",cho:"Cho'Gath",vel:"Vel'Koz",bel:"Bel'Veth",rek:"Rek'Sai"};
const hit=c=>{if(!q)return true;const k=slug(q);return !k||slug(c).includes(k)||ALIAS[k]===c||c.toLowerCase().includes(q);};
const starts=c=>{const k=slug(q);return slug(c).startsWith(k)||ALIAS[k]===c;};
const pic=(c,cl='pic')=>`<img class="${cl}" src="${IMGBASE}${slug(c)}.webp" alt="" width="64" height="64" loading="lazy" decoding="async" onerror="this.remove()">`;
const LIM=()=>!!(ARCH&&ARCH.kind==='limited');
function tri(d){if(d.tr==null||Math.abs(d.tr)<.6||chance(d)||VK()!=='E')return '';const up=d.tr>0;return `<span class="tri ${up?'up':'dn'}" title="${up?'Up':'Down'} ${Math.abs(d.tr).toFixed(1)} since ${PP()}">${up?'↑':'↓'}</span>`;}
// the strip under the controls: when the key no longer fits next to the view chip, drop its first, longest line
function fitStrip(){const h=document.querySelector('.hintline'),l=$('legend'),g=$('gbtn');if(!h||!l||!g)return;h.classList.remove('tight');if(!l.hidden&&l.offsetTop>=g.offsetTop+g.offsetHeight-2)h.classList.add('tight');}
function renderControls(){if(!DATA[role])return;
  $('roles').innerHTML=ROLES.map(([k,n])=>`<button type="button" data-r="${k}" aria-pressed="${k===role}" aria-label="${n}">${RICON[k]}<span class="rl">${n}</span></button>`).join('');
  $('modes').innerHTML=[['tiers','Tiers'],['table','Table'],['chart','Chart'],...(META.cpf&&!ARCH?[['counter','Counter']]:[])].map(([k,n])=>`<button type="button" data-mode="${k}" aria-pressed="${k===mode}">${n}</button>`).join('');
  const lim=LIM(),dv=R()!=='e'||G()!=='all',nf=(mode!=='tiers')+(!!ARCH)+(!!q);
  if($('filt'))$('filt').innerHTML=dv?`${G()==='all'?'':GN[G()]+' '}${{e:'E+',d:'D+',m:'M+'}[R()]}${nf?` <small>+${nf}</small>`:''}`:nf?`Filters (${nf})`:'Filters';
  if($('filt'))$('filt').title=dv?'Showing '+VNM()+'. Tap to change.':'';
  const dis=lim?' disabled title="Only Emerald+, all regions is kept for this patch"':'';
  $('ranks').innerHTML=RKS.map(([k,n])=>`<button type="button" data-rk="${k}" aria-pressed="${k===R()}"${k!=='e'?dis:''}>${n}</button>`).join('');
  $('regs').innerHTML=RGS.map(([k,n])=>`<button type="button" data-rg="${k}" aria-pressed="${k===G()}"${k!=='all'?dis:''}${k==='all'?' title="All regions"':''}>${n}</button>`).join('');
  document.querySelectorAll('.guide [data-rk]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.rk===R());b.disabled=lim&&b.dataset.rk!=='e';});
  document.querySelectorAll('.guide [data-rg]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.rg===G());b.disabled=lim&&b.dataset.rg!=='all';});
  const list=DATA[role],miss=list.filter(d=>tierOf(d)==null).length;
  const BLK={e:'every server, from OP.GG.',d:'every server, from OP.GG, U.GG, Blitz, dpm.lol and League of Graphs.',m:'every server, from OP.GG and U.GG.'};
  const BLS={e:'OP.GG',d:'OP.GG + 4 more sites',m:'OP.GG + U.GG'};
  $('vwn').textContent=lim?`Patch ${ARCH.patch}`:G()==='all'?`${RN[R()]}, all regions`:VNM();
  $('hint').textContent=(lim?'Global Emerald+ only':G()==='all'?BLS[R()]:'OP.GG, leans on all regions')+(miss?`, ${miss} with no games`:'');
  $('gbtn').title=(lim?`Patch ${ARCH.patch}: Global Emerald+ only, same scoring and cutoffs.`:G()==='all'?`${RN[R()]}, all regions: ${BLK[R()]}`:`${VNM()}: that region's OP.GG numbers, pulled toward the all-regions list as far as its fewer games call for.`)+(miss?` ${miss} champions have no games here.`:'')+' Tap to see which rank and region to pick.';
  $('legend').hidden=lim||mode==='chart'||mode==='counter';fitStrip();
}
function renderTable(){if(!DATA[role])return;
  const list=DATA[role],lim=LIM();
  // the three ranks of the current region side by side; the active one carries the ± range
  const rcols=lim?[['r_e','Score']]:RKS.map(([r,n])=>['r_'+r,n]);
  const cols=[['c','Champion'],['t','Tier'],...rcols,...(lim||VK()!=='E'?[]:[['tr','Since '+PP()]]),['wr','Win %'],['pick','Pick %'],['ban','Ban %'],['games','Games'],...(lim?[]:[['ctr','Counters']])];
  const NA='<span class="mu">–</span>';
  const SC={wr:'wr',pick:'pick',ban:'ban',games:'n'};
  const sk=sortK==='cur'?'r_'+R():sortK;
  const val=(d,c)=>c==='t'?({Z:7,S:6,A:5,B:4,C:3,D:2,P:1}[tierOf(d)]||0):c==='c'?d.c:SC[c]?(stat(d)||{})[SC[c]]:c.startsWith('r_')?SV(d,VK(c[2])):d[c];
  const rows=list.filter(d=>tierOf(d)).slice().sort((a,b)=>{const x=val(a,sk),y=val(b,sk);if(typeof x==='string')return sortD*(x<y?-1:x>y?1:0);return sortD*((x??-999)-(y??-999));});
  const cell=(d,c)=>{const v=d[c];if(c.startsWith('r_')){const r=c[2],x=vw(d,VK(r)),on=r===R();if(!x)return `<td class="n">${NA}</td>`;return `<td class="n${on?' cur':''}">${on?`<b>${fmt(x.s)}</b> <span class="mu se">±${x.se.toFixed(1)}</span>`:`${fmt(x.s)} <span class="tg sm" style="--T:var(${colT(x.t)})">${x.t}</span>`}</td>`;}
    switch(c){case 'c':return `<td class="tc">${pic(d.c)}<b>${isMine(d.c)?'<span class="mst">★</span>':''}${d.c}</b>${d.nx?nxTag(d,' intbl'):''}${d.mx!=null&&d.mx>=6?'<span class="flag mx" title="Its best players win far more than average">mastery</span>':''}</td>`;
    case 't':{const t=tierOf(d);return `<td><span class="tg" style="--T:var(${colT(t)})">${t}</span></td>`;}
    case 'tr':return `<td class="n">${v==null?NA:Math.abs(v)<.05?'<span class="mu">0.0</span>':`<span style="color:var(${v>=0?'--pos':'--neg'})">${v>=0?'↑':'↓'} ${fmt(v)}</span>`}</td>`;
    case 'wr':case 'pick':case 'ban':{const w=val(d,c);return `<td class="n">${w==null?NA:w.toFixed(c==='ban'?0:1)}</td>`;}
    case 'ctr':{const {cs}=ctrs(d);return `<td><span class="ctrs">${cs.length?cs.map(([x,wr,n])=>`<img src="${IMGBASE}${slug(x)}.webp" alt="${x}" title="${x}: ${wr.toFixed(0)}% in ${n.toLocaleString('en-US')} games" width="22" height="22" loading="lazy">`).join(''):'<span class="mu">–</span>'}</span></td>`;}
    case 'games':{const w=val(d,c);return `<td class="n${w!=null&&w<LOWN?' mu':''}">${w==null?NA:Math.round(w).toLocaleString('en-US')}</td>`;}}};
  $('board').innerHTML=`<div class="scroll tbl"><table class="tv"><thead><tr><th>#</th>${cols.map(([c,n])=>c==='ctr'?`<th data-k="${c}"><span class="thn">${n}</span></th>`:`<th data-k="${c}"${c==='r_'+R()&&!lim?' class="cur"':''}><button type="button" data-sort="${c}" aria-sort="${sk===c?(sortD<0?'descending':'ascending'):'none'}">${n}${sk===c?(sortD<0?' ↓':' ↑'):''}</button></th>`).join('')}</tr></thead><tbody>${rows.map((d,i)=>`<tr data-c="${d.c}" class="${pick===d.c?'on':''}${hit(d.c)?'':' dim'}"><td class="n mu">${i+1}</td>${cols.map(([c])=>cell(d,c)).join('')}</tr>`).join('')}</tbody></table></div>`;
  fitTable();
}
// the table never hides columns behind a sideways scroll on wide screens: next to the panel it drops, in this order,
// Counters (the panel shows matchups), Games and Ban % (the panel shows both) until it fits. Phones scroll instead.
function fitTable(){const t=document.querySelector('.tbl');if(!t)return;t.classList.remove('fit');const tb=t.querySelector('table');if(!tb)return;
  tb.querySelectorAll('[data-drop]').forEach(c=>{c.hidden=false;c.removeAttribute('data-drop');});
  if(narrow())return;
  const hs=[...tb.querySelectorAll('thead th')];
  for(const k of ['ctr','games','ban']){if(t.scrollWidth<=t.clientWidth+1)break;const i=hs.findIndex(h=>h.dataset.k===k);if(i<0)continue;
    tb.querySelectorAll(`tr>:nth-child(${i+1})`).forEach(c=>{c.hidden=true;c.dataset.drop='1';});}
  if(t.scrollWidth<=t.clientWidth+1)t.classList.add('fit');}
const LABT={Z:'Outlier: +1.8 or more and 1.6 spreads above the role average, at least +1.5 in every region, and a 2%+ pick rate.',R:'Off-role picks: under 1.5% of games, and the champion is picked more in another role. Each gets its letter by the same lines as the rest, but few games stand behind the numbers.',M:'Picked in under 1.5% of games, but this is its main role, so it stays in the list. Few players pick it, so take the score with some care.'};
let MINE=[];try{MINE=JSON.parse(localStorage.getItem('tl-mine')||'[]');}catch(e){}
const isMine=c=>MINE.includes(role+'|'+c)||MINE.includes(c);
function toggleMine(c){MINE=isMine(c)?MINE.filter(x=>x!==c&&x!==role+'|'+c):[...MINE,role+'|'+c];try{localStorage.setItem('tl-mine',JSON.stringify(MINE));}catch(e){}renderBoard();renderPanel();}
const isTrap=d=>{const x=stat(d),v=SV(d);return !!x&&v!=null&&x.pick>=5&&v<=-.3;};
const kfmt=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?Math.round(n/1e3)+'k':n>=1e3?(n/1e3).toFixed(1)+'k':String(Math.round(n));
const DN=c=>c==='Nunu & Willump'?'Nunu':c;   // display name in tight chips; the full name stays in titles and the side card
const chipHTML=(d,tag,size='')=>{const low=isLow(d),x=stat(d),big=size==='big',vx=vw(d);return `<button type="button" class="chip${size?' '+size:''}${hit(d.c)?'':' dim'}${low?' low':''}" data-c="${d.c}" aria-pressed="${pick===d.c}"${big?` style="--art:url(${SITE}img/splash/${slug(d.c)}.webp)"`:''}${low?` title="Few games${x?` (${x.n.toLocaleString('en-US')} in ${VNM()})`:''}, could be off by ±${vx.se.toFixed(1)}"`:''}><span class="chpf">${pic(d.c)}${badges(d)}</span><span class="nm">${!tag&&isMine(d.c)?'<span class="mst">★</span>':''}<span class="nmt">${DN(d.c)}</span></span><span class="sc">${tag?`<span class="tg sm" style="--T:var(${colT(tierOf(d))})">${tierOf(d)}</span>`:''}${tri(d)}<b>${fmt(vx&&vx.s)}</b></span>${big&&x?`<span class="cm">${x.pick.toFixed(1)}% pick · ${kfmt(x.n)} games</span>`:''}</button>`;};
// your champions: the ban that costs them the most. Uses the full matchup lists of the counter finder (loaded once you
// have stars): for every opponent, how much worse your champions do against it than against an average opponent (pulled
// toward no difference by games: x n/(n+400)), averaged over your champions, times how often it is picked, adjusted for
// how often it is already banned (like "Best bans").
let PBL=0;
function poolBan(mine){
  if(!META.cpf||ARCH)return null;
  if(!CPD){if(!PBL){PBL=1;fetch(`${SITE}data/${META.cpf}`).then(r=>r.json()).then(j=>{CPD=CPD||j;if(mode==='tiers')renderBoard();}).catch(()=>{});}return null;}
  const rk=R()==='e'?'e':'d',D=CPD[rk],RR=(D&&D.r&&D.r[role])||{},acc={};
  for(const d of mine){const m=rk==='e'?d.mu:(d.mud||d.mu),own=m&&m.o;if(own==null)continue;
    for(const [oi,w10,n,cl] of (RR[d.c]||[])){const o=D.names[oi];if(mine.some(x=>x.c===o))continue;
      const raw=(100-w10/10)-own;(acc[o]=acc[o]||[]).push([raw*n/(n+400),100-w10/10,raw,n,cl&&raw<0,d.c]);}}
  // a ban is only suggested when the enemy clearly beats your champions more than their usual opponent does: at least 1
  // point on average after the sample-size pull, and clear for at least one of them (review 6 Dec 2026: Kog'Maw got
  // "ban Jhin" for half a point, only because Jhin is in a fifth of all games). Otherwise the row says there is none.
  const rows=[];
  for(const [o,a] of Object.entries(acc)){const od=(DATA[role]||[]).find(x=>x.c===o);if(!od)continue;const s=stat(od)||{pick:od.pick,ban:od.ban};
    const hurt=-a.reduce((t,[g])=>t+g,0)/mine.length;
    if(hurt>=1&&a.some(x=>x[4]))rows.push({o,v:hurt*(s.pick||0)/Math.max(5,100-(s.ban||0)),wr:a.reduce((t,x)=>t+x[1],0)/a.length,gap:a.reduce((t,x)=>t+x[2],0)/a.length,n:a.reduce((t,x)=>t+x[3],0),pick:s.pick||0,who:a.map(x=>x[5])});}
  return rows.sort((a,b)=>b.v-a.v).slice(0,2);
}
function poolHTML(mine){
  const best=mine[0],cnt={},one=mine.length===1,pb=poolBan(mine);
  let t=!one?`Best of yours this patch: <b>${best.c}</b> (${tierOf(best)}, ${fmt(SV(best))}).`:'';
  if(pb&&pb.length){const b=pb[0];
    const all=one||b.who.length===mine.length,w1=b.who.length===1,lst=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
    const rest=mine.filter(m=>!b.who.includes(m.c)).map(m=>m.c),pct=`${b.wr.toFixed(1)}% against ${b.o}${w1?'':' on average'}, ${Math.abs(b.gap).toFixed(1)} below ${w1?'its':'their'} usual (${kfmt(b.n)} games)`;
    // when only some of the starred champions have games against that enemy, the sentence says whose numbers they are (review 6 Dec 2026)
    t+=all?` Ban suggestion for ${one?best.c:'them'}: <b>${b.o}</b>. ${one?`${best.c} wins`:'They win'} ${b.wr.toFixed(1)}% against ${b.o}${one?'':' on average'}, ${Math.abs(b.gap).toFixed(1)} below ${one?'its':'their'} usual (${kfmt(b.n)} games), and ${b.o} is in ${b.pick.toFixed(0)}% of games.`
      :` Ban suggestion: <b>${b.o}</b>, a problem for ${b.who.length} of your ${mine.length}. ${lst(b.who)} ${w1?'wins':'win'} ${pct}; ${rest.length>2?`your other ${rest.length} have`:`${lst(rest)} ${rest.length===1?'has':'have'}`} no games against ${b.o} in this data. ${b.o} is in ${b.pick.toFixed(0)}% of games.`;
    if(pb[1])t+=` Next: <b>${pb[1].o}</b>.`;}
  else if(pb)t+=` No clear ban for ${one?best.c:'them'}: no enemy in this data clearly beats ${one?'it':'them'} more than usual.`;
  else{
    for(const d of mine)for(const [c] of ctrs(d).cs)if(!mine.some(m=>m.c===c))cnt[c]=(cnt[c]||0)+1;
    const bans=Object.entries(cnt).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,2);
    if(bans.length)t+=` Ban ${bans.map(([c])=>`<b>${c}</b>`).join(' or ')}: hard matchup for ${bans[0][1]} of your ${mine.length}.`;
    else if(one){const {cs}=ctrs(best);if(cs.length)t=`Hardest matchups for ${best.c}: ${cs.map(([c,wr])=>`<b>${c}</b> (${wr.toFixed(0)}%)`).join(', ')}.`;}
  }
  return t?`<p class="mi">${t.trim()}</p>`:'';
}
// what the patches change for your starred champions (reviews 6 Dec 2026: "will this patch change what I play?"). Only
// what the notes list: a champion without a listed change says so, which is not the same as "unaffected" (items and
// matchups can still matter). The next patch is a preview until it is live, so it never gets ranked numbers here.
function recapHTML(mine){
  if(ARCH||!mine.length)return '';
  const KW={buff:'buff',nerf:'nerf'},kw=k=>KW[k]||'changed',NL=(p,c)=>((META.notes||{})[p]||[]).includes(c);
  const join=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  const out=[];
  // the patch that is live now: listed changes and core items, and how the champion moved since (with the noise check)
  const cur=mine.filter(d=>d.ch||d.it);
  if(cur.length){const s=cur.map(d=>{const bits=[];if(d.ch)bits.push(`${kw(d.ch[0])}: ${d.ch[1]}`);if(d.it)bits.push(...d.it.map(([n,k])=>`core item ${n} ${ITW[k]||'changed'}`));
      const mv=d.tr==null?'':Math.floor(d.tr*10+.5)===0?', no change since':`, since then ${d.tr>0?'↑':'↓'} ${fmt(d.tr)}${chance(d)?' (too small to be sure)':''}`;
      return `<b>${d.c}</b> ${bits.join('; ')}${mv}`;});
    const rest=mine.filter(d=>!cur.includes(d)).map(d=>d.c);
    out.push(`<b>In ${META.patch}:</b> ${s.join('. ')}.${rest.length?` No listed change for ${join(rest)}.`:''}`);}
  else out.push(`<b>In ${META.patch}:</b> no listed change for ${mine.length>1?'any of yours':mine[0].c}.`);
  // the next patch, while it is a preview
  const NP=NX().patch;
  if(NP&&(META.notes||{})[NP]){const nx=mine.filter(d=>d.nx||NL(NP,d.c)||d.nxi);
    const s=nx.map(d=>{const bits=[];if(d.nx)bits.push(`${kw(d.nx)}: ${d.nxt}`);else if(NL(NP,d.c))bits.push(NXLIVE()?'changed, see the notes':'changed, see the preview');if(d.nxi)bits.push(...d.nxi.map(([n,k,tx])=>`core item ${n} ${ITW[k]||'changed'} (${tx})`));return `<b>${d.c}</b> ${bits.join('; ')}`;});
    const rest=mine.filter(d=>!nx.includes(d)).map(d=>d.c);
    out.push(`${NXLIVE()?`<b>Changed in ${NP}</b> (live since ${NX().date}; no ${NP} numbers here yet)`:`<b>Coming in ${NP}</b> (preview, no ranked games yet)`}: ${s.length?s.join('. ')+'.':''}${rest.length?`${s.length?' ':''}No listed change for ${join(rest)}.`:''} <a class="nxa" href="${SITE}patch/${NP}/">All numbers</a>`);}
  return `<p class="mi rcp">${out.join('<br>')}</p>`;
}
function sinceVisit(){
  if(ARCH)return;if(!DATA[role]){ensureFull().then(()=>{if(DATA[role])sinceVisit();});return;}let seen=null;try{seen=JSON.parse(localStorage.getItem('tl-seen')||'null');}catch(e){}
  const list=DATA[role],rn=ROLES.find(r=>r[0]===role)[1],t=Object.assign({},seen&&seen.t||{});
  let html='';
  if(seen&&seen.p&&seen.p!==META.patch){
    const mv=list.filter(d=>d.tr!=null&&d.pick>=1&&Math.abs(d.tr)>=.4&&!chance(d)).sort((a,b)=>b.tr-a.tr);
    const up=mv.filter(d=>d.tr>0).slice(0,2),dn=mv.filter(d=>d.tr<0).slice(-2).reverse();
    const tk=d=>VK()+'|'+role+'|'+d.c,ch=list.filter(d=>isMine(d.c)&&tierOf(d)&&t[tk(d)]&&t[tk(d)]!==tierOf(d)).map(d=>`<b>${d.c}</b> ${t[tk(d)]} → ${tierOf(d)}`);
    html=`<div class="since"><span><b>Patch ${META.patch} is in since your last visit.</b> ${rn}: ${[...up.map(d=>`<b>${d.c}</b> up ${fmt(d.tr)}`),...dn.map(d=>`<b>${d.c}</b> down ${fmt(d.tr)}`)].join(', ')||'no clear moves'}.${ch.length?` Your champs in ${VNM()}: ${ch.join(', ')}.`:''}</span><button type="button" class="x2" id="sincex" aria-label="Close">×</button></div>`;
  }
  for(const d of list)if(isMine(d.c)&&tierOf(d))t[VK()+'|'+role+'|'+d.c]=tierOf(d);
  try{localStorage.setItem('tl-seen',JSON.stringify({p:META.patch,t}));}catch(e){}
  if(html){$('since').innerHTML=html;$('since').hidden=false;}
}
function flipRender(fn){
  if(mode!=='tiers'||matchMedia('(prefers-reduced-motion: reduce)').matches){fn();return;}
  const pos={};document.querySelectorAll('#board .row:not(.mine-row) .chip').forEach(el=>{pos[el.dataset.c]=el.getBoundingClientRect();});
  fn();
  document.querySelectorAll('#board .row:not(.mine-row) .chip').forEach(el=>{const a=pos[el.dataset.c];if(!a)return;const b=el.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;
    if(Math.abs(dx)<1&&Math.abs(dy)<1)return;el.animate([{transform:`translate(${dx}px,${dy}px)`,zIndex:5},{transform:'none',zIndex:5}],{duration:460,easing:'cubic-bezier(.2,.7,.2,1)'});});
}
function renderBoard(){if(!DATA[role])return;
  if(mode==='table'){renderTable();return;}
  if(mode==='chart'){renderChart();return;}
  if(mode==='counter'){renderCounter();return;}
  const list=DATA[role];
  $('board').innerHTML=TIERS.map(([t,cap],ti)=>{
    const cs=list.filter(d=>tierOf(d)===t&&!isRare(d)).sort((a,b)=>(SV(b)??-99)-(SV(a)??-99));
    if(!cs.length&&t==='Z')return '';
    const size=t==='Z'||t==='S'?'big':t==='C'||t==='D'?'sm':'';
    const body=cs.length?cs.map(d=>chipHTML(d,false,size)).join(''):'<span class="empty">None</span>';
    return `<div class="row t-${t}" style="--T:var(${colT(t)})"><div class="lab"${LABT[t]?` title="${LABT[t]}"`:''}><span class="lt">${t}</span>${cap?`<small>${cap}</small>`:''}</div><div class="chips${size==='big'?' bigs':size==='sm'?' smalls':''}">${body}</div></div>`;
  }).join('')+(()=>{   // off-role picks under 1.5%: one row, best first, each with its letter by the same lines (main roles stay above)
    const rs=list.filter(d=>isRare(d)).sort((a,b)=>(SV(b)??-99)-(SV(a)??-99));if(!rs.length)return '';
    const open=RX||rs.length<=5||rs.slice(4).some(d=>d.c===pick||(q&&hit(d.c))),shown=open?rs:rs.slice(0,4);
    return `<div class="row t-R" style="--T:var(--E)"><div class="lab" title="${LABT.R}"><span class="lt">R</span><small>Off-role picks</small></div><div class="chips smalls">${shown.map(d=>chipHTML(d,true,'sm')).join('')}${rs.length>5?`<button type="button" class="ropen" data-ropen="1" aria-expanded="${open}">${open?'Show fewer':`Show all ${rs.length}`} <span>under 1.5% pick</span></button>`:''}</div></div>`;})();
  const mine=list.filter(d=>isMine(d.c)&&tierOf(d)).sort((a,b)=>(SV(b)??-99)-(SV(a)??-99));
  if(mine.length)$('board').insertAdjacentHTML('afterbegin',`<div class="row mine-row" style="--T:var(--acc)"><div class="lab" title="Your champions, saved in this browser only"><span class="lt">★</span><small>Yours</small></div><div class="chips">${mine.map(d=>chipHTML(d,true)).join('')}${poolHTML(mine)}${recapHTML(mine)}</div></div>`);
}
const OPGG={wukong:'monkeyking',nunuwillump:'nunu',renataglasc:'renata'};
const opgg=(c,pg='build')=>`https://op.gg/lol/champions/${OPGG[slug(c)]||slug(c)}/${pg}/${role}`;
const HIGHV=()=>R()!=='e';
let PTAB='ov';
// after picking a champion from outside the list: leave the page alone if its chip is already on screen, otherwise bring the
// chip to the middle of the screen (the side card sits next to it). Never slam it against the top edge.
function showPick(tries=0){if(narrow())return;
  const ch=pick&&document.querySelector(`#board .chip[data-c="${CSS.escape(pick)}"],#board tr[data-c="${CSS.escape(pick)}"]`);
  if(!ch){if(tries<6)setTimeout(()=>showPick(tries+1),80);else{const b=$('board').getBoundingClientRect();if(b.top>innerHeight*.6||b.bottom<0)$('board-sec').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}return;}
  const r=ch.getBoundingClientRect(),top=$('bar').getBoundingClientRect().bottom+8;
  if(r.top>=top&&r.bottom<=innerHeight-8)return;
  ch.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});}   // side card tab, kept while you click through champions
function renderPanel(){if(!DATA[role])return;
  const d=DATA[role].find(x=>x.c===pick);if(!d){$('panel').innerHTML='';$('panel').dataset.key='';return;}
  const rn=ROLES.find(r=>r[0]===role)[1],sx=stat(d)||{},vx=vw(d)||{},lim=LIM();
  // every rank x region view: score and tier; tapping one switches the whole list to it
  const gcell=(r,g)=>{const x=vw(d,VK(r,g)),on=r===R()&&g===G();if(!x)return `<td class="na">–</td>`;const n=d.st&&d.st[STK(r,g)];
    return `<td class="${on?'on':''}" style="--T:var(${colT(x.t)})"><button type="button" data-rk="${r}" data-rg="${g}" title="${VNM(r,g)}: ${x.t} tier, ${fmt(x.s)} ±${x.se.toFixed(1)}${n?`, ${n[0].toLocaleString('en-US')} games`:''}. Tap to show this list." aria-label="${fmt(x.s)} ${x.t}: ${VNM(r,g)}, ${x.t} tier. Show this list"><b>${fmt(x.s)}</b> <i>${x.t}</i></button></td>`;};
  const grid=`<table class="hm"><thead><tr><th></th>${RKS.map(([,n])=>`<th>${n}</th>`).join('')}</tr></thead><tbody>${RGS.map(([g,n])=>`<tr><th>${n}</th>${RKS.map(([r])=>gcell(r,g)).join('')}</tr>`).join('')}</tbody></table>`;
  // each grade with the rank it is for, and the expert list marked as such: its letters follow popularity, not wins
  // (review 6 Dec 2026: the row said "Diamond+" but also held Lolalytics Emerald+ and the expert list)
  const SNM={'U.GG':['U.GG D+','U.GG, Diamond+'],'Blitz':['Blitz D+','Blitz, Diamond+'],'dpm.lol':['dpm.lol D+','dpm.lol, Diamond+'],'League of Graphs':['LoG D+','League of Graphs, Diamond+'],'Mobalytics experts':['Mobalytics experts','Mobalytics expert list: high elo, but its letters follow popularity more than win rate']};
  const sites=Object.entries(d.sites||{}).filter(([k,v])=>v).map(([k,v])=>`<span class="site" title="${(SNM[k]||[k,k])[1]}">${(SNM[k]||[k])[0]}<b style="--T:var(${colT(v)})">${v}</b></span>`).join('')+(d.ll?`<span class="site" title="Lolalytics, Emerald+">Lolalytics E+<b style="--T:var(${colT(d.ll)})">${d.ll}</b></span>`:'');
  const tex=[pkShift(d),chance(d)&&Math.abs(d.tr)>=.05?'too small to be sure':''].filter(Boolean).join(', ');
  // this patch's games against last patch's, both on their own: a different number from the chart's published scores,
  // which for a champion Riot didn't change also lean on last patch, so it gets its own label (review 6 Dec 2026)
  const tr=d.tr==null||ARCH?'':`<p class="trend">This patch's games vs ${META.prev_patch}'s (Global Emerald+): ${Math.floor(d.tr*10+.5)===0?'<b>no change</b>':`<b style="color:var(${d.tr>0?'--pos':'--neg'})">${d.tr>0?'↑':'↓'} ${fmt(d.tr)}</b>`}${tex?`, ${tex}`:''}.</p>`;
  const tt=t=>t?`<span class="tg sm" style="--T:var(${colT(t)})">${t}</span>`:'';
  const BD=buildHTML(d),MU=ctrHTML(d)+duoHTML(d),TABS=[['ov','Overview'],...(BD?[['bd','Build']]:[]),...(MU?[['mu','Matchups']]:[])];
  const PT=TABS.some(t=>t[0]===PTAB)?PTAB:'ov';
  const PH=`<div class="pin"><div class="pban" style="--art:url(${SITE}img/splash/${slug(d.c)}.webp)"></div><div class="ph">${pic(d.c,'pic big')}<div class="pht"><h3>${d.c}</h3><p class="rolesub">${rn} · ${sx.n!=null?sx.n.toLocaleString('en-US'):'No'} ${DSRC().replace(/^Global /,'')} games${d.mx!=null&&d.mx>=6?' · <b class="mxb">Rewards mastery</b>':''}</p></div><button type="button" class="x" id="x" aria-label="Close">×</button></div>
  <div class="acts"><button type="button" class="star ico" data-star="${d.c}" aria-pressed="${isMine(d.c)}" aria-label="${isMine(d.c)?'Remove from your champions':'Save to your champions'}" title="${isMine(d.c)?'Remove from your champions':'Save to your champions (this browser only)'}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 2.6 2.3 4.7 5.1.7-3.7 3.6.9 5.1L10 14.3l-4.6 2.4.9-5.1L2.6 8l5.1-.7z" fill="${isMine(d.c)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>${BD?'':`<a class="ext" href="${opgg(d.c)}" target="_blank" rel="noopener" title="Builds and runes on OP.GG">OP.GG ↗</a>`}<button type="button" class="ext ico" data-share="${d.c}" aria-label="Share ${d.c}" title="Share"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M6 7l4-4 4 4M4 12v4h12v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
  <div class="kv"><div class="km" data-tip="Win rate points above the role average in ${VNM()}, corrected for sample size and one-tricks. ± is a rough 90% range."><span><u>${VNM()}</u></span><strong>${tt(vx.t)}${fmt(vx.s)}<small> ±${vx.se==null?'?':vx.se.toFixed(1)}</small></strong>${rngHTML(d)}</div><div><span>Win</span><strong>${sx.wr==null?'–':sx.wr.toFixed(1)+'%'}</strong></div><div><span>Pick</span><strong>${sx.pick==null?'–':sx.pick.toFixed(1)+'%'}</strong></div><div><span>Ban</span><strong>${sx.ban==null?'–':sx.ban.toFixed(0)+'%'}</strong></div></div>
  ${TABS.length>1?`<div class="ptabs" role="tablist" aria-label="${d.c} details">${TABS.map(([k,n])=>`<button type="button" role="tab" data-ptab="${k}" aria-selected="${k===PT}">${n}</button>`).join('')}</div>`:''}
  <div class="ptab" data-pt="ov"${PT==='ov'?'':' hidden'}>
  ${d.note?`<p class="note">${d.note}</p>`:''}
  ${(()=>{const p=(d.pen||{})[VK()];return p>=.05&&vx&&vx.s!=null?`<p class="cap pnot">Without the one-trick estimate: <b>${fmt(vx.s+p)}</b> (${p.toFixed(1)} comes off for ${sx.pick==null?'a low':'a '+sx.pick.toFixed(1)+'%'} pick rate).</p>`:'';})()}
  ${lim?`<p class="cap">Older patches keep Global Emerald+ only.</p>`:`<p class="cap gcap">Every rank and region <span class="mu">tap one to show that list</span></p>${grid}`}
  ${histHTML(d,tr)||tr}${d.ch&&!ARCH?`<p class="nx ${d.ch[0]}">${CHW[d.ch[0]]||'Changed'} in ${META.patch}: ${d.ch[1]}.${nlink(META.patch,d.c)}</p>`:''}${d.it&&!ARCH?d.it.map(([n,k,t])=>`<p class="nx ${k}">${n}, one of its core items, ${ITW[k]||'changed'} in ${META.patch}: ${t}.${nlink(META.patch,n,1)}</p>`).join(''):''}${d.nx?`<p class="nx ${d.nx}">${d.nx==='buff'?'Buff':'Nerf'} ${NXLIVE()?`in ${NX().patch} (live since ${NX().date}; the numbers here are still ${META.patch})`:`coming in ${NX().patch}`}: ${d.nxt}.${nlink(NX().patch,d.c)}</p>`:''}
  ${glHTML(d)}
  ${sites?`<div class="sites"><span class="sl">Other sites' letters</span>${sites}</div>`:''}</div>
  ${BD?`<div class="ptab" data-pt="bd"${PT==='bd'?'':' hidden'}>${BD}</div>`:''}
  ${MU?`<div class="ptab" data-pt="mu"${PT==='mu'?'':' hidden'}>${MU}<p class="bnote pkey">Expected = what ${d.c} usually wins against an opponent (or with a partner) that strong in general, so the lists show the matchup itself, not just who is strong this patch. <b class="dk pos">Green</b> / <b class="dk neg">red</b> = clearly above / below that, <b class="lowdemo">grey</b> = could be luck. ${CMIN}+ games.</p></div>`:''}</div>`;
  const key=role+'|'+d.c+'|'+(ARCH?ARCH.patch:''),P0=$('panel');
  if(P0.dataset.key===key&&P0.firstElementChild){const t=document.createElement('template');t.innerHTML=PH;morph(P0.firstElementChild,t.content.firstElementChild);}
  else{P0.innerHTML=PH;P0.dataset.key=key;}
}
// update the panel in place: keep every element, only change what differs, fade just the changed numbers
function morph(a,b){
  if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b);return;}
  if(a.nodeType===3){if(a.data!==b.data){a.data=b.data;const el=a.parentElement;if(el&&el.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.25},{opacity:1}],{duration:260,easing:'ease-out'});}return;}
  if(a.nodeType!==1)return;
  for(const at of [...a.attributes])if(!b.hasAttribute(at.name))a.removeAttribute(at.name);
  for(const at of [...b.attributes])if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);
  const ac=[...a.childNodes],bc=[...b.childNodes];
  for(let i=0;i<Math.max(ac.length,bc.length);i++){if(i>=ac.length)a.appendChild(bc[i]);else if(i>=bc.length)ac[i].remove();else morph(ac[i],bc[i]);}
}
let HIST=null,HISTP=null;
function histHTML(d,tr=''){
  if((META.hist||0)<3||ARCH)return '';
  if(!HIST){if(!HISTP)HISTP=fetch(SITE+'data/history.json').then(r=>r.json()).then(j=>{HIST=j;renderPanel();}).catch(()=>{});return '';}
  const v=(HIST.roles[role]||{})[d.c],P=HIST.patches;if(!v||v.filter(x=>x!=null).length<3)return '';
  const W=320,H=78,L=8,R=40,T=8,B=20,nn=v.filter(x=>x!=null),lo=Math.min(-1,...nn),hi=Math.max(1,...nn);
  const X=i=>L+i/(P.length-1)*(W-L-R),Y=x=>T+(hi-x)/(hi-lo)*(H-T-B);
  let path='';v.forEach((x,i)=>{if(x==null)return;path+=(path&&v[i-1]!=null?'L':'M')+X(i).toFixed(1)+' '+Y(x).toFixed(1);});
  const li=v.length-1-[...v].reverse().findIndex(x=>x!=null),fi=v.findIndex(x=>x!=null);
  // when the published score and this patch's own games point different ways, say why
  // (the chart's last-patch dot is what the site showed then, from a mid-patch read; the comparison uses that patch's
  // full games, and an unchanged champion's score also counts them)
  const st=li>0&&v[li-1]!=null?v[li]-v[li-1]:null,odd=tr&&st!=null&&d.tr!=null&&Math.floor(st*10+.5)!==0&&Math.floor(d.tr*10+.5)!==0&&(st>0)!==(d.tr>0)&&(Math.abs(st)>=.25||!chance(d));   // small moves both ways are noise: no extra note
  const tr2=odd?tr.replace('.</p>',`. The chart still went ${st>0?'up':'down'}: its ${P[li-1]} dot is what the site showed then, from fewer games${d.ch?'':`, and since Riot didn't change ${d.c}, its score now also counts ${META.prev_patch}'s games`}.</p>`):tr;
  return `<p class="cap">Score shown each patch, Global Emerald+</p><svg class="hist" viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.c} by patch: ${v.map((x,i)=>P[i]+' '+(x==null?'no data':fmt(x))).join(', ')}">
  <line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" class="z"/>
  <path d="${path}" class="ln"/>${v.map((x,i)=>x==null?'':`<circle cx="${X(i)}" cy="${Y(x)}" r="${i===li?4:2.6}" class="${x>=0?'p':'n'}"><title>${P[i]}: ${fmt(x)}</title></circle>`).join('')}
  <text x="${X(li)+8}" y="${Y(v[li])+4}" class="lv">${fmt(v[li])}</text>
  <text x="${X(fi)}" y="${H-4}" class="pt">${P[fi]}</text><text x="${X(li)}" y="${H-4}" class="pt" text-anchor="end">${P[li]}</text></svg>${tr2}`;
}
// tier lines in units of the role's spread in this view (update.py TIER_Z); archived patches used fixed lines
const cutT=v=>{const sd=((META.spread||{})[role]||{})[VK()];if(!sd)return v>=1.15?'S':v>=.6?'A':v>=.15?'B':v>=-.45?'C':'D';const z=v/sd;return z>=1.25?'S':z>=.45?'A':z>=0?'B':z>=-.6?'C':'D';},TRANK={S:4,A:3,B:2,C:1,D:0};
function rngHTML(d){const x=vw(d);if(x&&x.r)return `<small class="rng" title="${LABT.R}">off-role, under 1.5% pick</small>`;const sx=stat(d);if(x&&d.main&&sx&&sx.pick<1.5)return `<small class="rng" title="${LABT.M}">rare pick, under 1.5%</small>`;if(!x||!'SABCD'.includes(x.t)||x.se==null)return '';const lo=cutT(x.s-x.se),hi=cutT(x.s+x.se);return lo===hi?'':`<small class="rng" title="With the ± range this champion could sit anywhere from ${lo} to ${hi}">could be ${lo===x.t?hi:hi===x.t?lo:lo+' to '+hi}</small>`;}
const champURL=c=>SITE+role+'/'+slug(c)+'/';
// why something moved, only from facts: this patch's change (patch notes), a big shift in pick rate, or a change too small to tell from chance
const CHW={buff:'Buffed',nerf:'Nerfed'};
// next patch tag on chips and table rows: says that the change is coming, not that it happened
const BDG={buff:'<path d="M5 1.5 9 8H1z"/>',nerf:'<path d="M1 2h8L5 8.5z"/>',trap:'<path d="M4 1h2l-.3 5.2H4.3zM4.1 7.3h1.8V9H4.1z"/>'};
const badge=(k,t,lab)=>`<span class="bdg ${k}" title="${t}"><svg viewBox="0 0 10 10" aria-hidden="true">${BDG[k]}</svg><span class="sr">${lab}</span></span>`;
// next-patch change and "trap" sit as small marks on the portrait corner, so names stay on one line
const nxTag=(d,cl='')=>`<span class="nxp ${d.nx}${cl}" title="${d.nx==='buff'?'Buff':'Nerf'} ${NXLIVE()?`in ${NX().patch} (live since ${NX().date}, not in these ${META.patch} numbers yet)`:`coming in ${NX().patch} (${NX().date})`}${d.nxt?': '+d.nxt:''}"><svg viewBox="0 0 10 10" aria-hidden="true">${BDG[d.nx]}</svg>${NX().patch}<span class="sr"> ${d.nx} coming</span></span>`;
const badges=d=>(d.nx&&NX().patch?nxTag(d):'')+(isTrap(d)?badge('trap','Popular but losing: in 5%+ of games and still below the role average','popular but losing'):'');
const nxFlag=d=>`<span class="flag ${d.nx}" title="${d.nx==='buff'?'Buff':'Nerf'} ${NXLIVE()?`in ${NX().patch} (live since ${NX().date}, not in these numbers yet)`:`coming in ${NX().patch} (${NX().date})`}${d.nxt?': '+d.nxt:''}">${d.nx} ${NXLIVE()?NX().patch:'soon'}</span>`;
// links to the patch notes page when it has the champion or item
const nlink=(p,c,item)=>((META.notes||{})[p]||[]).includes(c)?` <a class="nxa" href="${SITE}patch/${p}/${item?'i-':''}${slug(c)}/">All numbers</a>`:'';   // the change's own page: its address is the link to share
const chLine=d=>d.ch?`${CHW[d.ch[0]]||'Changed'}: ${d.ch[1]}`:'';
const ITW={buff:'buffed',nerf:'nerfed'};
const itLine=d=>d.it?`Core item ${ITW[d.it[0][1]]||'changed'}: ${d.it.map(x=>x[0]).join(', ')}`:'';
const pkShift=d=>{if(d.pk0==null||!d.pick)return '';const r=d.pick/d.pk0;return (r>=1.5||r<=1/1.5)&&Math.max(d.pick,d.pk0)>=1?`pick rate ${d.pk0.toFixed(1)}% → ${d.pick.toFixed(1)}%`:'';};
const chance=d=>d.trz!=null&&Math.abs(d.trz)<1.64;
function share(c){const url=(c?champURL(c)+viewQ():(PAGE==='home'?SITE:SITE+role+'/')+viewQ(true)),title=c?`${c} ${ROLES.find(r=>r[0]===role)[1]}, patch ${META.patch} | LoL Tier List`:document.title;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({title,url}).catch(()=>{});return;}
  const done=()=>{const t=document.createElement('div');t.className='toast';t.textContent='Link copied';document.body.appendChild(t);setTimeout(()=>t.remove(),1800);};
  (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(done).catch(()=>{prompt('Copy this link',url);});}
const CMIN=150;
// build: OP.GG's most common summoner spells, runes, starting items, core items and boots (Global Emerald+), and in "More"
// the next options with how often they are taken and how often they win, plus Riot's own description of each spell and keystone.
// OP.GG does not say when players take which option, so nothing here says "take X against Y".
const LK=()=>META.lk||{i:{},s:{},r:{}};
const bimg=(kind,id,cl='')=>{const L=LK(),nm=kind==='item'?L.i[id]:kind==='sum'?(L.s[id]||[])[0]:(L.r[id]||[])[0];return `<img class="${cl}" src="${SITE}img/${kind}/${id}.webp" alt="${nm||''}" title="${nm||''}" width="28" height="28" loading="lazy">`;};
// win rate by game length (OP.GG trends, Global Emerald+): each bucket against the champion's own win rate. Bucket sizes
// are estimates (OP.GG gives none), so a value is grey when its gap could be luck. The sentence only speaks when short
// and long games clearly differ (update.py: 2+ points and beyond sampling noise).
function glHTML(d){const g=d.gl;if(!g||ARCH)return '';
  const W=340,H=112,L=14,R=14,T=22,Bm=24,xs=i=>L+i*(W-L-R)/4;
  const span=Math.max(5,...g.b.map(x=>Math.abs(x[1]-g.w)))+1.2,ys=v=>T+(H-T-Bm)*(1-(v-(g.w-span))/(2*span));
  const pts=g.b.map((x,i)=>[xs(i),ys(x[1])]),path=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const LB=['<25','25-30','30-35','35-40','40+'],avgY=ys(g.w);
  const area=`M${xs(0)} ${avgY} `+pts.map(p=>'L'+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')+` L${xs(4)} ${avgY} Z`;
  const svg=`<svg class="glc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Win rate by game length: ${g.b.map((x,i)=>LB[i]+' minutes '+x[1].toFixed(1)+'%').join(', ')}">
    <path d="${area}" class="gla"/><line x1="${L}" x2="${W-R}" y1="${avgY}" y2="${avgY}" class="glm"/>
    <path d="${path}" class="gll"/>
    ${g.b.map((x,i)=>`<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="4" class="${x[3]?'on':'off'}"><title>${LB[i]} min: ${x[1].toFixed(1)}% win in about ${kfmt(x[2])} games${x[3]?'':', too few to be sure it differs'}</title></circle>
      <text x="${pts[i][0]}" y="${pts[i][1]-9}" class="glv${x[3]?'':' off'}">${x[1].toFixed(1)}</text>
      <text x="${pts[i][0]}" y="${H-6}" class="glx">${LB[i]}</text>`).join('')}
  </svg>`;
  const v=g.v==='late'?`Wins more the longer the game goes: <b>+${g.d.toFixed(1)}</b> points over 35 minutes compared with under 25.`:g.v==='early'?`Wins more in short games: <b>${Math.abs(g.d).toFixed(1)}</b> points better under 25 minutes than over 35.`:'About the same at every game length.';
  return `<div class="caph"><p class="cap">Win rate by game length <span class="mu">OP.GG Emerald+, minutes</span></p></div><div class="glw">${svg}<p class="glk"><span class="glkm"></span>${d.c}'s usual ${g.w.toFixed(1)}% <span class="glkh"></span>too few games to be sure</p></div><p class="glt">${v}</p>`;}
// build card: one short row per part (spells, runes, skills, start, core, boots) with OP.GG's most common pick and its share
// of games. Tapping a row opens the other options: share, win rate (grey when within sampling noise of the usual pick),
// and the matchups where players switch to that option (OP.GG matchup builds, d.bd.vs). Nothing here says what to do;
// it shows what players actually do, and against whom.
const pct=v=>v<10?v.toFixed(1)+'%':Math.round(v)+'%';
const weakVs=(win,games,ref)=>ref&&games&&ref[1]&&Math.abs(win-ref[0])<1.64*Math.sqrt(2500/games+2500/ref[1]);
function buildHTML(d){const b=d.bd;if(!b||ARCH)return '';const L=LK(),chg=new Set((d.it||[]).map(x=>x[0])),vs=b.vs||{};
  const items=ids=>ids.map(id=>bimg('item',id,chg.has(L.i[id])?'chg':'')).join(''),inames=ids=>ids.map(i=>L.i[i]||'').join(' + ');
  const ab=k=>`<img src="${SITE}img/spell/${slug(d.c)}_${k.toLowerCase()}.webp" alt="${k}" title="${k}" width="26" height="26" loading="lazy">`;
  // each part: [label, options, icons(o), name(o), share(o), win(o), games(o), key(o) for the switch data]
  const P=[['Spells',b.sp,o=>o[0].map(i=>bimg('sum',i)).join(''),o=>o[0].map(i=>(L.s[i]||[])[0]).join(' + '),o=>o[1],o=>o[2],o=>o[3],o=>'sp:'+o[0].join(',')],
    ['Runes',b.rn,o=>`${bimg('rune',o[0],'rn')}${bimg('rune',o[2],'rn tr')}`,o=>`${(L.r[o[0]]||[])[0]||''} + ${(L.r[o[2]]||[])[0]||''}`,o=>o[6],o=>o[7],o=>o[5],o=>'rn:'+o[0]],
    ['Start',b.st,o=>items(o[0]),o=>inames(o[0]),o=>o[1],o=>o[2],o=>o[3],o=>'st:'+o[0].join(',')],
    ['Core',b.co,o=>items(o[0]),o=>o[0].map(i=>L.i[i]||'').join(', '),o=>o[1],o=>o[2],o=>o[3],o=>'co:'+o[0].join(',')],
    ['Boots',b.bo,o=>items([o[0]]),o=>L.i[o[0]]||'',o=>o[1],o=>o[2],o=>o[3],o=>'bo:'+o[0]]];
  // [type of opponent or null, [[opponent, % of games with this option in that matchup, games], ...]]
  const faces=k=>{const v=vs[k];if(!v)return '';const ex=v[1].map(([c,sh,n])=>`<span class="bvs" title="${d.c} players take it in ${sh.toFixed(0)}% of ${n.toLocaleString('en-US')} games against ${c}">${pic(c,'pic xs')}${c} <b>${pct(sh)}</b></span>`);
    return v[0]?`More vs <b class="bty">${v[0]}</b>, like ${ex[0]}`:`More vs ${ex.join('')}`;};
  const part=([lab,opts,ic,nm,sh,wn,gm,key])=>{if(!opts||!opts.length)return '';const o=opts[0],ref=[wn(o),gm(o)];
    const head=`<span class="blab">${lab}</span><span class="bic">${ic(o)}</span><span class="bnm">${nm(o)}</span><span class="bsh">${pct(sh(o))}</span>`;
    if(opts.length<2)return `<div class="brow">${head}<span class="bch"></span></div>`;
    const seen=new Set([key(o)]);
    const alt=opts.slice(1).map(x=>{const weak=weakVs(wn(x),gm(x),ref),f=seen.has(key(x))?'':faces(key(x));seen.add(key(x));
      const itm=lab==='Core'||lab==='Boots'||lab==='Start';
      return `<div class="balt"><span class="bic">${ic(x)}</span><span class="bnm">${nm(x)}</span><span class="bst">${pct(sh(x))}${itm?'':` · <span class="${weak?'wk':''}" title="${weak?'Too few games to say it wins more or less than the usual pick':`The usual pick wins ${wn(o).toFixed(1)}%`}">${wn(x).toFixed(1)}% win</span>`}</span>${f?`<span class="bsw">${f}</span>`:''}</div>`;}).join('');
    const usual=lab==='Spells'||lab==='Runes'?`<div class="bwin">The usual pick wins ${wn(o).toFixed(1)}%</div>`:'';
    return `<details class="brow sm-d"><summary>${head}<span class="bch" aria-hidden="true"></span></summary><div class="dc">${usual}${alt}</div></details>`;};
  const sk=b.sk?`<div class="brow"><span class="blab">Skills</span><span class="bic">${b.sk[0].split('').map(ab).join('')}</span><span class="bnm">${b.sk[0].split('').join(' > ')}</span><span class="bsh" title="Levels 1 to 3">start ${b.sk[1].split('').join(' ')}</span><span class="bch"></span></div>`:'';
  const rows=[part(P[0]),part(P[1]),sk,part(P[2]),part(P[3]),part(P[4])].join('');
  if(!rows)return '';
  return `<div class="caph"><p class="cap">Most common build <span class="mu">OP.GG Emerald+</span></p><a class="ctrl" href="${opgg(d.c,'build')}" target="_blank" rel="noopener">Full build ↗</a></div>`
    +`<div class="bld">${rows}</div><p class="bnote">% = share of games. Tap a row for the other options, and "more vs" when players clearly switch against certain lane opponents. Items show no win rates: whoever finishes items is often ahead already, so those numbers say little about the item.</p>`;
}
// matchups from OP.GG's full matchup lists (Global): Emerald+, or Diamond+ when the view is Diamond+ or Master+. Up to 5 hardest
// and 5 easiest opponents with 150+ games, ranked after pulling each toward the champion's own win rate (update.py), as
// [opponent, win rate of this champion, games, clear]. Older patches only have OP.GG's three hardest matchups (ctr).
function ctrs(d){const dia=R()!=='e'&&d.mud,m=dia?d.mud:d.mu,ok=a=>(a||[]).filter(x=>Array.isArray(x)&&x[2]>=CMIN);
  if(m)return {m,rk:dia?'Diamond+':'Emerald+',cs:ok(m.h),gs:ok(m.g)};
  const ee=ok(d.ctr);return {rk:'Emerald+',cs:ee,gs:[],thin:!ee.length&&(d.ctr||[]).length>0};}
function ctrHTML(d){
  const {m,rk,cs,gs,thin}=ctrs(d);const inRole=c=>DATA[role].some(x=>x.c===c);
  const all=`<a class="ctrl" href="${opgg(d.c,'counters')}" target="_blank" rel="noopener">All matchups ↗</a>`;
  const head=`<div class="caph"><p class="cap"${m?` title="Each against ${d.c}'s usual ${m.o.toFixed(1)}% in OP.GG's matchup data"`:''}>Lane matchups <span class="mu">OP.GG ${rk}</span></p>${all}</div>`;
  if(!cs.length&&!gs.length)return thin||((d.ctr||[]).length)||m?`${head}<p class="mi0">OP.GG's matchups for ${d.c} each have under ${CMIN} games, or none differs from ${d.c}'s usual win rate.</p>`:'';
  const card=([c,wr,n,cl,ex],good)=>{const weak=cl===0,
    tip=`${d.c} wins ${wr.toFixed(1)}% of ${n.toLocaleString('en-US')} games against ${c}`+(ex!=null?`. Against an opponent as strong as ${c} in general you'd expect ${ex.toFixed(1)}%`:'')+(weak?'. Too few games to be sure the gap is real.':'.');
    const inner=`${pic(c,'pic xs')}<span class="mn">${c}</span><b class="${weak?'lowdemo':good?'up':'dn'}">${wr.toFixed(1)}%</b><small>${ex!=null?`expected ${ex.toFixed(1)}%`:''}</small><small class="mg">${kfmt(n)}</small>`;
    return inRole(c)?`<button type="button" class="mrow" data-c="${c}" title="${tip}">${inner}</button>`:`<span class="mrow" title="${tip}">${inner}</span>`;};
  const grid=(L,good)=>`<div class="mrows">${L.map(x=>card(x,good)).join('')}</div>`;
  const more=cs.length>3||gs.length>3;
  const foot='';
  return `${head}${cs.length?`<p class="mlab">Hardest for ${d.c}</p>${grid(cs.slice(0,3),0)}`:''}${gs.length?`<p class="mlab">Easiest for ${d.c}</p>${grid(gs.slice(0,3),1)}`:''}`
    +(more?`<details class="pmore sm-d"><summary>More matchups</summary><div class="dc">${cs.length>3?`<p class="mlab">Also hard</p>${grid(cs.slice(3),0)}`:''}${gs.length>3?`<p class="mlab">Also easy</p>${grid(gs.slice(3),1)}`:''}</div></details>`:'')+foot
    +(META.cpf&&!ARCH?`<button type="button" class="cpgo" data-cpgo="${d.c}">Who beats ${d.c}? <span>See every pick ranked</span></button>`:'');
}
// counter-pick finder (layout "Counter pick"): tap the enemy laner, see who wins most against it in this role. From the
// enemy's own OP.GG matchup list turned around (Emerald+, or Diamond+ for the Diamond+ and Master+ views), ranked by the
// gap to what an average opponent gets, pulled toward 0 by sample size like the panel's matchups (update.py). Loads
// data/<patch>-counters.json the first time it opens.
let CPD=null,CPE='',CPall=false;
function renderCounter(){
  if(!META.cpf||ARCH){$('board').innerHTML='<p class="empty">The counter-pick finder only covers the current patch.</p>';return;}
  if(!CPD){$('board').innerHTML='<p class="empty">Loading matchups…</p>';fetch(`${SITE}data/${META.cpf}`).then(r=>r.json()).then(j=>{CPD=j;if(mode==='counter')renderCounter();}).catch(()=>{$('board').innerHTML='<p class="empty">Could not load the matchups. Reload to try again.</p>';});return;}
  const rk=R()==='e'?'e':'d',D=CPD[rk],RN={top:'Top',jungle:'Jungle',mid:'Mid',adc:'ADC',support:'Support'}[role]||role;
  const list=(DATA[role]||[]).filter(d=>tierOf(d)).slice().sort((a,b)=>((stat(b)||{}).pick||0)-((stat(a)||{}).pick||0));
  if(CPE&&!list.some(d=>d.c===CPE))CPE='';
  const grid=`<div class="cpg" id="cpg">${list.map(d=>`<button type="button" class="cpe${d.c===CPE?' on':''}" data-cpe="${d.c}" data-n="${d.c.toLowerCase()}" aria-pressed="${d.c===CPE}">${pic(d.c)}<span>${d.c}</span></button>`).join('')}</div>`;
  let res='';
  if(CPE){const rows=((D.r||{})[role]||{})[CPE]||[];
    // the raw game win rate stays neutral; the colour sits on the gap to what an average opponent wins against the enemy,
    // the same line the order uses (review 6 Dec 2026: Jinx 51.3% into Ezreal was green although 1.8 below that line)
    const base=((D.b||{})[role]||{})[CPE],bw=base==null?null:base/10;
    // which data the rows are: Global Emerald+ or Diamond+, and a plain "not <view>" when the list above shows another view
    const dsn='Global '+(rk==='e'?'Emerald+':'Diamond+')+' matchups',cpds=(R()===rk&&G()==='all')?dsn:`${dsn}, not ${VNM()}`;
    const item=([i,wr,n,cl])=>{const c=D.names[i],d=list.find(x=>x.c===c),tt=d?tierOf(d):null,w=wr/10,gp=bw==null?null:w-bw;
      return `<button type="button" class="cpr${isMine(c)?' mine':''}" data-c="${c}" title="${c} wins ${w.toFixed(1)}% of ${n.toLocaleString('en-US')} games against ${CPE}${bw==null?'':`; an average ${RN} wins ${bw.toFixed(1)}%`}${cl?'':'. Too few games to be sure it differs'}">${pic(c)}<span class="cpn">${isMine(c)?'<span class="mst">★</span>':''}${c}${tt?`<span class="tg sm" style="--T:var(${colT(tt)})">${tt}</span>`:''}</span><span class="cpgm">${kfmt(n)} games</span><span class="cpw">${w.toFixed(1)}%</span>${gp==null?'':`<span class="cpd ${cl?(gp>=0?'up':'dn'):'lowdemo'}">${gp>=0?'+':'−'}${Math.abs(gp).toFixed(1)} vs avg</span>`}</button>`;};
    // starred champions with under 150 games into this enemy stay in their group, marked, instead of vanishing
    const few=(DATA[role]||[]).filter(d=>isMine(d.c)&&d.c!==CPE&&!rows.some(r=>D.names[r[0]]===d.c)).map(d=>`<button type="button" class="cpr mine" data-c="${d.c}" title="Fewer than 150 games of ${d.c} against ${CPE} in this data">${pic(d.c)}<span class="cpn"><span class="mst">★</span>${d.c}${tierOf(d)?`<span class="tg sm" style="--T:var(${colT(tierOf(d))})">${tierOf(d)}</span>`:''}</span><span class="cpgm">under 150 games</span><span class="cpw lowdemo">–</span></button>`);
    const mine=rows.filter(r=>isMine(D.names[r[0]])),shown=CPall?rows:rows.slice(0,matchMedia('(min-width:981px)').matches?24:12);
    res=`<div class="cph"><div class="cpsel">${pic(CPE)}<div><h3>Best picks into ${CPE} <span class="cpds" title="OP.GG keeps full matchup lists for Global Emerald+ and Diamond+ only, so Master+ and single regions use the nearest of those">${cpds}</span></h3><p class="cap">${RN}: game win rate when facing ${CPE} in lane${bw==null?'':`. An average ${RN} wins ${bw.toFixed(1)}% against ${CPE}; "vs avg" is each pick's gap to that`}. Sorted by that gap with the number of games in mind, so a small gap over 2,000 games can beat a big one over 250.</p></div><button type="button" class="cpchg" id="cpchange">Change enemy</button></div></div>`
      +(mine.length||few.length?`<p class="mlab">Your champions</p><div class="cpl">${mine.map(item).join('')}${few.join('')}</div><p class="mlab">Everyone</p>`:'')
      +(rows.length?`<div class="cpl">${shown.map(item).join('')}</div>${rows.length>shown.length||CPall?`<button type="button" class="xmore" id="cpmore" aria-expanded="${CPall}">${CPall?'Show fewer':`Show all ${rows.length}`}</button>`:''}<p class="bnote"><b class="dk pos">Green</b> / <b class="dk neg">red</b> = clearly above / below an average ${RN} against ${CPE}, <b class="lowdemo">grey</b> = too few games to be sure. Only matchups with 150+ games. Tap a champion for its build and more.${MINE.length?'':' Star your champions and they show up here first.'}</p>`:`<p class="empty">No matchup against ${CPE} has 150+ games yet.</p>`);}
  $('board').innerHTML=`<div class="cp"><button type="button" class="cpback" data-mode="tiers">← Back to the tier list</button>${CPE?`<div id="cpres">${res}</div>`:`<div class="cph"><h3>Counter pick</h3><p class="cap">Tap the enemy ${RN} laner to see who wins most against them. Most played first.</p></div><input type="search" class="cpq" id="cpq" placeholder="Find the enemy champion" autocomplete="off">${grid}`}</div>`;
}
document.addEventListener('input',e=>{if(e.target.id!=='cpq')return;const v=e.target.value.trim().toLowerCase();document.querySelectorAll('#cpg .cpe').forEach(b=>{b.hidden=!!v&&!b.dataset.n.includes(v);});});
// bot lane duos (panel, ADCs and supports): the champion's 10 most played partners from OP.GG, each against the champion's
// own win rate, pulled toward it by sample size (update.py); grey when the gap could be luck. Links to the partner's page.
function duoHTML(d){const D=d.duo;if(!D||!D.l||!D.l.length||ARCH)return '';const pr=role==='adc'?'support':'adc',pn=role==='adc'?'supports':'ADCs';
  const card=([c,wr,n,cl,ex])=>{const good=ex!=null?wr>ex:wr>D.o,tip=`${d.c} with ${c}: ${wr.toFixed(1)}% win in ${n.toLocaleString('en-US')} games`+(ex!=null?`. With a partner as strong as ${c} in general you'd expect ${ex.toFixed(1)}%`:'')+(cl?'.':'. Too few games to be sure the gap is real.');
    return `<a class="mrow" href="${SITE}${pr}/${slug(c)}/" title="${tip}">${pic(c,'pic xs')}<span class="mn">${c}</span><b class="${cl?(good?'up':'dn'):'lowdemo'}">${wr.toFixed(1)}%</b><small>${ex!=null?`expected ${ex.toFixed(1)}%`:''}</small><small class="mg">${kfmt(n)}</small></a>`;};
  const grid=L=>`<div class="mrows">${L.map(card).join('')}</div>`;
  return `<div class="caph duoh"><p class="cap" title="Each against ${d.c}'s usual ${D.o.toFixed(1)}% in OP.GG's duo data">Works best with ${d.c} <span class="mu">${pn}, OP.GG Emerald+</span></p></div>${grid(D.l.slice(0,3))}`
    +(D.l.length>3?`<details class="pmore sm-d"><summary>The other ${D.l.length-3} ${pn} played most often with ${d.c}</summary><div class="dc">${grid(D.l.slice(3))}</div></details>`:'');}
// the cards under the list: one role on role pages; every role on the homepage, plus its strongest picks
function renderSide(){if(!DATA[role])return;
  const ALL=PAGE==='home';
  if(ALL&&DATA===CUR&&CUR._meta.part)ensureFull().then(()=>{if(!CUR._meta.part)renderSide();});
  const RNm=Object.fromEntries(ROLES),items=ALL?ROLES.flatMap(([r])=>(DATA[r]||[]).map(d=>[r,d])):DATA[role].map(d=>[role,d]);
  const VN=VNM(),sx=d=>stat(d)||{},vv=d=>SV(d),rl=r=>ALL?RNm[r]+' · ':'',TRK={Z:0,S:1};
  const row=(r,d,sub,pill,cls)=>`<li><button type="button" class="irow" ${ALL?`data-jr="${r}" data-jc="${d.c}"`:`data-c="${d.c}"`}>${pic(d.c)}<span class="in"><b>${d.c}</b><small>${sub}</small></span><span class="pill ${cls}">${pill}</span></button></li>`;
  const none='<li class="none">None in this view.</li>';
  $('maph').textContent=(ALL?'All roles':RNm[role])+' this patch';
  $('insg').classList.toggle('all',ALL);$('xsc').hidden=!ALL;
  if(ALL){const st=items.filter(([r,d])=>TRK[tierOf(d)]!=null&&!isRare(d)).sort((a,b)=>TRK[tierOf(a[1])]-TRK[tierOf(b[1])]||SV(b[1])-SV(a[1]));
    // grouped by tier: one Z/S letter per group instead of a badge and a role icon on every chip (20 Nov 2026)
    const xc=([r,d])=>`<button type="button" class="xchip" data-jr="${r}" data-jc="${d.c}" title="${d.c}, ${RNm[r]}: ${tierOf(d)} tier, ${fmt(SV(d))}">${pic(d.c)}<span class="xn">${d.c}</span><small class="xro">${RNm[r]}</small><b>${fmt(SV(d))}</b></button>`;
    $('xs').innerHTML=['Z','S'].map(t=>{const g=st.filter(([,d])=>tierOf(d)===t);return g.length?`<div class="xgr"><span class="tg" style="--T:var(--${t})" title="${t==='Z'?LABT.Z:'S tier'}">${t}</span><div class="xgl">${g.map(xc).join('')}</div></div>`:'';}).join('')||'<p class="mi0">No Z or S picks in this view.</p>';
    const mb=$('xmore');mb.dataset.n=st.length;mb.hidden=!matchMedia('(max-width:640px)').matches||![...$('xs').querySelectorAll('.xgl')].some(g=>g.children.length>6);mb.textContent=$('xs').classList.contains('all')?'Show fewer':`Show all ${st.length}`;
    $('xsh').textContent='Strongest picks';}
  $('traps').innerHTML=items.filter(([r,d])=>vv(d)!=null&&(sx(d).pick||0)>=5&&vv(d)<=-.3).sort((a,b)=>vv(a[1])-vv(b[1])).slice(0,6).map(([r,d])=>row(r,d,`${rl(r)}${sx(d).pick.toFixed(1)}% pick · ${kfmt(sx(d).n)} games`,fmt(vv(d)),'neg')).join('')||none;
  // best bans: score x pick rate, adjusted for how often it is already banned. All roles: summed over every role the champion is above average in.
  let bans=[];
  if(!ALL)bans=items.filter(([r,d])=>vv(d)!=null&&vv(d)>0&&(sx(d).pick||0)>=1.5).map(([r,d])=>[r,d,vv(d)*sx(d).pick/(100-(sx(d).ban||0)),`${sx(d).pick.toFixed(1)}% pick · ${sx(d).ban==null?'?':sx(d).ban.toFixed(0)}% ban`]);
  else{const by=new Map();for(const [r,d] of items){const x=sx(d);if(vv(d)==null||x.pick==null)continue;if(!by.has(d.c))by.set(d.c,[]);by.get(d.c).push([r,d,x]);}
    for(const L of by.values()){const ban=L.reduce((m,x)=>x[2].pick>m[2].pick?x:m)[2].ban||0,pos=L.filter(x=>vv(x[1])>0).sort((a,b)=>vv(b[1])*b[2].pick-vv(a[1])*a[2].pick);if(!pos.length)continue;
      const sub=pos.length===1?`${RNm[pos[0][0]]} ${tierOf(pos[0][1])} · ${pos[0][2].pick.toFixed(1)}% pick · ${ban.toFixed(0)}% ban`:`${pos.slice(0,2).map(x=>RNm[x[0]]+' '+tierOf(x[1])).join(', ')} · ${ban.toFixed(0)}% ban`;
      bans.push([pos[0][0],pos[0][1],pos.reduce((t,x)=>t+vv(x[1])*x[2].pick,0)/(100-ban),sub]);}}
  $('bans').innerHTML=bans.sort((a,b)=>b[2]-a[2]).slice(0,6).map(([r,d,,sub])=>row(r,d,sub,fmt(vv(d)),'pos')).join('')||none;
  $('bansh').textContent='Best bans';$('trapsh').textContent='Popular, but losing';
  const mv=Object.values(items.filter(([r,d])=>d.tr!=null&&d.pick>=1&&Math.abs(d.tr)>=.4&&!chance(d)).reduce((o,x)=>{const k=x[1].c;if(!o[k]||Math.abs(x[1].tr)>Math.abs(o[k][1].tr))o[k]=x;return o;},{})).sort((a,b)=>b[1].tr-a[1].tr);
  $('movers').innerHTML=[...mv.filter(x=>x[1].tr>0).slice(0,3),...mv.filter(x=>x[1].tr<0).slice(-3)].map(([r,d])=>row(r,d,`${rl(r)}${chLine(d)||itLine(d)||(s=>s&&s[0].toUpperCase()+s.slice(1))(pkShift(d))||(chance(d)?'Too small to be sure':`now ${d.t} in Emerald+ · ${fmt(d.score)}`)}`,`${d.tr>0?'↑':'↓'} ${fmt(d.tr)}`,d.tr>0?'pos':'neg')).join('')+(mv.length&&mv.length<4?`<li class="none">Everyone else moved too little since ${PP()} to be sure it isn't luck.</li>`:'')||'<li class="none">No big moves this patch.</li>';
  $('movh').textContent=`Moved most since ${PP()}`;
  $('movc').hidden=!!ARCH;
  // all roles: skip entries whose champions are already listed (the same change shows up in several roles), show the first six
  const seen=new Set(),nx=(ALL?ROLES.map(([r])=>r):[role]).flatMap(r=>(NEXT[r]||[]).map(x=>[r,...x])).filter(([r,c])=>{const ns=c.split(',').map(x=>x.trim());if(ns.every(n=>seen.has(n)))return false;ns.forEach(n=>seen.add(n));return true;});
  const NXL=ALL?6:99;
  $('next').innerHTML=nx.map(([r,c,t,kd],i)=>{const names=c.split(',').map(x=>x.trim()),one=names.length===1&&(DATA[r]||[]).some(d=>d.c===names[0]);
    const icon=names.length>1?`<span class="pstack">${names.slice(0,3).map(n=>pic(n)).join('')}</span>`:`<span class="pw">${names[0] in (META.nitems||{})?(META.nitems[names[0]]?`<img class="pic" src="${SITE}img/item/${META.nitems[names[0]]}.webp" alt="" width="64" height="64" loading="lazy" onerror="this.remove()">`:''):pic(names[0])}</span>`;
    const inner=`${icon}<span class="in"><b>${c}</b><small>${ALL&&one?RNm[r]+': ':''}${t}</small></span><span class="pill ${kd==='buff'?'pos':'neg'}">${kd}</span>`;
    return `<li${i>=NXL?' class="xtra"':''}>${one?`<button type="button" class="irow" ${ALL?`data-jr="${r}" data-jc="${names[0]}"`:`data-c="${names[0]}"`}>${inner}</button>`:`<div class="irow">${inner}</div>`}</li>`;}).join('');
  const nb=$('nxmore');nb.dataset.n=nx.length;nb.hidden=nx.length<=NXL;nb.textContent=$('next').classList.contains('all')?'Show fewer':`Show all ${nx.length}`;
  $('nextcap').innerHTML=NXLIVE()?`Live since ${META.next.date}, from the <a href="${SITE}patch/${META.next.patch}/">patch notes</a>. Not in these ${META.patch} numbers yet.`:`Patch ${META.next.patch} on ${META.next.date}, from the ${(META.notes||{})[META.next.patch]?`<a href="${SITE}patch/${META.next.patch}/">patch preview</a>`:'patch preview'}.`;
  if(NXLIVE())$('nexth').textContent=`Changed in ${META.next.patch}`;
  $('nextc').hidden=!!ARCH||!nx.length;
}
// chart layout: pick rate (x, log) against score (y) for the chosen rank and region
function renderChart(){if(!$('sv'))$('board').innerHTML=`<div class="card chart-card"><div class="chart-h"><b>Pick rate vs strength</b><span>Right = picked more, up = wins more. Bottom right are the traps. Tap a portrait to open it.</span></div><div class="fig" id="fig"><svg id="sv" role="img" aria-label="Pick rate against score"></svg></div></div>`;drawMap();}
function drawMap(){if(!DATA[role]||!$('sv'))return;
  const s=$('sv'),W=s.clientWidth,H=s.clientHeight;if(!W)return;
  const P=d=>(stat(d)||{}).pick,Y=d=>SV(d);
  const list=DATA[role].filter(d=>Y(d)!=null&&P(d)>0);
  const m={l:58,r:24,t:40,b:42},small=W<520;
  const x=p=>m.l+(Math.log(Math.max(.4,Math.min(26,p)))-Math.log(.4))/(Math.log(26)-Math.log(.4))*(W-m.l-m.r);
  const ymin=-4.6,ymax=4.2,y=v=>m.t+(ymax-Math.max(ymin,Math.min(ymax,v)))/(ymax-ymin)*(H-m.t-m.b);
  let g='';
  g+=`<rect x="${x(5)}" y="${y(0)}" width="${W-m.r-x(5)}" height="${y(ymin)-y(0)}" fill="var(--neg)" opacity=".07"/>`;
  g+=`<rect x="${x(5)}" y="${y(ymax)}" width="${W-m.r-x(5)}" height="${y(0)-y(ymax)}" fill="var(--pos)" opacity=".07"/>`;
  [-4,-2,0,2].forEach(v=>{g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" ${v===0?'stroke-width="1.5" stroke="var(--mut)"':''}/><text class="ax" x="${m.l-8}" y="${y(v)+4}" text-anchor="end">${v>0?'+':''}${v}</text>`;});
  (small?[1,5,20]:[.5,1,2,5,10,20]).forEach(p=>{g+=`<line x1="${x(p)}" x2="${x(p)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--line)" ${p===5?'stroke-dasharray="4 4" stroke="var(--mut)"':''}/><text class="ax" x="${x(p)}" y="${H-m.b+18}" text-anchor="middle">${p}%</text>`;});
  g+=`<text class="ax" x="${W-m.r}" y="${H-6}" text-anchor="end">Pick rate, ${DSRC()} (log scale)</text>`;
  g+=`<text class="ax" transform="translate(14 ${(m.t+H-m.b)/2}) rotate(-90)" text-anchor="middle">Score, ${VNM()}</text>`;
  g+=`<text class="q" x="${W-m.r}" y="${m.t-14}" text-anchor="end">↗ Strong and popular</text>`;
  g+=`<text class="q" x="${W-m.r}" y="${y(ymin)-8}" text-anchor="end">↘ Popular, losing</text>`;
  g+=`<text class="q" x="${m.l}" y="${m.t-14}">↖ Strong, rarely picked</text>`;
  // labels: every name that fits next to its portrait (right, left, above, below) without covering another label or portrait
  const boxes=[],lab={},RR0=small?9:12;
  const pri=list.slice().sort((a,b)=>(b.c===pick)-(a.c===pick)||Math.abs(Y(b))*Math.sqrt(P(b))-Math.abs(Y(a))*Math.sqrt(P(a)));
  const lim=small?12:999;
  pri.forEach(d=>{if(q&&!hit(d.c))return;if(d.c!==pick&&Object.keys(lab).length>=lim)return;
    const cx=x(P(d)),cy=y(Y(d)),w=d.c.length*6.6+4,r=(d.c===pick?RR0+5:RR0)+5;
    for(const [bx,by,side] of [[cx+r,cy-8,'r'],[cx-r-w,cy-8,'l'],[cx-w/2,cy-r-15,'t'],[cx-w/2,cy+r-1,'b']]){
      if(bx<m.l-6||bx+w>W-m.r+6||by<m.t-6||by+16>H-m.b+4)continue;
      if(boxes.some(b=>bx<b[0]+b[2]&&bx+w>b[0]&&by<b[1]+16&&by+16>b[1]))continue;
      if(list.some(o=>{if(o===d)return false;const ox=x(P(o)),oy=y(Y(o));return ox+RR0>bx&&ox-RR0<bx+w&&oy+RR0>by+2&&oy-RR0<by+14;}))continue;
      boxes.push([bx,by,w]);lab[d.c]=[side,bx,by,w];break;}});
  const RR=small?9:12;
  g+=`<defs><clipPath id="cc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>`;
  list.slice().sort((a,b)=>(a.c===pick)-(b.c===pick)||P(a)-P(b)).forEach(d=>{const t=tierOf(d)||'E',cx=x(P(d)),cy=y(Y(d)),on=d.c===pick,r=on?RR+5:RR;
    g+=`<g class="dot${on?' on':''}${hit(d.c)?'':' dim'}" data-c="${d.c}" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><title>${d.c} ${fmt(Y(d))}, ${P(d).toFixed(1)}% pick</title><circle r="${r+2.5}" fill="var(${on?'--acc':colT(t)})"/><image href="${IMGBASE}${slug(d.c)}.webp" x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" clip-path="url(#cc)" preserveAspectRatio="xMidYMid slice"/></g>`;});
  list.filter(d=>lab[d.c]).forEach(d=>{const on=d.c===pick,[side,bx,by,w]=lab[d.c],tx=side==='r'?bx:side==='l'?bx+w:bx+w/2;g+=`<text x="${tx.toFixed(1)}" y="${(by+12).toFixed(1)}"${side==='l'?' text-anchor="end"':side==='r'?'':' text-anchor="middle"'} style="font-weight:${on?700:600}">${d.c}</text>`;});
  s.innerHTML=g;
}
function renderGrade(){
  const sx=v=>(Math.max(-.2,Math.min(1,v))+.2)/1.2*100;
  $('grade').innerHTML=`<div class="gr h"><span></span><span>Grades follow win rate</span><span>Grades follow popularity</span><span class="cv">Win rates vs OP.GG</span></div>`+GRADE.map(([n,w,p,c])=>{const bar=(v,col)=>`<div class="gb"><span class="z" style="left:${sx(0)}%"></span><i style="left:${v<0?sx(v):sx(0)}%;width:${Math.abs(sx(v)-sx(0))}%;background:var(${col})"></i>${(()=>{const e=Math.max(sx(v),sx(0));const s=(v<0?"−":"")+Math.abs(v).toFixed(2);return e>62?`<em class="in" style="right:${100-e}%">${s}</em>`:`<em style="left:${e}%">${s}</em>`})()}</div>`;return `<div class="gr"><b>${n}</b>${bar(w,'--pos')}${bar(p,'--faint')}<span class="cv" style="text-align:right;font-variant-numeric:tabular-nums">${c==null?'n/a':c.toFixed(2)}</span></div>`;}).join('');
}
function openPanel(o){$('panel').classList.toggle('open',o&&narrow());$('scrim').classList.toggle('open',o&&narrow());}
let HEADR=PAGE==='board'?INIT_ROLE:null;
function swapHead(){   // role pages: put the shown role's header in place (title, points, art cards) and the tab title
  if(PAGE!=='board'||!TL.HEADS||role===HEADR||!TL.HEADS[role])return;const h=document.querySelector('header.band.head');if(!h)return;
  h.outerHTML=TL.HEADS[role][1];document.title=TL.HEADS[role][0];HEADR=role;}
function render(){
  if(!DATA[role]){ensureFull().then(()=>{if(DATA[role])render();});return;}
  swapHead();
  const list=DATA[role];
  if(!list.some(d=>d.c===pick&&tierOf(d)))pick=(list.find(d=>tierOf(d)==='Z')||list.find(d=>tierOf(d)==='S')||list[0]).c;
  renderControls();renderBoard();renderPanel();renderSide();drawMap();

}
function select(c,open){pick=c;try{history.replaceState(null,'',location.pathname+location.search+'#'+slug(c));}catch(e){}document.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===pick));document.querySelectorAll('.tv tbody tr').forEach(r=>r.classList.toggle('on',r.dataset.c===pick));renderPanel();drawMap();if(open)openPanel(true);}
function toggleGuide(o){const g=$('guide');o=o??g.hidden;g.hidden=!o;$('gbtn').setAttribute('aria-expanded',o);}
function setView(r,g){if(LIM())return;rank=r||rank;reg=g||reg;try{localStorage.setItem('tl-view',rank+'|'+reg);}catch(e){}if(sortK.startsWith('r_'))sortK='cur';syncURL();flipRender(render);}
function search(){
  q=$('q').value.trim().toLowerCase();
  if(q&&!ARCH&&CUR._meta.part)ensureFull().then(()=>{if($('q').value.trim())search();});
  const out=[];if(q)for(const [r,n] of ROLES)for(const d of (DATA[r]||[]))if(hit(d.c))out.push([r,n,d]);
  out.sort((a,b)=>(starts(a[2].c)?0:1)-(starts(b[2].c)?0:1)||b[2].pick-a[2].pick);
  $('res').innerHTML=out.slice(0,8).map(([r,n,d])=>{const t=tierOf(d)||d.t;return `<button type="button" data-jr="${r}" data-jc="${d.c}"><span class="rc">${pic(d.c,'pic xs')}${d.c}<span class="rr">${n}</span></span><span class="tg" style="--T:var(${colT(t)})">${t}</span></button>`;}).join('')||(q?'<button type="button" disabled>No match</button>':'');
  $('res').style.display=q?'block':'none';
  renderBoard();
}
/* motion (find-animation-opportunities, 20 Dec 2026): "Show all" fades the newly shown entries in, one after another */
const RMO=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function reveal(box,go){if(!box){go();return;}const S='.chip,.xchip,li',key=e=>e.dataset.c||e.textContent,vis=e=>e.getClientRects().length>0;const before=new Set([...box.querySelectorAll(S)].filter(vis).map(key));go();if(RMO())return;let i=0;[...box.querySelectorAll(S)].filter(e=>vis(e)&&!before.has(key(e))).forEach(e=>e.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:200,delay:Math.min(i++,10)*30,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}));}
document.addEventListener('click',e=>{
  if(DOC)return;
  const t=e.target;
  const st=t.closest('[data-star]');if(st){const c=st.dataset.star,on=!isMine(c);toggleMine(c);if(on&&!RMO())document.querySelectorAll('[data-star]').forEach(b=>{if(b.dataset.star===c&&b.getClientRects().length)b.animate([{transform:'scale(.8)'},{transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.7,.2,1)'});});return;}
  const ptb=t.closest('[data-ptab]');if(ptb){PTAB=ptb.dataset.ptab;const P0=$('panel');P0.querySelectorAll('[data-ptab]').forEach(b=>b.setAttribute('aria-selected',b===ptb));P0.querySelectorAll('.ptab').forEach(x=>x.hidden=x.dataset.pt!==PTAB);
    const tb=P0.querySelector('.ptabs');if(tb&&P0.scrollTop>tb.offsetTop-8)P0.scrollTop=tb.offsetTop-8;return;}
  if(t.closest('[data-ropen]')){reveal($('board'),()=>{RX=!RX;renderBoard();});return;}
  const sh=t.closest('[data-share]');if(sh){share(sh.dataset.share);return;}
  if(t.closest('#filt')){const b=$('bar'),o=!b.classList.contains('open');b.classList.toggle('open',o);$('filt').setAttribute('aria-expanded',o);return;}
  const pb=t.closest('[data-patch]');if(pb){setPatch(pb.dataset.patch);return;}
  const r=t.closest('[data-r]'),vr=t.closest('[data-rk],[data-rg]'),c=t.closest('[data-c]'),j=t.closest('[data-jr]');
  if(j){if(j.tagName==='A'){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();}$('q').value='';q='';$('q').blur();$('res').style.display='none';navRole(j.dataset.jr,j.dataset.jc);openPanel(true);showPick();return;}
  if(r){navRole(r.dataset.r);return;}
  if(t.closest('[data-go]')){e.preventDefault();if(mode==='chart'||mode==='counter')setMode('tiers');toBoard();return;}
  if(t.closest('#gbtn')){toggleGuide();return;}
  {const ce=t.closest('[data-cpe]');if(ce){CPE=ce.dataset.cpe;CPall=false;select(CPE,false);syncURL();renderCounter();const r_=$('cpres');if(r_)r_.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});return;}}
  if(t.closest('#cpmore')){CPall=!CPall;renderCounter();return;}
  {const cg=t.closest('[data-cpgo]');if(cg){CPE=cg.dataset.cpgo;CPall=false;setMode('counter');if(narrow())openPanel(false);toBoard();return;}}
  if(t.closest('#cpchange')){CPE='';syncURL();renderCounter();return;}
  if(t.closest('#nxmore')){reveal($('next'),()=>{const x=$('next'),all=!x.classList.contains('all'),b=$('nxmore');x.classList.toggle('all',all);b.setAttribute('aria-expanded',all);b.textContent=all?'Show fewer':`Show all ${b.dataset.n}`;});return;}
  if(t.closest('#xmore')){reveal($('xs'),()=>{const x=$('xs'),all=!x.classList.contains('all');x.classList.toggle('all',all);$('xmore').setAttribute('aria-expanded',all);$('xmore').textContent=all?'Show fewer':`Show all ${$('xmore').dataset.n||x.children.length+3}`;});return;}
  if(vr&&!vr.disabled){setView(vr.dataset.rk,vr.dataset.rg);return;}
  const md=t.closest('[data-mode]'),so=t.closest('[data-sort]');
  if(md){if(md.tagName==='A')e.preventDefault();setMode(md.dataset.mode);if(md.tagName==='A')toBoard();return;}
  if(so){const c=so.dataset.sort;if(sortK===c)sortD=-sortD;else{sortK=c;sortD=c==='c'?1:-1;}renderBoard();return;}
  if(c){select(c.dataset.c,true);if(!c.closest('#board,#panel'))showPick();return;}
  if(t.id==='x'||t.id==='scrim'){openPanel(false);return;}
  if(t.id==='sincex'){$('since').hidden=true;return;}
  if(!t.closest('.search'))$('res').style.display='none';
  if(!t.closest('#bar'))toggleGuide(false);
});
document.addEventListener('keydown',e=>{if(DOC)return;if(e.key==='/'&&document.activeElement!==$('q')&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();$('q').classList.add('kb');$('q').focus();return;}if(e.key==='Escape'){openPanel(false);$('res').style.display='none';toggleGuide(false);}});
if(!DOC){$('patchsel').addEventListener('change',e=>setPatch(e.target.value));
$('q').addEventListener('input',search);
// open the search field toward the side with room (see .search.sl)
$('q').addEventListener('blur',()=>$('q').classList.remove('kb'));$('q').addEventListener('focus',()=>{const s=$('q').closest('.search');if(s)s.classList.toggle('sl',s.getBoundingClientRect().right<360);});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('res').querySelector('[data-jr]');if(b)b.click();}});}
async function loadPatches(){try{const r=await fetch(SITE+'data/patches.json',{cache:'no-cache'});const j=await r.json();
  $('patchsel').innerHTML=j.patches.map(p=>`<option value="${p.patch===META.patch?'':p.patch}">Patch ${p.patch}</option>`).join('');
  const want=new URLSearchParams(location.search).get('patch');if(want&&want!==META.patch)setPatch(want);}catch(e){}}
async function setPatch(p){
  if(!p||p===META.patch){DATA=CUR;ARCH=null;}else{try{const r=await fetch(SITE+'data/'+p+'.json');if(!r.ok)throw 0;DATA=await r.json();ARCH=DATA._meta;}catch(e){DATA=CUR;ARCH=null;}}
  $('patchsel').value=ARCH?ARCH.patch:'';
  const u=new URL(location.href);if(ARCH)u.searchParams.set('patch',ARCH.patch);else u.searchParams.delete('patch');try{history.replaceState(null,'',u);}catch(e){}
  document.body.classList.toggle('archived',!!ARCH);setLegend();
  {const h1=document.querySelector('.head.home h1');if(h1){if(!h1.dataset.cur)h1.dataset.cur=h1.textContent;h1.textContent=ARCH?`Patch ${ARCH.patch}, archived`:h1.dataset.cur;}}
  $('arch').hidden=!ARCH;
  if(ARCH)$('arch').innerHTML=`<span>You're looking at <b>patch ${ARCH.patch}</b>${ARCH.kind==='limited'?' (Global Emerald+ only, older patches keep less data)':''}.</span><button type="button" data-patch="">Back to ${META.patch}</button>`;
  if(!DATA[role].some(d=>d.c===pick))pick=null;
  render();
}
const isRole=h=>ROLES.some(([k])=>k===h);
const roleFromPath=()=>{const m=location.pathname.match(/\/(top|jungle|mid|adc|support)\/(?:[a-z0-9]+\/?)?$/);return m?m[1]:null;};
const champFromHash=()=>{const h=decodeURIComponent(location.hash.slice(1)).toLowerCase();const d=(DATA[role]||[]).find(x=>slug(x.c)===h);return d?d.c:null;};
function navRole(r,champ){
  // champion pages load the role page. Role pages switch in place and swap in that role's header from TL.HEADS (swapHead in
  // render), so the address, list and header always match without a page load (Marvin, 6 Dec 2026). A counter enemy belongs to
  // the old role, so it stays behind.
  if(PAGE==='champ'||(PAGE==='board'&&!TL.HEADS&&r!==roleFromPath())){const sp=new URLSearchParams(location.search);if(r!==roleFromPath())sp.delete('vs');const q=sp.toString();location.href=SITE+r+'/'+(q?'?'+q:'')+(champ?'#'+slug(champ):'');return;}
  if(PAGE==='board'&&r!==role){const sp=new URLSearchParams(location.search);sp.delete('vs');const q=sp.toString();role=r;pick=champ||null;try{history.pushState(null,'',SITE+r+'/'+(q?'?'+q:'')+(champ?'#'+slug(champ):''));}catch(e){}render();return;}
  role=r;pick=champ||null;
  if(PAGE==='home'){try{history.replaceState(null,'',SITE+location.search+'#'+(champ?slug(champ):r));}catch(e){}render();return;}
  const url=SITE+r+'/'+location.search+(champ?'#'+slug(champ):'');try{history.pushState(null,'',url);}catch(e){try{history.replaceState(null,'','#'+(champ?slug(champ):r));}catch(e2){}}render();}
function fromURL(){mode=urlMode();{const uv=urlView();if(uv)[rank,reg]=uv;}const h=location.hash.slice(1);role=roleFromPath()||(isRole(h)?h:null)||role;if(!DATA[role]){ensureFull().then(()=>{if(DATA[role])fromURL();});return;}
  let c=champFromHash();
  // homepage: a #champion link can belong to another role than the one remembered; look it up once every role is loaded
  if(!c&&PAGE==='home'&&h&&!isRole(h)){
    if(CUR._meta.part&&!ARCH){ensureFull().then(()=>{if(!CUR._meta.part)fromURL();else render();});return;}
    const want=decodeURIComponent(h).toLowerCase(),r=ROLES.map(([k])=>k).find(k=>(DATA[k]||[]).some(x=>slug(x.c)===want));if(r){role=r;c=champFromHash();}}
  {const vs=new URLSearchParams(location.search).get('vs'),e=vs&&(DATA[role]||[]).find(x=>slug(x.c)===vs);CPE=mode==='counter'&&e?e.c:(mode==='counter'?CPE:'');}
  pick=c||(mode==='counter'&&CPE?CPE:PAGE==='champ'&&INIT_CHAMP?INIT_CHAMP:pick);   // a shared counter link shows the enemy's card, like a tap does
  render();}
// Back and Forward: restore that address's patch first (an archive and the current patch can sit in the same history), then role, champion and layout
addEventListener('popstate',()=>{if(!$('board'))return;const want=new URLSearchParams(location.search).get('patch')||'';if(want!==(ARCH?ARCH.patch:''))setPatch(want).then(fromURL);else fromURL();});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(isRole(h)){navRole(h);return;}const c=champFromHash();if(c&&c!==pick)select(c,false);});
$('theme').addEventListener('click',()=>{const r=document.documentElement;const dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;const next=dark?'light':'dark';r.dataset.theme=next;try{localStorage.setItem('tl-theme',next);}catch(e){}const m=document.querySelector('meta[name=theme-color]');if(m)m.content=next==='dark'?'#0b0c0f':'#f5f6f8';});
// smooth open and close for expandable parts (details.sm-d, content in one .dc box); instant with reduced motion
document.addEventListener('click',e=>{const sm=e.target.closest('details.sm-d>summary');if(!sm)return;const d=sm.parentElement,c=d.querySelector(':scope>.dc');
  if(!c||matchMedia('(prefers-reduced-motion: reduce)').matches)return;e.preventDefault();if(d._a){d._a.cancel();d._a=null;}
  if(d.open&&!d.classList.contains('closing')){d.classList.add('closing');const h=c.offsetHeight;d._a=c.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:200,easing:'cubic-bezier(.4,0,.2,1)'});d._a.onfinish=()=>{d.open=false;d.classList.remove('closing');d._a=null;};}
  else{d.classList.remove('closing');d.open=true;const h=c.offsetHeight;d._a=c.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'});d._a.onfinish=()=>{d._a=null;};}});
if(PAGE==='patch'){
// patch notes page: mark the champions you starred on the tier list
const mine=[...document.querySelectorAll('.pn-ix[data-pc]')].filter(a=>MINE.some(m=>m===a.dataset.pc||m.endsWith('|'+a.dataset.pc)));
mine.forEach(a=>a.classList.add('mine'));
// the address bar always holds a link that previews right in chats: index entries open the change's own page, and
// in-page jumps (#champions, #items) scroll without adding #something to the address
const goCard=(el,smooth=true)=>{const fits=el.offsetHeight<innerHeight*.75;el.scrollIntoView({behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto',block:fits?'center':'start'});
  if(el.classList.contains('pn-c')){el.classList.remove('pn-hit');void el.offsetWidth;el.classList.add('pn-hit');}};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey)return;const el=document.getElementById(a.getAttribute('href').slice(1));if(!el)return;e.preventDefault();goCard(el);});
// index links point at each change's own page (/patch/<p>/<id>/, shareable). On this page they just scroll to the card and
// put that link in the address bar, no reload; Back walks through the cards you jumped to.
// relative links and images would resolve against the new address after pushState, so make them absolute once first
let absDone=false;const absUrls=()=>{if(absDone)return;absDone=true;document.querySelectorAll('a[href]').forEach(x=>{if(!x.getAttribute('href').startsWith('#'))x.setAttribute('href',x.href);});document.querySelectorAll('img[src]').forEach(x=>x.setAttribute('src',x.src));};
const cardOf=u=>{try{const x=new URL(u,location.href),m=x.pathname.match(/\/patch\/([\d.]+)\/([^/]+)\/?$/);return m&&x.pathname.includes('/patch/'+(document.body.dataset.np||m[1])+'/')?document.getElementById(m[2]):null;}catch(e){return null;}};
document.addEventListener('click',e=>{const a=e.target.closest('a.pn-ix');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;const el=cardOf(a.href);if(!el)return;e.preventDefault();absUrls();try{history.pushState(null,'',a.href);}catch(x){}goCard(el);});
addEventListener('popstate',()=>{const el=cardOf(location.href);if(el)goCard(el);else scrollTo({top:0,behavior:'smooth'});});
// a change's own page (/patch/<p>/<champion>/) opens at its card
if(INIT_CHAMP&&!location.hash){const el=document.getElementById(INIT_CHAMP);if(el){el.classList.add('pn-focus');requestAnimationFrame(()=>goCard(el,false));}}
// "Copy link" on each card: the change's own page, so chats show that change. Phones get the share sheet.
document.addEventListener('click',e=>{const b=e.target.closest('.pn-share');if(!b)return;const u=b.dataset.u,lab=b.textContent,done=t=>{b.textContent=t;setTimeout(()=>b.textContent=lab,1600);};
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({title:b.dataset.t,url:u}).catch(()=>{});return;}
  (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>done('Copied'),()=>{b.title=u;done('Copy failed, link in tooltip');});});
// every starred champion gets an answer: changed here (link to its card), or no listed change; a preview says it has no ranked games yet
{const el=$('pnmine'),star=[...new Set(MINE.map(m=>m.split('|').pop()))];
 if(el&&star.length){const ch=new Map(mine.map(a=>[a.dataset.pc,a])),yes=star.filter(c=>ch.has(c)),no=star.filter(c=>!ch.has(c)),pv=el.dataset.st!=='live';
  el.hidden=false;
  // a changed core item counts too: the item cards list who has it in a core build (not starter items)
  const itm=c=>[...document.querySelectorAll('article.pn-c[id^="i-"]')].filter(a=>{const u=a.querySelector('.pn-ul');return u&&/^Core/.test(u.textContent)&&[...a.querySelectorAll('.pn-f')].some(f=>f.getAttribute('aria-label')===c);}).map(a=>`<a href="#${a.id}">${a.querySelector('h3').textContent}</a>`);
  const viaItem=no.filter(c=>itm(c).length),none=no.filter(c=>!itm(c).length);
  el.hidden=false;
  el.innerHTML=`★ Your starred champions: ${yes.length?yes.map(c=>`<a href="${ch.get(c).getAttribute('href')}">${c}</a>`).join(', ')+(yes.length>1?' are':' is')+' changed here.':'none of them is changed here.'}${viaItem.map(c=>` ${c} isn't, but its core item ${itm(c).join(' and ')} is.`).join('')}${none.length?` No listed change for ${none.join(', ')}.`:''}${pv?` This is a preview, so there are no ranked games for ${el.dataset.p} yet.`:''}`;}}
}else if(PAGE==='method'){
// worked example (update.py worked_example): every step with the real numbers, so the method is not just a list of rules
{const x=META.example,el=$('wex');if(el){if(!x){el.closest('section').hidden=true;}else{
  const RNx={top:'Top',jungle:'Jungle',mid:'Mid',adc:'ADC',support:'Support'}[x.role],f=fmt,f2=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2),rg=Object.entries(x.regs).map(([k,v])=>`${k.toUpperCase()} ${f(v)}`).join(', ');
  const zmiss=[x.score<1.8?`a score of +1.8 (it has ${f(x.score)})`:'',x.z<1.6?`1.6 spreads (it has ${x.z.toFixed(2)})`:'',...Object.entries(x.regs).filter(([,v])=>v<1.5).map(([k,v])=>`${k.toUpperCase()} at +1.5 (it has ${f(v)})`),x.pick<2?'2% pick':''].filter(Boolean);
  el.innerHTML=[
   `<b>Win rate.</b> ${x.c} (${RNx}) wins ${x.win.toFixed(2)}% of ${x.n.toLocaleString('en-US')} Global Emerald+ games on OP.GG. The average ${RNx} pick wins ${x.avg.toFixed(2)}% (weighted by how often each is picked), so the raw gap is ${f2(x.raw)} points.`,
   `<b>Sample size.</b> A gap from few games is pulled toward 0, because a few hundred games can swing it by 2 points on luck alone.${x.keep!=null?` With this many games ${x.c} keeps ${Math.round(x.keep*100)}% of it:`:''} ${f2(x.alone)}.`,
   x.prior!=null?`<b>Last patch.</b> Riot didn't change ${x.c} this patch, so last patch's games count too: there it stood at ${f2(x.prior)}. Both together, weighted by how sure each is: ${f2(x.score+x.pen)}.`:'',
   `<b>One-tricks.</b> ${x.pen?`It is picked in only ${x.pick.toFixed(1)}% of games, so ${f(x.pen)} comes off, an estimate of how much its mains flatter it.`:`It is picked in ${x.pick.toFixed(1)}% of games, over 2%, so nothing comes off for one-tricks.`} Score: <b>${f(x.score)}</b> on the site (${f2(x.score)}, ±${x.se.toFixed(1)}).`,
   `<b>Letter.</b> ${RNx} scores spread out by ${x.sd.toFixed(2)} points in Emerald+, so ${f2(x.score)} is ${x.z.toFixed(2)} spreads above average. S starts at 1.25 spreads when every region is above average too (${rg}).${x.tier==='Z'?' It also clears every outlier line (+1.8, 1.6 spreads, every region at +1.5, 2% pick):':zmiss.length?` Outlier (Z) would also need ${zmiss.join(', ')}.`:''} Result: <b>${x.tier}</b>.`
  ].filter(Boolean).map(s=>`<li>${s}</li>`).join('');}}}
$('sites').innerHTML=SITES.map(s=>`<tr><td data-l="Site"><b>${s[1]?`<a href="${s[1]}" rel="noopener">${s[0]}</a>`:s[0]}</b></td><td data-l="Home">${s[2]}</td><td data-l="Read">${s[3]}</td><td data-l="Verdict">${s[4]}</td></tr>`).join('');
{const b=META.backtest;$('btline').innerHTML=`<b>Check:</b> for the ${b.n} champion-role pairs that were not changed this patch, last patch's numbers line up with this patch's at r = ${b.r.toFixed(2)} (1 = perfect). ${(()=>{const d=b.mse_raw-b.mse_shrunk,g=`average squared gap ${b.mse_shrunk} vs ${b.mse_raw} unpulled, most of it this patch's own sampling noise`;return Math.abs(d)<.01?`Pulling last patch toward zero first barely changed how well it predicts (${g}), because last patch had so many games.`:d>0?`Pulling last patch toward zero first made it a better guess (${g}).`:`Pulling last patch toward zero first made it a slightly worse guess this time (${g}).`;})()}${b.cover!=null?` And the ± range: ${b.cover}% of them landed inside last patch's range. With nothing but luck moving them that would be about 90%, so the rest is real movement from item changes and the meta, which no ± can see coming.`:''}`;}
renderGrade();
}else{
new ResizeObserver(()=>{if(mode==='chart')drawMap();}).observe($('board'));
addEventListener('resize',fitStrip);if(document.fonts)document.fonts.ready.then(fitStrip);
function setLegend(){$('legend').innerHTML=`<span class="k" title="Few games, so the score could be off"><b class="lowsc">Grey score</b> = few games</span><span class="k" title="The score clearly moved since ${PP()}"><b class="tri up">↑</b><b class="tri dn">↓</b> = moved since ${PP()}</span>${NX().patch&&Object.values(NX().roles||{}).some(a=>a&&a.length)?`<span class="k" title="${NXLIVE()?`Buff or nerf in ${NX().patch}, live since ${NX().date}; not in these numbers yet`:`Buff or nerf coming in ${NX().patch} (${NX().date})`}"><span class="nxp buff"><svg viewBox="0 0 10 10" aria-hidden="true">${BDG.buff}</svg>${NX().patch}</span> = ${NXLIVE()?`changed in ${NX().patch}, not counted yet`:`buff or nerf on ${NX().date}`}</span>`:''}<span class="k" title="Picked a lot, still losing"><span class="bdg trap"><svg viewBox="0 0 10 10" aria-hidden="true">${BDG.trap}</svg></span> = popular but losing</span>`;}setLegend();
/* long names: shrink only when the name really does not fit (unslop 20 Dec 2026; was: every name with 10+ letters) */function fitNames(){document.querySelectorAll('.chip:not(.big) .nmt').forEach(e=>{e.classList.remove('l1','l2');if(e.scrollWidth>e.clientWidth+1){e.classList.add('l1');if(e.scrollWidth>e.clientWidth+1){e.classList.replace('l1','l2');}}});}{const bd=$('board');if(bd){new MutationObserver(fitNames).observe(bd,{childList:true,subtree:true});}addEventListener('resize',fitNames);if(document.fonts)document.fonts.ready.then(fitNames);}
{const bd=$('board');if(bd)new ResizeObserver(()=>document.documentElement.style.setProperty('--bh',Math.max(bd.offsetHeight,400)+'px')).observe(bd);}
{const bar=$('bar'),setH=()=>document.documentElement.style.setProperty('--barh',(getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0)+'px');new ResizeObserver(()=>{setH();fitTable();$('q').placeholder=$('q').clientWidth<190?'Search':'Find a champion';}).observe(bar);setH();addEventListener('resize',fitTable);}
role=INIT_ROLE;
// the homepage always opens like a first visit (Top); #adc in the address picks a role. Drop the old remembered role.
try{localStorage.removeItem('tl-role');}catch(e){}
fromURL();
if(location.hash==='#board-sec')$('board-sec').scrollIntoView();
syncURL();
sinceVisit();
loadPatches();
setTimeout(()=>('requestIdleCallback' in window?requestIdleCallback:setTimeout)(()=>ensureFull()),1500);
}
}
