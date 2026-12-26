/* ---------- 항목 3 개념 설명 ---------- */
const BYTES=k=>k>=1024?(k/1024).toFixed(1)+'MB':k+'KB',LEDGER=EV.measured.ledger;

/* 3-1: next 를 부를 때마다 파일에서 줄 하나가 떠올라 넘어온다 (element-body-moves) */
const NEXT_AT=(b,i)=>i?b[1]+.3+(i-1)*1.3:b[0]+.2;
BODY['3-1']=(t,b)=>{const E=EV.lazy;
 if(t<b[2])phase(t,b[0]-.4,b[2]-.05,()=>{const n=turn(t,[0,1,2,3].map(i=>NEXT_AT(b,i))),read=n<0?0:E.steps[n].read;label('transactions.jsonl',100,236,{mono:1,size:26});label('부른 쪽',860,236);const flying=[];label('읽은 줄',1660,236,{a:'center'});
  E.lines.forEach((s,i)=>{const r=JSON.parse(s),y=290+i*88,a=NEXT_AT(b,i+1),p=i<3?seg(t,a,a+.6):0,up=Math.sin(Math.PI*p)*18;{box(100,y-36,620,72,12,p?C.tint:C.white,C.line);text(r.date,126,y+1,27,C.mute,{mono:1});text(r.category,320,y+1,27,C.ink,{mono:1});text(won(r.amount),694,y+1,27,C.ink,{mono:1,w:700,a:'right'})}
   if(p>0&&p<1)flying.push(()=>fade(1-seg(p,.8,1),()=>{ctx.save();ctx.translate(lerp(0,740,p),lerp(0,NEXT_Y(i+1)-y,p)-up);ctx.shadowColor='rgba(6,48,31,.3)';ctx.shadowBlur=40;ctx.shadowOffsetY=24;box(100,y-36,620,72,12,C.white,C.main,4);ctx.shadowColor='transparent';text(r.date+' '+r.category,126,y+1,27,C.ink,{mono:1,w:700});ctx.restore()}))});
  E.steps.forEach((s,i)=>rise(t,NEXT_AT(b,i)-.1,()=>{const y=NEXT_Y(i);card(860,y-58,640,116,{on:n===i});text(s.call,890,y-(i?20:0),29,C.ink,{mono:1,w:700});if(i)fade(seg(t,NEXT_AT(b,i)+.5,NEXT_AT(b,i)+.8),()=>text(s.got,890,y+26,27,C.main,{mono:1}))}));
  flying.forEach(draw=>draw());card(1540,276,240,240,{on:1});text(String(read),1660,398,150,C.main,{w:700,a:'center'});text('전체 '+E.total+'줄',1660,556,28,C.mute,{a:'center'});rise(t,b[1]+.2,()=>chip('yield 에서 멈춤',1660,640,{size:26}))});
 else fade(seg(t,b[2],b[2]+.35),()=>{const flow=[['파일','한 줄씩'],['거래 객체','yield'],['조건','search'],['최신 N건','list, heapq']];flow.forEach(([a,s],i)=>{const x=100+i*440;pop(t,b[2]+.1+i*.3,x+200,300,()=>{card(x,222,400,150,{on:i>1});text(a,x+200,276,38,C.ink,{w:700,a:'center'});text(s,x+200,332,27,C.mute,{mono:1,a:'center'})});if(i&&t>b[2]+.1+i*.3)arrow(x-36,297,x-4,297,C.main,6,14)});
  if(t<b[3]-.2)return fade(1-seg(t,b[3]-.5,b[3]-.2),()=>{code(100,424,1720,300,'storage.py  read_jsonl',EV.code.read,t,b[2]+.9,{size:30,top:54,step:48});code(100,748,1720,130,'services.py  list_recent',EV.code.recent,t,b[2]+2,{size:28,top:86})});label('최대 메모리 (tracemalloc 실측)',100,440);const max=LEDGER[2].all_kb;LEDGER.forEach((r,i)=>rise(t,b[3]-.1+i*.35,()=>{const y=510+i*140,g=seg(t,b[3]+.2+i*.35,b[3]+1.4+i*.35,out);text(won(r.count)+'건',330,y+28,36,C.ink,{w:700,a:'right'});
   [[r.all_kb,'전부 읽기',C.out],[r.stream_kb,'한 줄씩',C.main]].forEach(([v,s,c],j)=>{const w=Math.max(8,1060*v/max*g);box(370,y+j*56-22,w,44,8,c);text(s+' '+BYTES(v),388+w,y+j*56+1,28,c,{w:700})})}))})};
const NEXT_Y=i=>330+i*140;
SOUND['3-1']=(add,b)=>{add(b[0]+.2,'pop',0);for(let i=1;i<4;i++){add(NEXT_AT(b,i),'move',0,.5);add(NEXT_AT(b,i)+.5,'blip',i)}for(let i=0;i<4;i++)add(b[2]+.1+i*.3,'pop',i);for(let i=0;i<3;i++)add(b[3]+.2+i*.35,'riser',0,.25);add(b[3]+2.2,'chime',2)};

/* 3-2: 함수 둘레에 껍질이 하나씩 생긴다 */
const SX=527,SHELLS=[['@timed','시간 측정'],['@log_call','실행 로그'],['@handle_errors','오류 처리 (main)']],SHELL_AT=(b,i)=>b[0]+.4+i*1.1;
BODY['3-2']=(t,b)=>{const E=EV.decorators,late=t>=b[2];[2,1,0].forEach(i=>{const p=seg(t,SHELL_AT(b,i),SHELL_AT(b,i)+.5,out),g=74*(i+1);if(!p)return;fade(p,()=>{const k=lerp(.92,1,p),w=(410+g*2)*k,h=(190+g*2)*k,on=late?i===2:t<b[1];box(SX-w/2,556-h/2,w,h,28,['#ffffff',C.tint,'#fff'][i],on?C.main:C.line,on?5:3);text(SHELLS[i][0],SX-w/2+26,556-h/2+38,28,C.main,{mono:1,w:700});text(SHELLS[i][1],SX+w/2-26,556-h/2+38,27,C.ink,{w:700,a:'right'})})});
 rise(t,b[0]-.3,()=>{box(SX-205,461,410,190,20,t>=b[1]&&t<b[2]?C.main:C.term);text('list_recent',SX,530,36,C.white,{mono:1,w:700,a:'center'});text('최신 거래를 고른다',SX,590,28,'#dcebe3',{a:'center'})});
 if(!late)phase(t,b[0]+1.4,b[2]-.02,()=>{label('b list --verbose 의 로그 (시간은 실행마다 다름)',980,300,{size:28});E.log.forEach((s,i)=>rise(t,SHELL_AT(b,1)+.2+i*.3,()=>{box(980,340+i*104,840,84,14,C.term);oneLine(s,1010,383+i*104,27,790,'#8fc0ff',{mono:1})}));
  if(t>=SHELL_AT(b,2)+.2){label('오류가 나면',980,696,{size:28});rise(t,SHELL_AT(b,2)+.2,()=>{box(980,732,840,130,14,C.term);E.failed.err.split('\n').forEach((s,i)=>oneLine(s,1010,772+i*50,25,790,tone(s),{mono:1}))})}});
 else fade(seg(t,b[2],b[2]+.3),()=>{label('명령 처리 함수 '+E.handlers+'개'+(t<b[3]+.2?'에 따로 넣었다면 (가정)':''),1400,250,{a:'center',size:32,color:C.ink});const join=seg(t,b[3]+.2,b[3]+1);for(let i=0;i<E.handlers;i++){const x=1050+i%5*175,y=330+Math.floor(i/5)*88,miss=i===13&&t>=b[2]+1.8&&t<b[3]+.2;pop(t,b[2]+.1+i*.05,x,y,()=>{box(x-72,y-32,144,64,14,miss?C.outT:C.white,miss?C.out:C.line,miss?4:2);text(miss?'빠뜨림':t<b[3]+.2?'try/except':'명령',x,y+1,miss?26:22,miss?C.out:C.mute,{w:700,a:'center',mono:!miss&&t<b[3]+.2})});
   if(join){strokePath(curve([x,y+32],[x,690],[1400,660],[1400,752]),join,C.line,3)}}
  if(t>=b[2]+1.8&&t<b[3])rise(t,b[2]+1.8,()=>{box(980,716,840,120,14,C.term);text('Traceback (most recent call last):',1010,776,30,'#ffab93',{mono:1})});
  if(join)pop(t,b[3]+.7,1400,808,()=>{box(1100,752,600,118,20,C.main);text(E.main[0],1400,792,32,C.white,{mono:1,w:700,a:'center'});text('def main()',1400,838,28,C.tint,{mono:1,a:'center'})})})};
SOUND['3-2']=(add,b)=>{for(let i=0;i<3;i++)add(SHELL_AT(b,i),'dock',i,.6);add(b[1],'pop',2);for(let i=0;i<20;i+=2)add(b[2]+.1+i*.05,'blip',i%6,.5);add(b[2]+1.8,'error');add(b[3]+.2,'whoosh',0,.6);add(b[3]+.8,'chime',3)};

/* 3-3: 시그니처의 반환 타입에 형광펜을 긋고, 어긴 코드에 검사기 메시지가 붙는다 */
const MEANS=['한 번만 훑는 흐름','여러 번 쓰는 목록','없을 수도 있음'],SIGN_AT=(b,i)=>b[0]+.2+i*1.3;
BODY['3-3']=(t,b)=>{EV.signatures.forEach((s,i)=>rise(t,b[0]-.3+i*.12,()=>{const y=208+i*106,a=SIGN_AT(b,i),cut=s.indexOf('->')+3,size=31,x=132,head=width(s.slice(0,cut),size,{mono:1,w:700});card(100,y,1720,92,{on:turn(t,[0,1,2].map(k=>SIGN_AT(b,k)))===i&&t<b[1]});box(x+head-6,y+18,(width(s.slice(cut),size,{mono:1,w:700})+12)*seg(t,a,a+.4,out),56,8,C.tint);text(s,x,y+47,size,C.ink,{mono:1,w:700});fade(seg(t,a+.3,a+.6),()=>text(MEANS[i],1788,y+47,30,C.main,{w:700,a:'right'}))}));
 if(t<b[1]-.2)return;rise(t,b[1]-.2,()=>{box(100,540,1720,372,18,C.term);chip('일부러 틀리게 쓴 코드',1640,582,{size:24,fill:C.outT,ink:C.out});EV.measured.mypy.wrong.forEach(([code,error],i)=>{const y=588+i*118,a=b[2]+.2+i*2.6;text(typed(code,t,b[1]+.2+i*.9,.8),134,y,31,C.white,{mono:1,w:700});if(t>=a){const w=width(code,31,{mono:1,w:700})*seg(t,a,a+.3);line(134,y+24,134+w,y+24,'#ff7a5c',4);fade(seg(t,a+.2,a+.5),()=>oneLine('error: '+error,134,y+56,25,1650,'#ffab93',{mono:1}))}});
  if(t>=b[3]-.1)rise(t,b[3]-.1,()=>{box(124,816,1672,76,12,'#174434');oneLine('$ mypy --strict budget_app',150,855,27,600,C.white,{mono:1,w:700});oneLine(EV.measured.mypy.app,1766,855,27,960,'#8ff0c0',{mono:1,w:700,a:'right'})})})};
SOUND['3-3']=(add,b)=>{for(let i=0;i<3;i++)add(SIGN_AT(b,i),'blip',i+1);for(let k=0;k<2;k++){for(let i=0;i<8;i++)add(b[1]+.2+k*.9+i*.1,'key',i);add(b[2]+.2+k*2.6,'error',0,.8)}add(b[3]+.1,'ok')};
