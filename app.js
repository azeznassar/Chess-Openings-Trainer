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
    for(const m of l.mv){const k=pkey(g.fen()),r=g.move(m.san);m.k=k;m.c=r.color;m.from=r.from;m.to=r.to;(o.book[k]=o.book[k]||[]).push({...m,li})}
  });
}
// Every opening merged into one book, keyed by position, for the explorer.
const ALL={};
for(const o of OPENINGS)o.lines.forEach((l,li)=>{for(const m of l.mv){const e=ALL[m.k]=ALL[m.k]||{};
  const x=e[m.san]=e[m.san]||{san:m.san,note:'',n:0,os:new Map()};x.n++;if(!x.note||o.side===m.c&&m.note)x.note=m.note||x.note;if(!x.os.has(o))x.os.set(o,li)}});
const BOTS=[['Pebble · beginner',0,1,.35],['Nettle · casual',0,3,.1],['Magpie · improving',4,5,0],['Harrier · club',9,8,0],['Kea · strong',15,11,0],['Taniwha · full strength',20,16,0]];

// ---------- saved progress (this browser only) ----------
let db={prog:{},set:{}};
try{const d=JSON.parse(localStorage.getItem('bookmove1'));if(d&&d.prog)db=d}catch(e){}
const set=Object.assign({lvl:1,sty:'book',show:true,evs:true,snd:true,voice:false,cv:'buttery',bv:'',rate:1,tree:true,theme:'lagoon'},db.set);
// Per line: s started, l learned, m mastered, n review step, due local day number of the next review.
const GAP=[1,3,7,14,30,60], day=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
for(const p of Object.values(db.prog))if(p.m){p.l=1;if(p.due==null){p.n=0;p.due=day()+1}} // progress saved by earlier versions
const P=l=>db.prog[l.id]||{};
const STAGE=['New','Learning','Learned','Mastered'];
const lineStage=l=>{const p=P(l);return p.m?3:p.l?2:p.s||p.d?1:0};
function stat(o){const a=o.lines.map(lineStage),n=a.length,l=a.filter(x=>x>1).length,m=a.filter(x=>x>2).length;
  return{n,l,m,st:m===n?3:l===n?2:a.some(x=>x)?1:0,f:a.reduce((t,x)=>t+(x>1?1:x?.3:0),0)/n}}
const dueLines=()=>OPENINGS.flatMap(o=>o.lines.map((l,li)=>({o,li,p:P(l)}))).filter(x=>x.p.m&&x.p.due<=day()).sort((a,b)=>a.p.due-b.p.due);
const when=d=>{const n=d-day();return n<=0?'today':n===1?'tomorrow':`in ${n} days`};
const TICK='<path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#0f2f30" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>';
const badge=(st,f=.3)=>`<svg class="bdg" viewBox="0 0 24 24" aria-hidden="true">${st>1?`<circle cx="12" cy="12" r="11" fill="${st>2?'#ffc93c':'#63cfa6'}"/>${TICK}`:`<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.500" opacity=".35"/>${st?`<circle cx="12" cy="12" r="9" fill="none" stroke="#3fae86" stroke-width="3.500" pathLength="100" stroke-dasharray="${Math.max(12,f*100)} 100" transform="rotate(-90 12 12)"/>`:''}`}</svg>`;
// Practice days are local day numbers. Finishing a line, ten moves against the bot, or a finished bot game counts.
db.days=Array.isArray(db.days)?db.days.filter(Number.isInteger):[];
function streak(){const s=new Set(db.days),t=day();let d=s.has(t)?t:t-1,n=0;while(s.has(d-n))n++;return n}
function practise(){const t=day();if(db.days.includes(t))return false;db.days.push(t);db.days=db.days.slice(-1000);save();return true}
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
const L=()=>S.o.lines[S.li], live=()=>S.view===S.h.length, exploring=()=>S.mode==='explore', me=()=>exploring()?S.g.turn():S.side, mine=()=>S.g.turn()===me()&&!S.over;
const exp=()=>S.mode==='play'||exploring()?null:L().mv[S.h.length];
const bookAt=()=>{const b=S.o.book[pkey(S.g.fen())]||[];return[...b].sort((a,c)=>(c.li===S.li)-(a.li===S.li))};

function open(o,li=0,mode=S.mode,keep){
  if(!keep)S.rev=null;
  S.o=o;S.li=Math.min(li,o.lines.length-1);S.mode=mode;S.side=o.side;S.flip=S.side==='b';
  begin();
  if(location.hash.slice(1)!==o.id){try{history.replaceState(null,'','#'+o.id)}catch(e){location.hash=o.id}}
}
function begin(sans=[]){
  S.redo=[];hush();  S.won=null;
  S.tok++;clearQ();S.g=new Chess();S.h=[];S.miss=S.tries=0;S.over=null;S.ev=null;S.reveal=false;S.think=false;S.left=false;S.done=false;$('promo').hidden=true;
  for(const s of sans)push(s,true);
  S.view=S.h.length;S.sel=null;S.adv=null;S.msg=null;head();turn();
}
function push(mv,quiet){
  const k=pkey(S.g.fen()),bk=(S.o.book[k]||[]),r=S.g.move(mv);if(!r)return null;
  const b=bk.find(x=>x.san===r.san)||(exploring()&&(ALL[k]||{})[r.san]);
  S.h.push({san:r.san,from:r.from,to:r.to,color:r.color,fen:S.g.fen(),book:!!b,note:b&&(bk.find(x=>x.san===r.san&&x.li===S.li)||(b.note?b:bk.find(x=>x.san===r.san&&x.note))||b).note});
  S.view=S.h.length;S.sel=null;S.reveal=false;S.tries=0;
  if(!quiet)beep(r.captured?'x':'m');
  return S.h[S.h.length-1];
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function turn(){ // called whenever the position changes
  const tok=S.tok,ok=()=>tok===S.tok;
  S.adv=null;S.think=false;
  if(exploring()){draw();return}
  if(S.mode!=='play'){
    const m=exp();
    if(!m){finish();draw();return}
    if(m.san&&S.g.turn()===S.side){if(S.mode==='learn')S.adv=m;draw();return}
    draw();await wait(S.h.length?650:500);if(!ok())return;
    push(m.san);turn();return;
  }
  if(S.g.game_over()){
    S.over=S.g.in_checkmate()?(S.g.turn()===S.side?'lost':'won'):S.g.in_stalemate()?'stalemate':S.g.insufficient_material()?'nomat':S.g.in_threefold_repetition()?'rep':'fifty';if(practise())list();draw();return}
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
  if(exploring()){S.redo=[];push(m.san);draw();return true}
  if(S.mode!=='play'){
    const e=exp();
    if(m.san!==e.san){
      S.tries++;S.miss++;S.sel=null;beep('b');
      const reveal=S.mode==='learn'||S.tries>1;if(reveal){S.reveal=true;S.adv=e}
      S.msg={t:m.san+' is legal, but not the book move',p:reveal?`This line plays ${e.san}. ${e.note}`:'Try once more. Think about the plan of this opening.'};
      draw();const el=$('sq').querySelector(`[data-s=${to}]`);el.classList.add('bad');setTimeout(()=>el.classList.remove('bad'),450);
      return true}
    S.msg=null;const p=db.prog[L().id]=db.prog[L().id]||{};if(!p.s){p.s=1;save();list();lines()}push(m.san);turn();return true}
  const bk=S.adv&&S.adv.kind==='book'?S.adv:null,pre=S.pre,tok=S.tok;
  S.msg=null;const e=push(m.san);if(S.h.filter(x=>x.color===S.side).length===10&&practise())list();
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
  if(S.done)return;S.done=true;const p=db.prog[L().id]=db.prog[L().id]||{},was=stat(S.o).st,wl=lineStage(L());
  p.s=p.l=1;
  if(S.mode==='drill'){p.d=(p.d||0)+1;
    if(!S.miss){ // a clean run on or after its review day moves the line to a longer gap
      if(!p.m){p.m=1;p.n=0;p.due=day()+GAP[0]}
      else if(p.due<=day()){p.n=Math.min((p.n||0)+1,GAP.length-1);p.due=day()+GAP[p.n]}
    }else if(p.m){p.n=0;p.due=day()+GAP[0]}}
  const now=stat(S.o).st;S.won={line:lineStage(L())>wl?lineStage(L()):0,open:now>was&&now>1?now:0};
  S.won.day=practise();
  if(S.rev)S.rev=S.rev.filter(id=>id!==L().id);
  save();list();lines();beep('w');
}
const findLine=id=>{for(const o of OPENINGS){const li=o.lines.findIndex(l=>l.id===id);if(li>=0)return[o,li]}};
function review(){S.rev=S.rev&&S.rev.length?S.rev:dueLines().map(x=>x.o.lines[x.li].id);const f=S.rev.length&&findLine(S.rev[0]);if(!f){S.rev=null;list();return}$('lib').classList.remove('open');open(f[0],f[1],'drill',true)}
function takeBack(){
  let n=S.h.length;if(!n)return;
  if(exploring())return go(n-1);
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
  const T=L().mv.length;$('bar').firstElementChild.style.width=S.mode==='play'||exploring()?'0':S.h.length/T*100+'%';
  const ev=$('ev');ev.hidden=S.mode!=='play'||!set.evs||E.dead;ev.classList.toggle('f',S.flip);
  const v=S.over==='won'||S.over==='lost'?((S.over==='won')===(S.side==='w')?1e4:-1e4):S.ev||0;ev.firstElementChild.style.height=(50+50*(2/(1+Math.exp(-v/350))-1)).toFixed(1)+'%';ev.setAttribute('aria-label','Evaluation '+(v/100).toFixed(1));
  $('n0').disabled=$('n1').disabled=!S.view;$('n2').disabled=$('n3').disabled=live()&&!S.redo.length;$('ex').hidden=!exploring();if(exploring())explorer();
  $('undo').disabled=exploring()?!S.h.length:!S.h.some(x=>x.color===S.side);$('hint').hidden=S.mode==='learn'||exploring();$('hint').disabled=!live()||!mine()||S.done;
}
function bars(g){
  const n={w:{p:8,n:2,b:2,r:2,q:1},b:{p:8,n:2,b:2,r:2,q:1}},pt={w:0,b:0};
  for(let r=1;r<9;r++)for(const f of F){const p=g.get(f+r);if(p){if(p.type!=='k')n[p.color][p.type]--;pt[p.color]+=VAL[p.type]}}
  const one=(c,id)=>{const me=c===S.side,o=opp(c),d=pt[c]-pt[o];
    const got='pnbrq'.split('').map(t=>pic(o+t).repeat(Math.max(0,n[o][t]))).join('');
    const nm=me&&!exploring()?'You':S.mode==='play'?BOTS[set.lvl][0].split(' ·')[0]:cap(c);
    $(id).innerHTML=`<span class="av">${pic(c+'k')}</span><span class="who">${nm}</span><span class="cap">${got}${d>0?`<b>+${d}</b>`:''}</span><span class="st">${!me&&S.think&&S.mode==='play'?'Thinking…':me&&S.mode==='drill'?`${S.miss} ${S.miss===1?'miss':'misses'}`:me&&S.mode==='play'&&mine()?'Your turn':''}</span>`};
  one(S.flip?'w':'b','top');one(S.flip?'b':'w','bot');
}
const END={won:['Checkmate. You win','Restart to try another reply, or step up a bot.'],lost:['Checkmate. The bot wins','Step back through the moves to see where it turned.'],stalemate:['Stalemate','No legal moves, so it is a draw.'],nomat:['Draw','Neither side can force mate.'],rep:['Draw by repetition','The same position came up three times.'],fifty:['Draw','Fifty moves without a capture or pawn move.']};
function coach(){
  const c=$('coach');let h='',no=false;const lastM=S.h[S.h.length-1];
  const B=(id,t,go)=>`<button data-a="${id}" class="${go?'go':''}">${t}</button>`;
  if(exploring()){
    const m=lastM,k=ALL[pkey(S.g.fen())],nm=here();
    h=m?`<h3><span class="mv">${esc(m.san)}</span> ${esc(nm)}</h3><p>${esc(m.note||(m.book?'A book move.':'No opening here covers this move. Take back to return to the book.'))}</p>`
      :'<h3>Explore the openings</h3><p>Pick a move below, or play one on the board, and see which openings it leads to.</p>';
  }else if(!live()){
    const m=S.h[S.view-1];
    h=m?`<h3><span class="mv">${esc(m.san)}</span></h3><p>${esc(m.note||(m.book?'A book move.':'Outside the opening book.'))}</p>`:`<h3>Starting position</h3><p>${esc(S.o.about)}</p>`;
    h+=`<div class="acts">${B('live','Back to the game',1)}</div>`;
  }else if(S.over){h=`<h3>${END[S.over][0]}</h3><p>${END[S.over][1]}</p><div class="acts">${B('re','Play again',1)}${B('learn','Review the line')}</div>`}
  else if(S.done){
    const d=S.mode==='drill',end=S.g.game_over(),w=S.won||{},t=stat(S.o),p=P(L()),more=S.li<S.o.lines.length-1,rv=S.rev;
    const ttl=w.open?`${esc(S.o.name)} ${w.open>2?'mastered':'learned'}`:d?(S.miss?'Line finished':w.line>2?'Line mastered':'Perfect recall'):w.line?'Line learned':'You know the moves';
    const next=p.m?` Back for review ${when(p.due)}.`:'';
    h=`<div class="win">${badge(w.open||(d&&S.miss?1:lineStage(L())),.6)}<h3>${ttl}</h3></div>${lastM&&lastM.note&&!w.open?`<p><b>${esc(lastM.san)}</b> ${esc(lastM.note)}</p>`:''}
    <p>${w.open?(w.open>2?`Every variation drilled with no misses.${next}`:'Every variation learned. Drill them with no misses to master it.'):d?(S.miss?`${S.miss} ${S.miss===1?'miss':'misses'}. ${p.m?next:'A run with no misses masters this line.'}`:`No misses.${next}`):`${t.l} of ${t.n} variations learned. Drill it with no misses to master it.`}</p>
    ${w.day&&streak()>1?`<p class="stk">${FLAME}<span>${streak()} days in a row</span></p>`:''}<div class="acts">${rv?(rv.length?B('review',`Next review (${rv.length} left)`,1):B('lib','Reviews done. Pick an opening',1)):d?(S.miss?B('re','Drill again',1):more?B('next','Next variation',1):''):B('drill','Drill it',1)}${rv&&S.miss?B('re','Drill again'):''}${end||rv?'':B('on','Play on from here')}${!d&&more?B('next','Next variation'):''}</div>`;
  }else{
    const o=lastM&&lastM.color!==S.side?lastM:null;
    if(S.msg){no=true;h=`<h3>${esc(S.msg.t)}</h3><p>${esc(S.msg.p)}</p>`;if(S.mode==='play')h+=`<div class="acts">${B('undo','Take back',1)}${B('ok','Play on')}</div>`}
    else{
      if(o)h+=`<p class="o"><b>${cap(o.color)} played ${esc(o.san)}.</b> ${esc(o.note||'')}</p>`;
      if(!mine())h+=lastM?`<h3>${esc(lastM.san)}${lastM.book?', book move':''}</h3><p>${esc(lastM.note||'Waiting for the reply.')}</p>`:`<h3>White starts</h3><p>${esc(S.o.about)}</p>`;
      else{const a=S.adv,see=a&&(S.mode!=='play'||set.show||S.reveal);
        if(see)h+=`<h3>${a.kind==='engine'?'Engine hint: ':'Play '}<span class="mv">${esc(a.san)}</span></h3><p>${esc(a.kind==='setup'?'The bot left the book, but your setup still works. This is the next piece of it, and the engine agrees it is safe.':a.kind==='engine'?'The strongest move the engine sees here.':a.note||'The book reply.')}</p>`;
        else if(S.mode==='drill')h+=`<h3>${S.rev?'Review: what comes next?':'What comes next?'}</h3><p>Play the book move from memory. Two misses and I will show you.</p>`;
        else if(a)h+=`<h3>Still in the book</h3><p>There is a known move here. Tap Hint if you want to see it.</p>`;
        else h+=`<h3>Out of the book</h3><p>You are on your own now. Keep the plan in mind: ${esc(S.o.ideas[S.h.length%S.o.ideas.length])}.</p>`}
    }
  }
  if(c.dataset.h!==h){c.dataset.h=h;c.innerHTML=h;if(set.voice&&(exploring()||!live()||mine()||S.done||S.over||S.msg))speak(c)}c.classList.toggle('no',no);$('vb').classList.toggle('no',no);c.classList.toggle('sm',exploring());
}
// ---------- explorer ----------
function here(){ // openings that share the moves played so far
  const hits=OPENINGS.filter(o=>S.h.length&&o.lines.some(l=>S.h.every((x,i)=>l.mv[i]&&l.mv[i].san===x.san)));
  return hits.length===1?hits[0].name:hits.length?`${hits.length} openings`:''}
function explorer(){
  const e=Object.values(ALL[pkey(S.g.fen())]||{}).sort((a,b)=>b.n-a.n),mx=e.length?e[0].n:1;
  $('next').innerHTML=e.length?`<h3>${cap(S.g.turn())} can play</h3>`+e.map(x=>{const os=[...x.os.keys()];
    return`<button data-m="${esc(x.san)}"><b>${esc(x.san)}</b><span>${esc(os.slice(0,2).map(o=>o.name).join(', '))}${os.length>2?` and ${os.length-2} more`:''}<i style="width:${Math.max(6,x.n/mx*100)}%"></i></span><em>${x.n} ${x.n===1?'line':'lines'}</em></button>`}).join('')
    :`<h3>End of the book</h3>${S.h.length&&S.h[S.h.length-1].book?'<p>This line is complete. Try it against the bot, or go back and pick another branch.</p>':''}`;
  // tree of the chosen opening: runs of moves, splitting where the variations part
  const at=S.h.map(x=>x.san),node=(ls,d)=>{ // ls: line indexes sharing the first d moves
    let run='';
    for(;;){const by=new Map();for(const i of ls){const m=S.o.lines[i].mv[d],k=m?m.san:'';by.set(k,[...(by.get(k)||[]),i])}
      if(by.size>1||by.has(''))return`<div class="run">${run}</div>`+(by.has('')?by.get('').map(i=>`<button class="leaf" data-l="${i}">${badge(lineStage(S.o.lines[i]))}<span>Learn ${esc(S.o.lines[i].n)}</span></button>`).join(''):'')+
        (by.size>1||!by.has('')?`<ul>${[...by].filter(([k])=>k).map(([,v])=>`<li>${node(v,d)}</li>`).join('')}</ul>`:'');
      const mv=S.o.lines[ls[0]].mv,on=at.length>d&&mv.slice(0,d+1).every((m,i)=>m.san===at[i]);
      run+=`${d%2===0?`<span>${d/2+1}.</span>`:run?'':`<span>${(d-1)/2+1}...</span>`}<button data-g="${ls[0]},${d+1}" class="${on?'on':''}" ${on&&at.length===d+1?'aria-current="true"':''}>${esc(mv[d].san)}</button>`;d++}};
  $('tree').innerHTML=`<button class="tg" id="tgl" aria-expanded="${!!set.tree}"><span>${esc(S.o.name)} tree</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${set.tree?node(S.o.lines.map((_,i)=>i),0):''}`;
}
$('next').onclick=e=>{const b=e.target.closest('button');if(b){S.redo=[];push(b.dataset.m);draw()}};
$('tree').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='tgl'){set.tree=!set.tree;save();explorer();$('tgl').focus();return}
  if(b.dataset.l)return open(S.o,+b.dataset.l,'learn');
  const[i,n]=b.dataset.g.split(',').map(Number),all=S.o.lines[i].mv.map(m=>m.san);S.li=i;begin(all.slice(0,n));S.redo=all.slice(n);draw()};
function moves(){
  let h='';S.h.forEach((m,i)=>{if(i%2===0)h+=`<span>${i/2+1}.</span>`;
    h+=`<button data-i="${i+1}" class="${S.mode==='play'&&m.book?'bk':''}" aria-current="${S.view===i+1}">${esc(m.san)}${m.q?` <em>${m.q}</em>`:''}</button>`});
  $('mvs').innerHTML=h;$('mvs').classList.toggle('short',S.mode==='play');if(live())$('mvs').scrollTop=1e5;
}
function lines(){
  $('ln').innerHTML=S.o.lines.map((l,i)=>`<option value="${i}">${esc(l.n)}${lineStage(l)?' · '+STAGE[lineStage(l)]:''}</option>`).join('');$('ln').value=S.li;$('lnw').hidden=S.o.lines.length<2;$('lnl').textContent=`Variation (${S.li+1} of ${S.o.lines.length})`;
  const t=stat(S.o),c=t.st===3?'Mastered':t.st===2?`Learned · ${t.m} of ${t.n} mastered`:t.st?`Learning · ${t.l} of ${t.n} learned`:'New · not started yet';
  $('stg').innerHTML=badge(t.st,t.f)+`<span>${c}</span>`;
}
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
  const pf=$('pf').value,hit=o=>(!sf||o.side===sf)&&(!pf||stat(o).st===+pf-1)&&(!q||nz([o.name,o.eco,o.tag,o.level,...o.lines.map(l=>l.n)].join(' ')).includes(q));
  const it=o=>{const t=stat(o),due=o.lines.some(l=>P(l).m&&P(l).due<=day());
    return`<button data-o="${o.id}" aria-current="${o===S.o}">${badge(t.st,t.f)}<span>${esc(o.name)}${t.st?`<small>${STAGE[t.st]}${t.st<3?`, ${t.st>1?t.m:t.l} of ${t.n}${t.st>1?' mastered':''}`:''}</small>`:''}</span>${due?'<em>Review</em>':''}</button>`};
  const grp=(t,s)=>{const a=OPENINGS.filter(o=>o.side===s&&hit(o));return a.length?`<h2>${t}</h2>${a.map(it).join('')}`:''};
  const top=$('list').scrollTop;$('list').innerHTML=grp('Play as White','w')+grp('Play as Black','b')||'<p id="none">Nothing here yet. Try another search or progress filter.</p>';summary();$('list').scrollTop=top;
}
const FLAME='<svg class="flm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 2c.8 4-4.800 6.300-5.600 11C6.200 17.800 8.800 22 12.200 22c3.700 0 6-2.900 6-6.200 0-2.700-1.500-4.200-2.300-6.300-.9 1-1.300 1.700-1.500 2.900C13 9.500 14.600 5.500 12.500 2z" fill="#ff8a4c"/><path d="M12.300 20.500c-1.800 0-2.900-1.300-2.900-3 0-2 1.700-2.800 2.500-4.800 1.500 1.500 3.200 2.800 3.200 4.900 0 1.700-1.100 2.900-2.800 2.900z" fill="#ffd45e"/></svg>';
const streakRow=()=>{const n=streak();return n>1?`<p class="stk">${FLAME}<span><b>${n}</b> day streak</span></p>`:''}; // only shown while a streak is running
function summary(){
  const a=OPENINGS.map(o=>stat(o).st),N=a.length,l=a.filter(x=>x>1).length,m=a.filter(x=>x>2).length,d=dueLines().length,ms=OPENINGS.flatMap(o=>o.lines).map(P).filter(p=>p.m);
  $('tot').innerHTML=`<p><b>${l} of ${N}</b> learned${m?`, <b>${m}</b> mastered`:''}</p><div class="tb" role="img" aria-label="${l} of ${N} learned, ${m} mastered"><i style="width:${m/N*100}%;background:var(--next)"></i><i style="width:${(l-m)/N*100}%;background:#63cfa6"></i></div>`+streakRow()+
   (d?`<button class="go" id="rv">Review ${d} ${d===1?'line':'lines'} due</button>`:`<p class="nx2">${ms.length?`No reviews today. Next one ${when(Math.min(...ms.map(p=>p.due)))}.`:'Drill a line with no misses, then quiz yourself on it again later.'}</p>`);
}
function promo(from,to){
  const p=$('promo');p.innerHTML='qrbn'.split('').map(t=>`<button data-p="${t}" aria-label="${PN[t]}">${pic(me()+t)}</button>`).join('');p.hidden=false;p.firstChild.focus();
  p.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');p.hidden=true;if(b)tryMove(from,to,b.dataset.p);else draw()};
}

// ---------- sound ----------
let ac;function beep(k){if(!set.snd)return;try{ac=ac||new AudioContext();const n=k==='w'?[523,659,784]:k==='b'?[150]:k==='x'?[240,170]:[320];
  n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*(k==='w'?.09:.04);o.type=k==='w'?'sine':'triangle';o.frequency.setValueAtTime(f,t);if(k!=='w')o.frequency.exponentialRampToValueAtTime(f*.5,t+.07);g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+(k==='w'?.25:.09));o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.3)})}catch(e){}}

// ---------- spoken coaching ----------
// Inside Claude this uses Claude's voices. Elsewhere it uses the best voice the device offers.
const talk=window.speechSynthesis;let tts=null,vt=0,vtimer=0,said='';
const talking=on=>{const v=$('vb');v.classList.toggle('talking',on);$('vr').textContent=on?'Stop':'Replay'};
const vnote=t=>{$('vn').textContent=t||'';$('vn').hidden=!t};
function hush(){vt++;clearTimeout(vtimer);try{if(tts){if(tts.active())tts.stop().catch(()=>{})}else if(talk)talk.cancel()}catch(e){}talking(false)}
const JUNK=/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i;
function voices(){ // English voices, most natural first
  const sc=v=>(/natural|neural|online/i.test(v.name)?60:/premium/i.test(v.name)?50:/enhanced/i.test(v.name)?40:/siri/i.test(v.name)?35:/^google/i.test(v.name)?30:/samantha|karen|daniel|moira|tessa|serena|kate|ava|zoe|allison|catherine/i.test(v.name)?10:0)+(/en.NZ/i.test(v.lang)?3:/en.(GB|AU)/i.test(v.lang)?2:0);
  try{return talk.getVoices().filter(v=>/^en/i.test(v.lang)&&!JUNK.test(v.name)).sort((a,b)=>sc(b)-sc(a))}catch(e){return[]}}
const sayMoves=t=>t.replace(/O-O-O/g,'castles queenside').replace(/O-O/g,'castles kingside').replace(/\.{3}(?=\S)/g,'')
  .replace(/\b([KQRBN])([a-h]?[1-8]?)(x?)([a-h][1-8])/g,(_,p,d,x,q)=>`${PN[p.toLowerCase()]} ${d?d+' ':''}${x?'takes ':'to '}${q}`)
  .replace(/\b([a-h])x([a-h][1-8])/g,'$1 takes $2').replace(/=([QRBN])/g,(_,p)=>' promotes to '+PN[p.toLowerCase()])
  .replace(/([1-8])\+/g,'$1, check').replace(/([1-8])#/g,'$1, checkmate').replace(/\b([a-h])([1-8])\b/g,(_,f,n)=>f.toUpperCase()+' '+n).replace(/–/g,' to ');
function speak(c){
  if(!talk&&!tts)return;const d=c.cloneNode(true);d.querySelectorAll('.acts,svg').forEach(x=>x.remove());
  const t=sayMoves([...d.querySelectorAll('h3,p')].map(x=>x.textContent.trim()).filter(Boolean).map(x=>/[.?!]$/.test(x)?x:x+'.').join(' '));
  say2(t);
}
function say2(t){
  hush();said=t;vnote('');const id=vt,rate=+set.rate||1;
  vtimer=setTimeout(()=>{
    if(tts){tts.speak(t,{voice:set.cv,rate,language:'en'}).catch(e=>{
      if(e.code==='not_granted'){set.voice=false;save();tts=null;$('vb').hidden=true}
      else if(e.code==='rate_limited')vnote('The voice needs a short break. Try Replay in a minute.');
      else if(e.code==='unavailable'||e.code==='upstream_error')vnote('The voice is not available right now.')});return}
    if(!talk)return;
    const vs=voices(),v=vs.find(x=>x.voiceURI===set.bv)||vs[0],parts=t.split(/(?<=[.?!])\s+/); // a sentence at a time gives natural pauses
    parts.forEach((x,i)=>{const u=new SpeechSynthesisUtterance(x);if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';u.rate=rate*.96;
      if(!i)u.onstart=()=>id===vt&&talking(true);if(i===parts.length-1)u.onend=()=>id===vt&&talking(false);u.onerror=()=>id===vt&&talking(false);talk.speak(u)})},120);
}

// ---------- input ----------
const own=s=>{const p=S.g.get(s);return live()&&mine()&&!S.done&&p&&p.color===me()};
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
const go=v=>{hush();if(exploring()){const all=[...S.h.map(x=>x.san),...S.redo];v=Math.max(0,Math.min(all.length,v));begin(all.slice(0,v));S.redo=all.slice(v);draw();return}
  S.view=Math.max(0,Math.min(S.h.length,v));S.sel=null;draw()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if($('lib').classList.contains('open')||!$('promo').hidden)e.preventDefault();$('lib').classList.remove('open');$('promo').hidden=true}
  if(/INPUT|SELECT/.test(e.target.tagName))return;
  if(e.key==='ArrowLeft'){e.preventDefault();go(S.view-1)}if(e.key==='ArrowRight'){e.preventDefault();go(S.view+1)}
});
$('n0').onclick=()=>go(0);$('n1').onclick=()=>go(S.view-1);$('n2').onclick=()=>go(S.view+1);$('n3').onclick=()=>go(1e9);
$('flip').onclick=()=>{S.flip=!S.flip;draw()};
const sndUI=()=>{$('snd').setAttribute('aria-pressed',set.snd);$('snd').querySelector('.on').style.opacity=set.snd?1:0};
$('snd').onclick=()=>{set.snd=!set.snd;save();sndUI();beep('m')};
const CV={buttery:'Buttery',airy:'Airy',glassy:'Glassy',rounded:'Rounded'};
const voiceUI=()=>{const on=!!set.voice;$('vb').hidden=!talk&&!tts;$('vb').classList.toggle('on',on);$('vo').setAttribute('aria-pressed',on);
  $('vo').querySelector('span').textContent=on?'Voice on':'Read coach aloud';$('vr').hidden=$('vs').hidden=!on;if(!on)vnote('')};
$('vo').onclick=()=>{set.voice=!set.voice;save();voiceUI();set.voice?speak($('coach')):hush()};addEventListener('pagehide',hush);
$('vr').onclick=()=>$('vb').classList.contains('talking')?hush():speak($('coach'));
function voiceList(){
  const vs=voices();$('vsel').innerHTML=tts?Object.entries(CV).map(([k,n])=>`<option value="${k}">${n}</option>`).join(''):vs.map(v=>`<option value="${esc(v.voiceURI)}">${esc(v.name.replace(/^Microsoft |\(Natural\)| Online/g,''))} (${esc(v.lang)})</option>`).join('')||'<option value="">Device default</option>';
  $('vsel').value=tts?set.cv:vs.some(v=>v.voiceURI===set.bv)?set.bv:vs[0]?vs[0].voiceURI:'';$('vrate').value=String(set.rate);$('vtip').hidden=!!tts}
const SAMPLE='Play knight to F 3. Develop with a threat, and get ready to castle.';
$('vs').onclick=()=>{hush();voiceList();$('vdl').showModal()};
$('vsel').onchange=e=>{set[tts?'cv':'bv']=e.target.value;save();say2(SAMPLE)};$('vrate').onchange=e=>{set.rate=+e.target.value;save();say2(SAMPLE)};
$('vtry').onclick=()=>say2(SAMPLE);$('vcl').onclick=()=>$('vdl').close();$('vdl').onclick=e=>{if(e.target===$('vdl'))$('vdl').close()};$('vdl').onclose=hush;
if(talk&&talk.addEventListener)talk.addEventListener('voiceschanged',()=>{if($('vdl').open)voiceList()});
if(window.claude?.use)window.claude.use('tts').then(t=>{if(!t)return;hush();tts=t;t.onState(({state})=>talking(state==='speaking'||state==='starting'));voiceUI();if($('vdl').open)voiceList()}).catch(()=>{});
$('rnd').onclick=()=>{ // an opening you have not started, within the White/Black filter; then one still in progress; then any
  const pool=OPENINGS.filter(o=>o!==S.o&&(!sf||o.side===sf)),pick=[0,1].map(n=>pool.filter(o=>stat(o).st===n)).find(a=>a.length)||pool,o=pick[Math.random()*pick.length|0];
  $('lib').classList.remove('open');open(o,Math.max(0,o.lines.findIndex(l=>lineStage(l)<2)),'learn');$('list').querySelector('[aria-current=true]')?.scrollIntoView({block:'center'})};
const mode=m=>{const keep=m==='explore'?S.h.map(x=>x.san):[];S.rev=null;S.mode=m;S.side=S.o.side;S.flip=S.side==='b';begin(keep)};
$('modes').onclick=e=>{const b=e.target.closest('button');if(b)mode(b.dataset.v)};
$('ln').onchange=e=>open(S.o,+e.target.value);
$('re').onclick=()=>begin();$('undo').onclick=takeBack;
$('hint').onclick=()=>{
  if(S.mode==='drill'){if(!S.reveal){S.miss++;S.tries=2}S.adv=exp();S.reveal=true;S.msg=null}
  else{const fen=S.g.fen();if(!S.adv){if(!S.best||S.bf!==fen){$('hint').disabled=true;analyse(fen,{ms:600}).then(a=>{if(S.g.fen()===fen&&a.best){S.adv={from:a.best.slice(0,2),to:a.best.slice(2,4),san:sanOf(a.best),kind:'engine'};S.reveal=true;S.msg=null}draw()});return}}S.reveal=true;S.msg=null}
  draw()};
$('mvs').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)};
$('coach').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(a==='live')go(1e9);else if(a==='review')review();else if(a==='lib'){S.rev=null;if(innerWidth<1100){$('lib').classList.add('open');$('shut').focus()}else $('q').focus()}else if(a==='re')begin();else if(a==='undo')takeBack();else if(a==='ok'){S.msg=null;draw()}
  else if(a==='learn'||a==='drill')mode(a);else if(a==='next')open(S.o,S.li+1,'learn');
  else if(a==='on'){const s=S.h.map(x=>x.san);S.rev=null;S.mode='play';begin(s)}};
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('lib').classList.remove('open');open(OPENINGS.find(o=>o.id===b.dataset.o),0)};
$('q').oninput=list;$('pf').onchange=list;$('tot').onclick=e=>{if(e.target.closest('#rv')){S.rev=null;review()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)list()}); // a new day may bring reviews
$('sidef').onclick=e=>{const b=e.target.closest('button');if(!b)return;sf=b.dataset.v;for(const x of $('sidef').children)x.setAttribute('aria-pressed',x===b);list()};
$('open').onclick=()=>{$('lib').classList.add('open');$('shut').focus()};$('shut').onclick=()=>{$('lib').classList.remove('open');$('open').focus()};
$('mid').addEventListener('click',()=>$('lib').classList.remove('open'));$('side').addEventListener('click',e=>{if(e.target.id!=='open')$('lib').classList.remove('open')});
$('lvl').innerHTML=BOTS.map((b,i)=>`<option value="${i}">${b[0]}</option>`).join('');
for(const i of['lvl','sty']){$(i).value=set[i];$(i).onchange=e=>{set[i]=i==='lvl'?+e.target.value:e.target.value;save();draw()}}
for(const i of['show','evs']){$(i).checked=set[i];$(i).onchange=e=>{set[i]=e.target.checked;save();draw()}}
$('who').onchange=e=>{S.side=e.target.value;S.flip=S.side==='b';begin()};
sndUI();voiceUI();

// ---------- board colours: light, dark, letters on light, last move on light, last move on dark ----------
const THEMES={lagoon:['Lagoon','#edf1df','#5a9a8b','#3b776a','#cfe0a8','#8fb86f'],walnut:['Walnut','#f0dfc4','#a06d4a','#8a5836','#dfdc92','#b3a650'],harbour:['Harbour','#e6ecf3','#5d81a8','#3f6289','#c6e2b8','#86b48c'],
  plum:['Plum','#f0e6f0','#8d6a97','#6f4c7a','#cfe2b6','#9db183'],coral:['Coral','#fbe9e0','#c9705c','#a64f3c','#dfe0a0','#b9ad5e'],graphite:['Graphite','#e9e9e6','#7b8486','#565f61','#cfe0a8','#9ab37c']};
function paint(){if(!THEMES[set.theme])set.theme='lagoon';const v=THEMES[set.theme];try{localStorage.setItem('bookmove-board',JSON.stringify([v[1],v[2]]))}catch(e){} // so the loader matches
  ['lt','dk','cl','ll','ld'].forEach((k,i)=>document.documentElement.style.setProperty('--'+k,v[i+1]));
  for(const b of $('ths').children)b.setAttribute('aria-pressed',b.dataset.t===set.theme)}
$('ths').innerHTML=Object.entries(THEMES).map(([k,v])=>`<button data-t="${k}"><i style="background:repeating-conic-gradient(${v[2]} 0 25%,${v[1]} 0 50%) 0 0/50% 50%">${pic('wn')}</i>${v[0]}</button>`).join('');
$('ths').onclick=e=>{const b=e.target.closest('button');if(b){set.theme=b.dataset.t;save();paint()}};
$('thb').onclick=()=>$('thd').showModal();$('thc').onclick=()=>$('thd').close();$('thd').onclick=e=>{if(e.target===$('thd'))$('thd').close()};
paint();

// ---------- backup: export and import ----------
const inClaude=!!window.claude?.use;let dl=null;
if(inClaude)window.claude.use('downloads').then(d=>{dl=d;$('bdl').hidden=!d}).catch(()=>{});
$('bdl').hidden=inClaude;
const say=(t,bad)=>{$('bmsg').textContent=t;$('bmsg').className=bad?'bad':''};
const lineCount=()=>Object.values(db.prog).filter(p=>p.l).length;
const pack=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0'),on=`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;return{name:`chess-openings-progress-${on}.json`,text:JSON.stringify({app:'chess-openings-trainer',version:1,exported:on,prog:db.prog,days:db.days},null,1)}};
function merge(text){ // keeps the further-along record for each line; anything unknown or malformed is dropped
  let d;try{d=JSON.parse(text)}catch(e){return say('That is not a progress backup. Nothing was changed.',1)}
  if(!d||typeof d.prog!=='object'||!d.prog)return say('That is not a progress backup. Nothing was changed.',1);
  add(d);
}
function add(d){
  let seen=0,up=0;
  for(const o of OPENINGS)for(const l of o.lines){
    const q=Object.hasOwn(d.prog,l.id)&&d.prog[l.id];if(!q||typeof q!=='object')continue;seen++;
    const a=P(l),int=(v,hi)=>Number.isFinite(v)?Math.max(0,Math.min(hi,Math.floor(v))):0,before=JSON.stringify(a);
    const b={s:q.s||q.l||q.m?1:0,l:q.l||q.m?1:0,m:q.m?1:0,d:int(q.d,1e6),n:int(q.n,GAP.length-1),due:Number.isFinite(q.due)?int(q.due,day()+60):day()+1};
    const c={...a};if(a.s||b.s)c.s=1;if(a.l||b.l)c.l=1;if(b.d>(a.d||0))c.d=b.d;
    if(b.m&&(!a.m||b.due>a.due)){c.m=1;c.n=b.n;c.due=b.due}
    if(JSON.stringify(c)!==before){db.prog[l.id]=c;up++}}
  const t=day(),old=new Set(db.days),nd=(Array.isArray(d.days)?d.days:[]).filter(x=>Number.isInteger(x)&&x<=t&&x>t-1000&&!old.has(x));
  if(nd.length){db.days=[...new Set([...db.days,...nd])].sort((a,b)=>a-b);seen++}
  save();list();lines();draw();showCode();
  if(nd.length&&!up)return say('Added. Your practice days were updated.');
  say(!seen?'No progress for this app was found there.':up?`Added. ${up} ${up===1?'line':'lines'} updated, and nothing you already had was lost.`:'You already have all of that progress here.',!seen);
}
$('bkup').onclick=()=>{const n=lineCount();say(n?`${n} ${n===1?'line':'lines'} learned in this browser.`:'Nothing learned in this browser yet.');$('btx').value='';showCode();$('dlg').showModal()};
$('dlg').onclose=stopCam;
$('bcl').onclick=()=>$('dlg').close();$('dlg').onclick=e=>{if(e.target===$('dlg'))$('dlg').close()};
$('bdl').onclick=async()=>{const f=pack();
  if(dl){try{await dl.save({filename:f.name,data:f.text});say('Backup saved.')}catch(e){say('The download did not go through. Use Copy as text instead.',1)}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([f.text],{type:'application/json'}));a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);say('Backup downloaded as '+f.name+'.')};
$('bcp').onclick=async()=>{const t=pack().text;try{await navigator.clipboard.writeText(t);say('Copied. Paste it into Import on your other device.')}catch(e){$('btx').value=t;$('btx').focus();$('btx').select();say('Copy the selected text below.')}};
$('bfi').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)f.size>2e6?say('That file is too large to be a backup.',1):merge(await f.text())};
$('bim').onclick=()=>{const t=$('btx').value.trim();t?merge(t):say('Paste a backup first, or choose a file.',1)};

// ---------- QR code sync ----------
// The code holds a link with the progress packed into it: nothing is uploaded anywhere.
// Bytes: version, current streak (2), its last day (2), then per line: id hash (2), stage and review step (1), due day (2, mastered only), then a checksum.
const SITE='https://azeznassar.github.io/Chess-Openings-Trainer/';
const h16=t=>{let h=0x811c9dc5;for(const c of new TextEncoder().encode(t))h=Math.imul(h^c,0x01000193)>>>0;return(h>>>16^h)&0xffff};
const LINES=OPENINGS.flatMap(o=>o.lines),IDS=new Map(LINES.map(l=>[h16(l.id),l.id]));
const sum=a=>a.reduce((t,b)=>(t*31+b)&0xff,7);
function encode(){
  const b=[1],p2=v=>b.push(v>>8&255,v&255),n=streak(),t=day();p2(n);p2(n?(db.days.includes(t)?t:t-1):0);
  for(const l of LINES){const st=lineStage(l),p=P(l);if(!st)continue;p2(h16(l.id));b.push(st|(p.n||0)<<2);if(st===3)p2(p.due)}
  b.push(sum(b));return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function decode(t){ // null when this is not one of our codes
  const m=/#sync=([\w-]+)$/.exec(String(t).trim());if(!m)return null;
  try{const b=[...atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0));if(b.pop()!==sum(b)||b[0]!==1)return null;
    let i=1;const g2=()=>{if(i+2>b.length)throw 0;i+=2;return b[i-2]<<8|b[i-1]},n=Math.min(g2(),1000),last=g2(),prog={};
    while(i<b.length){const id=IDS.get(g2()),x=b[i++],st=x&3,due=st===3?g2():0;if(id)prog[id]={s:1,l:st>1?1:0,m:st>2?1:0,n:x>>2,...(st>2?{due}:{})}}
    return{prog,days:Array.from({length:n},(_,k)=>last-k)}}catch(e){return null}}
const link=()=>(inClaude||!/^http/.test(location.protocol)?SITE:location.origin+location.pathname)+'#sync='+encode();
function showCode(){
  const any=LINES.some(l=>lineStage(l));$('qrw').hidden=!any;$('qr0').hidden=any;if(!any)return;
  const q=qrcode(0,'L');q.addData(link());q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
  $('qr').innerHTML=`<svg viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges" role="img" aria-label="QR code holding your progress"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
$('qcp').onclick=async()=>{const t=link();try{await navigator.clipboard.writeText(t);say('Link copied. Open it on your other device.')}catch(e){$('dmore').open=true;$('btx').value=t;$('btx').select();say('Copy the selected link below.')}};
let cam=null,camId=0;
function stopCam(){camId++;if(cam){cam.getTracks().forEach(t=>t.stop());cam=null}$('vid').srcObject=null;$('camw').hidden=true;$('qsc').textContent='Scan a code'}
let qrLib;const reader=()=>qrLib=qrLib||new Promise((ok,no)=>{if(window.jsQR)return ok();const e=document.createElement('script');e.src='jsqr.js';e.onload=ok;e.onerror=()=>{qrLib=null;no()};document.head.append(e)});
const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
function look(src,w,h,max){const k=Math.min(1,max/Math.max(w,h));cv.width=Math.round(w*k);cv.height=Math.round(h*k);cx.drawImage(src,0,0,cv.width,cv.height);
  const r=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);return r&&r.data}
$('qsc').onclick=async()=>{
  if(cam)return stopCam();const id=++camId;
  if(!navigator.mediaDevices?.getUserMedia)return say('There is no camera access here. Choose a photo of the code instead.',1);
  try{await reader();const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}}});
    if(id!==camId||!$('dlg').open){s.getTracks().forEach(t=>t.stop());return}
    cam=s;$('camw').hidden=false;$('qsc').textContent='Stop camera';const v=$('vid');v.srcObject=s;await v.play();say('Point the camera at the code on your other device.');$('camw').scrollIntoView({block:'nearest'});
    const tick=()=>{if(id!==camId)return;const t=v.videoWidth&&look(v,v.videoWidth,v.videoHeight,960);
      if(t){const d=decode(t);if(d){stopCam();beep('w');add(d);$('dlg').scrollTop=0;return}say('That code is not from this app.',1)}
      setTimeout(tick,140)};tick();
  }catch(e){stopCam();say(e&&e.name==='NotFoundError'?'No camera was found. Choose a photo of the code instead.':'The camera is not available here. Choose a photo of the code instead.',1)}};
$('qph').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;stopCam();
  try{await reader();const b=await createImageBitmap(f);let t=null;for(const m of[1000,1800,600])if(t=look(b,b.width,b.height,m))break;
    const d=t&&decode(t);d?add(d):say(t?'That code is not from this app.':'No code was found in that photo. Try a sharper one, filled by the code.',1)}catch(x){say('That photo could not be read.',1)}};
addEventListener('pagehide',stopCam);
// a scanned link opens the app here: ask before adding, since anyone could send one
function fromLink(){
  if(!location.hash.startsWith('#sync='))return false;const d=decode(location.hash);
  try{history.replaceState(null,'',location.pathname+location.search+'#'+S.o.id)}catch(e){}
  if(!d){showCode();say('That sync link is incomplete. Try scanning the code again.',1);$('dlg').showModal();return true}
  const v=Object.values(d.prog),l=v.filter(p=>p.l).length,m=v.filter(p=>p.m).length;
  $('stx').textContent=`It has ${l} learned ${l===1?'line':'lines'}${m?`, ${m} of them mastered`:''}. It will be combined with what is already here, and nothing here is lost.`;
  $('sok').onclick=()=>{$('sdl').close();showCode();$('dlg').showModal();add(d)};$('sdl').showModal();return true}
$('sno').onclick=()=>$('sdl').close();

// ---------- install as an app (own website only, not inside Claude) ----------
if(!inClaude&&'serviceWorker'in navigator&&document.querySelector('link[rel=manifest]')){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  const solo=matchMedia('(display-mode: standalone)').matches||navigator.standalone,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);let ask=null;
  if(ios&&!solo)$('ins').hidden=false;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('ins').hidden=false});
  addEventListener('appinstalled',()=>{$('ins').hidden=true;ask=null});
  $('ins').onclick=async()=>{if(ask){ask.prompt();await ask.userChoice;ask=null;$('ins').hidden=true}else $('idl').showModal()};
  $('icl').onclick=()=>$('idl').close();
}

// ---------- start, and keep the game through page updates ----------
const byHash=()=>OPENINGS.find(o=>o.id===location.hash.slice(1));
addEventListener('hashchange',()=>{const o=byHash();if(o&&o!==S.o)open(o);else fromLink()});
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({o:S.o.id,li:S.li,mode:S.mode,side:S.side,h:S.h.map(x=>x.san),miss:S.miss,rev:S.rev}));
const start=d=>{
  const sync=location.hash.startsWith('#sync=')?location.hash:'';
  const o=d&&OPENINGS.find(x=>x.id===d.o);
  if(o&&o.lines[d.li]){S.o=o;S.li=d.li;S.mode=d.mode;S.side=d.side;S.flip=d.side==='b';S.rev=d.rev||null;begin(d.h||[]);S.miss=d.miss||0;draw()}
  else open(byHash()||OPENINGS[0],0,'learn');
  if(sync){try{history.replaceState(null,'',sync)}catch(e){}fromLink()}
  requestAnimationFrame(()=>window.boardReady?.());
};
hot?.ready?hot.ready(start):start(hot?.data);
}
