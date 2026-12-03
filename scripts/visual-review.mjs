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

async function checkPartActions(id, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'es-AR' });
  try {
    await page.goto(base + '/review/' + id);
    await page.locator('#dimensions').filter({hasText:'mm'}).waitFor();
    const clickControl = key => page.locator(`[data-control="${key}"]`).click();
    await clickControl('pin:part-0');
    await clickControl('pin:part-1');
    const pinned = page.locator('[data-control="pinned:pin:part-0"]');
    const x = (await pinned.boundingBox()).x;
    await clickControl('pinned:pin:part-1');
    assert.equal((await pinned.boundingBox()).x, x);
    assert(await page.locator('#pinned-list button.part-grip').isHidden());
    await clickControl('part:part-0');
    assert(await page.locator('#isolate-parts').isEnabled());
    await page.locator('#viewport canvas').first().click({position:{x:12,y:65}});
    assert(await page.locator('#isolate-parts').isDisabled());
    await clickControl('part:part-0');
    await page.click('#hide-parts');
    assert(await page.locator('#hide-parts').isDisabled());
    await page.click('#show-all');
    await clickControl('visibility:part-2');
    await page.getByRole('button',{name:'Comentar piezas visibles (2)'}).click();
    assert(await page.locator('#comment').evaluate(el => el === document.activeElement));
    await page.locator('#target-parts summary').focus();
    await page.keyboard.press('Enter');
    await screenshot(page, id+'-two-visible');
    await page.click('#show-all');
    await page.fill('#comment','Revisar el encastre entre estas piezas.');
    await page.click('#add-comment');
    await page.locator('.comment-card').first().waitFor();
    const comment = db.review(id).comments.at(-1);
    assert.deepEqual(comment.target, {kind:'parts',partIds:['part-0','part-1']});
    await page.reload();
    await page.locator('.comment-open').first().click();
    assert.equal(await page.locator('#target-parts summary').innerText(),'Piezas (2)');
    await page.click('#submit');
    await page.locator('#closed-review').waitFor();
    const [feedback] = await (await fetch(base+'/api/projects/'+id+'/feedback')).json();
    assert.deepEqual(feedback.comments[0].sources.map(item => item.partId), ['part-0','part-1']);
    assert.match(feedback.markdown,/Parts: part-0.*part-1/);
  } finally { await page.close(); }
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
  assert(c.drawingViews[0].drawing[2].planar && c.drawingViews[0].drawing[2].worldPoints.length > 2);
  await page.reload();
  await page.locator('.comment-open').click();
  await drag(.5,.5,30,8,'right');
  assert(await overlayPixelCount()>50);
  await page.locator('.annotation-eye').click();
  assert.equal(await overlayPixelCount(),0);
  await page.close();
}

async function checkPencilTriangle(id, section) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base+'/review/'+id);
  await page.locator('#dimensions').filter({hasText:'mm'}).waitFor();
  // Observe the displayed viewport to check mesh hits and projected ink pixels.
  // All drawing, camera movement and saving below use the regular UI.
  async function observeViewport() {
    await page.evaluate(async () => {
      const {Viewport} = await import('/src/web/viewport.mjs');
      const render = Viewport.prototype.render;
      Viewport.prototype.render = function() {
        if (this.parent.id === 'viewport') window.triangleViewport = this;
        return render.call(this);
      };
    });
    await page.click('#fit');
  }
  await observeViewport();
  await page.selectOption('#view','top');
  if (section) { await page.click('#section'); await page.selectOption('#axis','Z'); }
  await page.click('#draw');
  const corners = await page.evaluate(() => {
    const v=window.triangleViewport, points=[[.48,.51],[.54,.51],[.5,.07]];
    // A cut may expose the empty cavity. Choose adjacent base points on one face.
    for(let y=.35;y<.7;y+=.015) {
      const a=v.pickAt([.48,y]), b=v.pickAt([.54,y]);
      if(a && b && a.partId===b.partId) {
        points[0][1]=points[1][1]=y;
        if(v.pickAt(points[2])) throw Error('Triangle tip touches the model');
        return points;
      }
    }
    throw Error('No solid base under the triangle');
  });
  const box = await page.locator('#viewport').boundingBox();
  async function line(from,to,button='left') {
    const pixel = ([x,y]) => [box.x+x*box.width,box.y+y*box.height];
    await page.mouse.move(...pixel(from));
    await page.mouse.down({button});
    await page.mouse.move(...pixel(to),{steps:12});
    await page.mouse.up({button});
  }
  const [a,b,c]=corners;
  for (const [from,to] of [[a,b],[b,c],[c,a]]) await line(from,to);
  await page.waitForFunction(id=>JSON.parse(localStorage.getItem('stljam:view:'+id+':1'))?.draftDrawings?.[0]?.drawing?.length===3,id);
  const strokes = await page.evaluate(id=>JSON.parse(localStorage.getItem('stljam:view:'+id+':1')).draftDrawings[0].drawing,id);
  assert(strokes.every(s=>s.kind==='pencil' && s.planar));
  for (let i=0;i<3;i++) {
    const end=strokes[i].worldPoints.at(-1), start=strokes[(i+1)%3].worldPoints[0];
    assert(Math.hypot(...end.map((n,j)=>n-start[j])) < 1e-5,JSON.stringify({id,i,end,start,last:strokes[i].points.at(-1),first:strokes[(i+1)%3].points[0]}));
  }
  async function assertThreeSides() {
    const misses=await page.evaluate(async strokes=>{
      const {Vector3}=await import('three');
      const v=window.triangleViewport, overlay=v.overlay, ctx=overlay.getContext('2d');
      const pixels=ctx.getImageData(0,0,overlay.width,overlay.height).data;
      const failed=[];
      for(const [i,stroke] of strokes.entries()) for(const t of [.2,.5,.8]) {
        const p = new Vector3(...stroke.worldPoints[0]).lerp(new Vector3(...stroke.worldPoints.at(-1)),t);
        const [x,y]=v.projectWorld(p);
        const px=Math.round(x*overlay.width),py=Math.round(y*overlay.height);
        let visible=false;
        for(let dy=-3;dy<=3;dy++) for(let dx=-3;dx<=3;dx++) {
          const k=4*((py+dy)*overlay.width+px+dx);
          if(pixels[k]>200 && pixels[k+3]>160) visible=true;
        }
        if(!visible) failed.push([i,t,x,y]);
      }
      return failed;
    },strokes);
    assert.deepEqual(misses,[],'Missing visible pencil segments');
  }
  await assertThreeSides();
  if(section) {
    const z = await page.locator('#offset').inputValue();
    assert(strokes.every(s=>s.worldPoints.every(p=>Math.abs(p[2]-Number(z))<1e-5)));
  }
  await line([.50,.50],[.55,.39],'right');
  await assertThreeSides();
  await screenshot(page,id+'-orbited');
  await page.fill('#comment','Agregar este refuerzo triangular');
  await page.click('#add-comment');
  await page.locator('.comment-card').waitFor();
  assert.deepEqual(db.review(id).comments[0].drawing,strokes);
  await page.reload();
  await page.locator('.comment-open').waitFor();
  await observeViewport();
  await page.click('.comment-open');
  await assertThreeSides();
  await line([.5,.50],[.44,.37],'right');
  await assertThreeSides();
  await screenshot(page,id+'-reopened');
  await page.close();
}

try {
  browser = await chromium.launch({executablePath:process.env.STLJAM_BROWSER, args:['--enable-unsafe-swiftshader']});
  await runDemo(base,data);
  const templates=db.review('gearbox-demo').versions[0].model.parts;
  for (const width of [1500, 1050]) {
    const id = 'selection-' + width;
    makeScene(id, templates, 3, 1);
    await checkPartActions(id, width);
  }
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
  for (const section of [false,true]) {
    const id = section ? 'triangle-section' : 'triangle-free';
    makeScene(id,templates,3,1);
    await checkPencilTriangle(id,section);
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
