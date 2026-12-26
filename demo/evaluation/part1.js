/* ---------- 항목 1 기능 동작 ---------- */

/* 1-1: 명령 카드 여덟 장이 차례로 놓이고 실제 출력이 찍힌다 */
const KEYLINE={add:/완료/,import:/완료/,list:/^TX/,search:/총 \d+건/,summary:/총 지출/,update:/완료/,export:/완료/,delete:/완료/},EIGHT=EV.commands.map(c=>{const name=c.line.split(' ')[1];return{...c,name,say:c.out.split('\n').find(s=>KEYLINE[name].test(s)).split('|').map(s=>s.trim()).filter(Boolean).join('  ')}});
const EIGHT_AT=(b,i)=>b[0]-.2+i*.58;
BODY['1-1']=(t,b)=>EIGHT.forEach((c,i)=>{const x=100+i%2*880,y=208+Math.floor(i/2)*182,a=EIGHT_AT(b,i),ask=c.name==='add',lit=t>=b[1]&&t<b[2]&&ask;
 rise(t,a,()=>{card(x,y,840,164,{on:lit});oneLine(typed(c.line,t,a+.1,.35),x+32,y+52,29,600,C.ink,{mono:1,w:700});fade(seg(t,a+.55,a+.75),()=>{oneLine(c.say,x+32,y+114,25,650,/완료/.test(c.say)?C.main:C.ink,{mono:1});text('코드 '+c.code,x+712,y+114,24,C.mute,{mono:1})});
  badge(x+786,y+48,24,seg(t,a+.6,a+.95));fade(seg(t,b[1],b[1]+.3)*(1-seg(t,b[2]-.3,b[2])),()=>chip(ask?'하나씩 물음':'옵션',x+(ask?640:690),y+50,{size:22,fill:ask?C.main:C.bg,ink:ask?C.white:C.mute}));
  fade(seg(t,b[2]+i*.08,b[2]+.3+i*.08),()=>chip('테스트 있음',x+668,y+50,{size:22}))},40)});
SOUND['1-1']=(add,b)=>{EIGHT.forEach((c,i)=>{add(EIGHT_AT(b,i),'thud',i,.6);add(EIGHT_AT(b,i)+.6,'blip',i)});add(b[1],'pop',3);add(b[2],'chime',2)};

/* 1-2: 첫 실행이 만든 파일에서 두 번째 실행으로 관이 한꺼번에 이어진다 (integration-hub-map) */
const KEPT=[['transactions.jsonl','거래'],['categories.jsonl','카테고리'],['budgets.jsonl','예산']],FILE_ORDER=[...KEPT.map(k=>k[0]),'recurring.jsonl','meta.jsonl'];
BODY['1-2']=(t,b)=>{const R=EV.restart,rowY=i=>330+i*116,cells=R.second[0].out.split('\n').pop().split('|').map(s=>s.trim()),gone=seg(t,b[2],b[2]+.5);
 const read=[[cells[0],cells[3]+' '+cells[4]+'원'],[R.second[2].out.split('\n').length+'개',R.second[2].out.split('\n').pop().replace('- ','')+' 포함'],[R.second[1].out.split(' ')[1].replace(':',''),R.second[1].out.split(' ')[2]]];
 rise(t,b[0]-.3,()=>{fade(1-gone*.55,()=>{box(100,216,480,690,18,C.term);label('먼저 실행한 명령',130,264,{color:C.termMute});oneLine('$ '+R.first.line,130,330,28,420,C.white,{mono:1,w:700});
  wrap(R.first.err.split('\n')[0],24,420,{mono:1}).forEach((s,i)=>text(s,130,392+i*38,24,tone('[안내]'),{mono:1}));oneLine(R.first.out,130,474,24,420,tone('완료]'),{mono:1});R.more.forEach((r,i)=>{const y=538+i*126,rows=wrap('$ '+r.line,24,420,{mono:1,w:700});rows.forEach((s,j)=>text(s,130,y+j*34,24,C.white,{mono:1,w:700}));oneLine(r.out,130,y+rows.length*34+4,24,420,tone('완료]'),{mono:1})})});if(gone)pop(t,b[2],340,800,()=>chip('프로그램 종료',340,800,{size:32,fill:C.outT,ink:C.out}))});
 label('저장 폴더',960,264,{a:'center'});FILE_ORDER.forEach((name,i)=>{const lines=R.files.find(f=>f[0]===name)[1],keep=i<3,on=keep&&t>=b[1];pop(t,b[0]+.3+i*.22,960,rowY(i),()=>{card(690,rowY(i)-46,540,92,{on});text(name,716,rowY(i)+1,27,C.ink,{mono:1,w:700});
   if(on)rise(t,b[1]+i*.35,()=>chip(KEPT[i][1],1156,rowY(i),{size:23}),10);else text(lines+'줄',1204,rowY(i)+1,24,C.mute,{mono:1,a:'right'})})});
 if(t<b[3]-.4)return;rise(t,b[3]-.4,()=>{box(1340,216,480,690,18,C.term);label('나중에 새로 실행',1370,264,{color:C.termMute});text('파일을 새로 읽음',1370,860,26,C.termMute)});
 read.forEach(([a,s],i)=>{const y=rowY(i),p=seg(t,b[3]+.2,b[3]+.7);strokePath(curve([1230,y],[1270,y],[1300,y],[1340,y]),p,C.main,10);if(p===1){const u=(t*1.6+i*.3)%1;box(1236+u*90,y-5,18,10,5,C.white)}
  rise(t,b[3]+.7+i*.12,()=>{text(a,1370,y-16,28,C.white,{mono:1,w:700});text(s,1370,y+22,25,'#8ff0c0',{mono:1})},12)})};
SOUND['1-2']=(add,b)=>{for(let i=0;i<5;i++)add(b[0]+.3+i*.22,'pop',i,.8);for(let i=0;i<3;i++)add(b[1]+i*.35,'blip',i+1);add(b[2],'thud',0);add(b[3]+.2,'whoosh',0,.6);add(b[3]+.8,'chime',3)};

/* 1-3: 이름표가 규칙, 거래, 카테고리 순서로 바뀐다 */
BODY['1-3']=(t,b)=>{const K=EV.category,seen=t>=b[1],swap=i=>b[2]+.7+i*.7,cut=b[3]+.7,step=t<b[2]?-1:t<swap(1)-.2?0:t<b[3]?1:2;
 const panels=[[100,380,'반복 규칙',K.before.rules,K.after.rules,0],[520,560,'거래',K.before.tx,K.after.tx,1]];
 const head=(x,w,name,i)=>{card(x,208,w,330,{on:step===i});label(name,x+30,256);if(t>=b[2])pop(t,b[2]+i*.1,x+w-44,256,()=>{box(x+w-68,232,48,48,24,step>=i?C.main:C.tint);text(String(i+1),x+w-44,257,28,step>=i?C.white:C.ink,{mono:1,w:700,a:'center'})})};
 panels.forEach(([x,w,name,from,to,i])=>rise(t,b[0]-.2+i*.15,()=>{head(x,w,name,i);from.forEach((old,j)=>{const y=346+j*96,a=swap(i)+j*.25,p=seg(t,a,a+.35);box(x+26,y-38,w-52,76,12,C.bg);text(i?'운동 30,000원':'매월 3일',x+50,y+1,27,C.ink);
   ctx.save();ctx.translate(x+w-100,y);ctx.scale(1,Math.max(.04,Math.abs(Math.cos(Math.PI*p))));chip(p<.5?old:to[j],0,0,{mono:1,size:27,fill:p<.5?(seen?C.outT:C.tint):C.main,ink:p<.5?C.ink:C.white});ctx.restore()})}));
 rise(t,b[0]+.1,()=>{head(1120,700,'카테고리',2);K.before.names.forEach((n,i)=>{const x=1215+i%4*170,y=346+Math.floor(i/4)*96,mine=n==='gym';if(!mine)return chip(n,x,y,{mono:1,size:26,fill:C.bg,edge:C.line});
   fade(1-seg(t,cut,cut+.4),()=>pop(t,b[0]+.5,x,y+seg(t,cut,cut+.4,fall)*70,()=>chip(n,x,y+seg(t,cut,cut+.4,fall)*70,{mono:1,size:26,fill:seen?C.outT:C.tint})))})});
 const rows=t<b[2]?shell(K.blocked,b[1]-.1):[['$ '+K.moved.line,b[2]],...K.moved.out.split('\n').map((s,i)=>[s,cut+.5+i*.14])];rise(t,b[1]-.5,()=>terminal(100,580,1720,330,rows,t,{size:27,top:56,step:62}))};
SOUND['1-3']=(add,b)=>{add(b[0]+.5,'pop',2);add(b[1]+.8,'error');add(b[2]+.7,'move',0,.7);add(b[2]+1.4,'move',0,.7);add(b[2]+1.65,'move',0,.7);add(b[3]+.7,'whoosh',0,.5);add(b[3]+1.3,'ok')};

/* 1-4: 계기판 바늘이 끝까지 갔다가 실제 사용률로 돌아온다 (gauge-readout-moves) */
const RATE=EV.budgets.rows.map(r=>parseFloat(r.lines[0].match(/사용률 ([\d.]+)%/)[1])),DIAL=125,angle=v=>Math.PI*(1-Math.min(v,DIAL)/DIAL);
function dial(cx,cy,r,value,color){const arc=(a,z,c,w)=>{ctx.beginPath();ctx.arc(cx,cy,r,-angle(a),-angle(z));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()};arc(0,DIAL,C.rule,34);arc(0,value,color,34);
 [80,100].forEach(v=>{const a=angle(v),k=[r-26,r+26].map(q=>[cx+Math.cos(a)*q,cy-Math.sin(a)*q]);line(...k[0],...k[1],C.ink,3);text(v+'%',cx+Math.cos(a)*(r+62),cy-Math.sin(a)*(r+50),23,C.mute,{mono:1,a:'center'})});
 const a=angle(value);line(cx,cy,cx+Math.cos(a)*(r-34),cy-Math.sin(a)*(r-34),C.ink,8);box(cx-13,cy-13,26,26,13,C.ink)}
BODY['1-4']=(t,b)=>{const E=EV.budgets,look=['50.0%','주의','경고'],color=[C.main,C.warn,C.out];E.rows.forEach((r,i)=>{const x=100+i*590,a=b[i+1],on=turn(t,b)===i+1;
  rise(t,b[0]-.2+i*.15,()=>{card(x,208,540,520,{on});text('예산 '+won(r.amount)+'원',x+270,256,32,C.ink,{w:700,a:'center'});const sweep=seg(t,b[0]+.4+i*.12,b[0]+.8+i*.12,out)*(1-seg(t,b[0]+1+i*.12,b[0]+1.7+i*.12)),v=t<a?DIAL*sweep:RATE[i]*settle(clamp((t-a)/.8));dial(x+270,528,172,v,t<a?C.line:color[i]);
   if(t>=a+.5)rise(t,a+.5,()=>{oneLine(r.lines[0].match(/\((.+)\)/)[1],x+270,600,36,480,color[i],{w:700,a:'center'});if(r.lines[1])oneLine(r.lines[1],x+270,668,25,490,color[i],{mono:1,w:700,a:'center'})},12)})});
 rise(t,b[0],()=>{card(100,764,1720,146);text(E.spent,140,838,38,C.ink,{w:700});if(t>=b[4]-.1)rise(t,b[4]-.1,()=>{label('budgets.jsonl',820,806,{size:25,mono:1});text(E.stored.join(''),820,860,32,C.main,{mono:1,w:700});chip(E.stored.length+'줄',1740,838,{size:28})})})};
SOUND['1-4']=(add,b)=>{add(b[0]+.4,'riser',0,.5);add(b[1]+.5,'ok');add(b[2]+.5,'blip',4,1.4);add(b[3]+.5,'warn');add(b[4],'dock',3,.7)};

/* 1-5: 한 줄의 글이 여섯 칸으로 나뉘어 내려앉는다 */
const COLS=[230,180,190,170,540,410],COL_X=COLS.map((_,i)=>100+COLS.slice(0,i).reduce((a,c)=>a+c,0));
BODY['1-5']=(t,b)=>{const E=EV.csv;rise(t,b[0]-.2,()=>{box(100,208,1720,84,16,C.term);oneLine('CSV_COLUMNS = ('+E.columns.map(c=>'"'+c+'"').join(', ')+')',132,251,29,1660,C.white,{mono:1,w:700})});
 E.columns.forEach((c,i)=>{const a=b[0]+.6+i*.18,x=COL_X[i],w=COLS[i]-10;if(t<a)return;const p=seg(t,a,a+.45,fall);fade(p*2,()=>{ctx.save();ctx.translate(0,(p-1)*70);box(x,322,w,74,12,C.main);text(c,x+w/2,360,30,C.white,{mono:1,w:700,a:'center'});ctx.restore()});
  const memo=i>3,q=seg(t,b[1]+1+i*.12,b[1]+1.4+i*.12,out);fade(q,()=>{box(x,406,w,90,12,C.white,memo?C.main:C.line,memo?4:2);oneLine(E.cells[i],x+w/2,452,30,w-24,C.ink,{mono:1,a:'center',w:memo?700:400})})});
 if(t>=b[1])rise(t,b[1],()=>{label('CSV 파일의 한 줄',100,540,{size:25});box(100,562,1720,76,14,C.term);oneLine(typed(E.row,t,b[1]+.1,.8),132,601,29,1660,'#dcebe3',{mono:1})});
 if(t>=b[2])[['내보내기','UTF-8, BOM '+(E.bom?'있음':'없음')],['가져오기','UTF-8, BOM이 있어도 읽음']].forEach(([n,s],i)=>rise(t,b[2]+i*.3,()=>{const x=100+i*870;card(x,668,850,82);text(n,x+30,710,30,C.main,{w:700});text(s,x+190,710,30,C.ink)}));
 if(t>=b[3])['내보낸 장부','가져온 장부'].forEach((n,i)=>rise(t,b[3]+i*.4,()=>{const x=100+i*870,cut=E.json.indexOf('"category"');card(x,772,850,142,{on:t>b[3]+1.2&&E.same});label(n,x+28,804,{size:24});[E.json.slice(0,cut),E.json.slice(cut)].forEach((s,j)=>oneLine(s,x+28,842+j*38,22,794,C.ink,{mono:1}));if(E.same)badge(x+806,804,20,seg(t,b[3]+1.2,b[3]+1.6))}))};
SOUND['1-5']=(add,b)=>{for(let i=0;i<6;i++){add(b[0]+.9+i*.18,'thud',i,.5);add(b[1]+1+i*.12,'blip',i)}add(b[2],'pop',2);add(b[2]+.3,'pop',4);add(b[3]+1.2,'chime',4)};

/* 1-6: 칸막이가 지나가면 스택트레이스가 두 줄 안내로 바뀐다 (before-after-slider-scrub) */
BODY['1-6']=(t,b)=>{const E=EV.broken,Y=430,TH=486,cutLine=seg(t,b[0]+.6,b[0]+1);rise(t,b[0]-.3,()=>{card(100,208,1720,196);label('data/transactions.jsonl',130,240,{size:24,mono:1});E.lines.forEach((s,i)=>{const bad=i===1,y=284+i*44;if(bad&&cutLine)box(116,y-21,1688*cutLine,42,8,C.outT);text(String(i+1),142,y+1,24,C.mute,{mono:1});oneLine(s,184,y+1,23,1600,bad&&cutLine?C.out:C.ink,{mono:1,w:bad?700:400})})});
 if(t<b[1]-.2)return;const raw=seg(t,b[2]-.2,b[2]+.5),edge=100+1720*(raw<1?1.02*out(raw):1),clean=[...shell(E.shown,b[2]-.6,.2),...(t>=b[3]?E.others.flatMap((r,i)=>[['',b[3]],...shell(r,b[3]+.1+i*1.7,.7)]):[])];
 rise(t,b[1]-.2,()=>{terminal(100,Y,1720,TH,E.bare.map((s,i)=>[s,b[1]+.2+i*.09]),t,{size:23,step:40});chip('오류 처리를 뗐을 때',1650,Y+44,{size:24,fill:C.outT,ink:C.out})});
 if(raw>0){clip(100,Y,edge-100,TH,()=>{terminal(100,Y,1720,TH,clean,t,{size:25,step:41});chip('실제 프로그램',1690,Y+44,{size:24})});if(raw<1){box(edge-4,Y-10,8,TH+20,4,C.main);box(edge-26,Y+TH/2-26,52,52,26,C.main)}}};
SOUND['1-6']=(add,b)=>{add(b[0]+.6,'error');for(let i=0;i<11;i++)add(b[1]+.2+i*.09,'key',i);add(b[2]-.2,'whoosh',0,.9);add(b[2]+.6,'ok');add(b[3]+.9,'blip',2);add(b[3]+2.6,'blip',3)};

/* 1-7: 숫자가 굴러 종료 코드에 멈춘다 (vertical-word-roll-blur-cycle) */
const CODE_AT=b=>[b[0]+.1,b[1]+.2,b[1]+2.5,b[2]+.6,b[2]+2.6];
BODY['1-7']=(t,b)=>EV.codes.forEach((c,i)=>{const x=100+i*348,a=CODE_AT(b)[i],color=c.code?C.out:C.main,u=clamp((t-a)/.7),done=u===1;
 rise(t,b[0]-.3+i*.08,()=>{card(x,240,328,560,{on:done&&(t>=b[3]||turn(t,CODE_AT(b))===i)});text('exit',x+164,296,28,C.mute,{mono:1,a:'center'});
  clip(x+10,336,308,210,()=>{const pos=settle(u)*3,speed=u>0&&u<1?10*(1-u):0;[' ','7','4',String(c.code)].forEach((s,j)=>{const d=Math.abs(j-pos);if(s!==' '&&d<1){const w=width(s,130,{w:700});blurY(s,x+164-w/2,441+(j-pos)*190,130,color,1-d,speed)}});if(!u)text('?',x+164,441,130,C.line,{w:700,a:'center'})});
  fade(seg(t,a+.4,a+.7),()=>{oneLine(c.name,x+164,612,34,296,C.ink,{w:700,a:'center'});oneLine(c.line,x+164,674,25,296,C.mute,{mono:1,a:'center'})});badge(x+164,744,26,seg(t,b[3]+i*.18,b[3]+.4+i*.18))})});
SOUND['1-7']=(add,b)=>{CODE_AT(b).forEach((a,i)=>{add(a,'move',0,.6);add(a+.6,i?'thud':'ok',i)});for(let i=0;i<5;i++)add(b[3]+i*.18,'blip',i+2)};
