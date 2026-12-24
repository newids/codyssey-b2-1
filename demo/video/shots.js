/* ---------- 연출 여덟 가지 ----------
 * video-shotcraft(https://github.com/Vincentwei1021/video-shotcraft, Apache-2.0)의 레시피 문서를 참고해
 * 캔버스와 이 과제의 실제 데이터에 맞게 새로 구현했다. 구역 제목의 괄호가 참고한 레시피 이름이다. */
const won=n=>n.toLocaleString('ko-KR'),isIn=r=>r[2]==='income',signed=r=>(isIn(r)?'+':'-')+won(r[4]);
/** 장부 한 줄. k는 글자 크기 배율, wide면 메모와 태그까지 그린다 */
function ledgerRow(r,x,y,size,o={}){const u=size/2,c=o.color;text(r[0],x,y,size,c||C.mute,{mono:1});text(r[1],x+u*11,y,size,c||C.ink,{mono:1});text(r[3],x+u*23,y,size,c||C.ink,{mono:1});
 text(signed(r),x+u*44,y,size,c||(isIn(r)?C.in:C.out),{mono:1,w:700,a:'right'});if(o.wide){text(r[5],x+u*46,y,size,c||C.ink,{mono:1});text(r[6],x+u*59,y,size,c||C.mute,{mono:1})}}
const jsonLine=r=>JSON.stringify({id:r[0],type:r[2],date:r[1],amount:r[4],category:r[3],memo:r[5],tags:r[6]?r[6].split(','):[]}).replace(/":/g,'": ').replace(/,"/g,', "');

/* ---------- 소개: 평범한 말을 쓰다 멈추고, 지우고, 고쳐 쓴다 (typewriter-moves) ---------- */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** 한글을 자판으로 치는 순서(초성, 중성, 종성)대로 만든 중간 모습들 */
function keystrokes(s){return[...s].reduce(({head,all},ch)=>{const c=ch.charCodeAt(0)-0xac00,jong=c%28,forms=c<0||c>11171?[ch]:[CHO[Math.floor(c/588)],String.fromCharCode(0xac00+c-jong),...(jong?[ch]:[])];return{head:head+ch,all:[...all,...forms.map(f=>head+f)]}},{head:'',all:['']}).all}
const PLAIN='기능이 많은',PITCH='데이터가 안전한',DRAFT=keystrokes(PLAIN),FINAL=keystrokes(PITCH);
// 세 가지 속도: 처음 치기, 지우기, 망설임 없이 고쳐 쓰기
const TYPE=(()=>{const a=1.3,b=a+DRAFT.length*2.6*F,c=b+22*F,d=c+PLAIN.length*2.6*F,e=d+FINAL.length*1.7*F;return{a,b,c,d,e}})();
function headline(t){if(t<TYPE.b)return DRAFT[Math.floor(clamp((t-TYPE.a)/(TYPE.b-TYPE.a))*(DRAFT.length-1))];if(t<TYPE.c)return PLAIN;
 if(t<TYPE.d)return PLAIN.slice(0,PLAIN.length-Math.floor((t-TYPE.c)/(TYPE.d-TYPE.c)*PLAIN.length));return FINAL[Math.floor(clamp((t-TYPE.d)/(TYPE.e-TYPE.d))*(FINAL.length-1))]}
function drawIntro(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);
 const p=seg(t,.3,.9,out);fade(p,()=>text('용돈 기입장',100,560+(1-p)*40,124,C.white,{w:800}));
 if(t>.9){const s=headline(t),blink=x=>Math.floor((t-x)/(5*F))%2===0,busy=t<TYPE.b||(t>=TYPE.c&&t<TYPE.e);text(s,100,410,124,t<TYPE.d?C.pale:C.white,{w:800});
  if(busy||(t<TYPE.c?blink(TYPE.b):t<TYPE.e+20*F&&blink(TYPE.e)))box(108+width(s,124,{w:800}),352,11,116,3,C.white)}
 fade(seg(t,TYPE.e+.3,TYPE.e+.8),()=>text('B2-1 과제를 수행한 과정과 결과',104,706,40,C.pale));
 // 오른쪽 장부에는 고쳐 쓴 뒤부터 실제 거래가 적힌다
 const q=seg(t,TYPE.e-.3,TYPE.e+.5,out);fade(q,()=>{ctx.save();ctx.translate(1080+(1-q)*60,300);box(0,0,740,500,18,C.white);for(let i=0;i<7;i++)line(30,72+i*62,710,72+i*62,C.rule,2);
  text('transactions.jsonl',34,40,26,C.mute,{mono:1});DATA.before.forEach((r,i)=>{const w=seg(t,TYPE.e+.5+i*.28,TYPE.e+.85+i*.28,x=>x);ctx.save();ctx.beginPath();ctx.rect(20,74+i*62,700*w,60);ctx.clip();ledgerRow(r,34,104+i*62,28);ctx.restore()});ctx.restore()})}

/* ---------- 만든 순서: 단계 카드가 쌓이며 더미를 누르고, 코드 줄 수가 넘어간다 (list-stack-press) ---------- */
const STEPS=DATA.steps.reduce((r,s)=>[...r,{...s,before:r.reduce((a,b)=>a+b.lines,0)}],[]),TOTAL=STEPS.reduce((a,b)=>a+b.lines,0);
const CUE=i=>1.6+i*.62,FLY=22*F,LAST_CUE=CUE(STEPS.length-1);
function drawStack(t){const press=STEPS.reduce((s,g,i)=>s+(i&&t>CUE(i)?8*pulse(t,CUE(i),CUE(i)+4*F,CUE(i)+10*F):0),0),landed=STEPS.filter((g,i)=>t>=CUE(i)).length;
 STEPS.forEach((g,i)=>{const c=CUE(i),q=clamp((t-c+FLY)/FLY);if(q<=0)return;const p=out(q),z=1-p,y=204+i*79+z*620+(i<landed-1||t>=c+.01?press:0),tilt=(i%2?1:-1)*2*z*Math.PI/180,k=1+.06*z;
  ctx.save();ctx.translate(700,y+35);ctx.rotate(tilt);ctx.scale(k,k);ctx.save();ctx.shadowColor='rgba(6,48,31,'+lerp(.1,.26,z)+')';ctx.shadowBlur=lerp(6,60,z);ctx.shadowOffsetY=lerp(2,42,z);box(-600,-35,1200,70,12,C.white);ctx.restore();box(-600,-35,1200,70,12,null,C.line);
  // 카드가 멈춘 뒤에 이름 뒤로 형광펜이 지나간다
  const hl=seg(t,c+3*F,c+12*F,out);box(-528,-6,(width(g.name,30,{w:700})+12)*hl,24,4,C.tint);
  text(String(g.n),-566,1,32,C.main,{mono:1,w:700,a:'center'});text(g.name,-522,1,30,C.ink,{w:700});text(g.files.join('  '),-170,1,23,C.mute,{mono:1});text(g.lines+'줄',574,1,28,C.ink,{mono:1,w:700,a:'right'});
  const sweep=seg(t,LAST_CUE+.7,LAST_CUE+1.3,x=>x);if(sweep>0&&sweep<1){ctx.beginPath();ctx.roundRect(-600,-35,1200,70,12);ctx.clip();const x=lerp(-1000,1000,sweep)-i*24,s=ctx.createLinearGradient(x-150,0,x+150,40);s.addColorStop(0,'rgba(80,190,140,0)');s.addColorStop(.5,'rgba(80,190,140,.34)');s.addColorStop(1,'rgba(80,190,140,0)');ctx.fillStyle=s;ctx.fillRect(-600,-35,1200,70)}
  ctx.restore()});
 // 첫 카드보다 숫자판이 먼저 나와 시선을 모은다
 const a=seg(t,.5,.95,out),g=STEPS[Math.max(0,landed-1)],roll=landed?seg(t,CUE(landed-1),CUE(landed-1)+9*F,out):0,done=landed===STEPS.length&&roll===1;
 fade(a,()=>{ctx.save();ctx.translate(1590,520);ctx.scale(lerp(.9,1,a),lerp(.9,1,a));text('작성한 코드',0,-118,32,C.mute,{a:'center'});const w=width('0',150,{mono:1,w:700})*String(TOTAL).length;digitRoll(landed?g.before:0,landed?g.before+g.lines:0,roll,-w/2,6,150,done?C.main:C.ink);text('줄, 모듈 '+DATA.modules+'개',0,122,32,done?C.main:C.mute,{a:'center',w:700});ctx.restore()})}

/* ---------- 입력: 유리 입력창에 틀린 날짜를 치고, 고쳐 친다 (glass-pill-dictation-typing) ---------- */
const PILL={pop:.6,typeA:1.1,endA:2,reject:2.5,clear:5,typeB:5.4,endB:6.1,ok:6.4},WRONG='2024-13-40',ADDED=DATA.before[5],RIGHT=ADDED[1];
const FIELDS=[['날짜',ADDED[1]],['타입',ADDED[2]],['카테고리',ADDED[3]],['금액',won(ADDED[4])],['메모',ADDED[5]],['태그','없음']],FIELD=i=>7+i*.22,RECORD=9.2;
function drawPill(t){const p=seg(t,PILL.pop,PILL.pop+20*F,snappy),glow=1-seg(t,PILL.pop+10*F,PILL.endA),bad=seg(t,PILL.reject,PILL.reject+.15)*(1-seg(t,PILL.clear,PILL.clear+.3)),good=seg(t,PILL.ok,PILL.ok+.2);
 const k=lerp(1.25,1,p),w=1240,h=132,shake=t>PILL.reject?Math.sin((t-PILL.reject)*46)*16*Math.exp(-(t-PILL.reject)*8):0;
 fade(seg(t,PILL.pop,PILL.pop+2*F,x=>x),()=>{ctx.save();ctx.translate(960+shake,310);ctx.scale(k,k);
  const sun=ctx.createRadialGradient(330,0,0,330,0,440);sun.addColorStop(0,'rgba(60,190,130,'+.6*glow+')');sun.addColorStop(1,'rgba(60,190,130,0)');ctx.save();ctx.scale(1,.42);ctx.fillStyle=sun;ctx.fillRect(-140,-450,940,900);ctx.restore();
  ctx.save();ctx.shadowColor='rgba(6,48,31,.2)';ctx.shadowBlur=50;ctx.shadowOffsetY=20;box(-w/2,-h/2,w,h,66,'#fbfefc');ctx.restore();
  const g=ctx.createLinearGradient(-w/2,0,w/2,0);[[0,0],[.38,.12],[.78,.5],[1,.92]].forEach(([x,a])=>g.addColorStop(x,'rgba(38,166,110,'+a*glow+')'));box(-w/2,-h/2,w,h,66,g);
  box(-w/2,-h/2,w,h,66,null,bad?mix(C.line,C.out,bad):good?mix(C.line,C.main,good):C.line,bad||good?4:2.5);
  text('날짜(YYYY-MM-DD):',-560,2,36,C.mute,{mono:1});
  const s=t<PILL.clear?WRONG.slice(0,Math.floor(WRONG.length*clamp((t-PILL.typeA)/(PILL.endA-PILL.typeA))+1e-6)):t<PILL.typeB?WRONG.slice(0,WRONG.length-Math.ceil(WRONG.length*clamp((t-PILL.clear)/.3))):RIGHT.slice(0,Math.floor(RIGHT.length*clamp((t-PILL.typeB)/(PILL.endB-PILL.typeB))+1e-6));
  const x0=-210;text(s,x0,2,56,bad>.5?C.out:C.ink,{mono:1,w:700});if(t<PILL.ok&&!(bad>.5))box(x0+8+s.length*28,-34,5,68,2,C.main);
  const tone=bad>.5?C.out:C.main;ctx.beginPath();ctx.arc(554,0,46,0,7);ctx.fillStyle=mix('#eef6f1',tone,Math.max(glow,bad,good));ctx.fill();
  if(good)check(552,0,20,good);else if(bad>.5){line(538,-16,570,16,C.white,7);line(570,-16,538,16,C.white,7)}else{const v=mix(C.mute,'#ffffff',glow);line(570,-17,570,8,v,5);arrow(572,8,534,8,v,5,13)}ctx.restore()})}
function drawInput(t){drawPill(t);
 const e=seg(t,PILL.reject+.2,PILL.reject+.6,out)*(1-seg(t,PILL.clear,PILL.clear+.3));fade(e,()=>{const L=DATA.rejects[0].split('\n');box(340,440+(1-e)*24,1240,160,18,C.outT,C.out);L.forEach((s,i)=>text(s,392,494+i*54+(1-e)*24,36,C.out,{mono:1,w:i?500:700}))});
 // 통과한 값 여섯 개가 모여 JSON 한 줄이 된다
 const m=seg(t,RECORD,RECORD+.8);FIELDS.forEach(([k,v],i)=>{const q=seg(t,FIELD(i),FIELD(i)+.4,out);if(q<=0||m>=1)return;const x=340+(i%3)*420,y=470+Math.floor(i/3)*150;fade(q*(1-seg(m,.6,1)),()=>{const X=lerp(x,760,m),Y=lerp(y,700,m)+(1-q)*30;box(X,Y,400,124,16,C.white,C.main,3);text(k,X+28,Y+38,26,C.mute);text(v,X+28,Y+84,38,C.ink,{mono:1,w:700});check(X+356,Y+38,11,seg(t,FIELD(i)+.2,FIELD(i)+.5),C.main)})});
 fade(seg(t,RECORD+.5,RECORD+.9),()=>{const s=jsonLine(ADDED),n=Math.floor(s.length*seg(t,RECORD+.6,RECORD+2,x=>x));box(100,560,1720,220,18,C.term);text('transactions.jsonl',140,612,28,C.termMute,{mono:1});text(s.slice(0,n),140,694,25,C.white,{mono:1})})}

/* ---------- 저장: 임시 파일이 책상에서 떠올라 원본 자리에 내려앉는다 (element-body-moves) ---------- */
const DESK=120,LIFTOFF=5.6,LAND=8.1,SHEET={w:700,h:430},HOME={x:200,y:350},SIDE={x:1020,y:350},WRITE=i=>1.6+i*.5;
function paper(x,y,title,rows,o={}){box(x,y,SHEET.w,SHEET.h,14,C.white,o.edge||C.line,o.edge?4:2);text(title,x+30,y+40,28,o.edge?C.main:C.ink,{mono:!o.edge,w:700});
 rows.forEach((r,i)=>{line(x+26,y+72+i*56,x+SHEET.w-26,y+72+i*56,C.rule,2);const a=o.shown?o.shown(i):1;fade(a,()=>{if(o.mark===i)box(x+18,y+77+i*56,SHEET.w-36,46,8,C.warnT);ledgerRow(r,x+30,y+101+i*56,27)})})}
function drawAtomic(t){const up=Math.min(seg(t,LIFTOFF,LIFTOFF+.7,out),1-fall(clamp((t-LAND+.36)/.36))),move=seg(t,LIFTOFF+.55,LAND-.45),z=up*DESK,landed=t>=LAND,x=lerp(SIDE.x,HOME.x,move),dip=landed?1-.012*Math.exp(-(t-LAND)*9):1;
 view({px:960,py:560,sx:960,sy:560,rx:lerp(28,20,seg(t,0,13,q=>q)),d:2100},()=>{
  shadow(outline(110,270,1700,600,34),30,.12);box(110,270,1700,600,34,'#dcebe3',C.line);
  if(!landed)paper(HOME.x,HOME.y,'transactions.jsonl',DATA.before,{mark:-1});
  fade(seg(t,LAND+.4,LAND+.9),()=>{box(SIDE.x,SIDE.y,SHEET.w,SHEET.h,14,null,C.mute,3,[14,12]);text('임시 파일은 남지 않습니다',SIDE.x+SHEET.w/2,SIDE.y+SHEET.h/2,32,C.mute,{a:'center'})});
  const a=seg(t,.8,1.3);if(a>0)fade(a,()=>{ground(x,HOME.y,SHEET.w,SHEET.h,14,z,DESK);raise(z,()=>paper(x,HOME.y+(1-dip)*200,landed?'transactions.jsonl':'임시 파일',DATA.after,{edge:landed?null:C.main,mark:3,shown:i=>seg(t,WRITE(i),WRITE(i)+.25)}))})});
 const tag=t<LIFTOFF?['전부 쓰기',seg(t,1.4,1.8)*(1-seg(t,LIFTOFF-.3,LIFTOFF))]:['os.replace',seg(t,LIFTOFF+.1,LIFTOFF+.5)];
 fade(tag[1],()=>{const w=width(tag[0],34,{mono:t>=LIFTOFF,w:700})+64;box(960-w/2,210,w,68,34,C.main);text(tag[0],960,245,34,C.white,{mono:t>=LIFTOFF,a:'center',w:700})})}

/* ---------- 구조: 모듈 목록이 뒤집혀 프로그램이 되고 다섯 역할이 한 번에 이어진다 (integration-hub-map) ---------- */
const FLIP=1.9,FLIP_LEN=35*F,JOIN=FLIP+FLIP_LEN+.12,PIPE=JOIN+12*F,HUB={x:960,y:490,w:640,h:400};
const ROLES=[['CLI','입력을 받고 결과를 출력'],['서비스','업무 규칙과 집계'],['데코레이터','예외, 로그, 시간 측정'],['모델','데이터 구조와 검증'],['저장소','파일을 읽고 쓰기']];
const SPOTS=[[290,310],[290,670],[960,860],[1630,670],[1630,310]],NODE={w:400,h:124};
const FILES=STEPS.flatMap(s=>s.files);
const PIPES=SPOTS.map(([x,y])=>{if(x===HUB.x)return curve([x,y-62],[x,y-80],[x,HUB.y+HUB.h/2+20],[x,HUB.y+HUB.h/2]);
 const d=x<HUB.x?1:-1,a=[x+d*NODE.w/2,y],b=[HUB.x-d*HUB.w/2,HUB.y+(y<HUB.y?-70:70)];return curve(a,[a[0]+d*90,a[1]],[b[0]-d*90,b[1]],b)});
function hubFront(){const x=HUB.x-HUB.w/2,y=HUB.y-HUB.h/2;box(x,y,HUB.w,HUB.h,24,C.white,C.line,3);text('모듈',x+38,y+48,34,C.ink,{w:700});text(FILES.length+'개',x+HUB.w-38,y+48,34,C.main,{w:700,a:'right'});
 FILES.forEach((f,i)=>text(f,x+38+(i%3)*198,y+108+Math.floor(i/3)*41,25,C.ink,{mono:1}))}
function hubBack(t){const x=HUB.x-HUB.w/2,y=HUB.y-HUB.h/2;box(x,y,HUB.w,HUB.h,24,C.main);text('budget_app',HUB.x,HUB.y-44,82,C.white,{mono:1,w:700,a:'center'});text('python -m budget_app',HUB.x,HUB.y+38,34,C.tint,{mono:1,a:'center'});
 fade(seg(t,PIPE+.4,PIPE+.8),()=>{box(HUB.x-235,HUB.y+94,470,58,29,C.white);text('CLI → 서비스 → 저장소 → 모델',HUB.x,HUB.y+124,27,C.main,{w:700,a:'center'})})}
function drawHub(t){const ry=seg(t,FLIP,FLIP+FLIP_LEN,p=>1-Math.pow(1-p,3))*180-7*pulse(t,FLIP-.45,FLIP-.12,FLIP+.05);
 PIPES.forEach(p=>{const g=seg(t,PIPE,PIPE+10*F,out);strokePath(p,g,C.tint,20);strokePath(p,g,C.main,8)});
 fade(seg(t,PIPE+.35,PIPE+.6),()=>PIPES.forEach((p,i)=>strokePath(p,1,C.white,5,[16,74],-(t*140+i*31))));
 const breath=1+.01*Math.sin((t-PIPE)*2.4)*seg(t,PIPE+.5,PIPE+1.2);
 view({px:HUB.x,py:HUB.y,sx:HUB.x,sy:HUB.y,ry:ry>90?ry-180:ry,d:1700,s:lerp(.94,1,seg(t,.2,.7,out))*breath},()=>fade(seg(t,.2,.6),()=>{shadow(outline(HUB.x-300,HUB.y-170,600,390,26),34,.24);if(ry>90)hubBack(t);else hubFront()}));
 // 카드가 옆면을 보이는 순간에만 짧게 빛난다
 const edge=FLIP+FLIP_LEN*(1-Math.cbrt(.5));fade(pulse(t,edge-F,edge+F,edge+4*F),()=>{const g=ctx.createRadialGradient(HUB.x,HUB.y,0,HUB.x,HUB.y,300);g.addColorStop(0,'rgba(90,210,155,.95)');g.addColorStop(1,'rgba(90,210,155,0)');ctx.save();ctx.translate(HUB.x,0);ctx.scale(.22,1);ctx.translate(-HUB.x,0);ctx.fillStyle=g;ctx.fillRect(HUB.x-320,HUB.y-320,640,640);ctx.restore()});
 const pop=clamp((t-JOIN)/(10*F)),k=pop<=0?0:1+2.2*Math.pow(pop-1,3)+1.2*Math.pow(pop-1,2);
 if(k>0)SPOTS.forEach(([x,y],i)=>fade(seg(t,JOIN,JOIN+.1),()=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.save();ctx.shadowColor='rgba(6,48,31,.16)';ctx.shadowBlur=26;ctx.shadowOffsetY=10;box(-NODE.w/2,-NODE.h/2,NODE.w,NODE.h,20,C.white);ctx.restore();box(-NODE.w/2,-NODE.h/2,NODE.w,NODE.h,20,null,C.line);text(ROLES[i][0],0,-20,36,C.main,{w:800,a:'center'});text(ROLES[i][1],0,28,27,C.ink,{a:'center'});ctx.restore()}))}

/* ---------- 둘러보기: 시연을 마친 장부 위를 낮게 날며 훑는다 (graze-face-tour) ---------- */
const FIN=DATA.final,TOUR_H=70,JAN=FIN.tx.filter(r=>r[1].startsWith('2024-01')&&!isIn(r)).reduce((a,r)=>a+r[4],0),BUDGET=FIN.budgets[0][1];
const PATH=[[0,{px:480,py:330,rx:57,rz:-20,s:2.1}],[3.4,{px:700,py:600,rx:55,rz:-10,s:2}],[6.2,{px:1440,py:400,rx:52,rz:12,s:1.9}],[8.4,{px:1480,py:720,rx:48,rz:14,s:1.8}],[10.6,{px:960,py:540,rx:12,rz:0,s:1.02}],[13,{px:960,py:540,rx:8,rz:0,s:1.05}]];
/** 지점마다 멈추지 않도록 이웃한 지점의 기울기를 이어서 지난다 */
function flight(t){const i=Math.max(0,PATH.findIndex((k,j)=>j+1===PATH.length-1||t<PATH[j+1][0])),n=PATH.length-1,k=j=>PATH[Math.max(0,Math.min(n,j))];
 const h=k(i+1)[0]-k(i)[0],u=clamp((t-k(i)[0])/h),u2=u*u,u3=u2*u,slope=(j,f)=>j===0||j===n?0:(k(j+1)[1][f]-k(j-1)[1][f])/(k(j+1)[0]-k(j-1)[0]);
 return Object.fromEntries(Object.keys(PATH[0][1]).map(f=>[f,(2*u3-3*u2+1)*k(i)[1][f]+(u3-2*u2+u)*h*slope(i,f)+(3*u2-2*u3)*k(i+1)[1][f]+(u3-u2)*h*slope(i+1,f)]))}
const TILE=(title,x,y,w,h,land,body)=>({x,y,w,h,land,paint(){box(x,y,w,h,14,C.white,C.line);text(title,x+26,y+36,24,C.mute,{mono:1});body(x,y)}});
const FLYERS=[...FIN.tx.map((r,i)=>({x:190,y:236+i*56,w:960,h:48,land:1.1+i*.27,paint(){box(190,236+i*56,960,48,8,C.white,C.line);ledgerRow(r,206,261+i*56,24,{wide:1})}})),
 TILE('budgets.jsonl',1210,180,520,206,5.4,(x,y)=>{text('1월 예산 '+won(BUDGET)+'원',x+26,y+86,32,C.ink,{w:700});box(x+26,y+116,468,30,8,C.bg,C.line);box(x+26,y+116,468,30,8,C.out);line(x+26+468*BUDGET/JAN,y+108,x+26+468*BUDGET/JAN,y+154,C.ink,4);text('지출 '+won(JAN)+'원',x+26,y+178,26,C.out,{w:700})}),
 TILE('categories.jsonl',1210,410,520,150,6.2,(x,y)=>text(FIN.cats.join(', '),x+26,y+94,25,C.ink,{mono:1})),
 TILE('recurring.jsonl',1210,584,520,150,7,(x,y)=>{const r=FIN.rules[0];text('매월 '+r[1]+'일 '+r[4]+' '+won(r[3])+'원',x+26,y+94,30,C.ink,{w:700})}),
 TILE('meta.jsonl',1210,758,520,130,7.7,(x,y)=>text('마지막 거래 번호 '+FIN.meta.transaction,x+26,y+88,30,C.ink,{w:700}))];
function drawTour(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);
 view({...flight(t),sx:960,sy:lerp(560,480,seg(t,8.4,10.6)),d:1500},()=>{shadow(outline(120,130,1680,800,30),40,.5);box(120,130,1680,800,30,C.bg);box(160,160,1020,740,16,C.white,C.line);text('transactions.jsonl',206,198,26,C.ink,{mono:1,w:700});
  for(let i=0;i<=11;i++)line(190,232+i*56,1150,232+i*56,C.rule,2);
  const air=FLYERS.map(n=>({n,z:(1-fall(clamp((t-n.land+1.1)/1.1)))*TOUR_H}));
  air.forEach(({n,z})=>{if(z>.5)ground(n.x,n.y,n.w,n.h,10,z,TOUR_H)});air.forEach(({n,z})=>raise(z,()=>n.paint()))});
 farBlur(520,9*(1-seg(t,8.8,10.4)));
 const g=ctx.createLinearGradient(0,850,0,965);g.addColorStop(0,'rgba(8,61,42,0)');g.addColorStop(1,'rgba(8,61,42,.95)');ctx.fillStyle=g;ctx.fillRect(0,850,W,230)}

/* ---------- 요약: 증거 화면이 한 칸 넘어갈 때 동사가 바뀐다 (word-relay-filmstrip) ---------- */
const VERBS=['되묻습니다','경고합니다','기억합니다'],NOTES=['틀린 값은 그 항목만 다시 입력받습니다.','예산을 넘으면 넘은 금액을 알려 줍니다.','껐다 켜도 거래가 그대로 남아 있습니다.'];
const CUT=[0,3.1,6.1],REEL={x:100,w:820,h:460,gap:90,cy:540},SUM=DATA.summary;
const FRAMES=[{dark:1,draw(){[['날짜(YYYY-MM-DD): '+WRONG,C.white],...DATA.rejects[0].split('\n').map(s=>[s,'#ffab93']),['날짜(YYYY-MM-DD): '+RIGHT,C.white]].forEach(([s,c],i)=>text(s,44,104+i*84,28,c,{mono:1}))}},
 {draw(){text(SUM.month+' 지출',44,80,34,C.mute);text(won(SUM.expense)+'원',44,150,68,C.out,{w:800});const top=SUM.expense*1.06;box(44,216,732,56,12,C.bg,C.line);box(44,216,732*SUM.expense/top,56,12,C.out);const lx=44+732*SUM.budget/top;line(lx,202,lx,286,C.ink,5);text('예산 '+won(SUM.budget)+'원',lx,316,30,C.ink,{a:'right'});text('[경고] 예산을 '+(SUM.expense-SUM.budget)+'원 초과했습니다!',44,396,33,C.out,{mono:1,w:700})}},
 {dark:1,draw(){text('$ head -2 transactions.jsonl',44,72,30,C.termMute,{mono:1});FIN.tx.slice(0,2).forEach((r,k)=>{const s=jsonLine(r);for(let i=0;i*50<s.length;i++)text(s.slice(i*50,i*50+50),44,138+k*156+i*44,28,C.white,{mono:1})})}}];
function drawRelay(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);const n=CUT.filter(c=>t>=c).length-1,pos=CUT.reduce((s,c,i)=>s+(i?seg(t,c-8*F,c+10*F):0),0);
 fade(seg(t,.05,.5),()=>FRAMES.forEach((f,i)=>{const d=Math.min(1,Math.abs(i-pos)),y=REEL.cy+(i-pos)*(REEL.h+REEL.gap),k=1-.06*d;if(Math.abs(i-pos)>1.6)return;ctx.save();ctx.translate(REEL.x+REEL.w/2,y);ctx.scale(k,k);ctx.translate(-REEL.w/2,-REEL.h/2);
  ctx.save();ctx.shadowColor='rgba(6,48,31,'+.22*(1-d)+')';ctx.shadowBlur=50;ctx.shadowOffsetY=18;box(0,0,REEL.w,REEL.h,24,f.dark?C.term:C.white);ctx.restore();if(!f.dark)box(0,0,REEL.w,REEL.h,24,null,C.line);f.draw();fade(.68*d,()=>box(-3,-3,REEL.w+6,REEL.h+6,26,C.bg));ctx.restore()}));
 const start=n?CUT[n]+7*F:.7,end=CUT[n+1]??1e3,near=CUT.slice(1).reduce((m,c)=>t>=c-8*F&&t<c+26*F?(t<c?1-seg(t,c-8*F,c-2*F):seg(t,c+10*F,c+26*F)):m,seg(t,.6,1.1));
 line(REEL.x+REEL.w+10,REEL.cy,lerp(REEL.x+REEL.w+10,990,near),REEL.cy,C.main,4);
 fade(seg(t,.3,.8),()=>text('용돈 기입장은',1030,REEL.cy-78,84,C.mute));relay(VERBS[n],1030,REEL.cy+62,126,C.main,start,end,t);
 fade(seg(t,start,start+.3)*(1-seg(t,end-10*F,end-2*F)),()=>{text((n+1)+' / '+VERBS.length,1034,REEL.cy-190,32,C.main,{mono:1,w:700});text(NOTES[n],1034,REEL.cy+196,35,C.ink)})}

/* ---------- 완성: 끝말이 세로로 굴러 답에 멈춘다 (vertical-word-roll-blur-cycle) ---------- */
const REELWORDS=['검색','월별 요약','백업','용돈 기입장'],ROLL_AT=[1.5,2.55,3.6],ROLL_LEN=.62;
function wordRoll(t,x,y,size){const row=size*1.32,where=q=>ROLL_AT.reduce((s,a)=>s+settle(clamp((q-a)/ROLL_LEN)),0),pos=where(t),speed=Math.abs(where(t+F)-where(t))*14;ctx.save();ctx.beginPath();ctx.rect(x-10,y-row*1.5,1000,row*3);ctx.clip();
 REELWORDS.forEach((w,i)=>{const d=Math.abs(i-pos);if(d>2)return;const last=i===REELWORDS.length-1,rest=last?1:1-seg(t,ROLL_AT[2]+1.1,ROLL_AT[2]+1.7),a=(d<1?1-.65*d:Math.max(.08,.35-.27*(d-1)))*rest;blurY(w,x,y+(i-pos)*row,size,mix(C.pale,C.white,clamp(1-2.4*d)),a,(d<1?9*d:9+5*(d-1))+speed)});ctx.restore()}
function drawEnd(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);fade(seg(t,.5,1),()=>{text('직접 만든',100,360,124,C.white,{w:700});wordRoll(t,100+width('직접 만든 ',124,{w:700}),360,124)});
 [['평가항목',DATA.checks+'개 모두 충족 (자체 점검)'],['자동 테스트',DATA.tests+'개 통과'],['시연 출력',DATA.matched[0]+'개 모두 가이드와 일치'],['실행','python -m budget_app']].forEach((r,i)=>fade(seg(t,4.5+i*.3,5+i*.3),()=>{text(r[0],104,660+i*78,38,C.pale);text(r[1],400,660+i*78,44,C.white,{w:700,mono:i===3})}));
 fade(seg(t,6,6.5),()=>text('영상 나레이션은 AI 음성입니다.',104,990,28,C.pale))}
