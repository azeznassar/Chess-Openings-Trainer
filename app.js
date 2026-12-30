{
const $=i=>document.getElementById(i), F='abcdefgh';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pic=p=>`<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#${p}"/></svg>`;
const PN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}, VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const pkey=fen=>fen.split(' ').slice(0,3).join(' '); // ignores en passant, so transpositions still match
const cap=s=>s==='w'?'White':'Black', opp=s=>s==='w'?'b':'w';

// ---------- opening book ----------
for(const o of OPENINGS){
  o.book={};
  const parse=m=>m.split('\n').map(r=>{const i=r.indexOf('|');return{san:r.slice(0,i),note:r.slice(i+1)}});
  const main=parse(o.lines[0].m);
  o.lines.forEach((l,li)=>{
    l.mv=[...(l.at?main.slice(0,l.at):[]),...parse(l.m)]; l.id=o.id+'/'+l.n;
    const g=new Chess();
    for(const m of l.mv){const k=pkey(g.fen()),r=g.move(m.san);m.from=r.from;m.to=r.to;(o.book[k]=o.book[k]||[]).push({...m,li})}
  });
}
const BOTS=[['Pebble · beginner',0,1,.35],['Nettle · casual',0,3,.1],['Magpie · improving',4,5,0],['Harrier · club',9,8,0],['Kea · strong',15,11,0],['Taniwha · full strength',20,16,0]];

// ---------- saved progress (this browser only) ----------
let db={prog:{},set:{}};
try{const d=JSON.parse(localStorage.getItem('bookmove1'));if(d&&d.prog)db=d}catch(e){}
const set=Object.assign({lvl:1,sty:'book',show:true,evs:true,snd:true},db.set);
const save=()=>{db.set=set;try{localStorage.setItem('bookmove1',JSON.stringify(db))}catch(e){}};

// ---------- engine: Stockfish in a worker, with a tiny fallback ----------
const E={w:null,q:[],cur:null,dead:false,tries:0};
function boot(){
  if(E.w||E.dead)return;
  const src=E.tries++;
  try{
    if(src===0)E.w=new Worker('stockfish.js');
    else if(src===1)E.w=new Worker(URL.createObjectURL(new Blob(["importScripts('https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js')"],{type:'text/javascript'})));
    else{E.dead=true;pump();return}
  }catch(e){E.w=null;boot();return}
  const w=E.w,fail=()=>{if(E.w!==w)return;clearTimeout(t);w.terminate();E.w=null;E.ready=false;boot()};
  const t=setTimeout(fail,20000);
  w.onerror=e=>{e.preventDefault&&e.preventDefault();fail()};
  w.onmessage=({data})=>{
    const s=String(data);
    if(s==='uciok'){clearTimeout(t);E.ready=true;if(E.cur){E.q.unshift(E.cur);E.cur=null}pump();return}
    const j=E.cur;if(!j)return;
    const m=s.match(/ score (cp|mate) (-?\d+)/);
    if(m){const v=m[1]==='cp'?+m[2]:(+m[2]>0?10000-m[2]:-10000-m[2]);j.cp=j.fen.includes(' w ')?v:-v}
    if(s.startsWith('bestmove')){E.cur=null;j.done({best:s.split(' ')[1],cp:j.cp});pump()}
  };
  w.postMessage('uci');
}
function pump(){
  if(E.cur||!E.q.length)return;
  if(E.dead){const j=E.q.shift();setTimeout(()=>{j.done(tiny(j));pump()},30);return}
  if(!E.ready)return;
  const j=E.cur=E.q.shift(),p=x=>E.w.postMessage(x);
  p('setoption name Skill Level value '+(j.skill??20));p('position fen '+j.fen);
  p('go depth '+(j.depth||12)+' movetime '+(j.ms||350)+(j.only?' searchmoves '+j.only.join(' '):''));
}
const analyse=(fen,o={})=>new Promise(done=>{E.q.push({fen,done,...o});boot();pump()});
function clearQ(){E.q.forEach(j=>j.done({}));E.q=[];if(E.cur&&E.ready)E.w.postMessage('stop')}
function tiny({fen,only}){ // two-ply material search, only if the worker cannot load
  const g=new Chess(fen),v=m=>m.captured?VAL[m.captured]:0;let best,bs=-99;
  for(const m of g.moves({verbose:true})){const u=m.from+m.to+(m.promotion||'');if(only&&!only.includes(u))continue;
    g.move(m);let s=v(m)+Math.random()*.4;if(g.in_checkmate())s=99;else{let r=0;for(const x of g.moves({verbose:true}))r=Math.max(r,v(x));s-=r}g.undo();
    if(s>bs){bs=s;best=u}}
  return{best};
}

// ---------- state ----------
const S={o:OPENINGS[0],li:0,mode:'learn',side:'w',flip:false,g:new Chess(),h:[],view:0,tok:0,miss:0,tries:0,adv:null,msg:null,sel:null,over:null,ev:null,reveal:false,think:false};
const L=()=>S.o.lines[S.li], live=()=>S.view===S.h.length, mine=()=>S.g.turn()===S.side&&!S.over;
const exp=()=>S.mode==='play'?null:L().mv[S.h.length];
const bookAt=()=>{const b=S.o.book[pkey(S.g.fen())]||[];return[...b].sort((a,c)=>(c.li===S.li)-(a.li===S.li))};

function open(o,li=0,mode=S.mode,keep){
  S.o=o;S.li=Math.min(li,o.lines.length-1);S.mode=mode;S.side=o.side;S.flip=S.side==='b';
  begin();
  if(location.hash.slice(1)!==o.id){try{history.replaceState(null,'','#'+o.id)}catch(e){location.hash=o.id}}
}
function begin(sans=[]){
  S.tok++;clearQ();S.g=new Chess();S.h=[];S.miss=S.tries=0;S.over=null;S.ev=null;S.reveal=false;S.think=false;S.left=false;S.done=false;$('promo').hidden=true;
  for(const s of sans)push(s,true);
  S.view=S.h.length;S.sel=null;S.adv=null;S.msg=null;head();turn();
}
function push(mv,quiet){
  const bk=(S.o.book[pkey(S.g.fen())]||[]),r=S.g.move(mv);if(!r)return null;
  const b=bk.find(x=>x.san===r.san);
  S.h.push({san:r.san,from:r.from,to:r.to,color:r.color,fen:S.g.fen(),book:!!b,note:b&&(bk.find(x=>x.san===r.san&&x.li===S.li)||b).note});
  S.view=S.h.length;S.sel=null;S.reveal=false;S.tries=0;
  if(!quiet)beep(r.captured?'x':'m');
  return S.h[S.h.length-1];
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function turn(){ // called whenever the position changes
  const tok=S.tok,ok=()=>tok===S.tok;
  S.adv=null;S.think=false;
  if(S.mode!=='play'){
    const m=exp();
    if(!m){finish();draw();return}
    if(m.san&&S.g.turn()===S.side){if(S.mode==='learn')S.adv=m;draw();return}
    draw();await wait(S.h.length?650:500);if(!ok())return;
    push(m.san);turn();return;
  }
  if(S.g.game_over()){
    S.over=S.g.in_checkmate()?(S.g.turn()===S.side?'lost':'won'):S.g.in_stalemate()?'stalemate':S.g.insufficient_material()?'nomat':S.g.in_threefold_repetition()?'rep':'fifty';draw();return}
  const fen=S.g.fen(),bk=bookAt();
  if(S.g.turn()===S.side){
    if(bk.length)S.adv={...bk[0],kind:'book',all:bk};
    draw();
    S.pre=analyse(fen);const a=await S.pre;if(!ok()||S.g.fen()!==fen)return;
    if(a.cp!=null)S.ev=a.cp;S.best=a.best;
    if(!bk.length&&S.o.setup&&S.side===S.o.side){
      const plan=S.o.setup.split(' '),legal=S.g.moves({verbose:true}).map(m=>m.from+m.to),only=plan.filter(u=>legal.includes(u));
      // the listed squares only make sense for pieces still on their setup path
      const sg=S.side==='w'?1:-1;
      // walk the plan in order and take the first step the engine does not dislike
      if(S.h.length<40)for(const u of only){const b=await analyse(fen,{only:[u],ms:200});if(!ok()||S.g.fen()!==fen)return;
        if(a.cp==null||b.cp!=null&&(a.cp-b.cp)*sg<=60){S.adv={from:u.slice(0,2),to:u.slice(2,4),san:sanOf(u),kind:'setup'};break}}
    }
    draw();return;
  }
  // bot to move
  S.think=true;draw();
  const [,skill,depth,rnd]=BOTS[set.lvl],t0=Date.now();
  let mv,uniq=[...new Set(bk.map(b=>b.san))];
  const stay=set.sty==='book'||(S.h.length<2?Math.random()<.75:Math.random()<.7);
  if(uniq.length&&stay)mv=uniq[Math.random()*uniq.length|0];
  else if(Math.random()<rnd){const all=S.g.moves();mv=all[Math.random()*all.length|0]}
  else{const a=await analyse(fen,{skill,depth,ms:set.lvl>4?900:400});if(!ok())return;mv=a.best?sanOf(a.best):S.g.moves()[0]}
  await wait(Math.max(0,600-(Date.now()-t0)));if(!ok())return;
  push(mv);turn();
}
function sanOf(u){const g=new Chess(S.g.fen()),r=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});return r?r.san:''}

function tryMove(from,to,promotion){
  if(!live()||!mine()||S.done)return false;
  const ms=S.g.moves({square:from,verbose:true}).filter(m=>m.to===to);
  if(!ms.length)return false;
  if(ms[0].promotion&&!promotion){promo(from,to);return true}
  const m=promotion?ms.find(x=>x.promotion===promotion):ms[0];
  if(S.mode!=='play'){
    const e=exp();
    if(m.san!==e.san){
      S.tries++;S.miss++;S.sel=null;beep('b');
      const reveal=S.mode==='learn'||S.tries>1;if(reveal){S.reveal=true;S.adv=e}
      S.msg={t:m.san+' is legal, but not the book move',p:reveal?`This line plays ${e.san}. ${e.note}`:'Try once more. Think about the plan of this opening.'};
      draw();const el=$('sq').querySelector(`[data-s=${to}]`);el.classList.add('bad');setTimeout(()=>el.classList.remove('bad'),450);
      return true}
    S.msg=null;push(m.san);turn();return true}
  const bk=S.adv&&S.adv.kind==='book'?S.adv:null,pre=S.pre,tok=S.tok;
  S.msg=null;const e=push(m.san);
  if(bk&&!e.book)S.msg={t:'You left the book with '+e.san,p:`The opening plays ${bk.san}. ${bk.note||''} Take it back, or play on from here.`};
  if(!e.book&&pre){const fen=S.g.fen(),over=S.g.game_over();
    if(!over)analyse(fen).then(async b=>{const a=await pre;if(tok!==S.tok||a.cp==null||b.cp==null)return;
      const loss=(a.cp-b.cp)*(S.side==='w'?1:-1),c=v=>Math.max(-900,Math.min(900,v)),l=Math.min(loss,(c(a.cp)-c(b.cp))*(S.side==='w'?1:-1));
      e.q=l>250?'??':l>130?'?':l>70?'?!':'';e.better=l>70&&a.best?a.best:null;
      if(e.q&&!S.msg){const g=new Chess(S.h[S.h.indexOf(e)-1]?.fen),r=g.move({from:a.best.slice(0,2),to:a.best.slice(2,4),promotion:a.best[4]});
        S.msg={t:`${e.san} was ${({'??':'a blunder','?':'a mistake','?!':'inaccurate'})[e.q]}`,p:r?`${r.san} was stronger.`:''}}
      S.ev=b.cp;draw()})}
  turn();return true;
}
function finish(){
  if(S.done)return;S.done=true;const p=db.prog[L().id]=db.prog[L().id]||{};
  if(S.mode==='learn')p.l=1;else{p.d=(p.d||0)+1;if(!S.miss)p.m=1}
  save();list();lines();beep('w');
}
function takeBack(){
  let n=S.h.length;if(!n)return;
  if(S.h[n-1].color!==S.side)n--;n--; // back to the player's previous decision
  if(n<0)n=0;
  const s=S.h.slice(0,n).map(x=>x.san),miss=S.miss;begin(s);S.miss=miss;
}

// ---------- drawing ----------
const xy=s=>{let x=F.indexOf(s[0]),y=8-s[1];return S.flip?[7-x,7-y]:[x,y]};
let built=null;const els=new Map();
function squares(){
  if(built===S.flip)return;built=S.flip;let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const fx=S.flip?7-x:x,r=S.flip?y+1:8-y,s=F[fx]+r;
    h+=`<button data-s="${s}" tabindex="${x||y!==7?-1:0}" class="${(fx+r)%2?'d':''}">${x?'':`<small class="r">${r}</small>`}${y<7?'':`<small class="f">${F[fx]}</small>`}</button>`}
  $('sq').innerHTML=h;
}
const place=(el,s)=>{const[x,y]=xy(s);el.style.transform=`translate(${x*100}%,${y*100}%)`};
const NS='http://www.w3.org/2000/svg';
function pieces(g){
  const want=new Map();for(let r=1;r<9;r++)for(const f of F){const p=g.get(f+r);if(p)want.set(f+r,p.color+p.type)}
  const next=new Map(),free=[];
  for(const[s,e]of els)if(want.get(s)===e.dataset.p){next.set(s,e);want.delete(s)}else free.push([s,e]);
  for(const[s,p]of want){
    let bi=-1,bd=99;free.forEach(([q,e],i)=>{if(e.dataset.p!==p)return;const d=Math.abs(F.indexOf(q[0])-F.indexOf(s[0]))+Math.abs(q[1]-s[1]);if(d<bd){bd=d;bi=i}});
    let e;if(bi>=0)e=free.splice(bi,1)[0][1];else{e=document.createElementNS(NS,'svg');e.setAttribute('viewBox','0 0 40 40');e.dataset.p=p;const u=document.createElementNS(NS,'use');u.setAttribute('href','#'+p);e.append(u);$('pcs').append(e)}
    next.set(s,e)}
  free.forEach(([,e])=>e.remove());els.clear();for(const[s,e]of next){els.set(s,e);place(e,s)}
}
function shown(){return S.view?new Chess(S.h[S.view-1].fen):new Chess()}
const tip=()=>live()&&mine()&&!S.done&&S.adv&&(S.mode!=='play'||set.show||S.reveal)?S.adv:null;
function draw(){
  squares();const g=shown();pieces(g);
  const last=S.view&&S.h[S.view-1],a=tip(),dots=S.sel&&live()?S.g.moves({square:S.sel,verbose:true}).map(m=>m.to):[];
  for(const b of $('sq').children){const s=b.dataset.s,p=g.get(s),c=b.classList;
    c.toggle('last',!!last&&(last.from===s||last.to===s));c.toggle('nx',!!a&&(a.from===s||a.to===s));c.toggle('sel',S.sel===s);
    c.toggle('dot',dots.includes(s));c.toggle('has',!!p);c.toggle('chk',!!p&&p.type==='k'&&p.color===g.turn()&&g.in_check());
    b.setAttribute('aria-label',s+(p?`, ${cap(p.color).toLowerCase()} ${PN[p.type]}`:'')+(a&&a.from===s?', move this piece':a&&a.to===s?', next move goes here':''))}
  if(a){const[x1,y1]=xy(a.from),[x2,y2]=xy(a.to),dx=x2-x1,dy=y2-y1,n=Math.hypot(dx,dy),ux=dx/n,uy=dy/n,ex=x2+.5-ux*.1,ey=y2+.5-uy*.1,bx=ex-ux*.38,by=ey-uy*.38;
    $('ar').innerHTML=`<path d="M${x1+.5+ux*.3} ${y1+.5+uy*.3}L${bx} ${by}" stroke="#d9480f" stroke-width=".15" stroke-linecap="round"/><path d="M${ex} ${ey}L${bx-uy*.24} ${by+ux*.24}L${bx+uy*.24} ${by-ux*.24}Z" fill="#d9480f"/>`}
  else $('ar').innerHTML='';
  bars(g);coach();moves();
  const T=L().mv.length;$('bar').firstElementChild.style.width=S.mode==='play'?'0':S.h.length/T*100+'%';
  const ev=$('ev');ev.hidden=S.mode!=='play'||!set.evs||E.dead;ev.classList.toggle('f',S.flip);
  const v=S.over==='won'||S.over==='lost'?((S.over==='won')===(S.side==='w')?1e4:-1e4):S.ev||0;ev.firstElementChild.style.height=(50+50*(2/(1+Math.exp(-v/350))-1)).toFixed(1)+'%';ev.setAttribute('aria-label','Evaluation '+(v/100).toFixed(1));
  $('n0').disabled=$('n1').disabled=!S.view;$('n2').disabled=$('n3').disabled=live();
  $('undo').disabled=!S.h.some(x=>x.color===S.side);$('hint').hidden=S.mode==='learn';$('hint').disabled=!live()||!mine()||S.done;
}
function bars(g){
  const n={w:{p:8,n:2,b:2,r:2,q:1},b:{p:8,n:2,b:2,r:2,q:1}},pt={w:0,b:0};
  for(let r=1;r<9;r++)for(const f of F){const p=g.get(f+r);if(p){if(p.type!=='k')n[p.color][p.type]--;pt[p.color]+=VAL[p.type]}}
  const one=(c,id)=>{const me=c===S.side,o=opp(c),d=pt[c]-pt[o];
    const got='pnbrq'.split('').map(t=>pic(o+t).repeat(Math.max(0,n[o][t]))).join('');
    const nm=me?'You':S.mode==='play'?BOTS[set.lvl][0].split(' ·')[0]:cap(c);
    $(id).innerHTML=`<span class="av">${pic(c+'k')}</span><span class="who">${nm}</span><span class="cap">${got}${d>0?`<b>+${d}</b>`:''}</span><span class="st">${!me&&S.think&&S.mode==='play'?'Thinking…':me&&S.mode==='drill'?`${S.miss} ${S.miss===1?'miss':'misses'}`:me&&S.mode==='play'&&mine()?'Your turn':''}</span>`};
  one(S.flip?'w':'b','top');one(S.flip?'b':'w','bot');
}
const END={won:['Checkmate. You win','Restart to try another reply, or step up a bot.'],lost:['Checkmate. The bot wins','Step back through the moves to see where it turned.'],stalemate:['Stalemate','No legal moves, so it is a draw.'],nomat:['Draw','Neither side can force mate.'],rep:['Draw by repetition','The same position came up three times.'],fifty:['Draw','Fifty moves without a capture or pawn move.']};
function coach(){
  const c=$('coach');let h='',no=false;const lastM=S.h[S.h.length-1];
  const B=(id,t,go)=>`<button data-a="${id}" class="${go?'go':''}">${t}</button>`;
  if(!live()){
    const m=S.h[S.view-1];
    h=m?`<h3><span class="mv">${esc(m.san)}</span></h3><p>${esc(m.note||(m.book?'A book move.':'Outside the opening book.'))}</p>`:`<h3>Starting position</h3><p>${esc(S.o.about)}</p>`;
    h+=`<div class="acts">${B('live','Back to the game',1)}</div>`;
  }else if(S.over){h=`<h3>${END[S.over][0]}</h3><p>${END[S.over][1]}</p><div class="acts">${B('re','Play again',1)}${B('learn','Review the line')}</div>`}
  else if(S.done){
    const d=S.mode==='drill',end=S.g.game_over();
    h=`<h3>${d?(S.miss?'Line finished':'Perfect recall'):'You know the moves'}</h3>${lastM&&lastM.note?`<p><b>${esc(lastM.san)}</b> ${esc(lastM.note)}</p>`:''}<p>${d?(S.miss?`${S.miss} ${S.miss===1?'miss':'misses'}. Run it again until it is clean.`:'No misses. This line is mastered.'):'Now play it from memory, or carry on against the bot.'}</p>
    <div class="acts">${d?(S.miss?B('re','Drill again',1):S.li<S.o.lines.length-1?B('next','Next variation',1):''):B('drill','Drill it',1)}${end?'':B('on','Play on from here')}${!d&&S.li<S.o.lines.length-1?B('next','Next variation'):''}</div>`;
  }else{
    const o=lastM&&lastM.color!==S.side?lastM:null;
    if(S.msg){no=true;h=`<h3>${esc(S.msg.t)}</h3><p>${esc(S.msg.p)}</p>`;if(S.mode==='play')h+=`<div class="acts">${B('undo','Take back',1)}${B('ok','Play on')}</div>`}
    else{
      if(o)h+=`<p class="o"><b>${cap(o.color)} played ${esc(o.san)}.</b> ${esc(o.note||'')}</p>`;
      if(!mine())h+=lastM?`<h3>${esc(lastM.san)}${lastM.book?', book move':''}</h3><p>${esc(lastM.note||'Waiting for the reply.')}</p>`:`<h3>White starts</h3><p>${esc(S.o.about)}</p>`;
      else{const a=S.adv,see=a&&(S.mode!=='play'||set.show||S.reveal);
        if(see)h+=`<h3>${a.kind==='engine'?'Engine hint: ':'Play '}<span class="mv">${esc(a.san)}</span></h3><p>${esc(a.kind==='setup'?'The bot left the book, but your setup still works. This is the next piece of it, and the engine agrees it is safe.':a.kind==='engine'?'The strongest move the engine sees here.':a.note||'The book reply.')}</p>`;
        else if(S.mode==='drill')h+=`<h3>What comes next?</h3><p>Play the book move from memory. Two misses and I will show you.</p>`;
        else if(a)h+=`<h3>Still in the book</h3><p>There is a known move here. Tap Hint if you want to see it.</p>`;
        else h+=`<h3>Out of the book</h3><p>You are on your own now. Keep the plan in mind: ${esc(S.o.ideas[S.h.length%S.o.ideas.length])}.</p>`}
    }
  }
  if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h}c.classList.toggle('no',no);
}
function moves(){
  let h='';S.h.forEach((m,i)=>{if(i%2===0)h+=`<span>${i/2+1}.</span>`;
    h+=`<button data-i="${i+1}" class="${S.mode==='play'&&m.book?'bk':''}" aria-current="${S.view===i+1}">${esc(m.san)}${m.q?` <em>${m.q}</em>`:''}</button>`});
  $('mvs').innerHTML=h;$('mvs').classList.toggle('short',S.mode==='play');if(live())$('mvs').scrollTop=1e5;
}
const mark=l=>{const p=db.prog[l.id]||{};return p.m?'m':p.l?'l':''};
function lines(){$('ln').innerHTML=S.o.lines.map((l,i)=>`<option value="${i}">${esc(l.n)}${({m:' (mastered)',l:' (learned)'})[mark(l)]||''}</option>`).join('');$('ln').value=S.li}
function head(){
  const o=S.o;$('nm').textContent=o.name;$('meta').textContent=`${cap(o.side)} · ${o.eco} · ${o.level} · ${o.tag}`;lines();
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.v===S.mode);
  $('opts').hidden=S.mode!=='play';$('who').value=S.side;
  $('about').innerHTML=`<p>${esc(o.about)}</p><ul>${o.ideas.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><small>Progress is saved in this browser. Engine: <a href="https://github.com/niklasf/stockfish.js">Stockfish 10</a> (GPLv3). Pieces: <a href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces/Standard">Cburnett and Rfc1394</a> (CC BY-SA 3.0).</small>`;
  list();
}
let sf='';
function list(){
  const q=$('q').value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'');
  const nz=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'');
  const hit=o=>(!sf||o.side===sf)&&(!q||nz([o.name,o.eco,o.tag,o.level,...o.lines.map(l=>l.n)].join(' ')).includes(q));
  const it=o=>`<button data-o="${o.id}" aria-current="${o===S.o}"><i class="disc ${o.side}"></i><span>${esc(o.name)}</span><span class="pips" title="${o.lines.length} variations">${o.lines.map(l=>`<i class="${mark(l)}"></i>`).join('')}</span></button>`;
  const grp=(t,s)=>{const a=OPENINGS.filter(o=>o.side===s&&hit(o));return a.length?`<h2>${t}</h2>${a.map(it).join('')}`:''};
  const top=$('list').scrollTop;$('list').innerHTML=grp('Play as White','w')+grp('Play as Black','b')||'<p id="none">No opening matches that. Try “gambit” or “Sicilian”.</p>';$('list').scrollTop=top;
}
function promo(from,to){
  const p=$('promo');p.innerHTML='qrbn'.split('').map(t=>`<button data-p="${t}" aria-label="${PN[t]}">${pic(S.side+t)}</button>`).join('');p.hidden=false;p.firstChild.focus();
  p.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');p.hidden=true;if(b)tryMove(from,to,b.dataset.p);else draw()};
}

// ---------- sound ----------
let ac;function beep(k){if(!set.snd)return;try{ac=ac||new AudioContext();const n=k==='w'?[523,659,784]:k==='b'?[150]:k==='x'?[240,170]:[320];
  n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*(k==='w'?.09:.04);o.type=k==='w'?'sine':'triangle';o.frequency.setValueAtTime(f,t);if(k!=='w')o.frequency.exponentialRampToValueAtTime(f*.5,t+.07);g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+(k==='w'?.25:.09));o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.3)})}catch(e){}}

// ---------- input ----------
const own=s=>{const p=S.g.get(s);return live()&&mine()&&!S.done&&p&&p.color===S.side};
const at=e=>{const r=$('bd').getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);return x<0||y<0||x>7||y>7?null:S.flip?F[7-x]+(y+1):F[x]+(8-y)};
function tap(s){
  if(S.sel&&S.sel!==s&&tryMove(S.sel,s))return;
  S.sel=own(s)&&S.sel!==s?s:null;draw();
}
let drag=null;const bd=$('bd');
bd.addEventListener('pointerdown',e=>{
  if(e.button||!$('promo').hidden)return;const s=at(e);if(!s)return;
  drag={s,x:e.clientX,y:e.clientY,was:S.sel,el:null,own:own(s)};
  if(drag.own&&S.sel!==s){S.sel=s;draw();drag.fresh=true}
  try{bd.setPointerCapture(e.pointerId)}catch(_){}
});
bd.addEventListener('pointermove',e=>{
  if(!drag||!drag.own)return;if(!drag.el&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  if(!drag.el){drag.el=els.get(drag.s);if(!drag.el)return;drag.el.classList.add('drag')}
  const r=bd.getBoundingClientRect(),w=r.width/8;drag.el.style.transform=`translate(${e.clientX-r.left-w/2}px,${e.clientY-r.top-w/2}px)`;
});
const drop=e=>{
  if(!drag)return;const d=drag,s=at(e);drag=null;
  if(d.el){const ok=e.type==='pointerup'&&s&&s!==d.s;if(ok)tryMove(d.s,s);const el=d.el;const sq=[...els].find(x=>x[1]===el);if(sq)place(el,sq[0]);requestAnimationFrame(()=>el.classList.remove('drag'));if(!ok)draw();return}
  if(e.type==='pointerup'&&!d.fresh)tap(d.s);
};
bd.addEventListener('pointerup',drop);bd.addEventListener('pointercancel',drop);
$('sq').addEventListener('keydown',e=>{
  const b=e.target.closest('button');if(!b)return;const all=[...$('sq').children],i=all.indexOf(b),d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key];
  if(d){e.preventDefault();e.stopPropagation();const n=all[i+d];if(n){b.tabIndex=-1;n.tabIndex=0;n.focus()}}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(b.dataset.s)}
});
const go=v=>{S.view=Math.max(0,Math.min(S.h.length,v));S.sel=null;draw()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){$('lib').classList.remove('open');$('promo').hidden=true}
  if(/INPUT|SELECT/.test(e.target.tagName))return;
  if(e.key==='ArrowLeft'){e.preventDefault();go(S.view-1)}if(e.key==='ArrowRight'){e.preventDefault();go(S.view+1)}
});
$('n0').onclick=()=>go(0);$('n1').onclick=()=>go(S.view-1);$('n2').onclick=()=>go(S.view+1);$('n3').onclick=()=>go(1e9);
$('flip').onclick=()=>{S.flip=!S.flip;draw()};
const sndUI=()=>{$('snd').setAttribute('aria-pressed',set.snd);$('snd').querySelector('.on').style.opacity=set.snd?1:0};
$('snd').onclick=()=>{set.snd=!set.snd;save();sndUI();beep('m')};
const mode=m=>{S.mode=m;S.side=S.o.side;S.flip=S.side==='b';begin()};
$('modes').onclick=e=>{const b=e.target.closest('button');if(b)mode(b.dataset.v)};
$('ln').onchange=e=>open(S.o,+e.target.value);
$('re').onclick=()=>begin();$('undo').onclick=takeBack;
$('hint').onclick=()=>{
  if(S.mode==='drill'){if(!S.reveal){S.miss++;S.tries=2}S.adv=exp();S.reveal=true;S.msg=null}
  else{const fen=S.g.fen();if(!S.adv){if(!S.best||S.bf!==fen){$('hint').disabled=true;analyse(fen,{ms:600}).then(a=>{if(S.g.fen()===fen&&a.best){S.adv={from:a.best.slice(0,2),to:a.best.slice(2,4),san:sanOf(a.best),kind:'engine'};S.reveal=true;S.msg=null}draw()});return}}S.reveal=true;S.msg=null}
  draw()};
$('mvs').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)};
$('coach').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(a==='live')go(1e9);else if(a==='re')begin();else if(a==='undo')takeBack();else if(a==='ok'){S.msg=null;draw()}
  else if(a==='learn'||a==='drill')mode(a);else if(a==='next')open(S.o,S.li+1,'learn');
  else if(a==='on'){const s=S.h.map(x=>x.san);S.mode='play';begin(s)}};
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('lib').classList.remove('open');open(OPENINGS.find(o=>o.id===b.dataset.o),0)};
$('q').oninput=list;
$('sidef').onclick=e=>{const b=e.target.closest('button');if(!b)return;sf=b.dataset.v;for(const x of $('sidef').children)x.setAttribute('aria-pressed',x===b);list()};
$('open').onclick=()=>{$('lib').classList.add('open');$('shut').focus()};$('shut').onclick=()=>{$('lib').classList.remove('open');$('open').focus()};
$('mid').addEventListener('click',()=>$('lib').classList.remove('open'));$('side').addEventListener('click',e=>{if(e.target.id!=='open')$('lib').classList.remove('open')});
$('lvl').innerHTML=BOTS.map((b,i)=>`<option value="${i}">${b[0]}</option>`).join('');
for(const i of['lvl','sty']){$(i).value=set[i];$(i).onchange=e=>{set[i]=i==='lvl'?+e.target.value:e.target.value;save();draw()}}
for(const i of['show','evs']){$(i).checked=set[i];$(i).onchange=e=>{set[i]=e.target.checked;save();draw()}}
$('who').onchange=e=>{S.side=e.target.value;S.flip=S.side==='b';begin()};
sndUI();

// ---------- start, and keep the game through page updates ----------
const byHash=()=>OPENINGS.find(o=>o.id===location.hash.slice(1));
addEventListener('hashchange',()=>{const o=byHash();if(o&&o!==S.o)open(o)});
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({o:S.o.id,li:S.li,mode:S.mode,side:S.side,h:S.h.map(x=>x.san),miss:S.miss}));
const start=d=>{
  const o=d&&OPENINGS.find(x=>x.id===d.o);
  if(o&&o.lines[d.li]){S.o=o;S.li=d.li;S.mode=d.mode;S.side=d.side;S.flip=d.side==='b';begin(d.h||[]);S.miss=d.miss||0;draw()}
  else open(byHash()||OPENINGS[0],0,'learn');
};
hot?.ready?hot.ready(start):start(hot?.data);
}
