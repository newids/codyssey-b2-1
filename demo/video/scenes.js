/* ---------- 읽기: 파일에서 한 줄씩 나와 최신 3건만 남는다 ---------- */
const ROWS=DATA.final.tx,PULL=k=>1.5+k*.62,newer=(a,b)=>a[1]===b[1]?(a[0]<b[0]?1:-1):a[1]<b[1]?1:-1;
/** k번째 줄까지 읽었을 때 남아 있는 최신 3건 */
const KEEP=ROWS.map((_,k)=>ROWS.slice(0,k+1).sort(newer).slice(0,3)),SLOT_Y=i=>312+i*118,GATE=800;
const placeAfter=(k,r)=>k<0?-1:KEEP[k].indexOf(r);
function strip(r,x,y,o={}){box(x,y-36,600,72,10,o.fill||C.white,o.edge||C.line,o.edge?4:2);ledgerRow(r,x+22,y+1,25)}
function drawStream(t){const pos=clamp((t-PULL(0))/(PULL(ROWS.length-1)-PULL(0)))*(ROWS.length-1),k=Math.floor((t-PULL(0))/.62),done=seg(t,PULL(ROWS.length-1)+1,PULL(ROWS.length-1)+1.5);
 ctx.save();ctx.translate(0,110*(1-seg(t,PULL(ROWS.length-1)+.7,PULL(ROWS.length-1)+1.4)));box(90,206,640,430,18,'#dcebe3',C.line);text('transactions.jsonl',120,240,27,C.mute,{mono:1});
  ctx.save();ctx.beginPath();ctx.rect(90,266,640,366);ctx.clip();ROWS.forEach((r,i)=>{const y=430+(i-pos)*84;if(i>k)strip(r,110,y);else fade(.28,()=>strip(r,110,y))});ctx.restore();
  text('메모리에 있는 거래',1150,240,30,C.ink,{w:700});for(let i=0;i<3;i++)box(1150,SLOT_Y(i)-36,600,72,10,null,C.line,3,[10,8]);
  ROWS.forEach((r,i)=>{const s=PULL(i),q=t-s;if(q<0)return;const first=placeAfter(i,r);
   if(q<.55){const p=seg(q,0,.55),y0=430,y1=first<0?430:SLOT_Y(first);fade(first<0?1-seg(q,.35,.55):1,()=>strip(r,lerp(110,1150,p),lerp(y0,y1,seg(p,.5,1)),{edge:C.main}));return}
   if(first<0)return;let j=i;while(j+1<ROWS.length&&t>=PULL(j+1)+.25)j++;const now=placeAfter(j,r),was=placeAfter(j-1<i?i:j-1,r),p=j===i?1:seg(t,PULL(j)+.25,PULL(j)+.5);
   if(was<0&&now<0)return;if(now<0)fade(1-p,()=>strip(r,1150,SLOT_Y(was)+p*70,{fill:C.outT}));else strip(r,1150,lerp(SLOT_Y(was),SLOT_Y(now),p),{fill:C.tint})});
  fade(seg(t,.8,1.3),()=>{box(GATE+20,374,250,112,56,C.main);text('yield',GATE+145,431,44,C.white,{mono:1,w:700,a:'center'})});ctx.restore();
 fade(done,()=>{const S=DATA.stream,full=1180;text('거래 '+S.rows+'만 건('+S.size+')을 읽을 때 쓴 최대 메모리',100,716,32,C.ink,{w:700});
  [['한 줄씩',S.stream,kilo(S.stream)/kilo(S.all),C.main],['전부 읽기',S.all,1,C.out]].forEach(([n,v,q,c],i)=>{const y=792+i*84,g=seg(t,PULL(ROWS.length-1)+1.4,PULL(ROWS.length-1)+2.4,out),w=Math.max(6,full*q*g);text(n,100,y,34,C.ink);box(270,y-28,w,56,8,c);text(v,294+w,y,38,c,{mono:1,w:700})})})}
const kilo=s=>parseFloat(s)*(s.endsWith('MB')?1024:1);

/* ---------- 결과: 시연 명령을 실제 출력 그대로 재생한다 ---------- */
const LABELS=['예산을 저장','초과하면 경고','원하는 항목만 수정','없는 거래는 코드 1','중복은 건너뛰기'];
const RUNS=(()=>{const list=[DATA.result[0],DATA.result[1],DATA.result[2],DATA.missing,DATA.result[4]];let at=.9;return list.map(c=>{const lines=c.out.split('\n'),type=Math.min(1.1,c.line.length*.022),done=at+type+.3,run={...c,lines,at,type,done};at=done+1.5+lines.length*.16;return{...run,end:at}})})();
const RESULT_LEN=RUNS[RUNS.length-1].end+3.2;
const outColor=s=>/^\[(오류|힌트)\]/.test(s)?'#ffab93':/^\[(경고|주의|안내)\]/.test(s)?'#f0c878':/완료\]/.test(s)?'#8ff0c0':'#dcebe3';
function drawTerminal(t){const X=100,Y=200,TW=1190,TH=730,L=37,S=26;box(X,Y,TW,TH,18,C.term);const rows=[];
 RUNS.forEach((c,i)=>{if(t<c.at)return;const s='$ '+c.line,n=2+Math.floor(c.line.length*clamp((t-c.at)/c.type));if(i)rows.push({s:'',at:c.at});rows.push({s:s.slice(0,n),c:C.white,b:1,at:c.at,cursor:n<s.length});if(t>=c.done)c.lines.forEach((l,j)=>rows.push({s:l,c:outColor(l),at:c.done,alpha:seg(t,c.done+j*.05,c.done+j*.05+.15)}));if(t>=c.done&&c.code)rows.push({s:'exit='+c.code,c:C.termMute,at:c.done})});
 if(!rows.length)return;const cur=rows[rows.length-1].at,over=n=>Math.max(0,n*L-(TH-50)),scroll=lerp(over(rows.filter(r=>r.at<cur).length),over(rows.length),seg(t,cur,cur+.3));
 ctx.save();ctx.beginPath();ctx.rect(X,Y+16,TW,TH-32);ctx.clip();rows.forEach((r,i)=>{const y=Y+44+i*L-scroll;fade(r.alpha??1,()=>text(r.s,X+30,y,S,r.c,{mono:1,w:r.b?700:400}));if(r.cursor)box(X+34+width(r.s,S,{mono:1,w:700}),y-15,13,30,2,C.white)});ctx.restore()}
function drawResult(t){drawTerminal(t);RUNS.forEach((c,i)=>{const on=seg(t,c.done+.2,c.done+.6),now=t>=c.at&&t<c.end,y=200+i*106;fade(seg(t,.3+i*.08,.7+i*.08),()=>{box(1330,y,490,90,14,now||on?C.white:C.bg,now?C.main:C.line,now?4:2);box(1354,y+23,44,44,22,on>.5?C.main:C.bg,on>.5?C.main:C.line);check(1375,y+45,11,on);text(LABELS[i],1420,y+47,32,now||on?C.ink:C.mute,{w:700})})});
 const e=RUNS[RUNS.length-1].end-.6;fade(seg(t,e,e+.5),()=>{const k=lerp(1.12,1,seg(t,e,e+.5,out));ctx.save();ctx.translate(1575,828);ctx.scale(k,k);box(-245,-94,490,188,18,C.main);text(DATA.matched[0]+' / '+DATA.matched[1],0,-26,72,C.white,{mono:1,w:700,a:'center'});text('시연 가이드와 출력 일치',0,46,32,C.white,{a:'center',w:700});ctx.restore()})}

/* ---------- 장면 순서 ---------- */
const lit=sc=>({...sc,draw(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);header(sc,t);fade(1-seg(t,sc.dur-.4,sc.dur),()=>sc.body(t));caption(sc,t)}});
const SCENES=[
{name:'소개',dur:TYPE.e+4.6,draw:drawIntro,caps:[[0,'데이터가 안전한 용돈 기입장. B2-1 과제를 수행한 과정과 결과']]},
lit({name:'순서',step:'과정',title:'아래 계층부터 아홉 단계',file:'budget_app/',wipe:1,dur:LAST_CUE+3.6,body:drawStack,caps:[[.5,'한 단계를 만들 때마다 실행해서 확인했습니다.'],[LAST_CUE+.3,'외부 패키지 없이 파이썬 표준 라이브러리만 썼습니다.']]}),
lit({name:'입력',step:'2단계',title:'틀린 값은 저장하지 않는다',file:'validators.py',dur:13.4,body:drawInput,caps:[[.6,'거래를 추가하면서 없는 날짜를 넣어 봅니다.'],[PILL.reject,'이유와 힌트를 알려 주고 날짜만 다시 묻습니다.'],[6.4,'여섯 항목이 모두 검증을 통과했습니다.'],[RECORD,'거래 하나가 파일의 한 줄이 됩니다.']]}),
lit({name:'읽기',step:'3단계',title:'한 줄씩 읽는다',file:'storage.read_jsonl',dur:15.2,body:drawStream,caps:[[.6,'list --limit 3 은 파일을 한 줄씩 꺼내 봅니다.'],[4.6,'지금까지 본 것 중 최신 3건만 남깁니다.'],[PULL(10)+1,'파일이 커져도 메모리 사용량은 그대로입니다.']]}),
lit({name:'저장',step:'3단계',title:'원본을 직접 고치지 않는다',file:'storage.atomic_open',dur:12.4,body:drawAtomic,caps:[[.6,'점심값을 15,000원에서 18,000원으로 고칩니다.'],[1.9,'새 내용은 먼저 임시 파일에 전부 씁니다.'],[LIFTOFF,'다 쓴 뒤에 원본과 한 번에 바꿉니다.'],[LAND+.3,'도중에 멈춰도 원본이나 새 파일 중 하나는 온전합니다.']]}),
lit({name:'구조',step:'6~7단계',title:'다섯 역할로 나눈다',file:'app.py',dur:9.6,body:drawHub,caps:[[.4,'모듈 19개가 모여 프로그램 하나가 됩니다.'.replace('19',DATA.modules)],[JOIN,'화면, 규칙, 파일을 나눠서 하나를 바꿔도 나머지는 그대로입니다.']]}),
lit({name:'결과',step:'결과',title:'시연 명령을 실제로 실행',file:'docs/05-demo-guide.md',dur:RESULT_LEN,body:drawResult,caps:[...RUNS.map((c,i)=>[c.at,['1월 예산을 250,000원으로 정합니다.','지출이 예산을 7,000원 넘어 경고가 나옵니다.','4번 거래의 금액과 메모만 바꿉니다.','이미 지운 거래를 또 지우면 오류와 힌트가 나옵니다.','이미 있거나 잘못된 행은 건너뛰고 이유를 알려 줍니다.'][i]]),[RUNS[RUNS.length-1].end-.6,'가이드에 적은 출력과 실제 출력이 모두 같습니다.']]}),
{name:'둘러보기',wipe:1,light:1,dur:13,draw(t){drawTour(t);caption(this,t)},caps:[[.4,'시연을 마친 장부입니다.'],[2.6,'거래는 한 줄에 하나씩 쌓였습니다.'],[5.2,'예산, 카테고리, 반복 규칙은 파일을 따로 씁니다.'],[8,'마지막 번호도 저장해, 지운 번호를 다시 쓰지 않습니다.'],[10.6,'파일 5개가 데이터의 전부입니다.']]},
{name:'요약',wipe:1,dur:9.6,draw:drawRelay,caps:VERBS.map((v,i)=>[CUT[i],'용돈 기입장은 '+v+'. '+NOTES[i]])},
{name:'완성',wipe:1,dur:9.6,draw:drawEnd,caps:[[0,'직접 만든 용돈 기입장이 완성됐습니다.']]}];
