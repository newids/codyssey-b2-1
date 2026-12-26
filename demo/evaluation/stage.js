/* ---------- 장면 순서, 효과음 시각표, 녹화용 창구. ../video/record_guide.py 가 window.film 을 읽는다. ---------- */
const SCENES=DATA.scenes.map(s=>({...s,at:s.start})),END=SCENES[SCENES.length-1],DURATION=END.at+END.dur;
const drawScene=(sc,t)=>(sc.id==='intro'?drawIntro:sc.id==='outro'?drawOutro:drawItem)(sc,t);
/** 다음 장면이 아래에서 올라와 앞 장면을 덮는다 */
function render(time){const T=Math.max(0,Math.min(DURATION-1e-4,time)),i=SCENES.reduce((k,s,j)=>s.at<=T?j:k,0),sc=SCENES[i],t=T-sc.at,p=i?seg(t,0,SLIDE):1;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
 if(p<1){const prev=SCENES[i-1];drawScene(prev,prev.dur-1e-4);ctx.save();ctx.translate(0,H*(1-p));clip(0,0,W,H,()=>drawScene(sc,t));ctx.restore()}else drawScene(sc,t)}
const CUES=(()=>{const list=[],on=(sc,fn)=>fn((t,kind,n=0,g=1)=>list.push({t:sc.at+t,kind,n,g}),sc.lines.map(l=>l[0]));
 const typing=(add,a,z,n)=>{const c=Math.min(n,Math.round((z-a)/.075));for(let i=0;i<c;i++)add(a+(z-a)*i/c,'key',i)};
 SCENES.forEach((sc,i)=>{if(i)list.push({t:sc.at,kind:'whoosh',n:0,g:.6});if(!SOUND[sc.id])return;list.push({t:sc.at+.35,kind:'pop',n:+sc.id[0],g:.8},{t:sc.at+sc.q-SHUT,kind:'move',n:0,g:.8});on(sc,SOUND[sc.id])});
 on(SCENES[0],add=>{typing(add,PEN.a,PEN.b,SAY.length);typing(add,PEN.c,PEN.d,PLAIN_SAY.length);typing(add,PEN.d,PEN.e,WHY.length);KINDS.forEach((_,i)=>add(KIND_AT(i),'pop',i))});
 on(END,(add,b)=>{PROOF_AT.forEach((a,i)=>add(a,'move',i,.8));add(CLOSING,'shimmer');for(let i=0;i<3;i++)add(b[1]+.2+i*.2,'pop',i+1)});
 return list.sort((a,z)=>a.t-z.t)})();
const load=(w,f)=>document.fonts.load(w+' 40px '+f,[...new Set(document.scripts[0].textContent)].join(''));
const ready=Promise.race([Promise.all([...[500,700,800].map(w=>load(w,'"Gothic A1"')),...[400,700].map(w=>load(w,'"Nanum Gothic Coding"'))]).catch(()=>{}),new Promise(r=>setTimeout(r,6000))]);
window.film={duration:DURATION,finale:END.at+CLOSING,scenes:SCENES.map(({id,at})=>({name:id,at})),cues:CUES,render,ready};
const still=+new URLSearchParams(location.search).get('t')||0;render(still);ready.then(()=>render(still));
