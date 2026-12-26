/* ---------- 항목 2 구조 설명 ---------- */

/* 2-1: 계층 판이 차례로 쌓이며 아래 판을 누르고, import 선이 아래로 흐른다 (list-stack-press) */
const LAYER=EV.modules.layers,BAND=i=>208+i*146,BAND_AT=(b,i)=>b[0]+.1+i*.55,WHY_BAND=['출력 모양, 명령','집계, 삭제 규칙','파일 읽고 쓰기','값의 규칙'];
const MOD=Object.fromEntries(LAYER.flatMap(([,names],i)=>names.map((n,j)=>[n,[400+j*186,BAND(i)+66]]))),levelOf=n=>LAYER.findIndex(([,names])=>names.includes(n));
const CROSS=EV.modules.edges.filter(([a,z])=>levelOf(a)<levelOf(z));
BODY['2-1']=(t,b)=>{const pick=t<b[3]?-1:t<b[3]+2.5?0:2,press=LAYER.reduce((s,_,i)=>s+7*pulse(t,BAND_AT(b,i)+.4,BAND_AT(b,i)+.5,BAND_AT(b,i)+.75),0);
 LAYER.forEach(([name],i)=>{const a=BAND_AT(b,i),p=seg(t,a,a+.45,fall);if(!p)return;const y=BAND(i)-(1-p)*160+(p===1?press:0);fade(p*2,()=>{card(100,y,1720,130,{on:pick===i,fill:pick===i?C.tint:C.white});text(name,134,y+66,34,C.main,{w:800})})});
 const flow=seg(t,b[1],b[1]+1.2);CROSS.forEach(([a,z],k)=>{const s=MOD[a],e=MOD[z],pts=curve([s[0],s[1]+26],[s[0],s[1]+80],[e[0],e[1]-80],[e[0],e[1]-30]);fade(.5,()=>strokePath(pts,flow,C.main,3));if(flow===1&&t<b[2]){const q=pts[Math.floor(((t*.7+k*.17)%1)*36)];box(q[0]-6,q[1]-6,12,12,6,C.main)}});
 LAYER.forEach(([,names],i)=>names.forEach((n,j)=>pop(t,BAND_AT(b,i)+.35+j*.05,...MOD[n],()=>chip(n,...MOD[n],{mono:1,size:24,fill:C.bg,edge:C.main,pad:24}))));
 WHY_BAND.forEach((s,i)=>rise(t,b[2]+.2+i*.25,()=>{label('바뀌는 것',1540,BAND(i)+40,{size:21});oneLine(s,1540,BAND(i)+82,27,262,C.ink,{w:700})},12));
 rise(t,BAND_AT(b,4),()=>{card(100,798,1720,112,{fill:C.bg,dash:[10,8]});text('공통',134,855,34,C.mute,{w:800});EV.modules.common.forEach((n,j)=>chip(n,400+j*186,855,{mono:1,size:24,fill:C.white,edge:C.line,pad:24}));text('모두 '+EV.modules.files.length+'개',1786,855,34,C.ink,{w:700,a:'right'})});
 if(t>=b[1])rise(t,b[1]+1,()=>fade(1-seg(t,b[2]-.1,b[2]+.2),()=>chip('위로 향한 import '+EV.modules.upward.length+'개',1660,272,{size:25})))};
SOUND['2-1']=(add,b)=>{LAYER.forEach((_,i)=>add(BAND_AT(b,i)+.4,'thud',i));add(BAND_AT(b,4),'thud',4,.6);add(b[1],'whoosh',0,.6);add(b[1]+1,'ok');for(let i=0;i<4;i++)add(b[2]+.2+i*.25,'blip',i);add(b[3],'pop',1);add(b[3]+2.5,'pop',3)};

/* 2-2: 할 일 카드가 경계의 왼쪽이나 오른쪽으로 갈라져 내려앉는다 (element-body-moves) */
const DUTIES=[['JSONL 한 줄 읽기',0],['등록된 카테고리인지 확인',1],['id 번호 예약',0],['월별 지출 집계',1]];
BODY['2-2']=(t,b)=>{const{repository:R,service:S}=EV.classes,now=turn(t,b),panel=(x,w,name,file,list,cols,on,a)=>rise(t,a,()=>{card(x,208,w,400,{on});text(name,x+32,256,32,C.main,{mono:1,w:700});text(file,x+w-30,256,23,C.mute,{mono:1,a:'right'});
   const rows=Math.ceil(list.length/cols);list.forEach((m,i)=>fade(seg(t,a+.3+i*.05,a+.6+i*.05),()=>oneLine(m,x+36+Math.floor(i/rows)*(w-50)/cols,320+i%rows*(cols>1?46:66),cols>1?25:30,(w-60)/cols-16,C.ink,{mono:1})))});
 panel(100,640,'TransactionRepository','repository.py',R,1,now===0,b[0]-.2);panel(860,960,'BudgetService','services.py',S,3,now===1,b[1]-.2);
 if(t>=b[2]-.1){line(800,208,800,208+562*seg(t,b[2]-.1,b[2]+.5),C.main,5,[14,10]);[['파일 형식을 안다',420],['업무 규칙을 안다',1340]].forEach(([s,x])=>rise(t,b[2]+.2,()=>chip(s,x,650,{size:30,fill:C.main,ink:C.white}),12));
  DUTIES.forEach(([s,side],i)=>{const a=b[2]+.8+i*.55,p=seg(t,a,a+.55);if(t<a-.1)return;const x=lerp(800,side?1096+(i>1)*486:262+(i>1)*316,p),y=lerp(470,738,seg(t,a+.1,a+.55,fall)),z=1-p;ctx.save();ctx.shadowColor='rgba(6,48,31,'+lerp(.05,.3,z)+')';ctx.shadowBlur=lerp(4,50,z);ctx.shadowOffsetY=lerp(2,36,z);const w=side?452:300;box(x-w/2,y-36,w,72,14,C.white);ctx.restore();box(x-w/2,y-36,w,72,14,null,C.line);oneLine(s,x,y+1,29,w-24,C.ink,{w:700,a:'center'})})}
 if(t>=b[3]-.1)rise(t,b[3]-.1,()=>{box(100,806,1720,104,16,C.term);oneLine('BudgetService(transactions=',134,859,29,480,C.white,{mono:1,w:700});const test=seg(t,b[3]+1.9,b[3]+2.3),x=134+width('BudgetService(transactions=',29,{mono:1,w:700}),wide=470;clip(x,816,wide,84,()=>{ctx.save();ctx.translate(0,-84*test);chip('실제: data 폴더의 저장소',x+wide/2,859,{size:28});chip('테스트: 임시 폴더의 저장소',x+wide/2,943,{size:28,fill:'#f0c878'});ctx.restore()});text(', ...)',x+wide,859,29,C.white,{mono:1,w:700})})};
SOUND['2-2']=(add,b)=>{add(b[0],'pop',1);add(b[1],'pop',3);add(b[2],'move',0,.6);DUTIES.forEach((_,i)=>add(b[2]+1.3+i*.55,'thud',i));add(b[3],'move',0,.6);add(b[3]+2,'dock',4,.6)};

/* 2-3: 검사, 강제 종료 실험, 번호 순서로 화면을 바꾼다 */
const KILL_AT=(b,i)=>b[2]+.5+i*1.35;
BODY['2-3']=(t,b)=>{const E=EV.crashes;
 if(t<b[1])phase(t,b[0]-.4,b[1]-.05,()=>E.refused.forEach((r,i)=>{terminal(100,230+i*330,1500,290,shell(r,b[0]+i*1.3,.6),t,{size:28,top:62,step:72});badge(1720,375+i*330,46,seg(t,b[0]+1.2+i*1.3,b[0]+1.6+i*1.3),false)}));
 else if(t<b[4])phase(t,b[1],b[4],()=>{const names=['임시 파일에 쓰기','디스크에 저장','원본과 바꾸기'],under=['transactions.jsonl.*.tmp','os.fsync','os.replace'];
  names.forEach((n,i)=>{const x=100+i*590;pop(t,b[1]+.2+i*.7,x+270,296,()=>{card(x,216,540,160);text(n,x+270,272,38,C.ink,{w:700,a:'center'});text(under[i],x+270,330,27,C.mute,{mono:1,a:'center'})});if(i&&t>b[1]+.2+i*.7)arrow(x-46,296,x-6,296,C.main,6,14)});
  if(t<b[2]+.3)fade(1-seg(t,b[2]-.05,b[2]+.3),()=>code(100,440,1720,440,'storage.py',EV.code.atomic,t,b[1]+.8,{size:30,top:60,step:54}));
  E.points.forEach((p,i)=>{const x=100+i*590,a=KILL_AT(b,i);if(t<a)return;const shake=Math.sin((t-a)*50)*12*Math.exp(-(t-a)*8);ctx.save();ctx.translate(shake,0);card(x,470,540,430,{on:t>=b[3]});box(x+30,440,480,68,34,C.out);oneLine(p.name+' 강제 종료',x+270,475,30,450,C.white,{w:700,a:'center'});ctx.restore();
   [['장부',p.kept?'원본 그대로':'새 내용'],['거래',p.count+'건 모두 읽힘'],['3번 거래',won(p.amount)+'원'],['임시 파일',p.left?p.left+'개 남음':'없음']].forEach(([k,v],j)=>rise(t,a+.4+j*.12,()=>{text(k,x+34,566+j*62,28,C.mute);text(v,x+506,566+j*62,30,j||p.kept?C.ink:C.main,{w:700,a:'right'})},10));
   badge(x+270,842,32,seg(t,b[3]+.2+i*.3,b[3]+.6+i*.3))})});
 else fade(seg(t,b[4],b[4]+.35),()=>{const cut=seg(t,b[4]+.8,b[4]+1.3),add=b[4]+2.6;E.ids.forEach((id,i)=>{const x=100+i*216,last=i===6;fade(last?1-cut*.75:1,()=>{card(x,300,200,150,{bad:last&&cut});text(id.slice(-1),x+100,366,72,last&&cut?C.out:C.ink,{mono:1,w:700,a:'center'});text(id,x+100,424,22,C.mute,{mono:1,a:'center'})});if(last&&cut)line(x+20,436,x+20+160*cut,316,C.out,8)});
  pop(t,add,1712,375,()=>{card(1612,300,208,150,{on:1,fill:C.tint});const id=E.next.split('=')[1];text(id.slice(-1),1716,366,72,C.main,{mono:1,w:700,a:'center'});text(id,1716,424,22,C.ink,{mono:1,a:'center'})});
  terminal(100,540,1720,290,[['$ '+E.gone.line,b[4]+.4],[E.gone.out,b[4]+1],['$ b add',add-.5],[E.next,add+.1]],t,{size:30,top:54,step:62})})};
SOUND['2-3']=(add,b)=>{add(b[0]+.6,'error');add(b[0]+1.9,'error',0,.8);for(let i=0;i<3;i++){add(b[1]+.2+i*.7,'pop',i);add(KILL_AT(b,i),'error',0,.9);add(b[3]+.2+i*.3,'blip',i+2)}add(b[4]+.8,'move',0,.7);add(b[4]+2.6,'chime',3)};
