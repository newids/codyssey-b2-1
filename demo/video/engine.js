/* ---------- 그리기 도구 ----------
 * 화면은 시각 t만으로 정해지므로 어느 지점이든 바로 그릴 수 있다.
 * 카메라, 그림자, 글자 도구는 codyssey-b5-1의 가이드 필름에서 가져와 색과 글꼴을 이 과제에 맞췄다. */
const W=1920,H=1080,cv=document.getElementById('c'),ctx=cv.getContext('2d');
const C={main:'#0b6b47',deep:'#083d2a',bg:'#eef6f1',white:'#ffffff',ink:'#10231b',mute:'#4b6358',line:'#b9d3c5',rule:'#dbeae1',tint:'#cde8da',out:'#b93116',outT:'#fde2da',in:'#1b51b8',warn:'#835000',warnT:'#fbe8c4',pale:'#a9d6c0',term:'#0c1f18',termMute:'#8fb3a3'};
const SANS='"Gothic A1","Apple SD Gothic Neo","Malgun Gothic",sans-serif',MONO='"Nanum Gothic Coding","D2Coding",Menlo,Consolas,monospace';
const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,p)=>a+(b-a)*p;
const ease=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,out=p=>1-Math.pow(1-p,4);
const seg=(t,a,b,f=ease)=>f(clamp((t-a)/(b-a)));
function mix(a,b,p){const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=h(a),y=h(b);return'rgb('+x.map((v,i)=>Math.round(lerp(v,y[i],p)))+')'}
function fade(a,fn){if(a<=.003)return;ctx.save();ctx.globalAlpha*=Math.min(1,a);fn();ctx.restore()}
function box(x,y,w,h,r,fill,stroke,lw=2,dash){w=Math.max(0,w);h=Math.max(0,h);r=Math.min(r,w/2,h/2);ctx.beginPath();if(CAM){trace(outline(x,y,w,h,r));ctx.closePath();const k=proj(x+w/2,y+h/2)[2];lw*=k;dash=dash&&dash.map(n=>n*k)}else ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.setLineDash(dash||[]);ctx.stroke();ctx.setLineDash([])}}
function text(s,x,y,size,color=C.ink,o={}){ctx.font=(o.w||500)+' '+size+'px '+(o.mono?MONO:SANS);ctx.textAlign=o.a||'left';ctx.textBaseline=o.b||'middle';ctx.fillStyle=color;if(CAM)textOnPlane(s,x,y,o.a);else ctx.fillText(s,x,y)}
function width(s,size,o={}){ctx.font=(o.w||500)+' '+size+'px '+(o.mono?MONO:SANS);return ctx.measureText(s).width}
function line(x1,y1,x2,y2,color,lw=3,dash){if(CAM){[x1,y1]=proj(x1,y1);const q=proj(x2,y2);[x2,y2]=q;lw*=q[2]}ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.setLineDash(dash||[]);ctx.stroke();ctx.setLineDash([])}
function arrow(x1,y1,x2,y2,color,lw=3,s=11){const a=Math.atan2(y2-y1,x2-x1);line(x1,y1,x2-Math.cos(a)*s*.7,y2-Math.sin(a)*s*.7,color,lw);const tip=[[x2,y2],...[.5,-.5].map(d=>[x2-Math.cos(a+d)*s*1.3,y2-Math.sin(a+d)*s*1.3])];ctx.beginPath();trace(CAM?tip.map(q=>proj(...q)):tip);ctx.closePath();ctx.fillStyle=color;ctx.fill()}
function check(x,y,r,p,color=C.white){if(p<=0)return;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x-r+r*.75*clamp(p*2),y+r*.7*clamp(p*2));if(p>.5)ctx.lineTo(lerp(x-r*.25,x+r,p*2-1),lerp(y+r*.7,y-r*.7,p*2-1));ctx.strokeStyle=color;ctx.lineWidth=r*.36;ctx.lineCap=ctx.lineJoin='round';ctx.stroke();ctx.lineCap='butt'}
/** frames에서 지금 구간을 찾는다: 직전 상태, 현재 상태, 둘 사이 진행률 */
function at(frames,t,dur=.5){let i=0;while(i+1<frames.length&&frames[i+1].t<=t)i++;const cur=frames[i],prev=frames[Math.max(0,i-1)],next=frames[i+1];const d=Math.min(dur,next?next.t-cur.t:dur);return{i,cur,prev,p:i?ease(clamp((t-cur.t)/d)):1,since:t-cur.t}}

/* 레시피의 시간 단위는 30fps 프레임이므로 F를 곱해 초로 바꾼다. */
const F=1/30;
const fall=p=>p*p*(1.9-.9*p),snappy=p=>1-Math.pow(1-p,5);
const pulse=(t,a,b,c)=>t<b?seg(t,a,b):1-seg(t,b,c);

/* ---------- 카메라. view 안에서는 box, line, text가 원근 투영을 거친다. ---------- */
let CAM=null,LIFT=0;
/** px,py: 바라보는 평면 위의 점, sx,sy: 그 점이 놓일 화면 위치, rx,ry,rz: 기울기(도), d: 거리, s: 배율 */
function view(o,fn){const k=Math.PI/180,c={d:1800,s:1,rx:0,ry:0,rz:0,...o},before=CAM;
 CAM={...c,cx:Math.cos(c.rx*k),nx:Math.sin(c.rx*k),cy:Math.cos(c.ry*k),ny:Math.sin(c.ry*k),cz:Math.cos(c.rz*k),nz:Math.sin(c.rz*k)};
 try{fn()}finally{CAM=before}}
/** 평면에서 z만큼 띄워서 그린다 */
function raise(z,fn){const before=LIFT;LIFT=before+z;try{fn()}finally{LIFT=before}}
function proj(x,y){const c=CAM,a=(x-c.px)*c.s,b=(y-c.py)*c.s,z=LIFT*c.s,X=a*c.cz-b*c.nz,Y=a*c.nz+b*c.cz;
 const X2=X*c.cy+z*c.ny,Z=z*c.cy-X*c.ny,f=c.d/Math.max(c.d*.15,c.d-(Y*c.nx+Z*c.cx));
 return[c.sx+X2*f,c.sy+(Y*c.cx-Z*c.nx)*f,f*c.s]}
/** 둥근 사각형의 테두리를 투영한 점들 */
function outline(x,y,w,h,r){const pts=[];[[x+w-r,y+r,-90],[x+w-r,y+h-r,0],[x+r,y+h-r,90],[x+r,y+r,180]].forEach(([cx,cy,a])=>{for(let i=0;i<=5;i++){const q=(a+i*18)*Math.PI/180;pts.push(proj(cx+Math.cos(q)*r,cy+Math.sin(q)*r))}});return pts}
function trace(pts){pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]))}
/** 글자마다 그 자리의 기울기를 적용해 그린다. 벡터로 그리므로 확대해도 선명하다. */
function textOnPlane(s,x,y,a){const w=ctx.measureText(s).width,x0=x-(a==='center'?w/2:a==='right'?w:0);ctx.textAlign='left';
 [...s].reduce((head,ch)=>{const gx=x0+ctx.measureText(head).width,p=proj(gx,y);
  if(p[0]>-200&&p[0]<W+200&&p[1]>-200&&p[1]<H+200){const u=proj(gx+1,y),v=proj(gx,y+1);ctx.save();ctx.transform(u[0]-p[0],u[1]-p[1],v[0]-p[0],v[1]-p[1],p[0],p[1]);ctx.fillText(ch,0,0);ctx.restore()}
  return head+ch},'')}
/** 흐린 그림자. 도형은 화면 밖에 그리고 그림자만 안으로 옮겨 온다. */
function shadow(pts,blur,alpha){const m=ctx.getTransform().a||1,far=8000;ctx.save();ctx.shadowColor='rgba(6,48,31,'+alpha+')';ctx.shadowBlur=blur*2*m;ctx.shadowOffsetX=far;ctx.translate(-far/m,0);ctx.beginPath();trace(pts);ctx.closePath();ctx.fillStyle='#000';ctx.fill();ctx.restore()}
/** 바닥에 남는 그림자 두 겹. 높이 뜰수록 크고 흐리고 옅어지며 빛의 반대쪽으로 밀린다. */
function ground(x,y,w,h,r,z,H){const k=clamp(z/H),g=k*w*.05;
 shadow(outline(x-g+k*10,y-g+k*22,w+g*2,h+g*2,r+g),lerp(3,18,k),lerp(.32,.16,k));
 shadow(outline(x-g*2+k*26,y-g*2+k*50,w+g*4,h+g*4,r+g*2),lerp(10,40,k),lerp(.09,.2,k))}
/** 화면 위쪽(먼 곳)을 흐리게 해 얕은 초점을 만든다. filter가 없는 브라우저에서는 넘어간다. */
const HAZE=document.createElement('canvas');HAZE.width=W;HAZE.height=H;
function farBlur(depth,px){const g=HAZE.getContext('2d');if(!('filter'in g)||px<.3)return;
 g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.filter='blur('+px+'px)';g.drawImage(cv,0,0,W,depth,0,0,W,depth);g.filter='none';
 g.globalCompositeOperation='destination-in';const m=g.createLinearGradient(0,0,0,depth);m.addColorStop(0,'#000');m.addColorStop(.45,'#000');m.addColorStop(1,'transparent');g.fillStyle=m;g.fillRect(0,0,W,H);ctx.drawImage(HAZE,0,0)}
/** 곡선을 점으로 나눠 길이 비율 p까지만 그릴 수 있게 한다 */
function curve(a,b,c,d,n=36){return Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k])})}
function strokePath(pts,p,color,lw,dash,offset=0){if(p<=0)return;const n=(pts.length-1)*p,i=Math.floor(n),part=pts.slice(0,i+1);if(i<pts.length-1)part.push([0,1].map(k=>lerp(pts[i][k],pts[i+1][k],n-i)));
 ctx.beginPath();trace(part);ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash(dash||[]);ctx.lineDashOffset=offset;ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;ctx.lineCap='butt'}

/* ---------- 거래와 글자 ---------- */
const won=n=>n.toLocaleString('ko-KR'),isIn=r=>r[2]==='income',signed=r=>(isIn(r)?'+':'-')+won(r[4]);
/** 장부 한 줄. k는 글자 크기 배율, wide면 메모와 태그까지 그린다 */
function ledgerRow(r,x,y,size,o={}){const u=size/2,c=o.color;text(r[0],x,y,size,c||C.mute,{mono:1});text(r[1],x+u*11,y,size,c||C.ink,{mono:1});text(r[3],x+u*23,y,size,c||C.ink,{mono:1});
 text(signed(r),x+u*44,y,size,c||(isIn(r)?C.in:C.out),{mono:1,w:700,a:'right'});if(o.wide){text(r[5],x+u*46,y,size,c||C.ink,{mono:1});text(r[6],x+u*59,y,size,c||C.mute,{mono:1})}}
const jsonLine=r=>JSON.stringify({id:r[0],type:r[2],date:r[1],amount:r[4],category:r[3],memo:r[5],tags:r[6]?r[6].split(','):[]}).replace(/":/g,'": ').replace(/,"/g,', "');
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** 한글을 자판으로 치는 순서(초성, 중성, 종성)대로 만든 중간 모습들 */
function keystrokes(s){return[...s].reduce(({head,all},ch)=>{const c=ch.charCodeAt(0)-0xac00,jong=c%28,forms=c<0||c>11171?[ch]:[CHO[Math.floor(c/588)],String.fromCharCode(0xac00+c-jong),...(jong?[ch]:[])];return{head:head+ch,all:[...all,...forms.map(f=>head+f)]}},{head:'',all:['']}).all}

/** 자리마다 숫자 띠를 굴려 from에서 to로 넘긴다 */
function digitRoll(from,to,p,x,y,size,color){const wd=width('0',size,{mono:1,w:700}),lh=size*1.1,n=String(TOTAL).length;ctx.save();ctx.beginPath();ctx.rect(x-4,y-lh/2,wd*n+8,lh);ctx.clip();
 for(let d=0;d<n;d++){const u=10**(n-1-d),a=Math.floor(from/u)%10,step=(Math.floor(to/u)%10-a+10)%10,pos=a+step*p,i=Math.floor(pos);
  for(const j of[i,i+1])fade(to<u&&u>1?.18:1,()=>text(String(j%10),x+d*wd,y+(j-pos)*lh,size,color,{mono:1,w:700}))}ctx.restore()}
/** 글자가 가려진 칸 아래에서 하나씩 올라오고, 다음 말이 오기 전에 먼저 위로 빠진다 */
function relay(word,x,y,size,color,start,end,t){const h=size*1.3,leave=seg(t,end-8*F,end,p=>p*p);ctx.save();ctx.beginPath();ctx.rect(x-10,y-h/2,900,h);ctx.clip();
 [...word].forEach((ch,i)=>{const p=seg(t,start+i*1.6*F,start+(i*1.6+16)*F,out);if(p>0&&leave<1)text(ch,x+width(word.slice(0,i),size,{w:700}),y+(1-p)*h-leave*h,size,mix(color,C.mute,seg(t,end-14*F,end-6*F)),{w:700})});ctx.restore()}
const settle=u=>{const b=u-1;return .7*(1-Math.pow(1-u,5))+.3*(1+2.7*b*b*b+1.7*b*b)};
/** 세로 방향으로만 흐린 글자. 여러 번 겹쳐 그리므로 모든 브라우저에서 같다. */
function blurY(s,x,y,size,color,alpha,b){if(b<.4)return fade(alpha,()=>text(s,x,y,size,color,{w:700}));for(let i=-9;i<=9;i++)fade(alpha*.115*Math.exp(-i*i/40),()=>text(s,x,y+i*b*.24,size,color,{w:700}))}

/* ---------- 장면 제목과 자막 ---------- */
function header(sc,t){const p=seg(t,.1,.8,out);ctx.save();ctx.beginPath();ctx.rect(80,60,1760,130);ctx.clip();ctx.translate(0,(1-p)*130);
 text(sc.step,100,128,40,C.main,{w:700});const x=100+width(sc.step,40,{w:700})+28;text(sc.title,x,126,62,C.ink,{w:700});
 text(sc.file,x+width(sc.title,62,{w:700})+32,130,30,C.mute,{mono:1});ctx.restore()}
function captionAt(sc,t){let c=null;for(const x of sc.caps)if(x[0]<=t)c=x;return c}
function caption(sc,t){const c=captionAt(sc,t);if(!c)return;const p=seg(t,c[0],c[0]+.45,out);fade(p*(1-seg(t,sc.dur-.4,sc.dur)),()=>text(c[1],100,994+(1-p)*18,38,sc.light?C.white:C.ink,{w:500}))}
