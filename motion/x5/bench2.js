const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const types={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2'};const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1920,height:1080}});await pg.goto(`http://localhost:${srv.address().port}/x5/index.html?export=1`);await pg.waitForFunction('window.frame&&window.ready');await pg.evaluate(()=>window.ready);
const res=await pg.evaluate(()=>{const X=X5;const gl=X.R.getContext();const px=new Uint8Array(4);const tm=()=>{const a=performance.now();X.R.render(X.scene,X.cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return (performance.now()-a)|0};
 frame(60);X.update(60.02);tm();const out=['base '+tm()];
 const tests={sea:[X.sea],sky:[X.sky],ground:[X.ground],road:[X.road],city:[X.bld],stars:[X.stars],parts:[X.parts],glit:[X.glit],walks:[X.walkL,X.walkR],car:[X.car],signs:[...X.SIGNS.values()]};
 for(const k in tests){tests[k].forEach(o=>o.visible=false);out.push(k+' '+tm());tests[k].forEach(o=>o.visible=true)}
 const all=X.scene.children.slice();all.forEach(o=>o.userData._v=o.visible);all.forEach(o=>o.visible=false);out.push('empty '+tm());
 // add back one by one cumulative
 for(const o of all){o.visible=o.userData._v;}
 X.R.setPixelRatio(.5);out.push('half '+tm());X.R.setPixelRatio(1);
 return out.join(' | ')});console.log(res);await b.close();srv.close()})();
