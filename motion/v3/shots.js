const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200);r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto(`http://localhost:${srv.address().port}/v3/styleframes.html`);const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
for(const k of (process.argv[3]||'K1,K2,K3,K4,K5,K6,K7,K8').split(',')){await pg.evaluate(k=>draw(k),k);await (await pg.$('#c')).screenshot({path:path.join(out,k+'.png')})}await b.close();srv.close()})();
