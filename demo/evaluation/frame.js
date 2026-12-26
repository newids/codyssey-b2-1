/* ---------- 평가 답변 영상의 틀: 질문 카드, 머리말, 자막, 소개와 마무리 ----------
 * 그리기 도구는 ../video/engine.js 를 함께 쓴다. BODY[번호](t,b)가 항목마다 답변을 그린다.
 * t: 장면 안의 시각, b: 답변 문장마다 말이 시작되는 시각. SOUND[번호](add,b)는 같은 시각에 맞춘 효과음이다.
 * 연출은 video-shotcraft(https://github.com/Vincentwei1021/video-shotcraft, Apache-2.0)의 레시피 문서를 참고해
 * 새로 구현했다. 주석의 괄호가 참고한 레시피 이름이다. */
const EV=DATA.evidence,ASKED=DATA.scenes.filter(s=>s.question),BODY={},SOUND={};
const SHUT=.55,SLIDE=.5; // 카드가 위로 빠지는 시간, 다음 카드가 올라오는 시간
const paint=c=>{ctx.fillStyle=c;ctx.fillRect(0,0,W,H)};

/* ---------- 글자 맞추기 ---------- */
function wrap(s,size,max,o={}){return s.split(' ').reduce((rows,word)=>{const next=rows.length?rows[rows.length-1]+' '+word:word;return rows.length&&width(next,size,o)<=max?[...rows.slice(0,-1),next]:[...rows,word]},[])}
/** 정한 줄 수에 들어가는 가장 큰 글자를 고른다. 넘치면 조용히 자르지 않고 멈춘다. */
function fit(s,sizes,max,rows,o={}){for(const size of sizes){const lines=wrap(s,size,max,o);if(lines.length<=rows&&lines.every(l=>width(l,size,o)<=max))return{size,lines}}throw new Error('글이 너무 깁니다: '+s)}
/** 폭을 넘으면 넘친 만큼 글자를 줄여 한 줄로 쓴다. 18px 보다 작아지면 멈춘다. */
function oneLine(s,x,y,size,max,color,o={}){const w=width(s,size,o),k=w>max?size*max/w:size;if(k<18)throw new Error('한 줄에 넣을 수 없습니다: '+s);text(s,x,y,k,color,o)}

/* ---------- 등장 ---------- */
const turn=(t,b)=>b.filter(x=>t>=x).length-1;
function rise(t,a,fn,d=26,len=.5){const p=seg(t,a,a+len,out);fade(p,()=>{ctx.save();ctx.translate(0,(1-p)*d);fn();ctx.restore()})}
function pop(t,a,x,y,fn){const u=clamp((t-a)/.4);if(!u)return;const k=lerp(.7,1,settle(u));fade(u*3,()=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.translate(-x,-y);fn();ctx.restore()})}
const phase=(t,a,z,fn)=>fade(seg(t,a,a+.35)*(1-seg(t,z-.35,z)),fn); // a~z 동안만 보인다
function clip(x,y,w,h,fn){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore()}
const typed=(s,t,a,len)=>s.slice(0,Math.floor(s.length*clamp((t-a)/len)));

/* ---------- 부품 ---------- */
const card=(x,y,w,h,o={})=>box(x,y,w,h,o.r??18,o.fill??C.white,o.bad?C.out:o.on?C.main:C.line,o.on||o.bad?4:2,o.dash);
function chip(s,x,y,o={}){const size=o.size??28,w=width(s,size,{w:700,mono:o.mono})+(o.pad??32);box(x-w/2,y-size*.86,w,size*1.72,size*.86,o.fill??C.tint,o.edge);text(s,x,y+1,size,o.ink??C.ink,{w:700,a:'center',mono:o.mono});return w}
function badge(x,y,r,p,ok=true){if(p<=0)return;box(x-r*p,y-r*p,2*r*p,2*r*p,r,ok?C.main:C.out);if(ok)check(x-r*.05,y,r*.48,clamp(p*2-1));else if(p>.5){const d=r*.38;line(x-d,y-d,x+d,y+d,C.white,r*.2);line(x+d,y-d,x-d,y+d,C.white,r*.2)}}
const code=(x,y,w,h,name,rows,t,a,o={})=>rise(t,a,()=>{const size=o.size??28;box(x,y,w,h,18,C.term);text(name,x+w-30,y+42,24,C.termMute,{mono:1,a:'right'});rows.forEach((s,i)=>fade(seg(t,a+.2+i*.08,a+.5+i*.08),()=>oneLine(s,x+34,y+(o.top??50)+i*(o.step??size*1.65),size,w-68,/yield|os\./.test(s)?'#8ff0c0':'#dcebe3',{mono:1})))});
const tone=s=>/^\$ /.test(s)?C.white:/^\[(오류|힌트)\]|^Traceback|Error:/.test(s)?'#ffab93':/^\[(경고|주의|안내)\]/.test(s)?'#f0c878':/완료\]/.test(s)?'#8ff0c0':'#dcebe3';
/** 터미널. rows: [글, 나타나는 시각]. 명령($)은 치는 것처럼 나온다 */
function terminal(x,y,w,h,rows,t,o={}){const size=o.size??26,step=o.step??size*1.55;box(x,y,w,h,18,C.term);
 rows.forEach(([s,a],i)=>{const cy=y+(o.top??44)+i*step,cmd=s.startsWith('$ ');if(t<a)return;oneLineClip(cmd?typed(s,t,a-.01,Math.min(.8,s.length*.02)):s,x+30,cy,size,w-60,tone(s),cmd?700:400,cmd?1:seg(t,a,a+.2))})}
function oneLineClip(s,x,y,size,max,color,w,a){if(s)fade(a,()=>oneLine(s,x,y,size,max,color,{mono:1,w}))}
const shell=(run,a,wait=.9)=>[['$ '+run.line,a],...[run.out,run.err].filter(Boolean).join('\n').split('\n').map((s,i)=>[s,a+wait+i*.12])];
const label=(s,x,y,o={})=>text(s,x,y,o.size??28,o.color??C.mute,{w:700,...o});

/* ---------- 질문 카드: 번호와 질문 전문을 보여 준 뒤 위로 빠진다 ---------- */
function ticks(here){const gap=1720/ASKED.length;ASKED.forEach((q,i)=>box(100+i*gap,944,gap-10,10,5,i===here?C.white:i<here?C.pale:'#2a6650'))}
function questionCard(sc,t){const here=ASKED.findIndex(s=>s.id===sc.id),{size,lines}=fit(sc.question,[66,60,54],1680,3,{w:700});box(0,0,W,H,0,C.deep);
 rise(t,.1,()=>{text('항목 '+sc.id[0]+'  '+sc.group,100,150,42,C.pale,{w:700});text((here+1)+' / '+ASKED.length,1820,150,36,C.pale,{mono:1,a:'right'})});
 rise(t,.18,()=>text(sc.id,88,340,230,C.white,{mono:1,w:700}),60);
 lines.forEach((l,i)=>rise(t,.34+i*.12,()=>text(l,100,560+i*size*1.5,size,C.white,{w:700}),34));ticks(here)}
/** 답하는 동안에도 질문 전문을 위에 남긴다 */
function heading(sc,t){const{size,lines}=fit(sc.question,[38,35,32],1540,2,{w:700});rise(t,sc.q+.02,()=>{box(100,62,150,76,38,C.main);text(sc.id,175,101,40,C.white,{mono:1,w:700,a:'center'});
  lines.forEach((l,i)=>text(l,280,101+(i-(lines.length-1)/2)*size*1.4,size,C.ink,{w:700}))},16,.35)}
function subtitle(sc,t,color=C.ink){const i=turn(t,sc.lines.map(l=>l[0]));if(i<0)return;const[a,s]=sc.lines[i],{size}=fit(s,[38,36,34],1720,1);rise(t,a,()=>text(s,960,1002,size,color,{w:700,a:'center'}),14,.35)}
function drawItem(sc,t){paint(C.bg);if(t>=sc.q){heading(sc,t);fade(seg(t,sc.q,sc.q+.3),()=>BODY[sc.id](t,sc.lines.map(l=>l[0]),sc));subtitle(sc,t)}
 const p=seg(t,sc.q-SHUT,sc.q);if(p<1){ctx.save();ctx.translate(0,-H*p);questionCard(sc,t);ctx.restore()}}

/* ---------- 소개: 쓰다 멈추고, 지우고, 고쳐 쓴다 (typewriter-moves) ---------- */
const SAY=keystrokes('동작합니다'),PLAIN_SAY='동작합니다',WHY=keystrokes('이유까지 답합니다');
const PEN=(()=>{const a=.9,b=a+SAY.length*2.4*F,c=b+18*F,d=c+PLAIN_SAY.length*2.6*F,e=d+WHY.length*1.8*F;return{a,b,c,d,e}})();
const penned=t=>t<PEN.b?SAY[Math.floor(clamp((t-PEN.a)/(PEN.b-PEN.a))*(SAY.length-1))]:t<PEN.c?PLAIN_SAY:t<PEN.d?PLAIN_SAY.slice(0,PLAIN_SAY.length-Math.floor((t-PEN.c)/(PEN.d-PEN.c)*PLAIN_SAY.length)):WHY[Math.floor(clamp((t-PEN.d)/(PEN.e-PEN.d))*(WHY.length-1))];
const KINDS=[...new Set(ASKED.map(s=>s.id[0]))].map(id=>({id,items:ASKED.filter(s=>s.id[0]===id)})),KIND_AT=i=>PEN.e+.2+i*.16;
function drawIntro(sc,t){paint(C.deep);rise(t,.1,()=>text('B2-1 평가 답변',100,150,42,C.pale,{w:700}));rise(t,.2,()=>text('용돈 기입장은',100,320,120,C.white,{w:800}),40);
 if(t>PEN.a-.3){const s=penned(t),busy=t<PEN.b||(t>=PEN.c&&t<PEN.e);text(s,100,486,120,t<PEN.d?C.pale:C.white,{w:800});if(busy||(t<PEN.e+1&&Math.floor(t/(5*F))%2===0))box(110+width(s,120,{w:800}),430,11,112,3,C.white)}
 KINDS.forEach((k,i)=>rise(t,KIND_AT(i),()=>{const x=100+i*438;box(x,640,406,230,20,null,C.pale,2);text('항목 '+k.id,x+32,692,30,C.pale,{w:700});text(k.items.length+'개',x+374,692,30,C.white,{w:700,a:'right'});
  text(k.items[0].group,x+32,762,46,C.white,{w:800});k.items.forEach((_,j)=>box(x+32+j*50,820,38,10,5,C.pale))},40));subtitle(sc,t,C.white)}
/* ---------- 마무리: 근거가 세로로 굴러 멈춘다 (vertical-word-roll-blur-cycle) ---------- */
const PROOFS=['출력으로','코드로','테스트로'],PROOF_AT=[1.5,2.8],PROOF_LEN=.55,CLOSING=PROOF_AT[1]+PROOF_LEN*.8;
const reel=t=>PROOF_AT.reduce((s,a)=>s+settle(clamp((t-a)/PROOF_LEN)),0);
function drawOutro(sc,t){paint(C.deep);const size=120,x=100,y=360,at=reel(t),speed=Math.abs(reel(t+F)-at)*30;rise(t,.1,()=>text('질문을 받으면',100,150,42,C.pale,{w:700}));
 clip(80,y-92,860,184,()=>PROOFS.forEach((s,i)=>{const d=Math.abs(i-at);if(d<1.2)blurY(s,x,y+(i-at)*size*1.36,size,d<.4?C.white:C.pale,clamp(1.1-d),Math.min(14,5*d+speed))}));
 rise(t,.3,()=>text('답합니다',134+lerp(...[0,1].map(k=>width(PROOFS[Math.min(2,Math.floor(at)+k)],size,{w:700})),at%1),y,size,C.white,{w:700}));
 [['시연 재생기','명령을 한 단계씩'],['가이드 영상','만드는 과정 2분'],['GitHub 저장소','코드와 테스트']].forEach(([a,s],i)=>rise(t,sc.lines[1][0]+.2+i*.2,()=>{const l=100+i*584;box(l,640,552,170,20,null,C.pale,2);text(a,l+34,704,42,C.white,{w:700});text(s,l+34,764,30,C.pale)}));
 fade(seg(t,.8,1.4),()=>text('나레이션은 AI 합성 음성입니다',1820,880,26,C.pale,{a:'right'}));subtitle(sc,t,C.white)}
