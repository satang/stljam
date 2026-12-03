import { request as httpRequest } from 'node:http';

// Each active stdio client holds one loopback connection. The OS closes it
// even when the agent is killed before it can send a shutdown notification.
export function viewerLifetime(sessionOnly, shutdown) {
  let persistent = !sessionOnly;
  let clients = 0;
  let timer;
  function scheduleClose(ms) {
    if (!persistent && clients === 0) timer = setTimeout(shutdown, ms).unref();
  }
  // Also recover if the launching agent dies before its first connection.
  scheduleClose(5000);
  return {
    get sessionOnly() { return !persistent; },
    persist() {
      persistent = true;
      clearTimeout(timer);
    },
    attach(res) {
      clearTimeout(timer);
      clients++;
      res.once('close', () => {
        clients--;
        scheduleClose(150);
      });
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      res.write('attached\n');
    }
  };
}

export function attachViewer(base, signal, onClose) {
  return new Promise((resolve, reject) => {
    const req = httpRequest(base + '/api/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal, agent: false
    }, res => {
      res.on('error', () => {}); // Closing the agent intentionally breaks the stream.
      res.once('close', onClose);
      res.resume();
      if (res.statusCode === 200) resolve();
      else {
        req.destroy();
        reject(new Error('Could not attach the StlJam session'));
      }
    });
    req.on('error', reject);
    req.end('{}');
  });
}
