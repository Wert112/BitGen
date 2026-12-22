
import * as THREE from 'three';
export {THREE};
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {GLTFExporter} from './vendor/GLTFExporter.js';

const W=1920,H=1080;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:false});
renderer.setSize(W,H);renderer.setPixelRatio(1);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;

const scene=new THREE.Scene();scene.background=new THREE.Color(0x000000);
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
const camera=new THREE.PerspectiveCamera(26,W/H,.1,100);

// ---------- variants ----------
const VARIANTS={
 A:{name:'Сапожок',legTop:2.15,stripes:[['#ff4f93',.72,.06]],straps:[{x:-.2,tilt:-.3,w:.32},{x:.62,tilt:.3,w:.32}],heel:true,strap:'#ff4f93',poms:[[.62,.3],[-.2,-.3]]},
 B:{name:'Классика',legTop:1.3,stripes:[['#ff4f93',.55,.1]],straps:[{x:-.25,tilt:-.12,w:.5},{x:.6,tilt:.12,w:.5}],heel:true,strap:'#ff4f93',poms:[[.6,.12],[-.25,-.12]]},
 C:{name:'Слайды',legTop:2.35,stripes:[['#ff4f93',.72,.05],['#a259ff',.81,.05]],straps:[{x:.32,tilt:0,w:.95}],heel:false,strap:'#ff4f93',poms:[[.05,0],[.6,0]]},
 D:{name:'Трекинг',legTop:1.75,stripes:[['#ff4f93',.7,.07]],straps:[{x:-.25,tilt:0,w:.3},{x:.4,tilt:.45,w:.3},{x:.95,tilt:-.45,w:.3}],heel:true,strap:'#34343c',poms:[[.4,.45],[.95,-.45]]},
};

// ---------- helpers ----------
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=t=>t*t*(3-2*t);
function gridGeo(N,M,fn){ // fn(u,v)->[x,y,z]; u along, v around (0..1)
 const pos=[],uv=[],idx=[];
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const u=i/N,v=j/M;pos.push(...fn(u,v));uv.push(v,u)}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}

// footprint outline (x along foot, z across)
function footprint(n=96){const pts=[];for(let i=0;i<n;i++){const th=i/n*Math.PI*2,c=Math.cos(th),s=Math.sin(th);
 const x=1.62*Math.sign(c)*Math.abs(c)**.72;const w=lerp(.52,.72,clamp((x+1.6)/3.2))*(x>1.05?lerp(1,.78,(x-1.05)/.57):1);
 let z=w*Math.sign(s)*Math.abs(s)**.62;if(s<0&&x>-.5&&x<.7)z*=.9;pts.push(new THREE.Vector2(x,z))}return pts}
function slab(pts,y0,h,mat,k=1,bevel=.03){const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p.x*k,-p.y*k)));
 const g=new THREE.ExtrudeGeometry(sh,{depth:h-bevel*2,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4,curveSegments:64});
 g.rotateX(-Math.PI/2);g.translate(0,y0+bevel,0);const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}

// ---------- foot cross-section ----------
const BED=.36; // footbed top
function footSec(x){ // returns center y, half-height, half-width for the sock foot at x
 const p=clamp((1.4-x)/2.72); // 0 toe -> 1 heel
 let e=1;if(p<.2)e=Math.sqrt(1-((.2-p)/.2)**2);if(p>.9)e=Math.sqrt(1-((p-.9)/.1)**2);
 const hz=lerp(.3,.34,p)*e,hy=lerp(.24,.33,sm(p))*e;return{yc:BED+hy*.82,hy,hz,e}}
function footGeo(){return gridGeo(90,48,(u,v)=>{const x=lerp(1.4,-1.32,u);const s=footSec(x);const th=v*Math.PI*2;const sn=Math.sin(th),cs=Math.cos(th);
 const yy=sn<0?sn*.82:sn;return[x,s.yc+s.hy*yy,s.hz*cs]})}
function legGeo(top){const x0=-.98;return gridGeo(80,48,(u,v)=>{const y=lerp(.72,top,u);const th=v*Math.PI*2;
 const ank=Math.exp(-(((y-1.05)/.35)**2));let r=lerp(.35,.325,sm(clamp((y-.72)/.4)))-ank*.03+(y>top-.5?.01:0);
 const bx=0;return[x0+bx+Math.cos(th)*r,y,Math.sin(th)*r]})}

// ---------- materials ----------
function sockTex(V){return canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#f4f3f6';g.fillRect(0,0,w,h);
 for(const [c,at,hh] of V.stripes){g.fillStyle=c;g.fillRect(0,h*(1-at-hh),w,h*hh)}},true)}
function knitBump(){return canvasTex(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);const R=rng(3);
 for(let x=0;x<w;x+=4){g.fillStyle=`rgba(255,255,255,${.25+R()*.1})`;g.fillRect(x,0,2,h)}
 for(let i=0;i<9000;i++){g.fillStyle=R()<.5?'rgba(0,0,0,.12)':'rgba(255,255,255,.12)';g.fillRect(R()*w,R()*h,2,3)}},false)}
const BUMP=knitBump();BUMP.repeat.set(10,6);
function sockMat(map){return new THREE.MeshPhysicalMaterial({color:0xffffff,map,roughness:.88,sheen:1,sheenRoughness:.45,sheenColor:new THREE.Color(0xffffff),bumpMap:BUMP,bumpScale:.6})}
const M={
 out:new THREE.MeshPhysicalMaterial({color:0x2a2a30,roughness:.75}),
 mid:new THREE.MeshPhysicalMaterial({color:0xe9e9ee,roughness:.6,clearcoat:.15}),
 bed:new THREE.MeshPhysicalMaterial({color:0x3b3b44,roughness:.9}),
 inner:new THREE.MeshStandardMaterial({color:0x2a2830,roughness:1,side:THREE.BackSide}),
 pom:new THREE.MeshPhysicalMaterial({color:0xff3d8b,roughness:.25,clearcoat:1,clearcoatRoughness:.1,sheen:.4,sheenColor:new THREE.Color(0xffc0dc)}),
};
function strapMat(c){return new THREE.MeshPhysicalMaterial({color:new THREE.Color(c),roughness:.42,clearcoat:.35,clearcoatRoughness:.3})}

// flat ribbon over the foot at x, tilted around y by tilt, width w
function strapGeo(x,tilt,w,th=.07){const s=footSec(x);const N=60;const P=[],Nn=[];
 const hz=s.hz+.035,hy=s.hy+.035,edge=.66;
 for(let i=0;i<=N;i++){const t=i/N;let y,z,nz,ny;
  const a0=.08,a1=.92; // ends go down to the sole edge
  if(t<a0||t>a1){const k=t<a0?t/a0:(1-t)/(1-a1);const sg=t<a0?-1:1;z=sg*lerp(edge,hz,k);y=lerp(BED+.01,s.yc,k);nz=sg;ny=.15}
  else{const q=(t-a0)/(a1-a0);const ang=Math.PI*(1-q);z=Math.cos(ang)*hz;y=s.yc+Math.sin(ang)*hy;nz=Math.cos(ang)/hz;ny=Math.sin(ang)/hy}
  const L=Math.hypot(nz,ny);P.push([z,y]);Nn.push([nz/L,ny/L])}
 const pos=[],idx=[];const X=(xx,z)=>x+xx+z*tilt;
 // 4 verts per sample: outer-left, outer-right, inner-left, inner-right
 P.forEach(([z,y],i)=>{const [nz,ny]=Nn[i];for(const [o,sx] of [[1,-1],[1,1],[0,-1],[0,1]]){const zz=z+nz*th*o,yy=y+ny*th*o;pos.push(X(sx*w/2,zz),yy,zz)}});
 for(let i=0;i<N;i++){const a=i*4,b=a+4;const q=(p0,p1,p2,p3)=>idx.push(p0,p1,p2,p1,p3,p2);
  q(a,a+1,b,b+1);q(a+3,a+2,b+3,b+2);q(a+2,a,b+2,b);q(a+1,a+3,b+1,b+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
function pomPos(x,tilt){const s=footSec(x);return new THREE.Vector3(x,s.yc+s.hy+.035+.07+.1,0)}

function heelGeo(top){const y=.78,cx=-1.0,r=.42,w=.13,th=.06;return gridGeo(64,4,(u,v)=>{const a=u*Math.PI*2;const k=[[1,-1],[1,1],[0,1],[0,-1],[1,-1]][Math.round(v*4)];const rr=r+k[0]*th;return[cx+Math.cos(a)*rr,y+k[1]*w/2-Math.cos(a)*.08,Math.sin(a)*rr]})}

// ---------- build ----------
function build(key){const V=VARIANTS[key];const G=new THREE.Group();G.name='NoskoSandal_'+key;
 const fp=footprint();
 G.add(slab(fp,0,.13,M.out,1.0,.035));G.add(slab(fp,.12,.2,M.mid,.985,.04));G.add(slab(fp,.315,.05,M.bed,.93,.02));
 const smap=sockTex(V);
 const foot=new THREE.Mesh(footGeo(),sockMat(new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=4;const g=c.getContext('2d');g.fillStyle='#f4f3f6';g.fillRect(0,0,4,4);return c})())));
 foot.material.map.colorSpace=THREE.SRGBColorSpace;foot.castShadow=foot.receiveShadow=true;foot.name='sock_foot';G.add(foot);
 const legM=sockMat(smap);const leg=new THREE.Mesh(legGeo(V.legTop),legM);leg.castShadow=leg.receiveShadow=true;leg.name='sock_leg';G.add(leg);
 // opening
 const lip=new THREE.Mesh(new THREE.TorusGeometry(.333,.022,12,64),sockMat(null));lip.rotation.x=Math.PI/2;lip.position.set(-.98,V.legTop,0);G.add(lip);
 const inner=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.5,48,1,true),M.inner);inner.position.set(-.98,V.legTop-.25,0);G.add(inner);
 const cap=new THREE.Mesh(new THREE.CircleGeometry(.31,48),new THREE.MeshStandardMaterial({color:0x18171c,roughness:1}));cap.rotation.x=-Math.PI/2;cap.position.set(-.98,V.legTop-.48,0);G.add(cap);
 const sm_=strapMat(V.strap);
 V.straps.forEach((s,i)=>{const m=new THREE.Mesh(strapGeo(s.x,s.tilt,s.w),sm_);m.castShadow=true;m.name='strap_'+i;G.add(m)});
 if(V.heel){const h=new THREE.Mesh(heelGeo(),sm_);h.castShadow=true;h.name='heel_strap';G.add(h)}
 V.poms.forEach(([x,t],i)=>{const p=new THREE.Mesh(new THREE.SphereGeometry(.13,48,32),M.pom);p.position.copy(pomPos(x,t));p.castShadow=true;p.name='pompom_'+i;G.add(p)});
 return G}

// ---------- stage ----------
const floor=new THREE.Mesh(new THREE.CircleGeometry(30,96),new THREE.ShaderMaterial({transparent:true,depthWrite:true,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec3 w;uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,.86);}'}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.001;floor.receiveShadow=true;scene.add(floor);
const shadowCatcher=new THREE.Mesh(new THREE.CircleGeometry(30,64),new THREE.ShadowMaterial({opacity:.55,depthWrite:false}));shadowCatcher.rotation.x=-Math.PI/2;shadowCatcher.position.y=.002;shadowCatcher.receiveShadow=true;scene.add(shadowCatcher);
const key=new THREE.SpotLight(0xffffff,60,0,.5,.9,1.6);key.position.set(-3,7,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=4;key.shadow.bias=-.0004;scene.add(key);scene.add(key.target);
const rim=new THREE.DirectionalLight(0xc9a2ff,2.2);rim.position.set(2,3,-6);scene.add(rim);
const rim2=new THREE.DirectionalLight(0xff9cc8,1.2);rim2.position.set(-6,2,-3);scene.add(rim2);
const fill=new THREE.DirectionalLight(0xffffff,.5);fill.position.set(5,2,4);scene.add(fill);
// soft spotlight glow on the back
const glow=new THREE.Mesh(new THREE.PlaneGeometry(40,20),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){float d=length((v-vec2(.5,.38))*vec2(2.,1.));gl_FragColor=vec4(vec3(.42,.36,.5)*.22*smoothstep(.55,0.,d),1.);}'}));
glow.position.set(0,5,-9);

let model=null,mirror=null;
function setVariant(k){if(model){scene.remove(model);scene.remove(mirror)}model=build(k);scene.add(model);
 mirror=model.clone();mirror.scale.y=-1;mirror.traverse(o=>{o.castShadow=false});mirror.position.y=-.002;scene.add(mirror);
 floor.renderOrder=1;}

function both(fn){if(model)fn(model);if(mirror)fn(mirror)}
export function setStage(m){const st=m!=='clear';floor.visible=st;if(mirror)mirror.visible=st;scene.background=st?new THREE.Color(0):null;renderer.setClearColor(0,st?1:0);shadowCatcher.material.opacity=st?.55:.4}
export function setPose({ry=0,x=0,z=0,y=0,s=1,sq=1,rz=0,rx=0,pom=1,strap=null,variant='C'}={}){if(!model||model.name!=='NoskoSandal_'+variant)setVariant(variant);
 const sx=s/Math.sqrt(sq);both(o=>{o.rotation.set(o===mirror?-rx:rx,ry,o===mirror?-rz:rz);o.position.x=x;o.position.z=z;o.scale.set(sx,(o===mirror?-1:1)*s*sq,sx);o.position.y=o===mirror?-.002-y:y;o.children.forEach(c=>{if(c.name.startsWith('pompom')){c.scale.setScalar(pom)}})});
 if(strap)model.getObjectByName('strap_0').material.color.set(strap)}
export function shoot({az=-.75,el=.3,dist=10,target=[0,.95,0],fov=24,roll=0}={}){camera.fov=fov;camera.updateProjectionMatrix();const t=new THREE.Vector3(...target);
 camera.position.set(t.x+dist*Math.cos(el)*Math.sin(az),t.y+dist*Math.sin(el),t.z+dist*Math.cos(el)*Math.cos(az));camera.up.set(Math.sin(roll),Math.cos(roll),0);camera.lookAt(t)}
export function draw(){renderer.render(scene,camera);return renderer.domElement}
export function project(local){const v=new THREE.Vector3(...local);model.localToWorld(v);v.project(camera);return{x:(v.x+1)/2*W,y:(1-v.y)/2*H,z:v.z}}
export function setWire(on){for(const k in M){if(M[k]&&'wireframe' in M[k])M[k].wireframe=on}}
export const lights={key,rim,rim2,fill,glow};
export {renderer,scene,camera,build,setVariant,VARIANTS,floor};
export const renderView=({variant='C',az=-.75,el=.3,dist=10,ry=0,target=[0,.95,0],fov=24}={})=>{if(!model||model.name!=='NoskoSandal_'+variant)setVariant(variant);
 model.rotation.y=ry;mirror.rotation.y=ry;camera.fov=fov;camera.updateProjectionMatrix();
 const t=new THREE.Vector3(...target);camera.position.set(t.x+dist*Math.cos(el)*Math.sin(az),t.y+dist*Math.sin(el),t.z+dist*Math.cos(el)*Math.cos(az));camera.lookAt(t);
 renderer.render(scene,camera);return 1};
export const exportGLB=async variant=>{const g=build(variant);const ex=new GLTFExporter();const buf=await ex.parseAsync(g,{binary:true});
 let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};

