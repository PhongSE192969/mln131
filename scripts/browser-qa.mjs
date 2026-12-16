import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';

// Run against the production build with an installed Playwright and Chrome/Edge.
const { chromium } = createRequire(import.meta.url)('playwright');
const [mode = 'smoke', channel = 'chrome'] = process.argv.slice(2);
const folder = 'qa/' + mode;
await mkdir(folder, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4180, open: false } });
let browser;
try {
  browser = await chromium.launch({ channel, headless: true });
  const page = await browser.newPage({ viewport: channel === 'msedge' ? {width:1920,height:1080} : {width:1366,height:768} });
  await page.addInitScript(() => {
    const calls = {contexts:0, notes:0, filters:0};
    window.qaSound = calls;
    const Audio = window.AudioContext;
    window.AudioContext = class extends Audio {
      constructor(...args) { super(...args); calls.contexts++; }
      createOscillator() { calls.notes++; return super.createOscillator(); }
      createBiquadFilter() { calls.filters++; return super.createBiquadFilter(); }
    };
  });
  const errors = [];
  page.on('pageerror', error => { console.log('ERROR', error.message, error.stack?.slice(0,350)); errors.push(error.message); });
  page.on('console', m => { if(m.type()==='warning') console.log(m.text().slice(0,130)); });
  // Only instrument the test browser copy. No globals or cheats in the shipped build.
  await page.route('**/assets/index-*.js', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/new [\w$.]+\.Game\([\w$]+\)/, '(window.qaGame=$&)');
    await route.fulfill({ response, body });
  });
  await page.route('https://fonts.**', r=>r.abort());
  const wait = ms=>page.waitForTimeout(ms);
  const active = name => page.waitForFunction(n=>window.qaGame?.scene?.isActive(n),name,{timeout:16000});
  const click = async (y,x=640)=>{
    const b=await page.locator('canvas').first().boundingBox();
    await page.mouse.click(b.x+b.width*x/1280,b.y+b.height*y/720,{delay:75});
  };
  const shot = name=>page.screenshot({path:folder+'/'+name+'.png'});
  const key = (key)=>page.keyboard.press(key,{delay:95});
  const measure = async ()=>console.log('metrics',await page.evaluate(async()=>{
    const g=window.qaGame, gl=g.renderer.gl;
    const textures=Object.values(g.textures.list).flatMap(t=>t.source);
    const times=[];
    const cpuStart=performance.now();
    await new Promise(resolve=>{
      const frame=t=>{times.push(t); if(t-times[0]>=4000)resolve();else requestAnimationFrame(frame)};
      requestAnimationFrame(frame);
    });
    const deltas=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    return {sampleMs:performance.now()-cpuStart,fps:1000*deltas.length/(times.at(-1)-times[0]), p95:deltas[Math.floor(deltas.length*.95)], renderer:gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)||'Canvas',
      textures:textures.length,rgbaMiB:textures.reduce((s,t)=>s+t.width*t.height*4,0)/1048576,
      heapMiB:performance.memory?.usedJSHeapSize/1048576,assets:performance.getEntriesByType('resource').filter(r=>/png|webp/.test(r.name)).reduce((n,a)=>n+a.decodedBodySize,0)};
  }));
  const metricsSession=await page.context().newCDPSession(page);
  await metricsSession.send('Performance.enable');
  const cpu=async()=>Object.fromEntries((await metricsSession.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  if(mode==='offline'){
    await page.route('**/assets/backgrounds/thanh-pho-chuyen-minh.webp',route=>route.abort());
    await page.route('https://*.supabase.co/**',route=>route.abort());
  }
  await page.goto(server.resolvedUrls.local[0]);
  await active('MainMenuScene');
  console.log('menu ms',await page.evaluate(()=>performance.now()));
  await wait(500);
  assert.equal(await page.evaluate(()=>window.qaSound.contexts),0);
  await shot('menu');
  if (mode==='controls') {
    await click(558);
    await page.waitForFunction(()=>!!document.fullscreenElement);
    await click(558);
    await page.waitForFunction(()=>!document.fullscreenElement);
    await click(484);
    const option=name=>page.getByRole('button',{name,exact:true});
    await option('Trung bình').click();
    await option('TẮT ÂM THANH').click();
    await page.locator('#volume').press('ArrowLeft');
    await shot('options');
    await option('HOÀN TẤT').click();
    await page.reload();
    await active('MainMenuScene');
    await wait(450);
    assert.equal(await page.evaluate(()=>localStorage.getItem('family-quest-graphics')),'medium');
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('family-quest-audio'))),{volume:0.5,muted:true});
    await click(484);
    await option('BẬT ÂM THANH').click();
    await option('HOÀN TẤT').click();
    await wait(250);
    console.log('fullscreen, medium, mute and persisted volume OK');
  }
  await click(336);
  await page.locator('input[placeholder]').fill('An Nhiên');
  if(mode==='offline'){
    await page.getByText('CHƠI XẾP HẠNG / TIẾP TỤC',{exact:true}).click();
    await page.locator('#nickname-error').filter({hasText:/đăng nhập|kết nối/i}).waitFor({timeout:18000});
  }
  await page.getByText(mode==='cloud' ? 'CHƠI XẾP HẠNG / TIẾP TỤC' : 'LUYỆN TẬP CỤC BỘ',{exact:true}).click();
  await active('IntroCinematicScene');
  await wait(400);
  await key('Escape');
  await active('TutorialScene');
  await wait(400);
  await click(608);
  await active('GameScene');
  await wait(800);
  await page.keyboard.down('d');
  await page.waitForFunction(()=>window.qaGame.scene.keys.GameScene.player.x>340);
  await page.keyboard.up('d');
  await wait(300);
  await key('e');
  await wait(900);
  await shot('start');
  const before=await cpu();
  await measure();
  const after=await cpu();
  console.log('main thread busy %',100*(after.TaskDuration-before.TaskDuration)/(after.Timestamp-before.Timestamp));
  await shot('level-1');
  const sound=await page.evaluate(()=>window.qaSound);
  console.log('audio',sound);
  assert(sound.contexts===1 && sound.notes>2 && sound.filters>0);
  if (mode==='offline'){
    const fallback=await page.evaluate(()=>{
      const s=window.qaGame.scene.keys.GameScene;
      return s.textures.exists(s.level.backgroundKey)&&s.capsules.size===3&&s.mode==='practice';
    });
    assert(fallback);
    console.log('missing artwork and unavailable Supabase fallback OK');
  }
  if (mode.startsWith('full')) {
    const bank = JSON.parse(await readFile('public/practice/questions.json', 'utf8'));
    // Read scene telemetry, but drive gameplay exclusively through controls.
    const state = () => page.evaluate(() => {
      const s=window.qaGame.scene.keys.GameScene, p=s.player;
      return { level:s.level.index,x:Math.round(p.x),y:Math.round(p.y),ground:p.body.blocked.down||p.body.touching.down,
        checkpoint:s.checkpointReached, mission:s.missionState,carried:s.carriedAnswerId,question:s.question?.id,
        capsules:[...s.capsules].map(([id,c])=>({id,x:c.x,y:c.y})),terminal:s.terminal.x,portal:s.portal.x,
        playing:s.scene.isActive(),anim:p.anims.currentAnim.key, vx:p.body.velocity.x, unlocked:s.portalUnlocked };
    });
    const until = async (condition, limit=4500) => {
      const end = Date.now()+limit;
      while (Date.now()<end) {
        const s=await state();
        if(condition(s))return s;
        await wait(20);
      }
      console.log('timeout',String(condition),await state());
      await shot('failure');
      throw new Error('Control timed out');
    };
    const walk = async (target,jumps=[],dash=false)=>{
      const initial=await state();
      const sign=target>initial.x?1:-1;
      if(Math.abs(target-initial.x)<35)return;
      const dir=sign===1?'d':'a';
      await page.keyboard.down(dir);
      if(dash) {
        const fromX=initial.x;
        await wait(90);
        await key('Shift');
        const after=await state();
        assert(Math.abs(after.vx)>500 || Math.abs(after.x-fromX)>95);
      }
      for(const x of jumps) {
        await until(s=>sign*(s.x-x)>=0&&s.ground);
        await page.keyboard.down('w');
        await until(s=>!s.ground);
        await wait(455);
        await page.keyboard.up('w');
      }
      await until(s=>sign*(target-s.x)<31,10500);
      await page.keyboard.up(dir);
      await until(s=>s.ground && Math.abs(s.vx)<1);
    };
    const route = async (n,x,back=false)=>{
      const start=await state();
      const jumps = back
        ? [[],[],[1765,836],[1540],[]][n]
        : [[],[596,920,1450],[492,930,1400,1970],[592,860,1190,1890],[630,980,1760]][n];
      const filtered = jumps.filter(a=>back ? a<start.x+10 && a>x : a>=start.x-10 && a<x-95);
      await walk(x,filtered);
    };
    const clock=Date.now();
    const split=[];
    for(const level of [1,2,3,4]){
      await active('GameScene');
      const start=Date.now();
      if(level>1){
        await wait(800);
        const s=await state();
        await walk(s.terminal,[],level===4);
      }
      let first=true;
      for(const q of bank.filter(q=>q.levelId==='level-'+level)){
        if(level!==1||!first)await key('e');
        const s=await until(t=>t.question===q.id&&t.capsules.length===3);
        const answer=s.capsules.find(a=>a.id===q.correctAnswerId);
        console.log(q.id,answer.x);
        await wait(2400);
        if(first&&level>1) {
          await wait(1000);
          await shot('level-'+level);
        }
        if(level===3 && first && channel==='msedge') {
          await route(3,2180);
          assert(Math.abs((await state()).y - 607)<10);
          await route(3,s.terminal,true);
          console.log('level 3 east platform traversal OK');
        }
        if(level===1&&first){
          await walk(620);
          await key('e');
          await until(t=>!!t.carried);
          await key('q');
          await until(t=>!t.carried);
          await wait(650);
          await key('e');
          const carried=await until(t=>!!t.carried);
          await key('e');
          assert.equal((await state()).carried,carried.carried);
          await walk(s.terminal);
          if(carried.carried!==q.correctAnswerId){
            await key('e');
            await until(t=>t.mission==='INCORRECT_FEEDBACK');
            await wait(1200);
          }
        }
        if(!(await state()).carried){
          if(q.id==='l1-q2') {await key('h');await key('h');}
          await route(level,answer.x);
          await wait(1050);
          await key('e');
          await until(t=>t.carried===answer.id);
          if(first)await shot('carry-'+level);
          await route(level,s.terminal,true);
        }
        await key('e');
        await until(t=>['CORRECT_FEEDBACK','MISSION_COMPLETED'].includes(t.mission));
        if(first)await shot('feedback-'+level);
        await wait(3050);
        await key('e');
        await wait(270);
        first=false;
      }
      const s=await state();
      assert(s.unlocked);
      if (level===3 && channel==='msedge') {
        await walk(1630,[1200]);
        await until(t=>t.checkpoint);
        await page.keyboard.down('a');
        await until(t=>t.x<1380);
        await page.keyboard.up('a');
        await until(t=>t.y>840);
        await until(t=>t.x===1630&&t.ground);
        console.log('checkpoint recovery OK');
        await walk(s.portal);
      } else await walk(s.portal,[[],[],[490,1400],[1200],[]][level],level===1);
      await key('e');
      await active('LevelSummaryScene');
      split.push((Date.now()-start)/1000);
      await wait(1350);
      await shot('summary-'+level);
      await click(552);
      console.log('level '+level,split);
    }
    await active('ResultScene');
    await wait(1100);
    await shot('result');
    const result = await page.evaluate(()=>JSON.parse(localStorage.getItem('family-quest-results-v2'))[0]);
    console.log('seconds after measurement', (Date.now()-clock)/1000,'session',result.completionSeconds,'score',result.score);
    assert.equal(result.score,1390);
    assert.equal(result.questionsCompleted,14);
  }
  if (mode==='controls'){
    const status=()=>page.evaluate(()=>{
      const s=window.qaGame.scene.keys.GameScene;
      return [s.missionState,s.ambient.visible,s.ambient.frequency,s.shafts[0].visible,s.level.index];
    });
    assert.deepEqual(await status(),['SEARCHING_ANSWER',true,570,false,1]);
    for(const option of ['Thấp','Cao']){
      await key('Escape');
      await active('PauseScene');
      await wait(300);
      await click(435);
      await page.getByRole('button',{name:option,exact:true}).click();
      await page.getByRole('button',{name:'HOÀN TẤT'}).click();
      await wait(350);
      await key('Escape');
      await active('GameScene');
      await wait(350);
      const high=option==='Cao';
      assert.deepEqual(await status(),['SEARCHING_ANSWER',high,190,high,1]);
      await measure();
    }
    await key('Escape');
    await active('PauseScene');
    await wait(250);
    await click(360);
    await wait(850);
    await active('GameScene');
    assert.equal((await status())[0],'INACTIVE');
    await key('Escape');
    await active('PauseScene');
    await wait(250);
    await click(510);
    await active('MainMenuScene');
    await wait(450);
    let polls=0;
    // Fixtures only in the local browser. No score is written to a remote project.
    await page.route('**/rest/v1/rpc/get_leaderboard',async route=>{
      const args=route.request().postDataJSON();
      polls++;
      const rows=Array.from({length:11},(_,index)=>({
        rank:index+1,nickname:'Người chơi '+(index+1),score:1400-10*index,
        completionTimeMs:265000+index*100,completedAt:'2026-12-16T01:00:00Z',isMe:index===1
      })).slice(args.p_offset,args.p_offset+args.p_limit);
      await route.fulfill({json:rows});
    });
    await click(632);
    await page.locator('tbody tr').first().waitFor();
    assert.equal(await page.locator('tbody tr').count(),10);
    assert.equal(await page.locator('ol li').count(),3);
    await page.getByText('Bạn',{exact:true}).waitFor();
    await shot('leaderboard');
    await wait(20700);
    assert(polls>=2);
    await page.getByText('Trang sau',{exact:true}).click();
    await page.getByText('#11',{exact:true}).waitFor();
    assert.equal(await page.locator('tbody tr').count(),1);
    console.log('pause, resume, low, high, restart, leaderboard fixtures, refresh and pagination OK');
  }
  if (mode==='cloud') {
    const session = await page.evaluate(()=>localStorage.getItem('family-quest-ranked-session-v1'));
    assert(session);
    const scene=()=>page.evaluate(()=>{
      const s=window.qaGame.scene.keys.GameScene;
      return {online:s.onlineState,carried:s.carriedAnswerId, index:s.questionIndex,phase:s.missionState};
    });
    assert.equal((await scene()).phase,'SEARCHING_ANSWER');
    await page.keyboard.down('d');
    await page.waitForFunction(()=>window.qaGame.scene.keys.GameScene.player.x>585);
    await page.keyboard.up('d');
    await wait(350);
    await key('e');
    await wait(300);
    assert((await scene()).carried);
    await page.keyboard.down('a');
    await page.waitForFunction(()=>window.qaGame.scene.keys.GameScene.player.x<423);
    await page.keyboard.up('a');
    await wait(350);
    let replay, accepted;
    await page.route('**/rest/v1/rpc/submit_answer',async r=>{
      const payload=r.request().postDataJSON();
      if(!replay){
        replay=payload.p_idempotency_key;
        const response=await r.fetch();
        assert.equal(response.status(),200);
        accepted=await response.json();
        await r.abort('connectionreset');
      }else{
        assert.equal(payload.p_idempotency_key,replay);
        await r.continue();
      }
    });
    await key('e');
    await page.waitForFunction(()=>window.qaGame.scene.keys.GameScene.onlineState==='retry',{},{timeout:15000});
    assert((await scene()).carried);
    await shot('interrupted');
    const res=page.waitForResponse(r=>r.url().endsWith('/rpc/submit_answer')&&r.request().method()==='POST');
    await key('e');
    const data=await (await res).json();
    assert.deepEqual(data,accepted);
    console.log('lost acknowledgement: same request and progress',data.progress.correctAnswers,data.progress.incorrectAttempts);
    await wait(1200);
    await page.reload();
    await active('MainMenuScene');
    await wait(450);
    await click(336);
    await page.getByText('CHƠI XẾP HẠNG / TIẾP TỤC',{exact:true}).click();
    await active('IntroCinematicScene');
    await wait(350);
    await key('Escape');
    await active('TutorialScene');
    await wait(450);
    await click(608);
    await active('GameScene');
    await wait(600);
    assert.equal(session,await page.evaluate(()=>localStorage.getItem('family-quest-ranked-session-v1')));
    assert.equal((await scene()).index,accepted.progress.correctAnswers);
    await key('Escape');
    await active('PauseScene');
    await wait(400);
    await click(585);
    await wait(500);
    const abandon=page.waitForResponse(r=>r.url().endsWith('/rpc/abandon_game_session')&&r.request().method()==='POST');
    await click(585);
    assert.equal(await (await abandon).json(),true);
    await active('MainMenuScene');
    console.log('cloud reload, session recovery and abandon passed');
    await wait(400);
    await click(632);
    await page.locator('nav').waitFor();
    await page.waitForFunction(()=>document.body.innerText.includes('Trang này chưa')||!!document.querySelector('tbody tr'));
    await page.getByText('Lịch sử của bạn',{exact:true}).click();
    await page.getByText('Trang này chưa có kết quả đã xác minh.').waitFor();
    console.log('leaderboard, no test results OK');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
