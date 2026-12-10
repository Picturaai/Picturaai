const {default:puppeteer}=await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2] || '.');
const chrome=process.env.CHROMIUM_EXECUTABLE_PATH;
if(!chrome)throw new Error('Set CHROMIUM_EXECUTABLE_PATH to your Chromium executable.');
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--allow-file-access-from-files']});
try{
 const page=await browser.newPage();await page.setViewport({width:1920,height:1080});
 const htmlPath=path.join(root,'desktop/index.html');
 await page.goto(pathToFileURL(htmlPath).href);await page.evaluate(()=>document.fonts.ready);
 const samples=[];
 for(let f=0;f<120;f++){
  const t=f/30;
  samples.push(await page.evaluate(t=>{window.__timelines.pictura.time(t,false);const right=Math.max(...[...document.querySelectorAll('.intro h1 span')].map(e=>e.getBoundingClientRect().right));const left=Math.min(...[...document.querySelectorAll('.intro .artcard')].map(e=>e.getBoundingClientRect().left));return{t,textRight:right,cardLeft:left,gap:left-right};},t));
 }
 const result={minimumGapPx:Math.min(...samples.map(s=>s.gap)),requiredGapPx:64,sampleCount:samples.length,sampledFrom:0,sampledTo:119/30,fps:30,compositionSha256:createHash('sha256').update(fs.readFileSync(htmlPath)).digest('hex')};
 fs.writeFileSync(path.join(root,'title-clearance.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({minimumGapPx:result.minimumGapPx,requiredGapPx:64}));
 if(result.minimumGapPx<64)process.exitCode=1;
}finally{await browser.close();}
