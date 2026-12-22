// node v4/shots.js <outdir> '<json array of views>' [glbVariants]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const MT={'.js':'text/javascript','.html':'text/html','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':MT[path.extname(p)]||'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1920,height:1080}});
pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('CON',m.text())});
await pg.goto(`http://localhost:${srv.address().port}/v4/${process.env.PG||"model.html"}`);await pg.waitForFunction('window.ready',null,{timeout:60000});
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});const views=JSON.parse(process.argv[3]||'[{"name":"C"}]');
for(const v of views){const t=Date.now();await pg.evaluate(v=>render(v),v);await (await pg.$('canvas')).screenshot({path:path.join(out,(v.name||v.variant)+'.png')});console.log(v.name,Date.now()-t,'ms')}
for(const k of (process.argv[4]||'').split(',').filter(Boolean)){const s=await pg.evaluate(k=>exportGLB(k),k);fs.writeFileSync(path.join(out,`noskosandal_${k}.glb`),Buffer.from(s,'base64'));console.log('glb',k)}
await b.close();srv.close()})();
