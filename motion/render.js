// usage: node render.js stills out_dir t1 t2 ...   |   node render.js video out.mp4 start end [fps] [sub]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const root=__dirname;const types={'.html':'text/html','.woff2':'font/woff2','.m4a':'audio/mp4','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
 const browser=await chromium.launch({args:['--disable-gpu-vsync','--disable-frame-rate-limit','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:1920,height:1080}});
 page.on('pageerror',e=>console.error('PAGEERR',e.message));page.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text())});
 await page.goto(`http://localhost:${port}/${process.env.PAGE||'index.html'}?export=1`);await page.waitForFunction('window.frame&&window.ready',null,{timeout:120000});await page.evaluate(()=>window.ready);
 const [mode,out,...rest]=process.argv.slice(2);
 const grab=async(t,sub)=>{const b64=await page.evaluate(([t,sub])=>{frame(t,sub);return document.getElementById('c').toDataURL('image/jpeg',.93).split(',')[1]},[t,sub]);return Buffer.from(b64,'base64')};
 if(mode==='stills'){fs.mkdirSync(out,{recursive:true});for(const t of rest){fs.writeFileSync(path.join(out,`f_${(+t).toFixed(2).padStart(6,'0')}.jpg`),await grab(+t,3))}}
 else{const [a,b,fps='60',sub='4']=rest;const F=+fps,N=Math.round((+b-+a)*F);
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-r',fps,out],{stdio:['pipe','inherit','inherit']});
  const t0=Date.now();for(let i=0;i<N;i++){const buf=await grab(+a+i/F,+sub);if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%120===0)console.log(`${out} ${i}/${N} ${((Date.now()-t0)/1000).toFixed(0)}s`)}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));}
 await browser.close();srv.close();})();
