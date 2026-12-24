/* ---------- 효과음 목록 ----------
 * 화면과 같은 상수에서 시각을 얻으므로 연출을 고쳐도 소리가 따라온다.
 * 영상 플레이어(index.html)는 소리를 내지 않는다. record_guide.py가 film.cues를 읽어 sound.py로 소리를 만든다.
 * t: 영상 전체 기준 시각(초), kind: sound.py의 효과음 이름, n: 음 높이 순서, g: 크기 배율 */
const CUES=(()=>{const list=[];
 const on=(name,fn)=>{const s=SCENES.find(x=>x.name===name);fn((t,kind,n=0,g=1)=>list.push({t:s.at+t,kind,n,g}))};
 const typing=(add,a,dur,chars)=>{const n=Math.max(1,Math.min(chars,Math.round(dur/.075)));for(let i=0;i<n;i++)add(a+dur*i/n,'key',i)};
 SCENES.forEach(s=>{if(s.wipe)list.push({t:s.at,kind:'whoosh',n:0,g:1})});
 on('소개',add=>{typing(add,TYPE.a,TYPE.b-TYPE.a,DRAFT.length);typing(add,TYPE.c,TYPE.d-TYPE.c,PLAIN.length);typing(add,TYPE.d,TYPE.e-TYPE.d,FINAL.length);
  add(TYPE.e+.1,'chime',2);DATA.before.forEach((r,i)=>add(TYPE.e+.5+i*.28,'blip',i,.5))});
 // 카드가 내려앉을 때마다 한 음씩 올라간다
 on('순서',add=>{STEPS.forEach((g,i)=>{add(CUE(i),'thud',i);add(CUE(i)+.1,'blip',i)});add(LAST_CUE+.7,'shimmer')});
 on('입력',add=>{add(PILL.pop,'pop',0);typing(add,PILL.typeA,PILL.endA-PILL.typeA,WRONG.length);add(PILL.reject,'error');add(PILL.clear,'move',0,.6);
  typing(add,PILL.typeB,PILL.endB-PILL.typeB,RIGHT.length);add(PILL.ok,'ok');FIELDS.forEach((f,i)=>add(FIELD(i)+.1,'blip',i+1));add(RECORD,'move');add(RECORD+.8,'dock',4,.8)});
 // 최신 3건에 드는 줄만 자리에 앉는 소리를 낸다
 on('읽기',add=>{ROWS.forEach((r,i)=>{add(PULL(i),'blip',i,.6);if(placeAfter(i,r)>=0)add(PULL(i)+.5,'pop',i,.8)});const end=PULL(ROWS.length-1);add(end+1.4,'move',0,.7);add(end+2.4,'chime',2,.7)});
 on('저장',add=>{DATA.after.forEach((r,i)=>add(WRITE(i),r[4]===DATA.before[i][4]?'blip':'chime',i,.7));add(LIFTOFF,'riser',0,.7);add(LAND,'dock',5,1.2)});
 on('구조',add=>{add(FLIP-.1,'whoosh',0,.8);for(let i=0;i<5;i++)add(JOIN+i*.03,'pop',i,.6);add(PIPE+.35,'shimmer')});
 on('결과',add=>{RUNS.forEach(c=>{typing(add,c.at,c.type,c.line.length);add(c.done,c.code?'error':/\[경고\]/.test(c.out)?'warn':'ok',0,.8)});add(RUNS[RUNS.length-1].end-.6,'chime',4)});
 on('둘러보기',add=>FLYERS.forEach((f,i)=>add(f.land,'thud',i,.7)));
 on('요약',add=>CUT.forEach((c,i)=>{if(i)add(c-.25,'whoosh',0,.6);add(c+.75,'pop',i*2)}));
 on('완성',add=>{ROLL_AT.forEach((a,i)=>add(a,'move',i,.8));add(ROLL_AT[ROLL_AT.length-1]+ROLL_LEN*.8,'shimmer');for(let i=0;i<4;i++)add(4.6+i*.3,'blip',i*2,.6)});
 return list.sort((a,b)=>a.t-b.t)})();
