import * as THREE from 'three';
// ============================================================ basics
const W=1920,H=1080,TOTAL=300;
const C=document.getElementById('c'),g=C.getContext('2d');
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,PI=Math.PI,TAU=PI*2;
const E={oc:t=>1-(1-t)**3,ic:t=>t*t*t,ioc:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,oq:t=>1-(1-t)**5,
 ob:t=>{const c1=1.9,c3=c1+1;return 1+c3*(t-1)**3+c1*(t-1)**2},
 oe:t=>t<=0?0:t>=1?1:2**(-10*t)*Math.sin((t*10-.75)*TAU/3)+1,sine:t=>-(Math.cos(PI*t)-1)/2};
const seg=(t,a,b,e=E.ioc)=>e(clamp((t-a)/(b-a)));
const win=(t,a,b,fi=.3,fo=.3)=>clamp((t-a)/fi)*clamp((b-t)/fo);
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const noise1=(x,s=0)=>{const i=Math.floor(x),f=x-i,h=n=>hash(n+s*91.3);const u=f*f*(3-2*f);return lerp(h(i),h(i+1),u)*2-1};
const spring=(age,k=9,d=5)=>age<=0?0:1-Math.exp(-age*d)*Math.cos(age*k);
function spl(t,K){const n=K.length;if(t<=K[0][0])return K[0][1].slice();if(t>=K[n-1][0])return K[n-1][1].slice();
 let i=1;while(K[i][0]<t)i++;const [t0,p0]=K[i-1],[t1,p1]=K[i],h=t1-t0,u=(t-t0)/h;
 const tan=j=>{if(j<=0||j>=n-1)return K[j][1].map(()=>0);return K[j][1].map((_,k)=>(K[j+1][1][k]-K[j-1][1][k])/(K[j+1][0]-K[j-1][0]))};
 const m0=tan(i-1),m1=tan(i),u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
 return p0.map((_,k)=>h00*p0[k]+h10*h*m0[k]+h01*p1[k]+h11*h*m1[k])}
const ITEMS=window.ITEMS,ENV=window.ENV;
const env=t=>{const i=t*30,a=Math.floor(i);return lerp(ENV[a]||0,ENV[a+1]||0,i-a)};
const at=(txt)=>ITEMS.find(o=>o.t===txt);
const T=txt=>{const o=at(txt);if(!o)throw new Error('no item '+txt);return o.a};
const PAL={night:'#0b0a24',pink:'#ff2e88',cyan:'#19d3ff',orange:'#ff7a1a',gold:'#ffc83d',green:'#3dff8b',white:'#f6f3ff'};
// ============================================================ speed / distance
const VK=[[0,0],[5.2,0],[8,13],[52,14],[53,16],[91,16],[118.3,15],[118.9,2],[120.6,13],[151,14],[159.7,15],[160.2,62],[160.62,62],[160.85,2.2],[162.1,2.2],[162.7,16],
 [196,16],[211.9,15],[212.4,9],[216.4,9],[217.3,14],[228,12],[229.2,6],[235,6],[236,14],[259.6,14],[259.8,48],[260.5,48],[261.4,15],[286,12],[292.6,10],[293.3,0],[300,0]];
const vAt=t=>{let i=1;while(i<VK.length-1&&VK[i][0]<t)i++;const [t0,v0]=VK[i-1],[t1,v1]=VK[i];return lerp(v0,v1,E.sine(clamp((t-t0)/(t1-t0))))};
const DT=1/240,SN=Math.ceil(TOTAL/DT)+2,SS=new Float64Array(SN);for(let i=1;i<SN;i++)SS[i]=SS[i-1]+vAt((i-.5)*DT)*DT;
const sAt=t=>{const i=clamp(t/DT,0,SN-2),a=Math.floor(i);return lerp(SS[a],SS[a+1],i-a)};
// ============================================================ renderer
const QS=new URLSearchParams(location.search);window.QS=QS;const R=new THREE.WebGLRenderer({antialias:!QS.has('noaa'),preserveDrawingBuffer:true,alpha:false});R.setSize(W,H);R.setPixelRatio(1);
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(34,W/H,.1,3000);
scene.fog=new THREE.FogExp2(0x1a1240,.0062);
function ctex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw&&draw(x,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.userData.c=c;t.userData.x=x;return t}
// --- environment map: dusk sky + lamp strips (for paint reflections)
{const es=new THREE.Scene();const sky=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,map:ctex(16,256,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);
 gr.addColorStop(0,'#05051a');gr.addColorStop(.35,'#1c1550');gr.addColorStop(.48,'#ff7a3a');gr.addColorStop(.52,'#20142e');gr.addColorStop(1,'#05040a');x.fillStyle=gr;x.fillRect(0,0,w,h)})}));es.add(sky);
 for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(14,.6,.6),new THREE.MeshBasicMaterial({color:new THREE.Color(4,3.2,2.2)}));const a=i/8*TAU;m.position.set(Math.cos(a)*30,18,Math.sin(a)*30);m.lookAt(0,18,0);es.add(m)}
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(es,.02).texture;scene.environmentIntensity=.9}
// --- sky dome
const skyTex=ctex(32,1024,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#03030f');gr.addColorStop(.28,'#0d0b33');gr.addColorStop(.42,'#2b1a5c');gr.addColorStop(.475,'#b2406a');gr.addColorStop(.5,'#ff8a3d');gr.addColorStop(.52,'#2a1636');gr.addColorStop(1,'#07050c');x.fillStyle=gr;x.fillRect(0,0,w,h)});
const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,48,24),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,depthWrite:false}));scene.add(sky);
const starG=new THREE.BufferGeometry();{const p=[];for(let i=0;i<1400;i++){const u=hash(i*3.1),v=hash(i*7.7);const th=u*TAU,ph=lerp(.08,1.35,v*v);p.push(Math.cos(th)*Math.cos(ph)*1400,Math.sin(ph)*1400,Math.sin(th)*Math.cos(ph)*1400)}starG.setAttribute('position',new THREE.Float32BufferAttribute(p,3))}
const dotTex=ctex(64,64,(x)=>{const r=x.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64)});
const stars=new THREE.Points(starG,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,map:dotTex,transparent:true,depthWrite:false,fog:false,color:0xdcd6ff}));scene.add(stars);
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:ctex(256,256,(x)=>{const r=x.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fffbe9');r.addColorStop(.28,'#fff3cf');r.addColorStop(.31,'rgba(255,230,190,.35)');r.addColorStop(1,'rgba(255,200,160,0)');x.fillStyle=r;x.fillRect(0,0,256,256)}),fog:false,depthWrite:false}));moon.scale.set(260,260,1);scene.add(moon);
// --- lights
const hemi=new THREE.HemisphereLight(0x5a60b8,0x140e10,.7);scene.add(hemi);
const moonL=new THREE.DirectionalLight(0xbfc8ff,1.4);scene.add(moonL);scene.add(moonL.target);
const lampL=[new THREE.PointLight(0xffb070,60,40,1.6),new THREE.PointLight(0xffb070,60,40,1.6)];lampL.forEach(l=>scene.add(l));
const headL=[new THREE.SpotLight(0xfff1d6,180,60,.42,.5,1.3),new THREE.SpotLight(0xfff1d6,180,60,.42,.5,1.3)];headL.forEach(l=>{scene.add(l);scene.add(l.target)});if(QS.has('nolights')){headL.forEach(l=>l.visible=false)}
const fxL=new THREE.PointLight(0xff3080,0,30,1.5);scene.add(fxL);
// ============================================================ road & world
const ROADP=40;
const roadTex=ctex(512,2048,(x,w,h)=>drawRoad(x,w,h,'asphalt',0));roadTex.wrapT=THREE.RepeatWrapping;roadTex.repeat.set(1,10);
function drawRoad(x,w,h,mode,k){
 if(mode==='keys'){x.fillStyle='#16161c';x.fillRect(0,0,w,h);const cols=5,rows=20,cw=w/cols,rh=h/rows;const L=['Esc','F1','F2','Q','W','E','R','T','Y','A','S','D','F','G','Z','X','C','V','Tab','Ctrl','Alt','Del','Ins','Home','End','PgUp','~','1','2','3'];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const n=j*cols+i;const lit=(k>>(n%13))&1;x.fillStyle=lit?'#2a2240':'#2c2c36';const p=10;rr(x,i*cw+p,j*rh+p,cw-2*p,rh-2*p,18);x.fill();x.fillStyle='#3a3a48';rr(x,i*cw+p+6,j*rh+p+4,cw-2*p-12,rh-2*p-22,14);x.fill();
   x.save();x.translate(i*cw+cw/2,j*rh+rh/2);x.fillStyle='#cfd0ff';x.font='700 30px M';x.textAlign='center';x.textBaseline='middle';x.fillText(L[n%L.length],0,-6);x.restore()}return}
 x.fillStyle='#1d1c24';x.fillRect(0,0,w,h);const r=(s)=>hash(s);for(let i=0;i<9000;i++){const v=20+r(i)*30;x.fillStyle=`rgba(${v+10},${v+8},${v+18},${.25+r(i+.5)*.4})`;x.fillRect(r(i*1.3)*w,r(i*2.7)*h,2,2)}
 if(mode==='disco'){const cs=['#ff2e88','#19d3ff','#ffc83d','#7b5cff','#3dff8b'];for(let j=0;j<16;j++)for(let i=0;i<4;i++){x.fillStyle=cs[(i+j*3+k)%cs.length];x.globalAlpha=((i*7+j*3+k)%3===0)?.95:.2;x.fillRect(i*w/4+4,j*h/16+4,w/4-8,h/16-8)}x.globalAlpha=1}
 const edge=mode==='neon'?'#19d3ff':'#e8e2d0';x.fillStyle=edge;x.fillRect(14,0,10,h);x.fillRect(w-24,0,10,h);
 x.fillStyle=mode==='neon'?'#ff2e88':'#f2d27a';for(let j=0;j<4;j++)x.fillRect(w/2-6,j*h/4+40,12,h/4-200)}
function rr(x,X,Y,w,h,r){x.beginPath();x.roundRect(X,Y,w,h,r)}
const roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:.62,metalness:.05,emissiveMap:roadTex,emissive:0x000000});
const road=new THREE.Mesh(new THREE.PlaneGeometry(13,ROADP*10),roadMat);road.rotation.x=-PI/2;scene.add(road);
let roadMode='asphalt',roadK=-1;function setRoad(mode,k=0){if(mode===roadMode&&k===roadK)return;roadMode=mode;roadK=k;const c=roadTex.userData;drawRoad(c.x,c.c.width,c.c.height,mode,k);roadTex.needsUpdate=true;
 roadMat.emissive.set(mode==='asphalt'?0x000000:0xffffff);roadMat.emissiveIntensity=mode==='neon'?.25:mode==='disco'?.9:mode==='keys'?.35:0}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshStandardMaterial({color:0x14101c,roughness:1}));ground.rotation.x=-PI/2;ground.position.y=-.02;scene.add(ground);
// sea (left)
const seaTex=ctex(256,256,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let i=0;i<500;i++){x.fillStyle=`rgba(255,255,255,${hash(i)*.5})`;x.fillRect(hash(i*2)*w,hash(i*3)*h,6+hash(i*4)*20,1.5)}},false);seaTex.wrapS=seaTex.wrapT=THREE.RepeatWrapping;seaTex.repeat.set(80,80);
const sea=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshStandardMaterial({color:0x0b1336,roughness:.12,metalness:.6,roughnessMap:seaTex}));sea.rotation.x=-PI/2;sea.position.set(-1516,.05,0);scene.add(sea);
const glit=new THREE.Mesh(new THREE.PlaneGeometry(60,1400),new THREE.MeshBasicMaterial({map:ctex(64,512,(x,w,h)=>{for(let i=0;i<900;i++){const yy=hash(i)*h;const a=(yy/h)**1.5;x.fillStyle=`rgba(255,${180+hash(i*2)*60|0},140,${a*.9})`;x.fillRect(w/2+(hash(i*3)-.5)*w*(.2+.8*yy/h),yy,3+hash(i*5)*10,1.2)}}),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glit.rotation.x=-PI/2;scene.add(glit);
// promenade + railing (left), sidewalk (right)
const walkL=new THREE.Mesh(new THREE.PlaneGeometry(9,ROADP*10),new THREE.MeshStandardMaterial({color:0x2a2633,roughness:.8}));walkL.rotation.x=-PI/2;walkL.position.set(-11,.03,0);scene.add(walkL);
const walkR=walkL.clone();walkR.position.x=11;scene.add(walkR);
const curbG=new THREE.BoxGeometry(.3,.18,ROADP*10),curbM=new THREE.MeshStandardMaterial({color:0xb8b0a8,roughness:.7});const curbs=[-6.6,6.6].map(x=>{const m=new THREE.Mesh(curbG,curbM);m.position.set(x,.09,0);scene.add(m);return m});
const NP=80,postI=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,1.1,.12),new THREE.MeshStandardMaterial({color:0xd8d4e8,metalness:.8,roughness:.3}),NP);scene.add(postI);
const railM=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,ROADP*10),new THREE.MeshStandardMaterial({color:0xd8d4e8,metalness:.9,roughness:.25}));railM.position.set(-15.4,1.1,0);scene.add(railM);
// lamps
const NL=18,LS=30;const lampPole=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.14,8,8),new THREE.MeshStandardMaterial({color:0x34323c,metalness:.7,roughness:.4}),NL);scene.add(lampPole);
const lampArm=new THREE.InstancedMesh(new THREE.BoxGeometry(2.2,.12,.18),new THREE.MeshStandardMaterial({color:0x34323c,metalness:.7,roughness:.4}),NL);scene.add(lampArm);
const lampHead=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,.16,.4),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.1,1.2)}),NL);scene.add(lampHead);
const poolTex=ctex(128,128,(x)=>{const r=x.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,190,120,.55)');r.addColorStop(1,'rgba(255,170,100,0)');x.fillStyle=r;x.fillRect(0,0,128,128)});
const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({map:poolTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),NL);scene.add(pool);
const glowS=new THREE.InstancedMesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({map:dotTex,color:0xffb070,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}),NL);scene.add(glowS);
// city (right)
const NB=160;const winTex=ctex(128,256,(x,w,h)=>{x.fillStyle='#07060d';x.fillRect(0,0,w,h);for(let j=0;j<32;j++)for(let i=0;i<8;i++){if(hash(i*13+j*7)>.55){const c=hash(i+j*3)>.7?'#ffd9a0':'#a8c8ff';x.fillStyle=c;x.globalAlpha=.4+hash(i*j)*.6;x.fillRect(i*16+4,j*8+2,8,4)}}x.globalAlpha=1});winTex.wrapS=winTex.wrapT=THREE.RepeatWrapping;
const bld=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x0c0b16,emissive:0xffffff,emissiveMap:winTex,emissiveIntensity:1.3,map:winTex,roughness:.6}),NB);scene.add(bld);
const NPA=24;const palmT=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.24,6,6),new THREE.MeshStandardMaterial({color:0x3a2a22,roughness:.9}),NPA);scene.add(palmT);
const palmL=new THREE.InstancedMesh(new THREE.ConeGeometry(.35,3.2,4),new THREE.MeshStandardMaterial({color:0x163a2a,roughness:.8,emissive:0x0a2a18,emissiveIntensity:.4}),NPA*7);scene.add(palmL);
const NT=6;const traf=[];for(let i=0;i<NT;i++){const gq=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.2,4.2),new THREE.MeshStandardMaterial({color:[0x2a2a40,0x402a2a,0x2a402e][i%3],metalness:.5,roughness:.4}));b.position.y=.8;gq.add(b);
 for(const sx of [-1,1]){const h=new THREE.Mesh(new THREE.BoxGeometry(.35,.15,.05),new THREE.MeshBasicMaterial({color:new THREE.Color(4,3.8,3.2)}));h.position.set(sx*.6,.75,2.12);gq.add(h);const gl=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9),new THREE.MeshBasicMaterial({map:dotTex,color:0xfff0d0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7}));gl.position.set(sx*.6,.75,2.2);gq.add(gl)}
 scene.add(gq);traf.push(gq)}
// ============================================================ car
const car=new THREE.Group();scene.add(car);const body=new THREE.Group();car.add(body);
const paint=new THREE.MeshPhysicalMaterial({color:0x151a26,metalness:.7,roughness:.26,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.8});
const plastic=new THREE.MeshStandardMaterial({color:0x101014,roughness:.65,metalness:.1});
const chrome=new THREE.MeshStandardMaterial({color:0xe8e8f0,metalness:1,roughness:.12});
const glass=new THREE.MeshPhysicalMaterial({color:0x020306,metalness:.9,roughness:.02,clearcoat:1,envMapIntensity:2.6});
function prof(pts){const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));return s}
function ext(shape,width,bevel,mat){const geo=new THREE.ExtrudeGeometry(shape,{depth:width-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4,curveSegments:8,steps:1});geo.translate(0,0,-(width-2*bevel)/2);const m=new THREE.Mesh(geo,mat);m.rotation.y=-PI/2;return m}
// lower body (shape in z(forward=-),y) -> after rotation.y=PI/2 shape x maps to -z... we build shape with x = -z
const lower=ext(prof([[2.3,.34],[2.36,.72],[2.28,1.0],[.95,1.08],[-1.0,1.1],[-2.25,1.06],[-2.32,.8],[-2.28,.34],[-1.95,.3],[-1.95,.62],[-1.2,.62],[-1.2,.3],[1.05,.3],[1.05,.62],[1.8,.62],[1.8,.3]]),1.84,.07,paint);body.add(lower);
const cabin=ext(prof([[.92,1.06],[.2,1.66],[-1.72,1.7],[-2.08,1.58],[-2.16,1.06]]),1.62,.06,glass);body.add(cabin);
const roof=ext(prof([[.26,1.62],[-1.7,1.66],[-2.02,1.56],[-1.98,1.72],[-1.7,1.76],[.18,1.72]]),1.6,.04,paint);body.add(roof);
for(const z of [-.55,.1]){for(const sx of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.06,.6,.12),plastic);p.position.set(sx*.8,1.38,z);body.add(p)}}
for(const sx of [-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.035,4.1),chrome);b.position.set(sx*.925,1.07,-.05);body.add(b);
 const tr=new THREE.Mesh(new THREE.BoxGeometry(.025,.025,2.75),chrome);tr.position.set(sx*.815,1.66,-.78);body.add(tr);
 const dl=new THREE.Mesh(new THREE.BoxGeometry(.01,.62,.012),plastic);dl.position.set(sx*.925,.74,-.2);body.add(dl)}
const under=new THREE.Mesh(new THREE.PlaneGeometry(2.6,5.4),new THREE.MeshBasicMaterial({map:ctex(128,256,(x,w,h)=>{const r=x.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.6);r.addColorStop(0,'rgba(255,46,136,.9)');r.addColorStop(1,'rgba(255,46,136,0)');x.save();x.scale(1,h/w);x.fillStyle=r;x.fillRect(0,0,w,w);x.restore()}),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));under.rotation.x=-PI/2;under.position.y=.06;scene.add(under);
const underL=new THREE.PointLight(0xff2e88,12,7,1.6);scene.add(underL);
// roof rails
for(const sx of [-1,1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.9,6),chrome);r.rotation.x=PI/2;r.position.set(sx*.62,1.8,-.75);body.add(r)}
// grille + lights
const grille=new THREE.Mesh(new THREE.BoxGeometry(.9,.26,.05),plastic);grille.position.set(0,.82,-2.34);body.add(grille);
for(let i=0;i<4;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(.86,.025,.03),chrome);s.position.set(0,.72+i*.065,-2.37);body.add(s)}
const headMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.2,.2,.22)}),tailMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.25,.02,.03)});
for(const sx of [-1,1]){const h=new THREE.Mesh(new THREE.BoxGeometry(.42,.17,.06),headMat);h.position.set(sx*.68,.86,-2.33);body.add(h);
 const tl=new THREE.Mesh(new THREE.BoxGeometry(.32,.22,.06),tailMat);tl.position.set(sx*.72,.92,2.33);body.add(tl);
 const m=new THREE.Mesh(new THREE.BoxGeometry(.2,.13,.1),paint);m.position.set(sx*1.0,1.17,-.75);body.add(m)}
const bumpF=new THREE.Mesh(new THREE.BoxGeometry(1.9,.22,.18),plastic);bumpF.position.set(0,.45,-2.32);body.add(bumpF);
const bumpR=bumpF.clone();bumpR.position.z=2.36;body.add(bumpR);
for(const sx of [-1,1])for(const z of [-1.57,1.42]){const f=new THREE.Mesh(new THREE.BoxGeometry(.12,.08,1.0),plastic);f.position.set(sx*.95,.74,z);body.add(f)}
const sill=new THREE.Mesh(new THREE.BoxGeometry(1.88,.1,2.3),plastic);sill.position.set(0,.36,-.08);body.add(sill);
// plate
const plateTex=ctex(512,112,(x,w,h)=>{x.fillStyle='#f4f4f4';rr(x,0,0,w,h,10);x.fill();x.strokeStyle='#111';x.lineWidth=6;rr(x,6,6,w-12,h-12,8);x.stroke();x.fillStyle='#111';x.font='700 74px M';x.textAlign='center';x.textBaseline='middle';x.fillText('X5 · 93',w/2,h/2+4)});
const plate=new THREE.Mesh(new THREE.PlaneGeometry(.52,.115),new THREE.MeshBasicMaterial({map:plateTex}));plate.position.set(0,.47,-2.42);plate.rotation.y=PI;body.add(plate);
const plateR=plate.clone();plateR.position.z=2.46;plateR.rotation.y=0;body.add(plateR);
// headlight beams (fake volumetric)
const beamTex=ctex(64,256,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,245,220,.55)');gr.addColorStop(.25,'rgba(255,245,220,.22)');gr.addColorStop(1,'rgba(255,245,220,0)');x.fillStyle=gr;x.fillRect(0,0,w,h);const g2=x.createLinearGradient(0,0,w,0);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.5,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=g2;x.fillRect(0,0,w,h)});
const beams=[-1,1].map(sx=>{const m=new THREE.Mesh(new THREE.ConeGeometry(2.6,16,24,1,true),new THREE.MeshBasicMaterial({map:beamTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,opacity:.45}));m.rotation.x=PI/2;m.position.set(sx*.68,.82,-2.4-8);body.add(m);return m});
// wheels
const tyreM=new THREE.MeshStandardMaterial({color:0x111114,roughness:.85});
const wheels=[];for(const z of [-1.57,1.42])for(const sx of [-1,1]){const w=new THREE.Group();const ty=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.27,28),tyreM);ty.rotation.z=PI/2;w.add(ty);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.28,24),chrome);rim.rotation.z=PI/2;w.add(rim);
 const spokes=new THREE.Group();for(let k=0;k<5;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(.3,.05,.06),new THREE.MeshStandardMaterial({color:0x2a2a32,metalness:.8,roughness:.3}));s.position.y=0;s.rotation.x=k/5*TAU;s.position.set(0,0,0);const p=new THREE.Group();p.rotation.x=k/5*TAU;s.position.set(sx*.01,.12,0);s.scale.set(.5,1.6,1);p.add(s);spokes.add(p)}
 spokes.position.x=sx*.15;w.add(spokes);w.userData.sp=spokes;w.position.set(sx*.86,.37,z);car.add(w);wheels.push(w)}
// soft shadow
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.4,6.2),new THREE.MeshBasicMaterial({map:ctex(128,256,(x,w,h)=>{const r=x.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.62);r.addColorStop(0,'rgba(0,0,0,.85)');r.addColorStop(1,'rgba(0,0,0,0)');x.save();x.scale(1,h/w);x.fillStyle=r;x.fillRect(0,0,w,w);x.restore()}),transparent:true,depthWrite:false}));shadow.rotation.x=-PI/2;shadow.position.y=.04;scene.add(shadow);
// hood (for engine gag)
const hood=new THREE.Group();hood.position.set(0,1.1,-.95);body.add(hood);const hoodM=new THREE.Mesh(new THREE.BoxGeometry(1.7,.05,1.28),paint);hoodM.position.set(0,0,-.64);hood.add(hoodM);hood.visible=false;
const engineGlow=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.2),new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.2,.5),transparent:true,opacity:0}));engineGlow.rotation.x=-PI/2;engineGlow.position.set(0,1.14,-1.6);body.add(engineGlow);
// ============================================================ helpers for props
const emojiTex={};function etex(e,size=256){const k=e+size;if(!emojiTex[k])emojiTex[k]=ctex(size,size,(x,w,h)=>{x.font=`${size*.8}px "Noto Color Emoji"`;x.textAlign='center';x.textBaseline='middle';x.fillText(e,w/2,h/2+size*.06)});return emojiTex[k]}
function sprite(e,s){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:etex(e),transparent:true,depthWrite:false}));m.scale.set(s,s,1);return m}
const props=new THREE.Group();scene.add(props);
// roof gags (S2)
const roofG=new THREE.Group();roofG.position.set(0,1.76,-.75);body.add(roofG);
const sunroof=new THREE.Mesh(new THREE.BoxGeometry(.9,.04,.8),new THREE.MeshBasicMaterial({color:new THREE.Color(.5,.3,.12)}));sunroof.position.set(0,.01,-.1);roofG.add(sunroof);
const dome=new THREE.Mesh(new THREE.SphereGeometry(.85,32,16,0,TAU,0,PI/2),new THREE.MeshPhysicalMaterial({color:0x99ccff,metalness:0,roughness:.02,transmission:0,transparent:true,opacity:.28,clearcoat:1,envMapIntensity:2}));dome.scale.set(1,.7,1.25);roofG.add(dome);
const balcony=new THREE.Group();{const fl=new THREE.Mesh(new THREE.BoxGeometry(1.7,.06,.9),new THREE.MeshStandardMaterial({color:0xd8c8a8}));fl.position.set(0,.03,1.15);balcony.add(fl);
 for(let i=0;i<9;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.5,6),chrome);b.position.set(-.8+i*.2,.28,1.58);balcony.add(b)}const tr=new THREE.Mesh(new THREE.BoxGeometry(1.7,.05,.05),chrome);tr.position.set(0,.54,1.58);balcony.add(tr);
 const pot=sprite('🌺',.45);pot.position.set(.6,.3,1.3);balcony.add(pot)}roofG.add(balcony);
const facade=new THREE.Group();{const wall=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,.12),new THREE.MeshStandardMaterial({map:ctex(256,256,(x,w,h)=>{x.fillStyle='#e9d6b0';x.fillRect(0,0,w,h);x.fillStyle='#c9a77a';for(let j=0;j<16;j++)x.fillRect(0,j*16,w,2);
 for(const [a,b] of [[30,40],[150,40],[30,150],[150,150]]){x.fillStyle='#ffd27a';x.fillRect(a,b,76,70);x.strokeStyle='#7a5a3a';x.lineWidth=6;x.strokeRect(a,b,76,70);x.beginPath();x.moveTo(a+38,b);x.lineTo(a+38,b+70);x.moveTo(a,b+35);x.lineTo(a+76,b+35);x.stroke()}}),emissive:0x664422,emissiveIntensity:.4}));wall.position.set(0,.8,.2);facade.add(wall)}roofG.add(facade);
const tower=new THREE.Group();{const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,2.2,8),chrome);pole.position.y=1.1;tower.add(pole);const pl=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.06,20),new THREE.MeshStandardMaterial({color:0x444455,metalness:.7}));pl.position.y=2.2;tower.add(pl);
 const tel=sprite('🔭',.7);tel.position.set(0,2.6,0);tower.add(tel);const fl=new THREE.Mesh(new THREE.PlaneGeometry(.5,.3),new THREE.MeshBasicMaterial({color:0xff2e88,side:THREE.DoubleSide}));fl.position.set(.25,3.2,0);tower.add(fl);const fp=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1,6),chrome);fp.position.set(0,2.9,0);tower.add(fp)}tower.position.set(0,1.6,.2);roofG.add(tower);
// discs (S3)
const discTex=ctex(512,512,(x,w,h)=>{const cg=x.createConicGradient(0,w/2,h/2);['#ff2e88','#ffc83d','#3dff8b','#19d3ff','#7b5cff','#ff2e88'].forEach((c,i)=>cg.addColorStop(i/5,c));x.fillStyle=cg;x.beginPath();x.arc(w/2,h/2,w/2-4,0,TAU);x.fill();
 x.globalCompositeOperation='screen';const r=x.createRadialGradient(w/2,h/2,40,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.3,'rgba(255,255,255,.2)');r.addColorStop(1,'rgba(255,255,255,.5)');x.fillStyle=r;x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(w/2,h/2,46,0,TAU);x.fill()});
const discs=[0,1].map(i=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1.2,48),new THREE.MeshBasicMaterial({map:discTex,transparent:true,side:THREE.DoubleSide}));props.add(m);return m});
// equalizer bars (S3) both edges
const NE=120;const eqI=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,1,.5),new THREE.MeshBasicMaterial({color:0xffffff}),NE);eqI.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NE*3),3);scene.add(eqI);
// fireworks / particles
const NPART=3000;const partG=new THREE.BufferGeometry();const partP=new Float32Array(NPART*3),partC=new Float32Array(NPART*3);partG.setAttribute('position',new THREE.BufferAttribute(partP,3));partG.setAttribute('color',new THREE.BufferAttribute(partC,3));
const parts=new THREE.Points(partG,new THREE.PointsMaterial({size:4,map:dotTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));parts.frustumCulled=false;scene.add(parts);
const NSP=300;const spG=new THREE.BufferGeometry();const spP=new Float32Array(NSP*3),spC=new Float32Array(NSP*3);spG.setAttribute('position',new THREE.BufferAttribute(spP,3));spG.setAttribute('color',new THREE.BufferAttribute(spC,3));
const sparks=new THREE.Points(spG,new THREE.PointsMaterial({size:.22,map:dotTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sparks.frustumCulled=false;scene.add(sparks);
const NC=500;const confG=new THREE.BufferGeometry();const confP=new Float32Array(NC*3),confC=new Float32Array(NC*3);confG.setAttribute('position',new THREE.BufferAttribute(confP,3));confG.setAttribute('color',new THREE.BufferAttribute(confC,3));
const conf=new THREE.Points(confG,new THREE.PointsMaterial({size:.22,vertexColors:true,transparent:true}));conf.frustumCulled=false;scene.add(conf);
// balloons
const balloons=[];const bcol=[0xff2e88,0x19d3ff,0xffc83d,0xffffff,0x7b5cff,0x3dff8b];for(let i=0;i<10;i++){const gq=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.55,24,16),new THREE.MeshPhysicalMaterial({color:bcol[i%6],roughness:.15,clearcoat:1,metalness:0,envMapIntensity:1.4}));b.scale.y=1.18;gq.add(b);
 const str=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,1,4),new THREE.MeshBasicMaterial({color:0xffffff}));gq.add(str);gq.userData={b,str};body.add(gq);balloons.push(gq)}
// rocket flame
const flameTex=ctex(128,256,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,200,120,.9)');gr.addColorStop(.2,'rgba(255,130,60,.8)');gr.addColorStop(.6,'rgba(255,50,110,.5)');gr.addColorStop(1,'rgba(255,40,80,0)');x.fillStyle=gr;x.beginPath();x.moveTo(w*.15,0);x.quadraticCurveTo(w*.5,h*1.3,w*.85,0);x.fill()});
const flames=[-1,1].map(sx=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.32,3.2,18,1,true),new THREE.MeshBasicMaterial({map:flameTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-PI/2;m.position.set(sx*.55,.45,2.4+1.6);body.add(m);return m});
const muzzle=[-1,1].map(sx=>{const s=sprite('💥',1.4);s.position.set(sx*.7,.6,-2.9);body.add(s);return s});
const bullet=new THREE.Group();{const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.22,16),new THREE.MeshStandardMaterial({color:0xc8882a,metalness:1,roughness:.2}));c.rotation.x=PI/2;bullet.add(c);const tip=new THREE.Mesh(new THREE.ConeGeometry(.05,.12,16),c.material);tip.rotation.x=-PI/2;tip.position.z=-.17;bullet.add(tip)}scene.add(bullet);
const trail=new THREE.Mesh(new THREE.PlaneGeometry(.05,5),new THREE.MeshBasicMaterial({color:0xffe0a0,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));trail.rotation.x=-PI/2;bullet.add(trail);trail.position.z=2;
// plane & skyscraper & gas station & disco ball & herd & cloths & smoke
const plane=sprite('✈️',26);scene.add(plane);
const sky1=new THREE.Group();{let y=0;const m=new THREE.MeshStandardMaterial({color:0x101018,emissive:0xffffff,emissiveMap:winTex,emissiveIntensity:1.5,map:winTex});
 for(const [w,h] of [[26,60],[20,26],[14,18],[9,12],[5,8]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),m);b.position.y=y+h/2;y+=h;sky1.add(b)}const sp=new THREE.Mesh(new THREE.CylinderGeometry(.2,1.2,22,8),chrome);sp.position.y=y+11;sky1.add(sp);
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.8,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.5,1)}));tip.position.y=y+22;sky1.add(tip)}scene.add(sky1);
const gas=new THREE.Group();const priceTex=ctex(512,768);{const can=new THREE.Mesh(new THREE.BoxGeometry(14,.8,9),new THREE.MeshStandardMaterial({color:0xf2f2f2,emissive:0xff2e88,emissiveIntensity:.05}));can.position.y=6;gas.add(can);
 const strip=new THREE.Mesh(new THREE.BoxGeometry(14.1,.3,9.1),new THREE.MeshBasicMaterial({color:new THREE.Color(2.5,.3,1)}));strip.position.y=6.3;gas.add(strip);
 const under=new THREE.Mesh(new THREE.PlaneGeometry(13,8.4),new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,2.4,2.6)}));under.rotation.x=PI/2;under.position.y=5.58;gas.add(under);
 for(const [x,z] of [[-5,-3],[5,-3],[-5,3],[5,3]]){const p=new THREE.Mesh(new THREE.BoxGeometry(.4,5.6,.4),chrome);p.position.set(x,2.8,z);gas.add(p)}
 for(const z of [-2.5,2.5]){const pu=new THREE.Mesh(new THREE.BoxGeometry(1,1.8,.7),new THREE.MeshStandardMaterial({color:0xff2e88,roughness:.4}));pu.position.set(0,.9,z);gas.add(pu)}
 const pyl=new THREE.Mesh(new THREE.BoxGeometry(3.4,5.2,.4),[plastic,plastic,plastic,plastic,new THREE.MeshBasicMaterial({map:priceTex}),plastic]);pyl.position.set(-4.2,4.6,-9);pyl.scale.set(1.3,1.3,1);gas.add(pyl);const pp=new THREE.Mesh(new THREE.BoxGeometry(.4,2,.4),plastic);pp.position.set(-4.2,.8,-9);gas.add(pp)}
scene.add(gas);
const disco=new THREE.Mesh(new THREE.IcosahedronGeometry(1.2,2),new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.08,flatShading:true,envMapIntensity:3}));scene.add(disco);
const herd=[];for(let i=0;i<34;i++){const e=i<18?'🐎':i<30?'🫏':'🐒';const s=sprite(e,i<18?1.5:i<30?1.25:1.0);scene.add(s);herd.push(s)}
const smokes=[];for(let i=0;i<14;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:0xd8d0e8,transparent:true,depthWrite:false,opacity:.5}));scene.add(s);smokes.push(s)}
const clothTex=['клеенка','скатерть','простыня','наволочка','занавеска'].map((n,i)=>ctex(256,256,(x,w,h)=>{const pal=[['#e8f4ff','#ff6b6b'],['#fff','#e6d7ff'],['#fbfbff','#dfe6ff'],['#ffe1ec','#ff8fb8'],['#fff1d6','#ff9a3d']][i];x.fillStyle=pal[0];x.fillRect(0,0,w,h);x.fillStyle=pal[1];
 if(i===0){for(let a=0;a<8;a++)for(let b=0;b<8;b++)if((a+b)%2)x.fillRect(a*32,b*32,32,32)}else if(i===3){for(let a=0;a<8;a++)x.fillRect(a*32,0,14,h)}else{for(let k=0;k<30;k++){x.beginPath();x.arc(hash(k+i)*w,hash(k*3+i)*h,8+hash(k*5)*14,0,TAU);x.fill()}}}));
const cloths=clothTex.map(tx=>{const geo=new THREE.PlaneGeometry(5,3.6,20,14);const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,roughness:.8}));m.userData.base=geo.attributes.position.array.slice();scene.add(m);return m});
const bandTex=ctex(512,64,(x,w,h)=>{const gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.15,'#fff');gr.addColorStop(.85,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,4,w,h-8)});
const flagBands=[0x00b5e2,0xef3340,0x509e2f].map((c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(300,13,40,1),new THREE.MeshBasicMaterial({color:c,map:bandTex,transparent:true,opacity:0,depthWrite:false,fog:false,side:THREE.DoubleSide}));scene.add(m);return m});
// ============================================================ signs
const cubeRT=new THREE.WebGLCubeRenderTarget(256);const cubeCam=new THREE.CubeCamera(.5,800,cubeRT);scene.add(cubeCam);
const SIGNS=new Map();const boardSide=new THREE.MeshStandardMaterial({color:0x2a2a34,metalness:.7,roughness:.4}),postM=new THREE.MeshStandardMaterial({color:0x8a8a96,metalness:.8,roughness:.35});
function styleOf(o){const t=o.a;
 if(o.h)return 'portal';if(o.cen)return 'censor';
 if(t<5.6)return null;if(t>=9.9&&t<11.5)return 'card';if(t<32)return t>=22&&t<26?'neon':'road';
 if(t<52.5)return o.t.startsWith('зеркало')?'mirror':'road';
 if(t<92){if(t>=55.5&&t<59.5)return 'warn';if(t>=88.5)return 'window';if(t>=67&&t<73)return 'tape';return 'neon'}
 if(t<118)return null;
 if(t<127.5)return t<123?'brake':'chat';
 if(t<142)return 'road';
 if(t<151.5)return t<144.4?'road':'green';
 if(t<163)return t>=157.9?'neon':'road';
 if(t<191.5)return t>=178.4&&t<188?'chalk':'road';
 if(t<196.5)return null;
 if(t<217)return t<206.5?'road':'neon';
 if(t<227)return 'road';
 if(t<236)return null;
 if(t<246.5)return 'road';
 if(t<257)return t>=252.6?'frame':'road';
 if(t<266)return o.t==='номер AH'?'plate':'road';
 if(t<286)return t<276?'marble':t<280.8?'score':'gold';
 return 'key'}
function signSize(st){return st==='card'?[3.2,4.4]:st==='portal'?[13,3.4]:st==='warn'?[4.4,4.4]:st==='plate'?[6,1.6]:st==='key'?[4.2,4.2]:st==='frame'?[4.8,5.2]:[7.2,3.6]}
function revealN(o,t){let n=0,tot=0;for(let i=0;i<o.w.length;i++){const [w,ts]=o.w[i];const L=[...w].length;tot+=L+1;const nx=i+1<o.w.length?o.w[i+1][1]:o.b;const d=Math.max(.15,Math.min(.5,(nx-ts)*.8));n+=clamp((t-ts)/d)*(L+1)}return [Math.round(n),tot]}
function wrapLines(x,s,maxW,maxL){const words=s.split(' ');const lines=[];let cur='';for(const w of words){const tr=cur?cur+' '+w:w;if(x.measureText(tr).width>maxW&&cur){lines.push(cur);cur=w}else cur=tr}lines.push(cur);return lines.slice(0,maxL)}
function fitFont(x,s,fam,maxW,maxH,maxL=2,start=150){let sz=start;for(;sz>24;sz-=4){x.font=fam.replace('PX',sz);const L=wrapLines(x,s,maxW,9);if(L.length<=maxL&&L.length*sz*1.08<=maxH&&L.every(l=>x.measureText(l).width<=maxW))return [sz,L]}x.font=fam.replace('PX',sz);return [sz,wrapLines(x,s,maxW,maxL)]}
function drawSign(x,w,h,o,st,t){const [n,tot]=revealN(o,t);const full=o.t,shown=[...full].slice(0,n).join('');const age=t-o.a;
 x.clearRect(0,0,w,h);x.save();
 const emo=(ex,ey,sz)=>{if(!o.e)return;const p=E.ob(clamp((age+.35)/.35));x.save();x.translate(ex,ey);x.scale(p,p);x.rotate(Math.sin(age*3)*.06);x.font=`${sz}px "Noto Color Emoji"`;x.textAlign='center';x.textBaseline='middle';x.fillText(o.e,0,sz*.06);x.restore()};
 const txt=(fam,col,X,Y,maxW,maxH,al='left',maxL=2,glow=null,start=150)=>{const [sz,L]=fitFont(x,full,fam,maxW,maxH,maxL,start);x.font=fam.replace('PX',sz);x.fillStyle=col;x.textAlign=al;x.textBaseline='middle';
  if(glow){x.shadowColor=glow;x.shadowBlur=sz*.4}let k=0;const lh=sz*1.06;const y0=Y-(L.length-1)*lh/2;L.forEach((l,i)=>{const ch=[...l];const vis=clamp(n-k,0,ch.length);k+=ch.length+1;const part=ch.slice(0,vis).join('');
   x.fillText(part,al==='center'?X-x.measureText(l).width/2+x.measureText(part).width/2:X,y0+i*lh);if(vis<ch.length&&vis>0&&al!=='center'){}});x.shadowBlur=0};
 if(st==='road'||st==='green'||st==='brake'){const bg=st==='road'?'#f7f4ec':st==='green'?'#0f6b3e':'#d81e2c',fg=st==='road'?'#17141f':'#ffffff';x.fillStyle=bg;rr(x,0,0,w,h,34);x.fill();x.strokeStyle=st==='road'?'#17141f':'#ffffff';x.lineWidth=12;rr(x,16,16,w-32,h-32,24);x.stroke();
  const acc=['#ff2e88','#19d3ff','#ff7a1a','#7b5cff'][o.a*7%4|0];if(st==='road'){x.fillStyle=acc;x.fillRect(16,h-48,w-32,22)}
  emo(o.e?h*.48:0,h/2,h*.5);txt('700 PXpx O',fg,o.e?h*.92:60,h/2-8,w-(o.e?h*.92:60)-50,h-110,'left',2)}
 else if(st==='neon'||st==='tape'||st==='censor'){x.fillStyle=st==='tape'?'#1d1a22':'#0b0820';rr(x,0,0,w,h,30);x.fill();const col=st==='censor'?'#ffffff':['#19d3ff','#ff2e88','#ffc83d','#3dff8b'][o.a*3%4|0];
  const fl=st==='neon'&&age<.6?(hash(Math.floor(age*30)+o.a)>.4?1:.35):1;x.globalAlpha=fl;x.strokeStyle=col;x.lineWidth=10;x.shadowColor=col;x.shadowBlur=30;rr(x,20,20,w-40,h-40,22);x.stroke();x.shadowBlur=0;
  if(st==='tape'){x.fillStyle='#f2e6c8';rr(x,60,50,w-120,110,12);x.fill();x.fillStyle='#222';x.beginPath();x.arc(w*.33,h*.66,46,0,TAU);x.arc(w*.67,h*.66,46,0,TAU);x.fill();x.strokeStyle='#888';x.lineWidth=6;x.beginPath();x.arc(w*.33,h*.66,30,age*4,age*4+4);x.stroke();x.beginPath();x.arc(w*.67,h*.66,30,age*4,age*4+4);x.stroke();
   const [sz,L]=fitFont(x,full,'700 PXpx O',w-160,96,2,80);x.font=`700 ${sz}px O`;x.fillStyle='#17141f';x.textAlign='center';x.textBaseline='middle';const vis=[...full].slice(0,n).join('');L.forEach((l,i)=>x.fillText(i?'':vis.length<full.length?vis:L.join(' '),w/2,105));}
  else if(st==='censor'){x.fillStyle='#000';x.fillRect(60,h/2-70,w-120,140);x.save();x.translate(w/2,h/2);x.rotate(-.12);x.strokeStyle='#ff2e88';x.lineWidth=12;rr(x,-260,-80,520,160,14);x.stroke();x.fillStyle='#ff2e88';x.font='900 92px U';x.textAlign='center';x.textBaseline='middle';x.fillText('ЦЕНЗУРА',0,6);x.restore()}
  else{emo(o.e?h*.48:0,h/2,h*.48);txt('900 PXpx U',col,o.e?h*.9:60,h/2,w-(o.e?h*.9:60)-50,h-100,'left',2,col,110)}}
 else if(st==='card'){x.fillStyle='#fffdf8';rr(x,0,0,w,h,40);x.fill();x.strokeStyle='#c8102e';x.lineWidth=10;rr(x,20,20,w-40,h-40,28);x.stroke();x.fillStyle='#c8102e';x.font='900 90px U';x.textAlign='left';x.textBaseline='top';const sym=['♠','♥','♣','♦'][o.a*2%4|0];x.fillText(sym,40,36);x.save();x.translate(w-40,h-36);x.rotate(PI);x.fillText(sym,0,0);x.restore();
  emo(w/2,h*.42,w*.42);txt('900 PXpx U','#17141f',w/2,h*.78,w-90,140,'center',1)}
 else if(st==='mirror'){x.fillStyle='rgba(255,255,255,0)';x.fillRect(0,0,w,h);x.fillStyle='rgba(10,10,20,.55)';rr(x,40,h-150,w-80,110,20);x.fill();emo(110,h-95,80);
  const [sz,L]=fitFont(x,full,'700 PXpx O',w-260,96,1,80);x.font=`700 ${sz}px O`;x.fillStyle='#fff';x.textAlign='left';x.textBaseline='middle';x.fillText([...full].slice(0,n).join(''),170,h-95)}
 else if(st==='warn'){x.save();x.translate(w/2,h/2);x.rotate(PI/4);x.fillStyle='#ffc400';rr(x,-w*.34,-h*.34,w*.68,h*.68,30);x.fill();x.strokeStyle='#111';x.lineWidth=16;rr(x,-w*.3,-h*.3,w*.6,h*.6,22);x.stroke();x.restore();emo(w/2,h*.36,h*.24);txt('700 PXpx O','#111',w/2,h*.62,w*.52,h*.22,'center',2,null,80)}
 else if(st==='window'||st==='chat'){if(st==='window'){x.fillStyle='#d4d0c8';x.fillRect(0,0,w,h);x.fillStyle='#0a246a';const gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#0a246a');gr.addColorStop(1,'#3a6ea5');x.fillStyle=gr;x.fillRect(8,8,w-16,64);x.fillStyle='#fff';x.font='700 40px I';x.textAlign='left';x.textBaseline='middle';x.fillText(full+'.exe',24,41);
   for(let i=0;i<3;i++){x.fillStyle='#d4d0c8';x.fillRect(w-70-i*58,18,48,44);x.fillStyle='#000';x.font='700 30px I';x.fillText(['✕','□','_'][i],w-58-i*58,41)}x.fillStyle='#fff';x.fillRect(20,86,w-40,h-106);emo(130,h/2+40,140);txt('700 PXpx I','#000',240,h/2+40,w-290,h-140,'left',2,null,110)}
  else{x.fillStyle=['#2ea6ff','#3dd16a','#7b5cff','#ff7a1a'][o.a*3%4|0];rr(x,0,0,w,h*.82,60);x.fill();x.beginPath();x.moveTo(90,h*.8);x.lineTo(60,h);x.lineTo(190,h*.8);x.fill();emo(110,h*.41,110);txt('700 PXpx I','#fff',210,h*.41,w-250,h*.6,'left',2,null,120);
   if(n<tot){x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<3;i++){x.beginPath();x.arc(w-120+i*36,h*.7,9+3*Math.sin(age*12+i),0,TAU);x.fill()}}}}
 else if(st==='chalk'){x.fillStyle='#6b4a2a';rr(x,0,0,w,h,16);x.fill();x.fillStyle='#22382c';x.fillRect(22,22,w-44,h-44);x.globalAlpha=.08;x.fillStyle='#fff';for(let i=0;i<40;i++)x.fillRect(hash(i)*w,hash(i*2)*h,80,3);x.globalAlpha=1;emo(w-110,h-100,90);txt('700 PXpx O','#f4f1e6',60,h/2-10,w-230,h-120,'left',2)}
 else if(st==='frame'){x.fillStyle='#b8862e';x.fillRect(0,0,w,h);x.fillStyle='#e7c46a';x.fillRect(18,18,w-36,h-36);x.fillStyle='#3a2a1a';x.fillRect(46,46,w-92,h-92);const r=x.createRadialGradient(w/2,h*.4,10,w/2,h*.4,w*.5);r.addColorStop(0,'#c8a07a');r.addColorStop(1,'#3a2a1a');x.fillStyle=r;x.fillRect(46,46,w-92,h-92);
  emo(w/2,h*.42,w*.44);x.fillStyle='#f3e2b0';rr(x,70,h-190,w-140,110,10);x.fill();txt('700 PXpx O','#3a2a1a',w/2,h-135,w-180,90,'center',1,null,80)}
 else if(st==='plate'){x.fillStyle='#f4f4f4';rr(x,0,0,w,h,20);x.fill();x.strokeStyle='#111';x.lineWidth=12;rr(x,14,14,w-28,h-28,14);x.stroke();x.fillStyle='#1d4ed8';x.fillRect(14,14,90,h-28);x.fillStyle='#fff';x.font='700 40px I';x.textAlign='center';x.fillText('AZ',59,h/2+14);txt('700 PXpx M','#111',w/2+50,h/2,w-200,h-60,'center',1,null,150)}
 else if(st==='marble'||st==='gold'||st==='score'){if(st==='marble'){const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#f2efe9');gr.addColorStop(1,'#cfc8bd');x.fillStyle=gr;x.fillRect(0,0,w,h);x.strokeStyle='rgba(120,110,100,.35)';x.lineWidth=3;for(let i=0;i<8;i++){x.beginPath();x.moveTo(hash(i)*w,0);x.bezierCurveTo(hash(i*2)*w,h*.3,hash(i*3)*w,h*.6,hash(i*4)*w,h);x.stroke()}
   x.strokeStyle='#8a6a2a';x.lineWidth=10;x.strokeRect(24,24,w-48,h-48);emo(120,h/2,120);txt('700 PXpx O','#2a2218',220,h/2,w-270,h-100,'left',2)}
  else if(st==='gold'){const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#fff1b8');gr.addColorStop(.5,'#e0a92e');gr.addColorStop(1,'#8a5a10');x.fillStyle=gr;rr(x,0,0,w,h,30);x.fill();x.fillStyle='#1a1206';rr(x,24,24,w-48,h-48,20);x.fill();emo(120,h/2,120);txt('900 PXpx U','#ffd76a',220,h/2,w-270,h-100,'left',2,'#ffb020',110)}
  else{x.fillStyle='#050505';x.fillRect(0,0,w,h);x.fillStyle='#1a1a1a';for(let i=0;i<w;i+=12)for(let j=0;j<h;j+=12)x.fillRect(i,j,8,8);emo(110,h/2,110);txt('700 PXpx M','#ffb020',210,h/2,w-250,h-100,'left',2,'#ff8000',110)}}
 else if(st==='key'){x.fillStyle='#d8d8de';rr(x,0,0,w,h,60);x.fill();x.fillStyle='#f4f4f8';rr(x,40,30,w-80,h-110,40);x.fill();x.fillStyle='#b0b0ba';x.fillRect(40,h-80,w-80,30);emo(w/2,h*.36,h*.3);txt('700 PXpx I','#222',w/2,h*.68,w-140,h*.2,'center',1,null,90)}
 else if(st==='portal'){x.fillStyle='#0e5a34';rr(x,0,0,w,h,26);x.fill();x.strokeStyle='#fff';x.lineWidth=10;rr(x,16,16,w-32,h-32,18);x.stroke();
  const sh=[...full.replace(':','')].slice(0,n).join('').toUpperCase();x.font='900 150px U';x.fillStyle='#fff';x.textAlign='left';x.textBaseline='middle';let sz=150;while(x.measureText(full.replace(':','').toUpperCase()).width>w-400&&sz>60){sz-=6;x.font=`900 ${sz}px U`}x.fillText(sh,70,h/2+6);
  x.save();x.translate(w-150,h/2);x.fillStyle='#fff';x.beginPath();x.moveTo(-70,-30);x.lineTo(10,-30);x.lineTo(10,-70);x.lineTo(80,0);x.lineTo(10,70);x.lineTo(10,30);x.lineTo(-70,30);x.fill();x.restore()}
 x.restore()}
function makeSign(o,st){const [bw,bh]=signSize(st);const gq=new THREE.Group();const S=st==='portal'?[1536,402]:[1024,Math.round(1024*bh/bw)];const tx=ctex(S[0],S[1]);
 const front=st==='mirror'?new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:1,roughness:.02,envMap:cubeRT.texture,envMapIntensity:1.4}):new THREE.MeshBasicMaterial({map:tx,toneMapped:false});
 const board=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,.16),[boardSide,boardSide,boardSide,boardSide,front,boardSide]);gq.add(board);
 if(st==='mirror'){const ov=new THREE.Mesh(new THREE.PlaneGeometry(bw,bh),new THREE.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));ov.position.z=.09;gq.add(ov);const fr=new THREE.Mesh(new THREE.BoxGeometry(bw+.3,bh+.3,.1),new THREE.MeshStandardMaterial({color:0xc9a24a,metalness:1,roughness:.2}));fr.position.z=-.04;gq.add(fr)}
 let baseY;if(st==='portal'){baseY=7.2;for(const sx of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.5,7.2+bh/2,.5),postM);p.position.set(sx*8.4,-(7.2+bh/2)/2+bh/2,0);gq.add(p)}const beam=new THREE.Mesh(new THREE.BoxGeometry(17.4,.4,.4),postM);beam.position.y=bh/2+.2;gq.add(beam)}
 else{baseY=st==='key'?2.6:2.4+bh/2;const ph=baseY-bh/2+.2;const off=st==='card'||st==='warn'||st==='key'||st==='frame'?[0]:[-bw*.32,bw*.32];for(const px of off){const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,ph,8),postM);p.position.set(px,-bh/2-ph/2+.1,-.12);gq.add(p)}}
 gq.userData={tx,st,baseY,last:-1};scene.add(gq);return gq}
const leadOf=a=>clamp(vAt(a)*1.0+5,9,30);
let SIGNLIST=null;function buildSigns(){let _alt=0;SIGNLIST=ITEMS.map((o,i)=>{const st=styleOf(o);if(!st)return null;const portal=st==='portal';const D=sAt(o.a)+(portal?leadOf(o.a)*1.5+14:leadOf(o.a));
 const cxa=spl(o.a+.8,CK)[0];let side=Math.abs(cxa)<1.6?((_alt++)%2?1:-1):Math.sign(cxa);if(o.a>=32.5&&o.a<45)side=1;return {o,st,D,side,i}}).filter(Boolean)}
function updSigns(t,s){if(!SIGNLIST)buildSigns();const keep=new Set();for(const S of SIGNLIST){const rel=S.D-s;if(t<S.o.a-.45||rel<-30||rel>220)continue;keep.add(S.i);let gq=SIGNS.get(S.i);if(!gq){gq=makeSign(S.o,S.st);SIGNS.set(S.i,gq)}
  const u=gq.userData,age=t-(S.o.a-.4);const rise=E.ob(clamp(age/.5));const x=S.st==='portal'?0:S.side*(S.st==='card'?8.4:9.0);
  gq.position.set(x,lerp(-u.baseY*1.2,u.baseY,rise),-S.D);const wob=Math.exp(-Math.max(0,age-.4)*3)*Math.sin(age*14)*.06;gq.rotation.set(0,S.st==='portal'?0:-S.side*.22,wob*S.side);
  if(S.st==='card'){gq.rotation.y+=(1-E.oc(clamp(age/.6)))*PI}
  const [n]=revealN(S.o,t);const need=n!==u.last||['neon','tape','chat','window'].includes(S.st)&&t-S.o.a<1.2||S.st==='card'&&age<1;if(need){u.last=n;const c=u.tx.userData;drawSign(c.x,c.c.width,c.c.height,S.o,S.st,t);u.tx.needsUpdate=true}}
 for(const [i,gq] of SIGNS){if(!keep.has(i)){scene.remove(gq);gq.traverse(m=>{if(m.geometry)m.geometry.dispose()});gq.userData.tx.dispose();SIGNS.delete(i)}}}
// ============================================================ holo panels (billboards)
const HOLOS={};function holo(key,w,h,res=1024){if(!HOLOS[key]){const tx=ctex(res,Math.round(res*h/w));const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false,depthWrite:false,side:THREE.DoubleSide}));m.renderOrder=5;scene.add(m);HOLOS[key]={m,tx}}return HOLOS[key]}
function hideHolos(){for(const k in HOLOS)HOLOS[k].m.visible=false}
function lcd(x,w,h,a,title,accent='#3dff8b'){x.clearRect(0,0,w,h);x.save();x.globalAlpha=a;x.fillStyle='rgba(6,20,14,.86)';rr(x,0,0,w,h,36);x.fill();x.strokeStyle=accent;x.lineWidth=6;x.shadowColor=accent;x.shadowBlur=24;rr(x,10,10,w-20,h-20,28);x.stroke();x.shadowBlur=0;
 x.globalAlpha=a*.12;x.fillStyle=accent;for(let y=0;y<h;y+=6)x.fillRect(0,y,w,2);x.globalAlpha=a;if(title){x.fillStyle=accent;x.font='700 44px M';x.textAlign='left';x.textBaseline='middle';x.fillText(title,48,64);x.fillRect(48,100,w-96,4)}x.restore()}
// ============================================================ camera keys (car-local: x right, y up, z backward)
const CK=[
 [0,[-4.6,.75,-7.6, 0,.8,0, 30,0]],[2.9,[-3.6,.62,-7.0, 0,.75,-.6, 29,0]],[4.0,[-1.2,.55,-5.6, 0,.55,-2.2, 26,-.02]],[5.2,[-4.8,1.3,-3.4, 0,.9,-.3, 30,.02]],
 [7.6,[4.2,2.4,10, 0,1.3,-10, 34,0]],[11.5,[5.2,1.5,8, -.6,1.4,-14, 34,.03]],[13.5,[3.5,1.0,7, 0,1.2,-10, 32,0]],[18,[-5.2,2.4,9, 0,1.4,-14, 34,-.03]],[22,[-4.5,1.4,7.5, .5,1.6,-14, 33,0]],
 [25.8,[-2.5,4.6,12, -6,4,-30, 38,-.02]],[29.5,[-4,3.4,11, -8,6,-34, 38,0]],[31.2,[2,2.0,9, 0,3,-30, 36,0]],
 [33.6,[-6.4,3.0,7, 0,1.9,-.4, 34,-.02]],[36.4,[-6.8,4.8,-1.5, 0,2.4,0, 34,0]],[38.8,[-4.6,7.2,-9, 0,2.8,0, 36,.02]],[41.2,[3.2,2.2,8, 4,2.2,-16, 34,0]],[44.6,[4.2,1.8,7, 5,2.2,-14, 33,.02]],
 [48,[-3.5,3.2,9, 0,1.6,-14, 34,0]],[51.8,[2,2.1,10, 0,3,-30, 36,0]],
 [54.5,[3.4,3.8,7, 0,1.8,-6, 36,0]],[57.5,[5.4,1.2,7, 0,1.2,-12, 32,.03]],[62,[-5.6,1.5,5, 0,1.1,-10, 34,-.02]],[66.5,[-3,2,8, 0,1.5,-12, 34,0]],[70.5,[3.5,4.6,11, 0,1.2,-16, 38,.02]],[75,[5,1.8,8, 0,1.4,-14, 34,.02]],
 [80,[-4.4,2.2,9, 0,1.4,-14, 34,0]],[85,[4.4,1.4,7, 0,1.4,-13, 33,0]],[89.6,[2.4,2.6,8, 0,1.8,-12, 36,0]],
 [91.5,[1.4,2.7,3, 0,2.7,-7, 38,0]],[93.2,[.5,2.8,-1.2, 0,2.85,-6.6, 34,0]],[100,[-.35,2.75,-1.6, 0,2.85,-6.6, 34,-.01]],[108,[.4,2.9,-1.4, 0,2.85,-6.6, 34,.01]],[116.6,[0,2.8,-1.5, 0,2.85,-6.6, 34,0]],
 [117.9,[3.8,2.2,8.5, 0,1.6,-16, 36,0]],[119.2,[6.6,1.1,2.4, 0,.8,-2.4, 30,0]],[121.6,[5.4,1.6,7, 0,1.2,-10, 32,0]],[124.6,[-4.4,2.4,9, 0,1.4,-14, 34,0]],
 [128.4,[0,6.4,9.5, 0,0,-9, 38,0]],[133,[4.6,2.2,9, 0,1.2,-12, 34,0]],[136.8,[6.6,2.0,6, 0,2.3,-1, 34,0]],[139.8,[7.2,.6,9, 0,3.2,-3, 36,0]],[141.6,[5.8,.5,10, 0,4,-4, 38,0]],
 [142.8,[-5.2,2.0,8, 0,1.3,-12, 34,0]],[146.5,[-4,1.6,7, 0,1.4,-12, 33,0]],[150.4,[-3.4,3.8,12, -8,4,-30, 38,0]],
 [152.8,[4.4,2.0,9, 0,1.8,-24, 34,0]],[156.5,[5.2,1.4,6, 0,1.2,-8, 32,0]],[159.4,[2.6,1.2,9.5, 0,1.0,-18, 42,0]],[160.4,[2.4,1.1,8, 0,1.0,-18, 44,.04]],[160.9,[2.6,1.0,3.6, 0,1.0,-6, 32,0]],[162.1,[2.0,1.1,2.8, 0,1.0,-6, 30,0]],
 [163.4,[6.2,2.0,2.4, 0,1.1,0, 30,0]],[166,[5.6,1.4,-3.4, 0,1.0,0, 30,0]],[168.4,[4.6,1.2,10, 4,4,-30, 38,-.02]],[169.8,[4,1.0,10, 22,26,-60, 42,-.03]],[171.6,[-5,2.2,9, 0,1.4,-14, 34,0]],
 [175,[4.6,1.6,8, 0,1.4,-13, 33,0]],[179,[-4.6,2.0,8, 0,1.4,-13, 33,0]],[184,[4.2,2.6,9, 0,1.4,-13, 34,0]],[188.5,[-4.4,1.5,7, 0,1.4,-12, 33,0]],[190.8,[-3.2,2.0,-5.2, 0,1.0,-.6, 32,0]],
 [192.6,[-2.6,2.6,-5.8, 0,1.2,-1.2, 30,0]],[194.4,[2.4,2.4,9, 0,3.4,-26, 36,0]],[196.2,[3,2.2,9, 0,2.6,-20, 36,0]],
 [197.6,[11.5,3.6,9, 0,1.2,3, 36,0]],[201.5,[-11,3.2,11, 0,1.2,3, 36,0]],[205,[-7,2.4,12, 0,1.4,-6, 36,0]],[208.5,[5,2.0,8, 0,1.4,-12, 34,0]],
 [212.4,[0,8.4,7, 0,0,-4, 40,0]],[214.6,[3.4,5.6,7, 0,0,-4, 40,.04]],[216.3,[4,2.2,9, 0,1.4,-12, 34,0]],
 [218.2,[5.2,1.8,8, 0,1.4,-12, 34,0]],[222.5,[-4.6,2.0,8, 0,1.4,-12, 34,0]],[226.5,[-3.6,2.2,9, 0,1.4,-14, 34,0]],
 [228.6,[-4.5,2.6,7, 4,2.4,-14, 36,0]],[232,[-5,2.2,2, 8,3.2,-8, 34,0]],[235,[-3.8,2.0,6, 4,2.6,-14, 34,0]],
 [237.6,[3.0,.5,3.8, .9,.45,-1.2, 32,0]],[241.5,[3.1,.55,1.2, .9,.4,-3.5, 32,0]],[245,[3.8,1.6,7, 0,1.2,-12, 34,0]],
 [248,[-4.8,2.2,8, 0,1.6,-12, 34,0]],[252.6,[4.6,1.8,8, 0,1.6,-13, 34,0]],[256.6,[2.4,2.5,7.4, 0,1.2,-6, 34,0]],
 [259.4,[2.0,2.3,6.8, 0,1.2,-6, 34,0]],[260.1,[3.2,1.2,10, 0,1.0,-16, 44,0]],[262,[-4.4,1.8,8, 0,1.3,-12, 34,0]],[265,[4.2,2.0,8, 0,1.4,-12, 34,0]],
 [269,[-4.4,2.2,8.5, 0,1.4,-13, 34,0]],[273,[4.4,1.6,8, 0,1.4,-13, 33,0]],[276.6,[0,6.6,9, 0,0,-10, 38,0]],[280.5,[-4.6,1.8,8, 0,1.6,-12, 34,0]],[284,[4.4,1.2,9, 0,2.6,-14, 36,0]],
 [286.6,[0,9,5.5, 0,0,-7, 42,0]],[290,[2,6.6,6, 0,0,-6, 40,.04]],[293.2,[1,5,6, 0,0,-4, 38,0]],[300,[1,5,6, 0,0,-4, 38,0]]];
// ============================================================ main update
let lastT=0;
function camState(t){const k=spl(t,CK);return k}
function update(t){
 const s=sAt(t),v=vAt(t);
 // ---- car pose
 let cx=0,cy=0,pitch=0,roll=0,yaw=0;
 const hop=(ts,h=.5,d=.45)=>{const u=(t-ts)/d;return u>0&&u<1?4*h*u*(1-u):0};
 for(const w of ['румба','сальса','танго','манго']){const a=T(w);cy+=hop(a,.55);pitch+=hop(a,.09)*(w==='сальса'||w==='манго'?-1:1);roll+=hop(a,.06)*(w==='танго'?-1:1)}
 if(t>118.5&&t<120.6){const k=t-118.5;pitch-=.075*Math.exp(-k*2.2)*Math.cos(k*7)+.02*Math.exp(-k)}
 if(t>128.1&&t<136){const k=seg(t,128.1,128.8)*(1-seg(t,135,136));cx=1.7*Math.sin((t-128.1)*1.9)*k;yaw=-Math.cos((t-128.1)*1.9)*.16*k;roll=Math.sin((t-128.1)*1.9)*.035*k}
 const lift=seg(t,139.6,141.4,E.ioc)*(1-seg(t,142.0,142.45,E.ic));cy+=lift*2.6+Math.sin(t*2.2)*.12*lift;roll+=Math.sin(t*1.7)*.05*lift;
 if(t>142.45&&t<143.4){const k=t-142.45;cy-=.12*Math.exp(-k*5)*Math.sin(k*20)}
 if(t>159.9&&t<160.8)pitch+=.04*seg(t,159.9,160.1)*(1-seg(t,160.6,160.8));
 if(t>165.5&&t<168.3){const k=seg(t,165.5,165.8)*(1-seg(t,168,168.3));cy+=(.5+.5*Math.sin((t-165.5)*TAU*2.2))*.42*k;pitch+=Math.sin((t-165.5)*TAU*2.2)*.03*k}
 for(const w of ['clap your hands','shake the ass','tell me what you wanna all night dance'])for(const [ww,ts] of at(w).w){cy+=hop(ts,.35,.3);roll+=hop(ts,.05,.3)*(ww.length%2?1:-1)}
 if(t>258&&t<259.7){cy+=noise1(t*40)*.03;roll+=noise1(t*37,3)*.012;pitch+=noise1(t*33,5)*.01}
 if(t>286&&t<292.4){for(const [ww,ts] of ITEMS.filter(o=>o.a>=287.7&&o.a<290.5).map(o=>[o.t,o.a]))cy-=hop(ts,.12,.25)}
 const on=t<2.9?0:seg(t,2.9,3.25,E.oc)*(t<3.0?(hash(Math.floor(t*40))>.5?1:.2):1);headMat.color.setRGB(.2+on*3.8,.2+on*3.6,.22+on*3.2);
 car.position.set(cx,cy,-s);car.rotation.set(pitch,yaw,roll,'YXZ');
 const WR=.37;wheels.forEach(w=>{w.userData.sp.rotation.x=-s/WR;w.rotation.set(0,0,0);w.position.y=.37-Math.min(cy,0)});
 shadow.position.set(cx,.04,-s+.05);under.position.set(cx,.065,-s);under.material.opacity=on*clamp(1-cy/2);underL.position.set(cx,.35+cy*.5,-s);underL.intensity=on*14*clamp(1-cy/3);shadow.material.opacity=clamp(1-cy/3)*.9;shadow.scale.setScalar(1+cy*.25);
 // lights on
 beams.forEach(b=>b.material.opacity=on*.3);
 const brake=t>118.4&&t<120.8?2.6:0;tailMat.color.setRGB(.25+on*1.6+brake*1.6,.02+on*.08,.03+on*.1);
 headL.forEach((l,i)=>{l.intensity=on*170;const sx=i?1:-1;l.position.set(cx+sx*.7,.9+cy,-s-2.4);l.target.position.set(cx+sx*1.2,0,-s-22)});
 // ---- camera
 const k=camState(t);let shake=0;if(t>160&&t<160.7)shake=.06;if(t>258&&t<259.7)shake=.035;if(t>259.7&&t<260.6)shake=.05;if(t>118.4&&t<119.2)shake=.03;
 const cxD=cx*.6;const cp=new THREE.Vector3(k[0]+cxD+noise1(t*.7,1)*.06+noise1(t*23,2)*shake,k[1]+noise1(t*.6,4)*.05+noise1(t*21,6)*shake,-s+k[2]);
 if(cp.y<.25)cp.y=.25;cam.position.copy(cp);cam.fov=k[6];cam.updateProjectionMatrix();const look=new THREE.Vector3(k[3]+cxD,k[4]+(t>139.5&&t<142.5?lift*1.6:0),-s+k[5]);cam.up.set(Math.sin(k[7]),Math.cos(k[7]),0);cam.lookAt(look);
 // ---- world recycling
 const base=Math.floor(s/ROADP)*ROADP;road.position.set(0,0,-base-ROADP*2);walkL.position.z=walkR.position.z=-base-ROADP*2;curbs.forEach(c=>c.position.z=-base-ROADP*2);railM.position.z=-base-ROADP*2;
 ground.position.set(0,-.02,-s);sea.position.z=-s;glit.position.set(-160,.08,-s-700);moon.position.set(-420,260,-s-1200);sky.position.set(0,0,-s);stars.position.set(0,0,-s);
 moonL.position.set(-400,300,-s-600);moonL.target.position.set(0,0,-s);
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=new THREE.Vector3(),Pv=new THREE.Vector3();
 for(let i=0;i<NP;i++){const z=-(Math.floor(s/3)*3+i*3-60);M.makeTranslation(-15.4,.55,z);postI.setMatrixAt(i,M)}postI.instanceMatrix.needsUpdate=true;
 const near=[[1e9,0],[1e9,0]];
 for(let i=0;i<NL;i++){const n=Math.floor(s/LS)-4+i;const side=n%2?1:-1;const z=-n*LS;const x=side*8.6;M.makeTranslation(x,4,z);lampPole.setMatrixAt(i,M);M.makeTranslation(x-side*1.05,7.95,z);lampArm.setMatrixAt(i,M);M.makeTranslation(x-side*1.9,7.85,z);lampHead.setMatrixAt(i,M);
  Q.setFromEuler(new THREE.Euler(-PI/2,0,0));M.compose(Pv.set(x-side*2.4,.06,z),Q,Sv.set(1,1,1));pool.setMatrixAt(i,M);Q.copy(cam.quaternion);M.compose(Pv.set(x-side*1.9,7.7,z),Q,Sv.set(1.4,1.4,1.4));glowS.setMatrixAt(i,M);
  const d=Math.abs(z-(-s))+(z< -s?0:0);const sl=side>0?1:0;if(d<near[sl][0])near[sl]=[d,z]}
 [lampPole,lampArm,lampHead,pool,glowS].forEach(m=>m.instanceMatrix.needsUpdate=true);
 lampL.forEach((l,i)=>{const side=i?1:-1;l.position.set(side*6.6,7.4,near[i][1]);l.intensity=70});
 for(let i=0;i<NB;i++){const cell=Math.floor(s/22)-6+Math.floor(i/4);const j=i%4;const hs=hash(cell*4.1+j*1.7);const w=8+hash(cell+j*9)*14,h=10+hs*hs*70,dd=8+hash(cell*2+j)*10;
  const x=22+j*22+hash(cell*3+j)*8;M.compose(Pv.set(x+w/2,h/2,-cell*22-hash(cell+j)*10),Q.identity(),Sv.set(w,h,dd));bld.setMatrixAt(i,M)}bld.instanceMatrix.needsUpdate=true;
 for(let i=0;i<NPA;i++){const n=Math.floor(s/16)-4+i;const z=-n*16-hash(n)*4;const x=-13.2+hash(n*3)*.8;const lean=(hash(n*5)-.5)*.2;M.compose(Pv.set(x,3,z),Q.setFromEuler(new THREE.Euler(0,0,lean)),Sv.set(1,1,1));palmT.setMatrixAt(i,M);
  for(let k=0;k<7;k++){const a=k/7*TAU+n;Q.setFromEuler(new THREE.Euler(Math.cos(a)*1.25,0,Math.sin(a)*1.25,'XZY'));M.compose(Pv.set(x+Math.sin(a)*1.2+lean*-6,5.9-0.25,z+Math.cos(a)*1.2),Q,Sv.set(1,1,1));palmL.setMatrixAt(i*7+k,M)}}
 palmT.instanceMatrix.needsUpdate=true;palmL.instanceMatrix.needsUpdate=true;
 traf.forEach((c,i)=>{const raw=hash(i*7)*220+18*t+s;const lap=Math.floor(raw/220);const rel=raw-lap*220-180;c.position.set(-4.2,0,-s+rel);const tp=t+(9-rel)/(18+Math.max(v,1));const ok=hash(lap*3.3+i)>.35&&spl(tp,CK)[0]>-1.2&&spl(t,CK)[0]>-1.2;c.visible=ok&&t<285&&!(t>91.5&&t<117.8)});
 // road mode
 if(t>=53.2&&t<91.6)setRoad('neon');else if(t>=212.3&&t<216.6)setRoad('disco',Math.floor(env(t)*3+t*4)%5);else if(t>=285.9)setRoad('keys',[287.78,288.28,289.06,289.52,290.08,291.12,291.66,292.38].filter(x=>x<=t).length*37%8191);else setRoad('asphalt');
 roadTex.offset.y=0;
 // equalizer
 const eqOn=seg(t,53.2,54,E.oc)*(1-seg(t,90.8,91.6));eqI.visible=eqOn>0;if(eqOn>0){const col=new THREE.Color();for(let i=0;i<NE;i++){const side=i%2?1:-1;const n=Math.floor(i/2);const z=-(Math.floor(s/2)*2+n*2-30);const e=env(t-n*.02)*(.6+.4*hash(n));const hh=(.2+e*3.2)*eqOn;
  M.compose(Pv.set(side*7.0,hh/2,z),Q.identity(),Sv.set(1,hh,1));eqI.setMatrixAt(i,M);col.setHSL((n*.02+t*.1)%1,1,.55);eqI.setColorAt(i,col)}eqI.instanceMatrix.needsUpdate=true;eqI.instanceColor.needsUpdate=true}
 curbM.emissive=curbM.emissive||new THREE.Color();curbM.emissive.set(eqOn>0?0x19d3ff:0x000000);curbM.emissiveIntensity=eqOn*1.5;
 // signs
 updSigns(t,s);
 // ---- props
 updProps(t,s,cx,cy,v);
 lastT=t}
// ------------------------------------------------------------ props per time
function show(o,v){o.visible=v;return v}
function updProps(t,s,cx,cy,v){
 const carP=new THREE.Vector3(cx,cy,-s);
 // S2 roof stack
 const S2a=T('наверху-внизу люк'),end2=seg(t,52.5,53.3,E.ic);
 const pop=(o,ts,sc=1)=>{const a=t-ts;const k=a<0?0:clamp(spring(a,11,6))*(1-end2);o.visible=k>.01;o.scale.setScalar(Math.max(.001,k*sc));return k};
 sunroof.visible=t>S2a&&t<53.3;
 pop(dome,T('панорама'));dome.scale.set(dome.scale.x,dome.scale.y*.7,dome.scale.z*1.25);pop(balcony,T('балкон'));pop(facade,T('фасад'));pop(tower,T('смотровая площадка'));
 if(t>T('смотровая площадка'))tower.rotation.y=Math.sin(t*1.3)*.4;
 // discs
 const dA=T('Затем DVD');discs.forEach((d,i)=>{const ts=i?T('VCD'):dA;const k=t<ts?0:E.ob(clamp((t-ts)/.5))*(1-seg(t,59.2,59.8));d.visible=k>.01;d.scale.setScalar(Math.max(.001,k));d.position.set(cx+(i?1.6:-1.6),3.4+Math.sin(t*2+i)*.25+cy,-s+.2);d.rotation.set(-.35,t*6*(i?-1:1)*.15+(i?.6:0),t*7*(i?-1:1))});
 // fireworks
 const P=partP,Cc=partC;let pi=0;const bursts=[];
 const fw=(ts,x,y,z,hue,n=220)=>bursts.push([ts,x,y,z,hue,n]);
 const fz=-sAt(25)-300;
 fw(T('Новый год'),-70,55,fz,.0);fw(T('Новый год')+.25,-30,75,fz-30,.13);fw(T('Новруз Байрам'),-90,50,fz-60,.08);fw(T('Новруз Байрам')+.3,-50,85,fz-80,.85);
 fw(T('День независимости'),-80,70,fz-110,.58);fw(T('День независимости')+.35,-40,60,fz-130,.0);fw(T('День независимости')+.7,-100,95,fz-150,.33);
 for(let k=0;k<5;k++)fw(T('Праздник святого Патрика')+k*.28,-100+k*28,60+k*10,fz-170-k*14,.33,260);
 const fz2=-sAt(194)-140;for(let k=0;k<5;k++)fw(T('в пользу Франции хозяева поля стали чемпионами')+1.9+k*.22,-40+k*20,50+hash(k)*30,fz2,[.6,0,.6,0,.6][k],180);
 for(const [ts,x,y,z,hue,n] of bursts){const a=t-ts;if(a<0||a>2.6)continue;const col=new THREE.Color().setHSL(hue,1,.6);for(let i=0;i<n&&pi<NPART;i++,pi++){const th=hash(i*1.3+ts)*TAU,ph=Math.acos(2*hash(i*2.7+ts)-1);const sp=(20+hash(i*5.1)*10)*(1-Math.exp(-a*2.4))/2.4*1.2;
  P[pi*3]=x+Math.sin(ph)*Math.cos(th)*sp;P[pi*3+1]=y+Math.cos(ph)*sp-4.9*a*a*.6;P[pi*3+2]=z+Math.sin(ph)*Math.sin(th)*sp;const f=clamp(1-a/2.6)*(hash(i+Math.floor(a*20))>.25?1:.3)*2.2;Cc[pi*3]=col.r*f;Cc[pi*3+1]=col.g*f;Cc[pi*3+2]=col.b*f}}
 // rocket sparks
 {const on=(t>159.85&&t<160.9)||(t>259.7&&t<260.6);sparks.visible=on;if(on){for(let i=0;i<NSP;i++){const a=(i/NSP*.6+t*3)%.6;spP[i*3]=cx+(hash(i)-.5)*1.4;spP[i*3+1]=cy+.4+(hash(i*2)-.5)*.6+a*a;spP[i*3+2]=-s+2.6+a*22;const f=(1-a/.6)*1.6;spC[i*3]=f;spC[i*3+1]=f*.5;spC[i*3+2]=f*.3}spG.attributes.position.needsUpdate=true;spG.attributes.color.needsUpdate=true}}
 for(;pi<NPART;pi++){P[pi*3+1]=-999}partG.attributes.position.needsUpdate=true;partG.attributes.color.needsUpdate=true;
 // confetti
 const cA=T('в пользу Франции хозяева поля стали чемпионами')+1.9;const cc=t>cA&&t<cA+4.5;conf.visible=cc;if(cc){const a=t-cA;for(let i=0;i<NC;i++){const x0=(hash(i)-.5)*30,z0=-sAt(cA)-10-hash(i*2)*40;confP[i*3]=x0+Math.sin(a*3+i)*.6;confP[i*3+1]=14-a*(2.4+hash(i*3)*2)+Math.sin(a*5+i)*.2;confP[i*3+2]=z0;
  const c=new THREE.Color([0x0055a4,0xffffff,0xef4135,0xffc83d][i%4]);confC[i*3]=c.r;confC[i*3+1]=c.g;confC[i*3+2]=c.b}confG.attributes.position.needsUpdate=true;confG.attributes.color.needsUpdate=true}
 // balloons
 const bt=[T('Airbag'),T('air-баллон'),T('air-банка'),T('air-бутылка')];balloons.forEach((b,i)=>{const ts=bt[Math.floor(i/2.5)]+(i%3)*.12;const a=t-ts;const k=a<0?0:clamp(spring(a,9,5))*(1-seg(t,142.3,143.0,E.ic));b.visible=k>.01&&t<143.2;
  const ang=i/10*TAU,r=.55+.35*(i%2);const hgt=1.6+1.2*k+(i%3)*.5;b.position.set(Math.cos(ang)*r+Math.sin(t*1.5+i)*.15,1.75+hgt,-.6+Math.sin(ang)*r*1.4);b.userData.b.scale.set(Math.max(.01,k),Math.max(.01,k*1.18),Math.max(.01,k));
  b.userData.str.scale.y=hgt;b.userData.str.position.y=-hgt/2;if(t>142.3){b.position.y+=seg(t,142.3,143.2,E.ic)*12}});
 // plane
 const pA=T('Turan Air');plane.visible=t>pA-.5&&t<pA+3;if(plane.visible){const a=(t-pA+.5)/3.5;plane.position.set(lerp(-90,90,a),34+a*8,-s-70);plane.material.rotation=-.15}
 // flames & muzzle & bullet
 const fl=t>159.85&&t<160.9?seg(t,159.85,159.95,E.oc)*(1-seg(t,160.7,160.9)):(t>259.7&&t<260.6?seg(t,259.7,259.8)*(1-seg(t,260.3,260.6)):0);flames.forEach((f,i)=>{f.visible=fl>.01;const q=Math.max(.01,fl*(1+.25*Math.sin(t*60+i)));f.scale.set(q,q,q);f.position.z=2.4+1.6*q});
 const mA=T('пулемет');muzzle.forEach((m,i)=>{const on=t>mA&&t<mA+.85&&((Math.floor((t-mA)*16)+i)%2===0);m.visible=on;m.material.rotation=t*9});
 const bA=T('пуля со смещенным центром тяжести');bullet.visible=t>bA-.05&&t<bA+1.6;if(bullet.visible){const a=(t-bA)/1.6;bullet.position.set(cx+1.6+Math.sin(a*TAU*2)*.25,1.2+Math.cos(a*TAU*2)*.2,-s+3.2-a*9);bullet.rotation.set(Math.sin(a*TAU*3)*.25,0,a*40);bullet.scale.setScalar(2.2)}
 // skyscraper
 const eA=T('Empire State Building');sky1.visible=t>eA-.1&&t<eA+12;if(sky1.visible){const k=E.oc(clamp((t-eA)/1.3));sky1.position.set(34,-140*(1-k),-sAt(eA)-75)}
 // hood
 const hA=T('Мотор 3.0:');const ho=seg(t,hA,hA+.7,E.ob)*(1-seg(t,hA+3.6,hA+4.4));hood.visible=t>hA-.1&&t<hA+4.6;hood.rotation.x=ho*1.05;engineGlow.material.opacity=ho;engineGlow.visible=ho>.01;fxL.position.set(cx,2,-s-1.6);fxL.intensity=ho*30+(t>cA&&t<cA+3?40*(1-(t-cA)/3):0);fxL.color.set(t>cA?0x6688ff:0xffa040);
 // herd
 const hT=[T('300 лошадиных сил'),T('250 ослиных сил'),T('четыре пьяные макаки')];const hEnd=seg(t,206.5,207.5,E.ic);herd.forEach((h,i)=>{const grp=i<18?0:i<30?1:2;const ts=hT[grp]+(i%6)*.07;const vis=t>ts&&t<207.6;h.visible=vis;if(!vis)return;
  const j=i-(grp?grp===1?18:30:0);const row=j%6,col=Math.floor(j/6);const run=clamp((t-ts)/.6);const back=lerp(30,-2+grp*4.5+col*2.6+hash(i)*1.5,E.oc(run))+hEnd*40;const bob=Math.abs(Math.sin((t+i*.37)*(grp===2?7:9)))*.5;
  h.position.set(cx+(row<3?-1:1)*(2.4+(row%3)*1.25)+(grp===2?Math.sin(t*3+i)*.6:0),.75+bob+(grp?-.15:0),-s+back);h.material.rotation=grp===2?Math.sin(t*4+i)*.35:Math.sin(t*9+i)*.08;h.material.opacity=1-hEnd});
 // smoke (brake, burnout)
 smokes.forEach((m,i)=>{const ts=118.55+i*.08;const a=t-ts;const vis=a>0&&a<2.2&&t<121;m.visible=vis;if(!vis)return;const sx=i%2?1:-1;m.position.set(cx+sx*.95+(hash(i)-.5)*a,.4+a*.6,-s+1.5+a*3);m.scale.setScalar(.6+a*1.8);m.material.opacity=.45*(1-a/2.2)});
 // disco
 const dA2=T('clap your hands');disco.visible=t>dA2-.4&&t<216.8;if(disco.visible){disco.position.set(cx,6.2+Math.sin(t*2)*.1-(1-E.ob(clamp((t-dA2+.4)/.6)))*6,-s-7);disco.rotation.y=t*1.6}
 if(t>dA2-.4&&t<216.6){lampL.forEach((l,i)=>{l.color.setHSL((t*.7+i*.5)%1,1,.55);l.intensity=120})}else lampL.forEach(l=>l.color.set(0xffb070));
 // gas station
 const gA=T('80 л');gas.visible=t>226&&t<238;if(gas.visible){gas.position.set(13.5,0,-sAt(gA)-38);const ts=[['80 л',T('80 л')],['76',T('чисто 76')],['93',T('93')],['95',T('95')],['97',T('97')]];const wA=T('Windows 98');
  const key=ts.filter(q=>q[1]<=t).length+(t>=wA?10:0);if(priceTex.userData.k!==key){priceTex.userData.k=key;const x=priceTex.userData.x,w=512,h=768;x.fillStyle='#101014';x.fillRect(0,0,w,h);
   if(t>=wA){x.fillStyle='#008080';x.fillRect(0,0,w,h);x.fillStyle='#c0c0c0';x.fillRect(30,180,w-60,380);x.fillStyle='#000080';x.fillRect(36,186,w-72,56);x.fillStyle='#fff';x.font='700 34px I';x.textAlign='left';x.fillText('Windows 98',52,225);x.fillStyle='#000';x.font='700 160px I';x.textAlign='center';x.fillText('98',w/2,470);
    x.fillStyle='#c0c0c0';x.fillRect(0,h-60,w,60);x.fillStyle='#000';x.font='700 30px I';x.textAlign='left';x.fillText('⊞ Пуск',16,h-20)}
   else{x.fillStyle='#ff2e88';x.fillRect(0,0,w,110);x.fillStyle='#fff';x.font='900 52px U';x.textAlign='center';x.fillText('ТОПЛИВО',w/2,74);
    ts.slice(1).forEach(([lab,tt],i)=>{const lit=t>=tt;x.fillStyle=lit?'#ffc83d':'#3a3328';x.font='700 96px M';x.textAlign='left';x.fillText(lab,40,240+i*130);x.font='700 60px M';x.fillStyle=lit?'#3dff8b':'#2a3a2a';x.textAlign='right';x.fillText(lit?'✓':'—',w-40,230+i*130)});
    if(t>=ts[0][1]){x.fillStyle='#19d3ff';x.font='700 52px M';x.textAlign='center';x.fillText('бак 80 л',w/2,h-30)}}priceTex.needsUpdate=true}}
 // cloths
 const cl=['клеенка','скатерть','простыня','наволочка','занавеска'];cloths.forEach((m,i)=>{const ts=T(cl[i]);const a=t-ts+.3;const vis=a>0&&a<2.6;m.visible=vis;if(!vis)return;const p=m.geometry.attributes.position,b=m.userData.base;
  for(let j=0;j<p.count;j++){const x=b[j*3],y=b[j*3+1];p.array[j*3+2]=Math.sin(x*1.3+t*7+i)*.5+Math.sin(y*1.7+t*5)*.3}p.needsUpdate=true;m.geometry.computeVertexNormals();
  const camP=cam.position;m.position.set(camP.x+lerp(-14,14,a/2.6)*(i%2?-1:1),camP.y+lerp(3.5,-1.2,a/2.6)+Math.sin(a*2)*.6,camP.z-9-i%3);m.rotation.set(Math.sin(a*2)*.6,a*1.4*(i%2?-1:1),Math.sin(a*3)*.3)});
 // Azerbaijan bands
 const zA=T('Azerbaijan');flagBands.forEach((m,i)=>{const k=win(t,zA,zA+3.4,.5,1);m.visible=k>0;m.material.opacity=k*.85;m.position.set(-200,60-i*16+Math.sin(t*1.5+i)*3,-s-420);m.rotation.y=PI/2*0+.0;m.lookAt(cam.position.x-200,60-i*16,cam.position.z)});
 // paint colour (S9)
 const cT=[['Цвет «металлика»',0xc9ccd6,1,.12],['механика',0xffc83d,.9,.2],['аэробика',0xff2e88,.6,.25],['фитнес',0x19d3ff,.6,.25],['бодибилдинг',0x7b5cff,.7,.2]];
 let pc=0x0a0b10,pm=.65,pr=.3;if(t>=T('Цвет «металлика»')&&t<191.9){for(const [w,c,mm,r] of cT)if(t>=T(w)){pc=c;pm=mm;pr=r}}paint.color.set(pc);paint.metalness=pm;paint.roughness=pr;
 // ---- holos
 hideHolos();const cq=cam.quaternion;
 const place=(H,x,y,z,sc=1)=>{H.m.visible=true;H.m.position.set(cx+x,cy+y,-s+z);H.m.quaternion.copy(cq);H.m.scale.setScalar(sc);H.tx.needsUpdate=true;return H.tx.userData.x};
 if(t>91.2&&t<118.2){const H=holo('ui',4.2,2.4,1600);const a=seg(t,91.2,91.9,E.oc)*(1-seg(t,117.4,118.1));const sc=lerp(.2,1,E.ob(clamp((t-91.2)/.7)))*(t>117.4?lerp(1,.05,seg(t,117.4,118.1)):1);place(H,0,2.85,-6.6,sc);uiScreen(H.tx.userData.x,1600,914,t,a);H.m.quaternion.identity()}
 if(t>128&&t<136){const H=holo('wheel',2.4,2.4,640);const a=win(t,128.1,135.8,.4,.4);const x=place(H,-2.6,3.3,-3,1);lcd(x,640,640,a,null,'#19d3ff');x.save();x.globalAlpha=a;x.translate(320,330);x.rotate(Math.cos((t-128.1)*1.9)*1.3);x.strokeStyle='#19d3ff';x.lineWidth=34;x.shadowColor='#19d3ff';x.shadowBlur=30;x.beginPath();x.arc(0,0,210,0,TAU);x.stroke();
  x.lineWidth=40;x.beginPath();x.moveTo(-200,0);x.lineTo(200,0);x.moveTo(0,0);x.lineTo(0,200);x.stroke();x.fillStyle='#19d3ff';x.beginPath();x.arc(0,0,60,0,TAU);x.fill();x.restore();x.save();x.globalAlpha=a;x.fillStyle='#fff';x.font='900 56px U';x.textAlign='center';x.fillText('РУЛЬ',320,600);x.restore()}
 if(t>142&&t<145.2){const H=holo('ped',3,1.8,900);const a=win(t,142.1,145.1,.3,.3);const x=place(H,-3.4,2.0,-1.5,1);lcd(x,900,540,a,'ПЕДАЛИ','#ffc83d');const pt=[T('Сцепление'),T('тормоз'),T('газ')];['СЦЕПЛ.','ТОРМОЗ','ГАЗ'].forEach((n,i)=>{const pr=t>pt[i]&&t<pt[i]+.7?E.oc(clamp((t-pt[i])/.12))*(1-seg(t,pt[i]+.45,pt[i]+.7)):0;
  x.save();x.globalAlpha=a;x.translate(170+i*280,330+pr*40);x.fillStyle=pr>.1?'#ffc83d':'#5a5030';rr(x,-90,-80,180,160+(i===2?40:0),20);x.fill();x.fillStyle='#000';x.font='700 34px M';x.textAlign='center';x.fillText(n,0,10);x.restore()})}
 if(t>152.3&&t<158){const H=holo('gear',2.4,2.8,700);const a=win(t,152.4,157.9,.35,.35);const x=place(H,1.4,3.7,-5,1);lcd(x,700,816,a,'КПП','#ff2e88');const L=['СТЕПТРОНИК','ТИПТРОНИК','ЭЛЕКТРОНИК','АВТОМАТ'];const tt=['стептроник','типтроник','электроник','автомат'].map(T);let cur=-1;tt.forEach((q,i)=>{if(t>=q)cur=i});
  x.save();x.globalAlpha=a;L.forEach((n,i)=>{x.fillStyle=i===cur?'#ff5aa8':'#8a4a6a';x.font='700 62px M';x.textAlign='left';x.fillText(n,150,240+i*130)});const gy=cur<0?240:lerp(240+(cur-1)*130,240+cur*130,E.ob(clamp((t-tt[Math.max(0,cur)])/.3)));x.fillStyle='#fff';x.beginPath();x.arc(90,gy-16,30,0,TAU);x.fill();x.fillRect(84,gy-16,12,800);x.restore()}
 if(t>197&&t<206.4){const H=holo('cnt',3.2,2.0,960);const a=win(t,197.1,206.3,.3,.4);const x=place(H,0,3.6,-1,1);lcd(x,960,600,a,'МОЩНОСТЬ','#ffc83d');const rows=[['🐎','300',T('300 лошадиных сил')],['🫏','250',T('250 ослиных сил')],['🐒','4',T('четыре пьяные макаки')],['🐶','2+1',at('два сучьих потроха и одно не твое собачье дело').a]];
  x.save();x.globalAlpha=a;rows.forEach(([e,n,tt],i)=>{if(t<tt)return;const k=E.ob(clamp((t-tt)/.35));const cnt=Math.round(clamp((t-tt)/1.0)*parseInt(n));x.save();x.translate(110+i*230,330);x.scale(k,k);x.font='110px "Noto Color Emoji"';x.textAlign='center';x.fillText(e,0,0);x.fillStyle='#ffc83d';x.font='900 64px U';x.fillText(n.includes('+')?n:String(cnt),0,130);x.restore()});x.restore()}
 if(t>218.2&&t<223.3){const H=holo('fuel',3,2,900);const a=win(t,218.3,223.2,.3,.3);const x=place(H,1.2,3.6,-5,1);lcd(x,900,600,a,'РАСХОД','#19d3ff');x.save();x.globalAlpha=a;const kk=clamp((t-T('100 км —'))/1.2);x.fillStyle='#19d3ff';x.font='700 110px M';x.textAlign='center';x.fillText(String(Math.round(kk*100)).padStart(3,'0')+' км',450,270);
  const lv=1-seg(t,T('30 л бензин'),223.2,E.ioc)*.95;x.strokeStyle='#19d3ff';x.lineWidth=14;x.beginPath();x.arc(450,560,190,PI*1.15,PI*1.85);x.stroke();x.save();x.translate(450,560);x.rotate(lerp(-PI*.35,PI*.35,lv)-0*PI);x.fillStyle=lv<.3?'#ff2e88':'#fff';x.fillRect(-6,-200,12,200);x.restore();x.font='700 40px M';x.fillStyle=lv<.3?'#ff2e88':'#19d3ff';x.fillText('E           F',450,520);x.restore()}
 if(t>T('Мотор 3.0:')-.1&&t<T('Мотор 3.0:')+1.6){const H=holo('eng',2.4,1.2,720);const tA=T('Мотор 3.0:');const a=win(t,tA,tA+1.5,.25,.3);const x=place(H,0,2.4,-1.6,1);lcd(x,720,360,a,null,'#ffa040');x.save();x.globalAlpha=a;x.fillStyle='#ffa040';x.font='900 170px U';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff7020';x.shadowBlur=40;x.fillText('3.0',360,190);x.restore()}
 if(t>T('в пользу Франции хозяева поля стали чемпионами')-.3&&t<197){const H=holo('score',12,4.6,1600);const tA=T('в пользу Франции хозяева поля стали чемпионами');const a=win(t,tA-.3,196.9,.3,.4);const x=place(H,0,6.4,-24,1.25);H.m.quaternion.identity();
  const it=at('в пользу Франции хозяева поля стали чемпионами');const [n]=revealN(it,t);x.clearRect(0,0,1600,613);x.save();x.globalAlpha=a;x.fillStyle='#050508';rr(x,0,0,1600,613,30);x.fill();x.fillStyle='#141420';for(let i=0;i<1600;i+=14)for(let j=0;j<613;j+=14)x.fillRect(i,j,10,10);
  x.fillStyle='#ffb020';x.shadowColor='#ff8000';x.shadowBlur=24;x.font='700 64px M';x.textAlign='center';x.fillText('ФИНАЛ · МОТОР 3.0',800,100);x.font='900 76px U';const L=wrapLines(x,it.t.toUpperCase(),1450,3);x.fillStyle='#fff';
  let k=0;L.forEach((l,i)=>{const vis=[...l].slice(0,clamp(n-k,0,l.length)).join('');k+=l.length+1;x.fillText(vis,800,240+i*100)});if(t>tA+1.9){x.fillStyle='#ffc83d';x.font='130px "Noto Color Emoji"';x.fillText('🏆',800,560)}x.restore()}
}
// ------------------------------------------------------------ onboard computer UI (S4)
function uiScreen(x,w,h,t,a){lcd(x,w,h,a,null,'#3dff8b');x.save();x.globalAlpha=a;const G='#3dff8b';
 const pages=[[92.0,'КРЕСЛО',['Затем сидение','вставание','лежание','функция «забеременеть»']],[97.6,'МЕНЮ',['меню «Функции»','«Настройки»','«Браузер»','«Мои приложения»','«Игры»','«Контакты»','SIM']],
  [104.0,'КЛИМАТ',['Кондиционер','сплит','вентилятор','печка','автонагрев','грев']],[109.3,'СООБЩЕНИЯ',['доля','посылка','доставка','отчет','переданные','входящие','исходящие','мои папки','шаблоны','SMS-сообщения','электронной почты']]];
 let pi=0;pages.forEach((p,i)=>{if(t>=p[0])pi=i});const [p0,title,list]=pages[pi];const pin=E.oc(clamp((t-p0)/.35));
 x.fillStyle=G;x.font='700 50px M';x.textAlign='left';x.textBaseline='middle';x.fillText('X5·93  БОРТОВОЙ КОМПЬЮТЕР',60,70);x.textAlign='right';const cl=Math.floor(t);x.fillText(`${String(9+Math.floor(cl/60)%3).padStart(2,'0')}:${String(cl%60).padStart(2,'0')}`,w-60,70);x.fillRect(60,108,w-120,4);
 x.save();x.translate((1-pin)*120,0);x.globalAlpha=a*pin;x.textAlign='left';x.font='900 64px U';x.fillText(title,60,175);
 const items=list.map(n=>at(n));let cur=-1;items.forEach((o,i)=>{if(t>=o.a)cur=i});const many=list.length>7;const colW=many?(w-120)/2:w-120;const rowH=many?96:list.length>5?100:124;
 items.forEach((o,i)=>{if(t<o.a-.05)return;const col=many?Math.floor(i/6):0,row=many?i%6:i;const X=60+col*colW,Y=270+row*rowH;const k=E.oc(clamp((t-o.a)/.25));const sel=i===cur;
  x.save();x.globalAlpha=a*pin*k;if(sel){x.fillStyle=G;rr(x,X-10,Y-rowH/2+8,colW-30,rowH-16,14);x.fill()}x.font=`${many?54:66}px "Noto Color Emoji"`;x.fillText(o.e||'•',X+10,Y+4);
  const lab=o.t.replace(/^Затем /,'').replace(/^меню /,'').replace(/[«»]/g,'');const [nn,tt]=revealN(o,t);x.fillStyle=sel?'#05140c':G;x.font=`700 ${many?44:54}px M`;x.fillText([...lab].slice(0,Math.round(nn/tt*[...lab].length+.4)).join(''),X+(many?90:110),Y+4);
  if(pi===3){x.textAlign='right';x.font=`700 ${many?40:48}px M`;x.fillText(String(Math.round(clamp((t-o.a)/1.5)*(17+hash(i)*300))),X+colW-50,Y+4);x.textAlign='left'}x.restore()});
 // page specials
 if(pi===0&&t>T('функция «забеременеть»')){const b=Math.floor((t-T('функция «забеременеть»'))*4)%2;x.fillStyle=b?'#ff2e88':G;x.font='700 46px M';x.textAlign='right';x.fillText('⚠ ФУНКЦИЯ АКТИВНА',w-60,175)}
 if(pi===1&&t>T('«Игры»')){const gx=w-460,gy=300;x.strokeStyle=G;x.lineWidth=4;x.strokeRect(gx,gy,380,380);const L=14;for(let i=0;i<L;i++){const q=Math.floor((t-T('«Игры»'))*10)-i;const px=gx+20+((q*20)%340+340)%340,py=gy+180+Math.round(Math.sin(q*.3)*4)*20;x.fillStyle=G;x.fillRect(px,py,18,18)}x.fillRect(gx+300,gy+100,18,18)}
 if(pi===2){const fan=t>T('вентилятор');if(fan){x.save();x.translate(w-300,520);x.rotate(t*12);x.fillStyle=G;for(let i=0;i<4;i++){x.rotate(PI/2);x.beginPath();x.ellipse(0,-80,36,80,0,0,TAU);x.fill()}x.restore()}
  const temp=t<T('печка')?16:lerp(16,32,seg(t,T('печка'),T('грев')+.8));x.fillStyle=temp>24?'#ff7a1a':'#19d3ff';x.font='900 120px U';x.textAlign='right';x.fillText(temp.toFixed(0)+'°',w-90,250)
  if(t<T('печка')){for(let i=0;i<40;i++){const fy=((t*120+i*53)%560)+260;x.fillStyle='#bff';x.font='40px "Noto Color Emoji"';x.globalAlpha=a*.6;x.fillText('❄️',w-700+hash(i)*560,fy)}x.globalAlpha=a}}
 x.restore();x.restore()}
// ============================================================ 2D post & overlays
const glc=R.domElement;const acc=document.createElement('canvas');acc.width=W;acc.height=H;const ac=acc.getContext('2d');
const bl=document.createElement('canvas');bl.width=W/4;bl.height=H/4;const bx=bl.getContext('2d');
const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};const msk=mk(),mx=msk.getContext('2d');
function mbN(t){const fast=[[117.7,118.4],[159.85,160.85],[259.65,260.6],[91.1,91.8],[29.8,31.8],[51.6,52.6],[152.2,152.8],[196.2,196.9],[118.9,119.4]];return fast.some(([a,b])=>t>a&&t<b)?3:1}
function render3D(t){const _a=performance.now();update(t);const _b=performance.now();if(t>39.4&&t<46.8){const mir=[];for(const [i,gq] of SIGNS)if(gq.userData.st==='mirror'){gq.visible=false;mir.push(gq)}cubeCam.position.set(cam.position.x+4,cam.position.y,cam.position.z-18);cubeCam.update(R,scene);mir.forEach(m=>m.visible=true)}R.render(scene,cam);{const gl=R.getContext();const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}if(window.PROF){PROF.upd=(PROF.upd||0)+(_b-_a);PROF.gl=(PROF.gl||0)+(performance.now()-_b)}}
function post(t){// tilt-shift DOF: blurred top/bottom bands
 const ts=t>91.5&&t<117.8?.0:1;if(ts>0){bx.filter='blur(3px)';bx.drawImage(C,0,0,W/4,H/4);bx.filter='none';mx.globalCompositeOperation='source-over';mx.clearRect(0,0,W,H);mx.drawImage(bl,0,0,W,H);mx.globalCompositeOperation='destination-in';
  const gr=mx.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(0,0,0,.95)');gr.addColorStop(.26,'rgba(0,0,0,0)');gr.addColorStop(.78,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.85)');mx.fillStyle=gr;mx.fillRect(0,0,W,H);g.drawImage(msk,0,0)}
 if(t>91.5&&t<117.8){bx.filter='blur(4px)';bx.drawImage(C,0,0,W/4,H/4);bx.filter='none';mx.globalCompositeOperation='source-over';mx.clearRect(0,0,W,H);mx.drawImage(bl,0,0,W,H);mx.globalCompositeOperation='destination-in';
  const r=mx.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,'rgba(0,0,0,1)');mx.fillStyle=r;mx.fillRect(0,0,W,H);g.drawImage(msk,0,0)}
 // bloom-ish glow
 bx.filter='blur(6px)';bx.clearRect(0,0,W/4,H/4);bx.drawImage(C,0,0,W/4,H/4);bx.filter='none';g.save();g.globalCompositeOperation='screen';g.globalAlpha=.2;g.drawImage(bl,0,0,W,H);g.restore();
 // vignette
 const v=g.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*1.05);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=v;g.fillRect(0,0,W,H)}
function txt(s,X,Y,size,fam='900',f='U',fill='#fff',al='center'){g.font=`${fam} ${size}px ${f}`;g.textAlign=al;g.textBaseline='middle';g.fillStyle=fill;g.fillText(s,X,Y)}
function letters(s,X,Y,size,age,{f='U',w='900',fill='#fff',stag=.04,dur=.4,style='pop',stroke=null,al='center',exit=0}={}){if(age<0)return;g.save();g.font=`${w} ${size}px ${f}`;g.textBaseline='middle';const ch=[...s];const ws=ch.map(c=>g.measureText(c).width);const tot=ws.reduce((a,b)=>a+b,0);let cx=al==='center'?X-tot/2:X;
 ch.forEach((c,i)=>{const p=clamp((age-i*stag)/dur);if(p<=0){cx+=ws[i];return}let sc=1,dy=0,rot=0,a=clamp(p*3);if(style==='pop'){sc=E.ob(p);rot=(1-E.oc(p))*(i%2?.4:-.4)}else if(style==='slam'){sc=lerp(2.4,1,E.ob(clamp(p*1.2)))}else if(style==='drop'){dy=-(1-E.oe(p))*size}
  if(exit>0){const q=E.ic(clamp(exit*1.5-i*.03));dy-=q*size;a*=1-q}g.save();g.translate(cx+ws[i]/2,Y+dy);g.rotate(rot);g.scale(sc,sc);g.globalAlpha=a;if(stroke){g.lineWidth=size*.1;g.strokeStyle=stroke;g.lineJoin='round';g.strokeText(c,-ws[i]/2,0)}g.fillStyle=fill;g.fillText(c,-ws[i]/2,0);g.restore();cx+=ws[i]});g.restore()}
function overlay(t){
 // intro
 if(t<6.2){const vA=T('Внимание!');if(t>vA-.1&&t<3.3){const f=Math.floor(t*10)%2;g.save();g.globalCompositeOperation='screen';const r=g.createRadialGradient(f?W*.2:W*.8,H*.2,0,f?W*.2:W*.8,H*.2,W*.6);r.addColorStop(0,f?'rgba(255,30,60,.55)':'rgba(30,90,255,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,W,H);g.restore()}
  const ex=seg(t,5.3,5.75);letters('ВНИМАНИЕ!',W/2,H*.2,150,t-vA,{style:'slam',stag:.035,fill:'#ff2e88',exit:t>3.15?seg(t,3.1,3.4):0});
  const pA=at('Продается X5 93-го года');if(t>pA.w[0][1]){const a=t-pA.w[0][1];const sc=lerp(2.6,1,E.ob(clamp(a/.32)));g.save();g.translate(W/2,H*.2);g.rotate(-.07);g.scale(sc,sc);g.globalAlpha=clamp(a*6)*(1-ex);g.strokeStyle='#ff2e88';g.lineWidth=14;rr(g,-470,-92,940,184,20);g.stroke();txt('ПРОДАЁТСЯ',0,8,130,'900','U','#ff2e88');g.restore()}
  const xA=pA.w[1][1];if(t>xA){letters('X5',W*.5-340,H*.8,170,t-xA,{style:'drop',exit:ex});letters('93-го года',W*.5+250,H*.8,84,t-pA.w[2][1],{style:'pop',w:'700',fill:'#ffc83d',exit:ex})}}
 // HUD: listing + options counter
 const hud=seg(t,6,7)*(1-seg(t,292.3,292.6));if(hud>0){const n=ITEMS.filter(o=>o.a<=t&&!o.h&&o.a>5.5).length;g.save();g.globalAlpha=hud;g.fillStyle='rgba(8,6,24,.62)';rr(g,48,40,520,104,22);g.fill();g.fillStyle='#ff2e88';rr(g,48,40,14,104,6);g.fill();
  txt('ОБЪЯВЛЕНИЕ · X5 93',82,74,30,'700','U','#fff','left');txt('ОПЦИЙ В КОМПЛЕКТЕ:',82,116,24,'700','M','#b9b4d8','left');const bump=1+.25*Math.exp(-((t-(ITEMS.filter(o=>o.a<=t).slice(-1)[0]||{a:-9}).a)*9));g.save();g.translate(468,116);g.scale(bump,bump);txt(String(n),0,0,40,'900','U','#ffc83d','left');g.restore();g.restore()}
 // section lower-third
 const heads=ITEMS.filter(o=>o.h);let cur=null;for(const o of heads)if(t>=o.a)cur=o;
 // reboot glitch & boot screen & end card
 const rA=T('перезагрузить');if(t>rA+.15&&t<rA+1.1){const k=(t-rA-.15)/.95;for(let i=0;i<14;i++){const y=hash(i+Math.floor(t*30))*H,hh=10+hash(i*3+Math.floor(t*30))*60,dx=(hash(i*7+Math.floor(t*30))-.5)*200*k;g.drawImage(C,0,y,W,hh,dx,y,W,hh)}
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=.5*k;g.drawImage(C,12*k,0);g.restore();g.fillStyle=`rgba(0,0,0,${clamp((k-.6)/.4)})`;g.fillRect(0,0,W,H)}
 if(t>=rA+1.1){g.fillStyle='#000';g.fillRect(0,0,W,H);const bt=t-(rA+1.3);const L=['X5-93 BIOS v1.993  (C) Авторынок','','Проверка опций...','  карбюратор ........ OK','  балкон ............ OK','  функция «забеременеть» ... OK','  самонаводящаяся ракета ... OK','  четыре пьяные макаки ..... OK','  козявка ........... OK','',`Найдено опций: ${ITEMS.filter(o=>!o.h&&o.a>5.5).length}`,'Загрузка...'];
  const endA=297.3;if(t<endA+.3){g.save();g.globalAlpha=1-seg(t,endA,endA+.3);L.forEach((l,i)=>{const ap=i*.26;if(bt<ap)return;const n=Math.floor(clamp((bt-ap)/.25)*l.length);txt(l.slice(0,n),140,150+i*62,40,'700','M',i===0?'#fff':l.includes('OK')?'#3dff8b':'#c8c8c8','left')});
   if(Math.floor(t*3)%2)g.fillRect(140,150+L.length*62-20,24,40);g.restore()}}
}
function endCard(t){// 297.3+: car turntable
 const a=t-297.3;if(a<0)return false;
 car.position.set(0,0,0);car.rotation.set(0,PI*.2+a*.22,0);wheels.forEach(w=>w.userData.sp.rotation.x=0);shadow.position.set(0,.04,0);shadow.scale.setScalar(1);under.position.set(0,.065,0);under.material.opacity=1;underL.position.set(0,.35,0);shadow.material.opacity=.9;
 for(const [i,gq] of SIGNS){scene.remove(gq);SIGNS.delete(i)}hideHolos();[sunroof,dome,balcony,facade,tower,sky1,gas,disco,plane,bullet,conf,eqI,sparks].forEach(o=>o.visible=false);discs.forEach(d=>d.visible=false);herd.forEach(h=>h.visible=false);cloths.forEach(c=>c.visible=false);balloons.forEach(b=>b.visible=false);flames.forEach(f=>f.visible=false);muzzle.forEach(m=>m.visible=false);smokes.forEach(s=>s.visible=false);flagBands.forEach(f=>f.visible=false);
 for(let i=0;i<NPART;i++)partP[i*3+1]=-999;partG.attributes.position.needsUpdate=true;setRoad('asphalt');road.position.set(0,0,-80);
 headMat.color.setRGB(4,3.8,3.4);beams.forEach(b=>b.material.opacity=.42);headL.forEach((l,i)=>{l.intensity=170});paint.color.set(0x0a0b10);paint.metalness=.65;paint.roughness=.3;hood.visible=false;engineGlow.material.opacity=0;
 const d=lerp(9.5,8.4,E.oc(clamp(a/2.7)));cam.position.set(-d*.72,1.35,-d*.68);cam.fov=30;cam.updateProjectionMatrix();cam.up.set(0,1,0);cam.lookAt(0,.9,0);
 sky.position.set(0,0,0);stars.position.set(0,0,0);moon.position.set(-420,260,-1200);glit.position.set(-160,.08,-700);ground.position.set(0,-.02,0);sea.position.z=0;lampL.forEach((l,i)=>{l.position.set(i?6.6:-6.6,7.4,i?-4:4);l.intensity=70});
 R.render(scene,cam);g.drawImage(glc,0,0);post(t);const k=seg(t,297.3,297.9,E.oc);g.fillStyle=`rgba(0,0,0,${1-k})`;g.fillRect(0,0,W,H);
 letters('ПРОДАЁТСЯ',W*.5,H*.14,120,a-.4,{style:'slam',fill:'#ff2e88'});letters('X5 · 93-го года · все опции',W*.5,H*.82,46,a-.9,{w:'700',fill:'#fff',stag:.02});letters('Торг уместен.',W*.5,H*.89,38,a-1.5,{f:'M',w:'700',fill:'#ffc83d',stag:.03});
 const f=seg(t,299.3,300,E.ic);if(f>0){g.fillStyle=`rgba(0,0,0,${f})`;g.fillRect(0,0,W,H)}return true}
function grain(t){g.save();g.globalAlpha=.05;g.globalCompositeOperation='overlay';const s=Math.floor(t*60);for(let i=0;i<220;i++){g.fillStyle=hash(i+s)>.5?'#fff':'#000';g.fillRect(hash(i*3+s)*W,hash(i*7+s)*H,3,3)}g.restore()}
function frame(t){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(t>=297.3){endCard(t);grain(t);return 1}
 const n=mbN(t);if(n===1){render3D(t);const _d=performance.now();g.drawImage(glc,0,0);if(window.PROF)PROF.draw=performance.now()-_d}else{const sh=1/60*.9;ac.clearRect(0,0,W,H);for(let i=0;i<n;i++){render3D(t-sh*i/(n-1)+sh/2);ac.globalAlpha=1/(i+1);ac.drawImage(glc,0,0)}ac.globalAlpha=1;render3D(t);g.drawImage(acc,0,0)}
 const _p=performance.now();post(t);overlay(t);grain(t);if(window.PROF)PROF.post=performance.now()-_p;return 1}
window.frame=frame;window.X5={scene,R,cam,update,sea,sky,ground,road,bld,stars,parts,SIGNS,glit,walkL,walkR,car};window.DBG={sAt,vAt,ITEMS};
window.ready=(async()=>{for(const f of ['900 40px U','700 40px U','700 40px O','400 40px I','700 40px I','800 40px I','700 40px M'])await document.fonts.load(f,'АБВЁЩ abc 123');await document.fonts.load('40px "Noto Color Emoji"','🐎🫏🪩');await document.fonts.ready;return true})();
const au=document.getElementById('au'),seek=document.getElementById('seek'),tc=document.getElementById('tc');let playing=false;
function tick(){if(!playing)return;const t=au.currentTime;frame(t);seek.value=t;tc.textContent=t.toFixed(2);if(t>=TOTAL||au.paused){playing=false;return}requestAnimationFrame(tick)}
document.getElementById('play').onclick=()=>{if(playing){playing=false;au.pause();return}playing=true;au.currentTime=+seek.value;au.play().then(tick).catch(()=>{playing=false})};
seek.oninput=()=>{const t=+seek.value;tc.textContent=t.toFixed(2);frame(t)};
const q=new URLSearchParams(location.search);window.ready.then(()=>{if(!q.has('export'))frame(+(q.get('t')||0))});
