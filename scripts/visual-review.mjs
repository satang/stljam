// Run with Node 24 and playwright-core installed for development.
// STLJAM_PLAYWRIGHT may point to its index.mjs; STLJAM_BROWSER may select a Chromium executable.
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Store } from '../src/server/store.mjs';
import { makeServer } from '../src/server/api.mjs';
import { runDemo } from './demo.mjs';

const { chromium } = await import(process.env.STLJAM_PLAYWRIGHT
  ? pathToFileURL(resolve(process.env.STLJAM_PLAYWRIGHT)).href : 'playwright-core');
const output = await mkdtemp(join(tmpdir(), 'stljam-visual-'));
const data = join(output, 'data');
await mkdir(data);
const db = new Store(data);
const server = makeServer(db);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
const shots = [];
const errors = [];

async function screenshot(page, name) {
  const path = join(output, name + '.png');
  await page.screenshot({ path });
  shots.push(path);
}

function makeScene(id, templates, count, versions) {
  const parts = Array.from({ length: count }, (_, i) => {
    const source = templates[i % templates.length];
    const transform = [...source.transform];
    transform[12] += Math.floor(i / 3) % 4 * 25;
    transform[13] += Math.floor(i / 12) * 25;
    const group = count > 3 ? ['Transmission', 'Assembly ' + Math.floor(i / 6), 'Fasteners'] : [];
    const label = count > 3 ? 'Soporte lateral del conjunto de transmisión con despeje superior · ' + (i + 1) : source.label;
    return { ...source, id: 'part-' + i, label, group, transform };
  });
  for (let n = 1; n <= versions; n++) {
    const model = { parts: parts.map((part,i) => {
      const transform = [...part.transform];
      if (i % 3 === 0) transform[12] += n*.25;
      return {...part, transform};
    }) };
    db.publish({projectId:id, title: count > 3 ? 'Ensamble de prueba · Soportes de transmisión y anclajes ajustados' : id,
      baseVersion:n-1, model, requestId:id+'-v'+n, note:count > 3 ? 'Revisión de holguras y fijaciones. '.repeat(5) : 'Model preview'});
  }
  return parts;
}

async function checkLayout(id, count, versions, layout) {
  const [name,width,height] = layout;
  const page = await browser.newPage({viewport:{width,height},locale:'es-AR',hasTouch:name==='mobile'});
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  page.on('pageerror', e => errors.push(e.message));
  const path = '/review/' + id;
  const key = 'stljam:view:' + id + ':' + versions;
  await page.goto(base + path);
  await page.locator('#dimensions').filter({hasText:'mm'}).waitFor();
  await page.waitForFunction(k => localStorage.getItem(k), key);
  if (count > 1) {
    await page.addInitScript(({key,count,id}) => {
      const saved = JSON.parse(localStorage.getItem(key));
      const marks = Array.from({length:count > 3 ? 7 : 2}, (_,i) => ({
        kind:'region', outline:[[0,0,0],[2,0,0],[2,2,0],[0,2,0]],
        parts:Array.from({length:count > 3 ? 3 : 1}, (_,j)=>({partId:'part-'+((i*(count > 3 ? 3 : 1)+j)%count),points:[[i,j,0]]}))
      }));
      if (count > 3) saved.expanded = [['Transmission'],['Transmission','Assembly 0'],['Transmission','Assembly 0','Fasteners']].map(path=>JSON.stringify(path));
      saved.target={kind:'group',marks};
      saved.draftDrawings=Array.from({length:count > 3 ? 4 : 1}, (_,i)=>({
        view:{...saved.view, zoom:saved.view.zoom*(1+i*.12)},
        drawing:[{kind:'arrow',points:[[-.36,.21],[-.16,.11]],surface:[null,null]}]
      }));
      localStorage.setItem(key,JSON.stringify(saved));
      localStorage.setItem('stljam:pinned:'+id,JSON.stringify(Array.from({length:count > 3 ? 8 : 2},(_,i)=>'part-'+i)));
    },{key,count,id});
    await page.reload();
    await page.locator('#target-parts summary').waitFor();
    if (count > 3) {
      assert.equal(await page.locator('#drawing-count').innerText(),'4 vistas');
      assert.match(await page.locator('#target').innerText(),/7 marcas/);
      await page.click('#compare');
      await page.click('#section');
    }
  }
  await page.click('#draw');
  if (count > 3 && name === 'desktop') {
    const box = await page.locator('#comparison').boundingBox();
    const before = await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).view.position,key);
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down({button:'right'});
    await page.mouse.move(box.x+box.width/2+35,box.y+box.height/2,{steps:6});
    await page.mouse.up({button:'right'});
    await page.waitForFunction(({key,before}) => JSON.parse(localStorage.getItem(key)).view.position.some((v,i)=>Math.abs(v-before[i])>.1), {key,before});
  }
  if (name === 'mobile') await page.locator('#viewport').scrollIntoViewIfNeeded();
  assert(await page.locator('.camera-help').isVisible());
  async function checkBounds() {
    const metrics = await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      stream:document.querySelector('#review-stream').clientHeight,
      comment:document.querySelector('#comment').getBoundingClientRect().width,
      dock:document.querySelector('#compose-dock').getBoundingClientRect().bottom,
      height:innerHeight
    }));
    assert(metrics.overflow <= 1, id+' '+name+' horizontal overflow '+metrics.overflow);
    assert(metrics.stream >= 95 && metrics.comment >= 150, JSON.stringify(metrics));
    if(name !== 'mobile') assert(metrics.dock <= metrics.height+1);
  }
  await checkBounds();
  await screenshot(page,id+'-'+name);
  if (count > 1) {
    await page.click('#target-parts summary');
    assert.equal(await page.locator('#target-parts li').count(),count > 3 ? 21 : 2);
    await checkBounds();
    await page.locator('#comment').focus();
    await screenshot(page,id+'-'+name+'-details');
  }
  await page.close();
}

async function checkNavigation() {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const key = 'stljam:view:gearbox-demo:1';
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base+'/review/gearbox-demo');
  await page.waitForFunction(k => localStorage.getItem(k), key);
  const view = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)).view, key);
  async function gesture(selector, button, shift = false) {
    const box = await page.locator(selector).boundingBox();
    const x = box.x + box.width*.5, y = box.y + box.height*.5;
    if (shift) await page.keyboard.down('Shift');
    await page.mouse.move(x,y);
    await page.mouse.down({button});
    await page.mouse.move(x+12,y+6,{steps:4});
    await page.mouse.up({button});
    if (shift) await page.keyboard.up('Shift');
  }
  for (const tool of [null,'#pin','#measure','#region','#paint','#erase-paint','#draw','#draw-arrow','#draw-orbit']) {
    if (tool === '#erase-paint') await gesture('#viewport','left');
    if (tool) await page.click(tool);
    const before = await view();
    await gesture('#viewport','right');
    await page.waitForFunction(({key,before}) => JSON.stringify(JSON.parse(localStorage.getItem(key)).view.position)!==JSON.stringify(before.position),{key,before});
    const orbited = await view();
    assert(orbited.center.every((n,i)=>Math.abs(n-before.center[i]) < 1e-6), 'Orbit in ' + tool);
    await gesture('#viewport','right',true);
    await page.waitForFunction(({key,orbited}) => JSON.stringify(JSON.parse(localStorage.getItem(key)).view.center)!==JSON.stringify(orbited.center),{key,orbited});
    const panned = await view();
    assert(panned.position.every((n,i)=>Math.abs((n-panned.center[i])-(orbited.position[i]-orbited.center[i]))<1e-6), 'Pan in '+tool);
    await page.mouse.wheel(0,-35);
    await page.waitForFunction(({key,panned})=>JSON.parse(localStorage.getItem(key)).view.zoom!==panned.zoom,{key,panned});
  }
  await page.close();
}

async function checkArrow() {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto(base+'/review/gearbox-demo');
  await page.locator('#dimensions').filter({hasText:'mm'}).waitFor();
  await page.click('#draw');
  await page.click('#draw-arrow');
  const v = await page.locator('#viewport').boundingBox();
  async function drag(x,y,dx,dy,button) {
    await page.mouse.move(v.x+v.width*x,v.y+v.height*y);
    await page.mouse.down({button});
    await page.mouse.move(v.x+v.width*x+dx,v.y+v.height*y+dy,{steps:8});
    await page.mouse.up({button});
  }
  await drag(.08,.1,60,24,'left');
  await drag(.5,.5,65,18,'right');
  const overlayPixelCount = () => page.locator('#viewport .markup-overlay').evaluate(el=>{
    const bytes=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
    let n=0; for(let i=3;i<bytes.length;i+=4) if(bytes[i]) n++;
    return n;
  });
  assert(await overlayPixelCount()>50,'The free arrow disappeared after orbit');
  await page.keyboard.down('Shift'); await drag(.5,.5,14,8,'right'); await page.keyboard.up('Shift');
  await drag(.5,.5,25,8,'left');
  await drag(.1,.1,v.width*.4,v.height*.4,'left');
  await page.click('#draw-pencil');
  await drag(.5,.5,-25,-8,'left');
  await page.fill('#comment','Wind direction and load');
  await page.click('#add-comment');
  await page.locator('.comment-card').waitFor();
  const c = db.review('gearbox-demo').comments.at(-1);
  assert.deepEqual(c.drawing[0].surface,[null,null]);
  assert.equal(c.drawing[0].worldPoints.length,2);
  assert.equal(c.drawingViews.length,1);
  assert(c.drawingViews[0].drawing[0].surface.every(Boolean));
  assert.equal(c.drawingViews[0].drawing[1].surface.filter(Boolean).length,1);
  assert(c.drawingViews[0].drawing[2].surface.filter(Boolean).length > 2);
  await page.reload();
  await page.locator('.comment-open').click();
  await drag(.5,.5,30,8,'right');
  assert(await overlayPixelCount()>50);
  await page.locator('.annotation-eye').click();
  assert.equal(await overlayPixelCount(),0);
  await page.close();
}

try {
  browser = await chromium.launch({executablePath:process.env.STLJAM_BROWSER, args:['--enable-unsafe-swiftshader']});
  await runDemo(base,data);
  const templates=db.review('gearbox-demo').versions[0].model.parts;
  for(const [id,count,versions] of [['small',1,1],['normal',3,2],['large',24,7]]) {
    const parts=makeScene(id,templates,count,versions);
    if(count>1) {
      const preview = await browser.newPage();
      await preview.goto(base+'/review/'+id);
      await preview.locator('#dimensions').filter({hasText:'mm'}).waitFor();
      const capture = 'data:image/png;base64,'+(await preview.locator('#viewport').screenshot()).toString('base64');
      await preview.close();
      const endpoint=base+'/api/projects/'+id;
      async function post(path,body) {
        const r=await fetch(endpoint+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        assert(r.ok,await r.clone().text());return r.json();
      }
      const rounds=count>3 ? 3 : 1;
      let revision=null;
      for(let round=0;round<rounds;round++) {
        for(let i=0;i<(count>3?6:2);i++) await post('/comments',{version:versions,revision,capture,text:'Revisar la holgura de este soporte. '.repeat(1+i),target:{kind:'part',partId:parts[i%parts.length].id}});
        const batch=await post('/submit',{version:versions,revision});
        await post('/amendments/'+batch.id,{additional:round!==0 || count===3});revision=batch.id;
      }
    }
    for(const layout of [['desktop',1500,900],['narrow',1050,768],['mobile',390,844]]) await checkLayout(id,count,versions,layout);
  }
  await checkNavigation();
  await checkArrow();
  assert.deepEqual(errors,[]);
  const gallery=await browser.newPage({viewport:{width:1200,height:Math.ceil(shots.length/3)*210}});
  for(const path of shots) {
    const src='data:image/png;base64,'+(await readFile(path)).toString('base64');
    await gallery.evaluate(({src,name})=>{
      document.body.style='margin:0;display:grid;grid-template-columns:repeat(3,1fr);background:#26333b;color:white;font:14px sans-serif';
      const item=document.createElement('div'),img=document.createElement('img');
      img.src=src;img.style='display:block;width:100%;height:185px;object-fit:contain';item.append(img,name);document.body.append(item);
    },{src,name:path.split(/[\\/]/).at(-1)});
  }
  await gallery.screenshot({path:join(output,'overview.png')});
  console.log('Visual checks passed. Screenshots: '+output);
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  db.close();
}
