import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn, execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/server/cli.mjs', import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'stljam-lifetime-'));
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const base = 'http://127.0.0.1:' + port;
  const options = ['--port', String(port), '--data', root];
  const children = [];
  const health = async () => {
    try { return await (await fetch(base + '/api/health')).json(); }
    catch { return null; }
  };
  t.after(async () => {
    for (const child of children) if (child.exitCode === null && !child.signalCode) child.kill();
    const info = await health();
    if (info?.service === 'stljam') process.kill(info.pid);
    await rm(root, { recursive: true, force: true, maxRetries: 10 });
  });
  function agent() {
    const child = spawn(process.execPath, [cli, 'mcp', ...options], { windowsHide: true });
    children.push(child);
    const lines = createInterface({ input: child.stdout });
    let id = 0;
    return {
      async rpc(method, params) {
        const reply = once(lines, 'line', { signal: AbortSignal.timeout(8000) });
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) + '\n');
        const result = JSON.parse((await reply)[0]).result;
        if (!result || result.isError) {
          const log = await readFile(join(root, 'server.log'), 'utf8').catch(() => 'No viewer log');
          assert.fail(JSON.stringify(result) + '\n' + log);
        }
        return result;
      },
      async close(force = false) {
        const exited = once(child, 'exit', { signal: AbortSignal.timeout(8000) });
        if (force) child.kill();
        else child.stdin.end();
        await exited;
      }
    };
  }
  return { base, health, agent, start: () => promisify(execFile)(process.execPath, [cli, 'start', ...options]) };
}

test('viewer starts on demand and closes after the last active agent disconnects', async t => {
  const f = await fixture(t);
  const first = f.agent();
  const second = f.agent();
  await first.rpc('initialize');
  await first.rpc('ping');
  await second.rpc('tools/list');
  assert.equal(await f.health(), null);
  await Promise.all([first, second].map(agent => agent.rpc('tools/call', { name: 'list_reviews' })));
  assert.equal((await f.health()).sessionOnly, true);
  assert.equal((await fetch(f.base + '/review/test')).status, 200);
  await first.close();
  await delay(300);
  assert.equal((await f.health()).sessionOnly, true);
  await second.close(true);
  for (let i = 0; i < 50 && await f.health(); i++) await delay(100);
  assert.equal(await f.health(), null);
});

for (const alreadyOpen of [false, true]) {
  test('start keeps the viewer available after agent exit, initially open=' + alreadyOpen, async t => {
    const f = await fixture(t);
    const agent = f.agent();
    if (alreadyOpen) await agent.rpc('tools/call', { name: 'list_reviews' });
    const previous = await f.health();
    await f.start();
    await agent.rpc('tools/call', { name: 'list_reviews' });
    await agent.close();
    await delay(350);
    const info = await f.health();
    assert.equal(info.sessionOnly, false);
    if (previous) assert.equal(info.pid, previous.pid);
    assert.equal((await fetch(f.base + '/review/test')).status, 200);
  });
}
