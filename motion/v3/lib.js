
'use strict';
const W=1920,H=1080,TOTAL=271.26;
const C=document.getElementById('c'),X=C.getContext('2d');
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, PI=Math.PI, TAU=PI*2;
const E={lin:t=>t,oc:t=>1-(1-t)**3,ic:t=>t*t*t,ioc:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,
 oq:t=>1-(1-t)**5,ioq:t=>t<.5?16*t**5:1-(-2*t+2)**5/2,iq:t=>t**5,
 ob:t=>{const c1=1.9,c3=c1+1;return 1+c3*(t-1)**3+c1*(t-1)**2},
 oe:t=>t<=0?0:t>=1?1:2**(-10*t)*Math.sin((t*10-.75)*TAU/3)+1,
 sine:t=>-(Math.cos(PI*t)-1)/2};
const seg=(t,a,b,e=E.ioc)=>e(clamp((t-a)/(b-a)));
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const noise1=(x,s=0)=>{const i=Math.floor(x),f=x-i,h=n=>{let v=Math.sin(n*127.1+s*311.7)*43758.5453;return v-Math.floor(v)};const u=f*f*(3-2*f);return lerp(h(i),h(i+1),u)*2-1};
// smooth cubic-hermite spline through keys [[t,[v...]],...] — continuous velocity, no stops at keys
function spl(t,K){
 const n=K.length; if(t<=K[0][0])return K[0][1].slice(); if(t>=K[n-1][0])return K[n-1][1].slice();
 let i=1; while(K[i][0]<t)i++;
 const [t0,p0]=K[i-1],[t1,p1]=K[i],h=t1-t0,u=(t-t0)/h;
 const tan=j=>{ if(j<=0||j>=n-1) return K[j][1].map(()=>0); return K[j][1].map((_,k)=>(K[j+1][1][k]-K[j-1][1][k])/(K[j+1][0]-K[j-1][0]))};
 const m0=tan(i-1),m1=tan(i),u2=u*u,u3=u2*u;
 const h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
 return p0.map((_,k)=>h00*p0[k]+h10*h*m0[k]+h01*p1[k]+h11*h*m1[k]);
}
const BEATS=[2.46,3.40,3.70,4.57,4.97,5.93,6.25,7.17,8.68,8.90,9.46,9.68,10.05,10.48,10.74,11.25,11.90,12.55,12.86,13.18,13.73,14.58,14.81,15.15,15.55,15.81,16.09,16.90,17.17,18.44,18.74,18.91,19.19,19.89,20.10,20.41,20.97,21.16,21.55,21.99,22.45,22.96,23.30,23.61,23.90,24.23,24.42,24.75,25.36,25.67,26.17,26.74,27.92,28.19,28.55,28.87,29.22,29.41,29.70,29.90,30.17,30.92,31.28,31.53,31.70,32.50,32.93,33.16,33.44,33.70,33.98,34.39,34.62,34.97,35.13,35.33,35.56,36.18,36.73,36.92,37.38,37.56,37.80,37.95,38.17,38.46,38.93,39.20,39.54,39.82,40.26,40.44,40.60,41.05,41.30,41.55,41.84,42.13,42.39,42.54,42.83,43.34,43.55,43.87,44.30,44.72,45.00,45.22,45.37,45.80,46.01,46.53,47.50,47.78,48.02,48.53,50.31,50.67,51.36,51.70,52.02,52.43,52.66,53.35,53.56,54.47,55.01,55.75,56.04,56.60,57.24,57.99,58.98,59.41,59.70,60.3,60.9,61.25];
function pulse(t,k=9){let v=0;for(const b of BEATS){const d=t-b;if(d>=0&&d<.6)v=Math.max(v,Math.exp(-d*k))}return v}
function lastBeat(t){let n=0;for(const b of BEATS)if(b<=t)n++;return n}
// ---------- camera ----------
function Cam(px,py,pz,yaw=0,pitch=0,roll=0,f=1400,ox=0,oy=0){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
 return{f,px,py,pz,proj(x,y,z){let dx=x-px,dy=y-py,dz=z-pz;
  const x1=dx*cy+dz*sy,z1=-dx*sy+dz*cy;const y2=dy*cp+z1*sp,z2=-dy*sp+z1*cp;
  if(z2<0.06)return null;const s=f/z2,a=x1*s,b=-y2*s;
  return{x:W/2+ox+a*cr-b*sr,y:H/2+oy+a*sr+b*cr,s,z:z2}},roll};
}
// orbit camera around target
function Orbit(tx,ty,tz,dist,az,el,roll=0,f=1400,ox=0,oy=0){
 const px=tx+dist*Math.cos(el)*Math.sin(az),py=ty+dist*Math.sin(el),pz=tz-dist*Math.cos(el)*Math.cos(az);
 return Cam(px,py,pz,az,el,roll,f,ox,oy);
}
// ---------- layers / DOF ----------
const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
const LY=[mk(),mk(),mk(),mk()];
const SM={};function small(d){if(!SM[d]){const c=document.createElement('canvas');c.width=W/d;c.height=H/d;SM[d]=c}return SM[d]}
// cheap blur: downsample, blur small, upsample
function blurDraw(g,src,blur,dx=0,dy=0){if(blur<0.6){g.drawImage(src,dx,dy);return}const d=blur>10?8:blur>4?4:2;const c=small(d),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.filter='none';x.globalAlpha=1;x.clearRect(0,0,c.width,c.height);x.filter=`blur(${(blur/d).toFixed(2)}px)`;x.drawImage(src,0,0,c.width,c.height);x.filter='none';
 g.save();g.imageSmoothingQuality='high';g.drawImage(c,dx,dy,W,H);g.restore()}
function layer(g,i,blur,fn,alpha=1,comp){const L=LY[i],l=L.getContext('2d');l.setTransform(1,0,0,1,0,0);l.globalAlpha=1;l.globalCompositeOperation='source-over';l.filter='none';l.clearRect(0,0,W,H);fn(l);
 g.save();g.globalAlpha=alpha;if(comp)g.globalCompositeOperation=comp;if(blur>0.6)blurDraw(g,L,blur);else g.drawImage(L,0,0);g.restore();}
// ---------- palette ----------
const P={pink:'#ff6fb5',pink2:'#ff9fcf',hot:'#ff2d8a',vio:'#8b5cf6',vio2:'#a98bff',night:'#160a2e',ink:'#1b1030',cream:'#fff4e8',lime:'#c6ff3d',sky:'#5ec8ff',gold:'#ffc83d',green:'#2fd27a'};
// ---------- text ----------
const FONT={U:'900 PXpx U',U7:'700 PXpx U',R:'PXpx R',C:'700 PXpx C'};
function font(k,px){return FONT[k].replace('PX',px.toFixed(1))}
/* word: animated letters. age=t-appear. o: {f,fill,stroke,ext,align,style,spacing,exit,shake,wave,glow} */
function word(g,txt,x,y,size,age,o={}){
 if(age<0)return;const f=o.f||'U';g.save();g.font=font(f,size);
 const chars=[...txt],ws=chars.map(c=>c===' '?size*.38:g.measureText(c).width),sp=(o.spacing||0)*size,tw=ws.reduce((a,b)=>a+b,0)+sp*(chars.length-1);
 let cx=o.align==='left'?x:o.align==='right'?x-tw:x-tw/2;const st=o.style||'pop',stag=o.stag??0.035,dur=o.dur||0.42;
 const ex=o.ext===0?0:(o.ext||0.06)*size;const exitA=o.exit!=null?o.exit:0;
 g.textBaseline='alphabetic';g.textAlign='left';g.lineJoin='round';
 for(let i=0;i<chars.length;i++){const ch=chars[i],w=ws[i];const p=clamp((age-i*stag)/dur);if(p<=0){cx+=w+sp;continue}
  let sx=1,sy=1,dy=0,rot=0,a=1,dx=0;
  if(st==='pop'){const e=E.ob(p);sx=sy=e;rot=(1-E.oc(p))*(i%2?.5:-.5);a=clamp(p*3)}
  else if(st==='drop'){const e=E.oe(p);dy=-(1-e)*size*1.2;const sq=Math.sin(clamp(p*1.4)*PI)*0.18;sx=1+sq;sy=1-sq;a=clamp(p*4)}
  else if(st==='slam'){const e=E.ob(clamp(p*1.25));sx=sy=lerp(2.1,1,e);a=clamp(p*4);rot=(1-E.oq(p))*.2}
  else if(st==='rise'){const e=E.oq(p);dy=(1-e)*size*.9;a=e;sy=lerp(1.6,1,e);sx=lerp(.7,1,e)}
  else if(st==='spin'){const e=E.ob(p);rot=(1-E.oc(p))*TAU*.5;sx=sy=e;a=clamp(p*3)}
  else if(st==='type'){a=p>0?1:0;sx=sy=p<.3?1.25:1}
  if(o.wave){dy+=Math.sin((age*6)-i*.7)*size*o.wave}
  if(p>=1&&o.idle!==0){const ia=age-i*stag-dur;const k=clamp(ia*3);dy+=Math.sin(ia*4.2+i*.75)*size*.03*k;rot+=Math.sin(ia*2.6+i*1.3)*.045*k;const bp=pulse(T_NOW)*.07*k;sx*=1+bp;sy*=1+bp}
  if(o.shake){dx+=noise1(age*30+i*3,i)*size*o.shake;dy+=noise1(age*30+i*5,i+9)*size*o.shake}
  if(exitA>0){const q=E.ic(clamp(exitA*1.4-i*.04));dy+=-q*size*1.5*(i%2?1:-.4);a*=1-q;rot+=q*(i%2?1:-1)}
  g.save();g.translate(cx+w/2+dx,y+dy);g.rotate(rot);g.scale(sx,sy);g.globalAlpha=a*(o.alpha??1);
  if(o.glow){g.shadowColor=o.glow;g.shadowBlur=size*.35}
  if(ex>0){g.fillStyle=o.extc||'rgba(20,8,40,.95)';const n=7;for(let k=n;k>=1;k--){g.fillText(ch,-w/2+ex*k/n*(o.exd||.6),ex*k/n)}}
  g.shadowBlur=0;
  if(o.stroke){g.lineWidth=size*(o.sw||.09);g.strokeStyle=o.stroke;g.strokeText(ch,-w/2,0)}
  g.fillStyle=o.fill||'#fff';g.fillText(ch,-w/2,0);
  if(o.shine){g.globalCompositeOperation='source-atop';const gg=g.createLinearGradient(-w,-size,w,0);gg.addColorStop(0,'rgba(255,255,255,.55)');gg.addColorStop(.45,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillText(ch,-w/2,0)}
  g.restore();cx+=w+sp;}
 g.restore();return tw;
}
function word3(g,cam,txt,pt,size,age,o={}){const p=cam.proj(pt[0],pt[1],pt[2]);if(!p)return;const s=size*p.s/200;if(s<2)return;
 g.save();if(o.rot!=null||cam.roll){g.translate(p.x,p.y);g.rotate((o.rot||0)+cam.roll);g.translate(-p.x,-p.y)}word(g,txt,p.x,p.y,s,age,o);g.restore();}
// ---------- primitives ----------
function bg(g,c1,c2,ang=PI/2){const gr=g.createLinearGradient(W/2-Math.cos(ang)*W/2,H/2-Math.sin(ang)*H/2,W/2+Math.cos(ang)*W/2,H/2+Math.sin(ang)*H/2);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(0,0,W,H)}
function vignette(g,a=.55){const r=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*1.05);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,`rgba(0,0,0,${a})`);g.fillStyle=r;g.fillRect(0,0,W,H)}
function sphere(g,x,y,r,c1,c2,hl=.5){if(r<.5)return;const gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);gr.addColorStop(0,c1);gr.addColorStop(.6,c2);gr.addColorStop(1,shade(c2,-.35));g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
 if(hl>0){g.fillStyle=`rgba(255,255,255,${hl})`;g.beginPath();g.ellipse(x-r*.35,y-r*.45,r*.28,r*.16,-.6,0,TAU);g.fill()}}
function shade(hex,k){let n=parseInt(hex.slice(1),16),r=n>>16,gg=n>>8&255,b=n&255;const f=v=>Math.round(clamp(k<0?v*(1+k):v+(255-v)*k,0,255));return`rgb(${f(r)},${f(gg)},${f(b)})`}
function poly(g,pts){g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);g.closePath()}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
// polka plane: wall at depth z (world), facing camera; dots in 3D => parallax/perspective
function polka(g,cam,o){const {z,base,dot,sp=1,r=.22,rot=0,drift=0,y0=0,range=14}=o;g.fillStyle=base;g.fillRect(0,0,W,H);g.fillStyle=dot;
 const cr=Math.cos(rot),sr=Math.sin(rot);for(let i=-range;i<=range;i++)for(let j=-range;j<=range;j++){let u=(i+(j%2?.5:0))*sp+drift,v=j*sp*.87+y0;
  const x=u*cr-v*sr,y=u*sr+v*cr;const p=cam.proj(x,y,z);if(!p)continue;const rr=r*p.s;if(p.x<-rr||p.x>W+rr||p.y<-rr||p.y>H+rr)continue;g.beginPath();g.ellipse(p.x,p.y,rr*1.15,rr*.85,.4,0,TAU);g.fill()}}
// floating 3D particles
function motes(g,cam,seed,n,box,o={}){const R=rng(seed);const [x0,x1,y0,y1,z0,z1]=box;const t=o.t||0;
 for(let i=0;i<n;i++){const x=lerp(x0,x1,R()),y=lerp(y0,y1,R()),z=lerp(z0,z1,R()),ph=R()*TAU,sz=lerp(.02,.06,R())*(o.size||1);
  const p=cam.proj(x+Math.sin(t*.7+ph)*.3,y+((t*(o.rise||.15)+R()*9)%(y1-y0)),z);if(!p)continue;const r=sz*p.s;if(r<.3)continue;
  g.globalAlpha=(o.alpha||.8)*clamp(1-p.z/(z1+20));g.fillStyle=o.colors?o.colors[i%o.colors.length]:'#fff';
  if(o.shape==='rect'){g.save();g.translate(p.x,p.y);g.rotate(t*3+ph);g.scale(1,Math.cos(t*5+ph));g.fillRect(-r,-r*.5,r*2,r);g.restore()}
  else{g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.fill()}}g.globalAlpha=1}

// ================= PRODUCT MODEL (3D sandal + sock) =================
const SOLE_T=.28;
const OUT=(()=>{const n=56,pts=[];for(let i=0;i<n;i++){const th=i/n*TAU,c=Math.cos(th),s=Math.sin(th);
 const x=1.5*Math.sign(c)*Math.abs(c)**.75;const w=lerp(.40,.56,clamp((x+1.5)/3))*(x>1.0?lerp(1,.8,(x-1)/.5):1);
 let z=w*Math.sign(s)*Math.abs(s)**.7;if(s<0&&x>-.6&&x<.7)z*=.88;pts.push([x,z])}return pts})();
function sockSpine(){const pts=[];const N=74;for(let i=0;i<=N;i++){const s=i/N;let x,y,r;
 if(s<.55){const u=s/.55;x=lerp(1.22,-1.0,u);y=SOLE_T+lerp(.16,.32,u);r=u<.12?lerp(.17,.3,u/.12):lerp(.3,.36,(u-.12)/.88)}
 else{const u=(s-.55)/.45;const a=u*PI/2;x=-1.0-Math.sin(a)*.18-u*.02;y=SOLE_T+.32+lerp(0,2.25,E.sine(u)*.4+u*.6);r=lerp(.38,.36,u)+(u>.92?(u-.92)*1.2:0)}
 pts.push({x,y,z:0,r,s})}return pts}
const SPINE=sockSpine();
// clean product: foot-only spine (toe → heel bulge), leg drawn as a real cylinder with a cuff
const LEG={x:-1.02,y0:SOLE_T+.3,y1:SOLE_T+1.85,r:.34,cuff:.345};
function footSpine(){const pts=[];const N=46;for(let i=0;i<=N;i++){const u=i/N;const x=lerp(1.28,-1.22,u);
 const r=u<.14?lerp(.16,.31,E.sine(u/.14)):u<.8?lerp(.31,.33,(u-.14)/.66):lerp(.33,.36,(u-.8)/.2);pts.push({x,y:SOLE_T+.1+r*.62+(u>.8?(u-.8)*.25:0),z:0,r,s:u*.5})}return pts}
const FOOT=footSpine();
function hull(P){P=P.slice().sort((a,b)=>a.x-b.x||a.y-b.y);const cr=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);const lo=[],up=[];
 for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
 up.pop();lo.pop();return lo.concat(up)}
/* draw product. M: model transform {x,y,z,ry,rx,sc}; o: style {ink, pom, lens, clock, sockCol, strapCol, glow, spin} */
function cleanLeg(g,T,o,sc,cam){const L={...LEG,y1:SOLE_T+(o.legH||1.85),cuff:o.cuffR||LEG.cuff},N=40;
 const ring=(y,r)=>{const a=[];for(let k=0;k<N;k++){const th=k/N*TAU;const p=T(L.x+Math.cos(th)*r,y,Math.sin(th)*r);if(!p)return null;a.push(p)}return a};
 const band=(y0,y1,r0,r1,fill)=>{const A=ring(y0,r0),B=ring(y1,r1);if(!A||!B)return null;const H=hull(A.concat(B));
  let mn=H[0],mx=H[0];for(const p of H){if(p.x<mn.x)mn=p;if(p.x>mx.x)mx=p}const gr=g.createLinearGradient(mn.x,0,mx.x,0);
  gr.addColorStop(0,shade(fill,-.3));gr.addColorStop(.3,fill);gr.addColorStop(.55,'#ffffff');gr.addColorStop(.85,shade(fill,-.18));gr.addColorStop(1,shade(fill,-.4));
  g.fillStyle=gr;poly(g,H);g.fill();return B};
 const sock=o.sockCol||'#f6f5f8',cuffY=L.y1-(o.cuffH||.42);
 const yA=Math.min(L.y0+.5,cuffY);band(L.y0,yA,.37,.3,sock);band(yA,cuffY,.3,.325,sock);
 // knit ribs: front half arcs
 if(0)for(let k=1;k<12;k++){const y=lerp(L.y0+.1,cuffY,k/12);const A=ring(y,L.r);if(!A)continue;g.beginPath();let on=0;const c=T(L.x,y,0);A.forEach(p=>{if(p.z<c.z){on?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y);on=1}else on=0});g.stroke()}
 // cuff: ribbed elastic with a colour stripe
 const SR=o.stripes||[o.stripeA||'#ff5e9c'];let yy=cuffY;band(cuffY,L.y1,L.cuff,L.cuff,sock);SR.forEach((c,i)=>{band(yy,yy+.09,L.cuff,L.cuff,c);yy+=.16});const ribY=SR.length>1?L.y1-.16:cuffY+.14;
 g.strokeStyle='rgba(70,65,90,.16)';g.lineWidth=1.6;for(let k=0;k<16;k++){const th=k/16*TAU;const a=T(L.x+Math.cos(th)*L.cuff,ribY,Math.sin(th)*L.cuff),b=T(L.x+Math.cos(th)*L.cuff,L.y1-.02,Math.sin(th)*L.cuff),c=T(L.x,cuffY,0);if(a&&b&&a.z<c.z){g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}}
 // opening
 const top=ring(L.y1,L.cuff),inn=ring(L.y1,L.cuff*.8);if(top&&inn){g.fillStyle='#e9e7ee';poly(g,top);g.fill();
  let mn=1e9,mx=-1e9;inn.forEach(p=>{mn=Math.min(mn,p.y);mx=Math.max(mx,p.y)});const gi=g.createLinearGradient(0,mn,0,mx);gi.addColorStop(0,'#2a2930');gi.addColorStop(1,'#8d8a96');g.fillStyle=gi;poly(g,inn);g.fill()}}
function product(g,cam,M,o={}){
 const cy=Math.cos(M.ry||0),sy=Math.sin(M.ry||0),cx=Math.cos(M.rx||0),sx=Math.sin(M.rx||0),sc=M.sc||1,rz=M.rz||0,czr=Math.cos(rz),szr=Math.sin(rz);
 const T=(x,y,z)=>{x*=sc;y*=sc;z*=sc;let x1=x*czr-y*szr,y1=x*szr+y*czr;x=x1;y=y1;let x2=x*cy+z*sy,z2=-x*sy+z*cy;let y3=y*cx-z2*sx,z3=y*sx+z2*cx;return cam.proj(x2+M.x,y3+M.y,z3+M.z)};
 const ink=o.ink||0,inkC='#1b1030';const lw=s=>Math.max(1,s*.012);
 const kx=o.clean?1.06:1,kz=o.clean?1.3:1;const dr=o.soleDrop||0;const bot=OUT.map(([x,z])=>T(x*kx,-dr,z*kz)),mid=OUT.map(([x,z])=>T(x*kx,o.clean?.09-dr*.3:.1,z*kz)),top=OUT.map(([x,z])=>T(x*kx,SOLE_T,z*kz));
 if(bot.some(p=>!p)||top.some(p=>!p))return;
 const avgS=top.reduce((a,p)=>a+p.s,0)/top.length;
 // shadow
 if(!ink&&o.shadow!==false){const sh=OUT.map(([x,z])=>T(x*1.08,-.02,z*1.15));if(sh.every(Boolean)){g.save();g.fillStyle='rgba(10,0,25,.16)';const c0=T(0,-.02,0);for(const k of [1.12,1.04,.96]){poly(g,sh.map(p=>({x:c0.x+(p.x-c0.x)*k,y:c0.y+(p.y-c0.y)*k})));g.fill()}g.restore()}}
 // sides
 const n=OUT.length,quads=[];for(let i=0;i<n;i++){const j=(i+1)%n;quads.push({i,j,z:(top[i].z+top[j].z)/2})}
 quads.sort((a,b)=>b.z-a.z);
 for(const q of quads){const {i,j}=q;const cr=(top[j].x-top[i].x)*(bot[i].y-top[i].y)-(top[j].y-top[i].y)*(bot[i].x-top[i].x);if(cr>0)continue;
  const lit=.55+.45*Math.cos(Math.atan2(OUT[i][1],OUT[i][0])+(M.ry||0)-.8);
  g.fillStyle=ink?'#fff':(o.soleDark?o.soleDark(lit):`hsl(270,25%,${12+lit*14}%)`);poly(g,[bot[i],bot[j],mid[j],mid[i]]);g.fill();
  g.fillStyle=ink?'#fff':(o.soleMid?o.soleMid(lit):`hsl(40,60%,${70+lit*24}%)`);poly(g,[mid[i],mid[j],top[j],top[i]]);g.fill();}
 // top footbed
 g.fillStyle=ink?'#fff':(()=>{const a=T(1.5,SOLE_T,0),b=T(-1.5,SOLE_T,0);const gr=g.createLinearGradient(a.x,a.y,b.x,b.y);gr.addColorStop(0,o.bed?o.bed[0]:'#ffb88c');gr.addColorStop(1,o.bed?o.bed[1]:'#e8805e');return gr})();
 poly(g,top);g.fill();
 if(!o.clean&&(ink||o.outline!==false)){g.strokeStyle=inkC;g.lineWidth=lw(avgS)*1.4;g.lineJoin='round';poly(g,top);g.stroke();
  // silhouette of sole
  if(ink){poly(g,bot);g.stroke();for(let i=0;i<n;i+=7){g.beginPath();g.moveTo(top[i].x,top[i].y);g.lineTo(bot[i].x,bot[i].y);g.stroke()}}
  else{g.lineWidth=lw(avgS)*.8;g.strokeStyle='rgba(27,16,48,.5)';poly(g,mid);g.stroke()}}
 // sock circles (sorted)
 const sockC=o.sockCol||'#fbf7ff';
 const sp=(o.clean?FOOT:SPINE).map(q=>{const p=T(q.x,q.y,q.z);return p&&{p,r:q.r*p.s*sc,s:q.s}}).filter(Boolean);
 // straps geometry
 const strap=(xs,tilt=0)=>{const pts=[];const w=o.clean?.6:.52;for(let k=0;k<=28;k++){const z=lerp(-w,w,k/28);const rr=o.clean?.37:.4;const yc=o.clean?SOLE_T+.3:SOLE_T+.24;let y=Math.abs(z)<rr?yc+Math.sqrt(rr*rr-z*z)*.95+.02:lerp(yc,SOLE_T,(Math.abs(z)-rr)/(w-rr));pts.push(T(xs+z*tilt,y,z))}return pts};
 const SL=(o.straps||[[-.15,-.35],[.62,.35]]).map(([x,t])=>strap(x,t));
 const heel=[];for(let k=0;k<=36;k++){const a=k/36*TAU;heel.push({q:T(-1.12+Math.cos(a)*.44,SOLE_T+.55,Math.sin(a)*.44),a})}
 const drawStrap=(pts)=>{if(pts.some(p=>!p))return;const s=pts[14].s;g.lineCap='round';g.lineJoin='round';
  g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));if(!o.clean){g.strokeStyle=inkC;g.lineWidth=s*.2;g.stroke()}
  if(o.clean){g.lineCap='butt';g.strokeStyle=shade(o.strapCol||P.vio,-.35);g.lineWidth=s*.34*(o.strapW||1);g.stroke();g.strokeStyle=o.strapCol||P.vio;g.lineWidth=s*(.34*(o.strapW||1)-.06);g.stroke();g.lineCap='round'}else{g.strokeStyle=ink?'#fff':(o.strapCol||P.vio);g.lineWidth=s*.16;g.stroke();}
  if(!ink){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=s*.04;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y-s*.03):g.moveTo(p.x,p.y-s*.03));g.stroke()}};
 // heel strap back half (behind sock)
 const heelHalf=(front)=>{const hz=heel.filter(Boolean);g.lineCap='round';for(let pass=0;pass<2;pass++){g.beginPath();let on=false;for(const h of heel){if(!h.q){on=false;continue}const legC=T(-1.12,SOLE_T+.55,0);const isFront=h.q.z<legC.z;if(isFront!==front){on=false;continue}
   if(!on){g.moveTo(h.q.x,h.q.y);on=true}else g.lineTo(h.q.x,h.q.y)}const s=heel[0].q?heel[0].q.s:avgS;if(!pass&&o.clean)continue;g.strokeStyle=pass?(ink?'#fff':(o.strapCol||P.vio)):inkC;g.lineWidth=s*(pass?(o.clean?.2:.13):.17);g.stroke()}};
 if(o.heel!==false)heelHalf(false);
 // sock: outline pass then fill pass, painter-ordered
 const ord=[...sp].sort((a,b)=>b.p.z-a.p.z);
 if(!o.clean){g.fillStyle=inkC;for(const c of ord){g.beginPath();g.arc(c.p.x,c.p.y,c.r+lw(c.p.s)*1.6,0,TAU);g.fill()}}
 if(o.clean){cleanLeg(g,T,o,sc,cam);const ys=sp.map(c=>c.p.y-c.r),ye=sp.map(c=>c.p.y+c.r);const y0=Math.min(...ys),y1=Math.max(...ye);const gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,sockC);gr.addColorStop(.8,shade(sockC,-.3));gr.addColorStop(1,shade(sockC,-.45));g.fillStyle=gr;g.beginPath();for(const c of sp){g.moveTo(c.p.x+c.r,c.p.y);g.arc(c.p.x,c.p.y,c.r,0,TAU)}g.fill();const tp=sp.map(c=>({x:c.p.x,y:c.p.y-c.r*.72}));g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=Math.max(2,sp[10].r*.12);g.lineCap='round';g.beginPath();tp.slice(4,-4).forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke()}
 for(const c of (o.clean?[]:ord)){let col=sockC;if(c.s>.86){const b=Math.floor((c.s-.86)/.035);col=b%2?(o.stripeA||P.pink):(o.stripeB||P.vio)}
  if(ink){g.fillStyle='#fff'}else{const gr=g.createRadialGradient(c.p.x-c.r*.4,c.p.y-c.r*.5,c.r*.1,c.p.x,c.p.y,c.r*1.05);if(o.clean){gr.addColorStop(0,'#ffffff');gr.addColorStop(.45,col);gr.addColorStop(.85,shade(col,-.28));gr.addColorStop(1,shade(col,-.12))}else{gr.addColorStop(0,'#fff');gr.addColorStop(.55,col);gr.addColorStop(1,shade(col.startsWith('#')?col:'#e9e2f5',-.22))}g.fillStyle=gr}
  g.beginPath();g.arc(c.p.x,c.p.y,c.r,0,TAU);g.fill()}
 // knit ribs on leg
 if(!ink&&!o.clean){g.strokeStyle='rgba(120,90,160,.18)';g.lineWidth=Math.max(1,avgS*.006);for(const c of sp){if(c.s>.6&&c.s<.86&&Math.round(c.s*74)%2===0){g.beginPath();g.arc(c.p.x,c.p.y,c.r*.92,PI*.15,PI*.85);g.stroke()}}}
 // top opening of sock
 const topc=sp[sp.length-1];if(topc&&!o.closed&&!o.clean){const ex=topc.r*.82,ey=topc.r*.32*Math.abs(Math.sin((M.rx||0)+.35))+topc.r*.12,ox=topc.p.x,oy=topc.p.y-topc.r*.05;if(o.clean){const gi=g.createLinearGradient(0,oy-ey,0,oy+ey);gi.addColorStop(0,'#1c1b20');gi.addColorStop(.7,'#55525c');gi.addColorStop(1,'#a19dab');g.fillStyle=gi;g.beginPath();g.ellipse(ox,oy,ex,ey,0,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=Math.max(1.5,topc.r*.05);g.beginPath();g.ellipse(ox,oy,ex,ey,0,PI*.05,PI*.95);g.stroke()}else{g.fillStyle=ink?'#eee':(o.opening||'#3a2160');g.beginPath();g.ellipse(ox,oy,ex,ey,0,0,TAU);g.fill()}}
 SL.forEach(drawStrap);if(o.heel!==false)heelHalf(true);
 // pompoms
 if(o.anchors&&!o.pomOut)o.pomOut=[];const pom=o.pom??1;if(pom>0){(o.poms||[[.62,.18,.35],[-.15,-.18,-.35]]).forEach(([xs,zz,tl],k)=>{const z=zz*(k?1:1);const rr=.4,yc=SOLE_T+.24;const y=o.clean?SOLE_T+.3+Math.sqrt(.37*.37-z*z)*.95+.1:yc+Math.sqrt(rr*rr-z*z)*.95+.13;const p=T(xs+z*(tl??(k?-.35:.35)),y,z);if(!p)return;
  const R=.15*p.s*sc*pom*(o.pomScale?o.pomScale[k]:1);const jig=o.jiggle||0;
  if(!o.clean){g.fillStyle=inkC;g.beginPath();g.arc(p.x,p.y,R+lw(p.s)*1.5,0,TAU);g.fill()}
  if(ink){g.fillStyle=P.pink;g.beginPath();g.arc(p.x,p.y,R,0,TAU);g.fill()}else sphere(g,p.x,p.y+jig*R,R,'#ffd0ea',P.hot,.6);
  if(o.pomOut)o.pomOut[k]={x:p.x,y:p.y,r:R}})}
 // lens on strap 2 side
 if(o.lens){const p=T(-.15-.06,SOLE_T+.5,-.44);if(p){const R=.11*p.s*sc*o.lens;g.fillStyle=inkC;g.beginPath();g.arc(p.x,p.y,R*1.25,0,TAU);g.fill();sphere(g,p.x,p.y,R,'#9fe4ff','#173a66',.7);if(o.lensOut)o.lensOut.p={x:p.x,y:p.y,r:R}}}
 if(o.anchors){const a=o.anchors;const sc2=sp[Math.floor(sp.length*.8)];a.sockC=o.clean?T(LEG.x,lerp(LEG.y0,LEG.y1,.55),0):(sc2&&sc2.p);a.sockR=sc2&&sc2.r;a.pomP=o.pomOut&&o.pomOut[0];a.soleP=T(1.15,SOLE_T*.45,0);a.sock=T(-1.1,SOLE_T+1.6,0);a.toe=T(1.2,SOLE_T+.3,0);a.sole=T(.4,.05,.5);a.pom=T(.62,SOLE_T+.8,.18);a.strap=T(-.15,SOLE_T+.6,.3)}
}

// ================= MASCOT (sock hero in eye-mask) =================
function mascot(g,cam,M,o={}){ // stands on its own sandal; face params
 const t=o.t||0;const pb=pulse(t,7);const sc=(M.sc||1)*(1+pb*.04);M={...M,y:M.y+pb*.12*(M.sc||1)};
 product(g,cam,{x:M.x,y:M.y,z:M.z,ry:M.ry,rx:0,sc},{pom:1,shadow:true,jiggle:(o.jiggle||0)+Math.sin(t*14)*pb*.6,sockCol:'#fbf7ff',closed:1,...(o.clean?{clean:1,sockCol:o.sockCol,shadow:false,soleDark:o.soleDark,soleMid:o.soleMid,bed:o.bed,strapCol:o.strapCol,stripeA:o.stripeA,stripeB:o.stripeB}:{})});
 // face located on leg upper part
 const fy=M.y+(SOLE_T+(o.clean?1.3:1.95))*sc,fx=M.x+(-1.15)*sc*Math.cos(M.ry||0),fz=M.z-(-1.15)*sc*Math.sin(M.ry||0);
 const p=o.clean?cam.proj(M.x+LEG.x*sc*Math.cos(M.ry||0),fy,M.z-LEG.x*sc*Math.sin(M.ry||0)):cam.proj(fx,fy,fz-.36*sc);if(!p)return;const s=p.s*sc,r=(o.clean?.3:.36)*s;
 g.save();g.translate(p.x,p.y);g.rotate((o.tilt||0)+cam.roll);
 // mask band
 if(!o.clean){g.fillStyle='#120a1e';rrect(g,-r*1.12,-r*.42,r*2.24,r*.62,r*.3);g.fill();}
 if(!o.clean){g.beginPath();g.moveTo(r*1.05,-r*.2);g.quadraticCurveTo(r*1.5,-r*.4+Math.sin(t*9)*r*.15,r*1.75,-r*.05+Math.sin(t*9+1)*r*.2);g.lineTo(r*1.05,0);g.fill();}
 // eyes
 const bt=(t+.37)%2.6;const blink=bt<.16?Math.abs(bt-.08)/.08:1;const look=o.look||[0,0];
 [-1,1].forEach(k=>{const ex=k*r*.42,ey=-r*.12;g.fillStyle='#fff';g.beginPath();g.ellipse(ex,ey,r*.27,r*.2*Math.max(.08,blink)*(o.eyeOpen||1),0,0,TAU);g.fill();if(o.clean){g.strokeStyle='rgba(60,55,70,.35)';g.lineWidth=r*.04;g.stroke()}
  if(blink>.3){g.fillStyle=o.clean?'#2a2830':P.hot;g.beginPath();g.arc(ex+look[0]*r*.1,ey+look[1]*r*.06,r*.12,0,TAU);g.fill();g.fillStyle='#120a1e';g.beginPath();g.arc(ex+look[0]*r*.1,ey+look[1]*r*.06,r*.06,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ex+look[0]*r*.1-r*.04,ey-r*.05,r*.03,0,TAU);g.fill()}
  // brow
  const br=o.brow?o.brow[k<0?0:1]:0;g.strokeStyle=o.clean?'#55525c':'#120a1e';g.lineWidth=r*.09;g.lineCap='round';g.beginPath();g.moveTo(ex-r*.22,ey-r*.36-br*r*.2+k*r*.03);g.lineTo(ex+r*.22,ey-r*.36-br*r*.2-k*r*.03);g.stroke()});
 // mouth
 const mo=o.mouth||0;g.fillStyle='#3a0d2a';g.beginPath();g.ellipse(r*.05,r*.42,r*.32*(o.smile?1.1:.8),r*(.04+mo*.24),0,0,PI);if(mo<.08){g.strokeStyle='#3a0d2a';g.lineWidth=r*.07;g.beginPath();g.arc(r*.05,r*.22,r*.3,PI*.15,PI*.85);g.stroke()}else{g.fill();g.fillStyle='#ff6f9e';g.beginPath();g.ellipse(r*.05,r*.42+r*mo*.14,r*.16,r*mo*.08,0,0,PI);g.fill()}
 // blush
 g.fillStyle='rgba(255,111,181,.35)';[-1,1].forEach(k=>{g.beginPath();g.ellipse(k*r*.7,r*.28,r*.14,r*.07,0,0,TAU);g.fill()});
 g.restore();
}
// speech: mouth openness from syllable times
function mouthAt(t,syl){let m=0;for(const s of syl){const d=t-s;if(d>-.02&&d<.22)m=Math.max(m,Math.sin(clamp((d+.02)/.24)*PI))}return m}

