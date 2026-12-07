const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createRedisConnection, connectSocketRedis } = require('../src/config/redis');

test('only subscriber disables INFO readiness check; publisher and workers retain it', () => {
  const previous = process.env.REDIS_URL;
  process.env.REDIS_URL = 'redis://127.0.0.1:6379';
  const clients = [];
  try {
    clients.push(createRedisConnection({ lazyConnect: true }), createRedisConnection({ subscriber: true, lazyConnect: true }), createRedisConnection({ blocking: true, lazyConnect: true }));
    assert.equal(clients[0].options.enableReadyCheck, true);
    assert.equal(clients[1].options.enableReadyCheck, false);
    assert.equal(clients[2].options.enableReadyCheck, true);
    assert.equal(clients[2].options.maxRetriesPerRequest, null);
    assert.ok(clients.every(c => c.status === 'wait'));
  } finally {
    clients.forEach(c => c.disconnect());
    if (previous === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = previous;
  }
});
function fixture() {
  const clients = [];
  const createConnection = options => {
    const c = new EventEmitter();
    c.options = options;
    c.closed = false;
    c.connect = () => new Promise((resolve, reject) => { c.resolve = resolve; c.reject = reject; });
    c.disconnect = () => { c.closed = true; };
    clients.push(c);
    return c;
  };
  return { clients, createConnection };
}
test('adapter clients use dedicated connections and both must be ready', async () => {
  const { clients, createConnection } = fixture();
  let done = false;
  const pending = connectSocketRedis({ createConnection }).then(x => { done = true; return x; });
  assert.deepEqual(clients.map(c => c.options), [{ lazyConnect: true }, { lazyConnect: true, subscriber: true }]);
  clients[0].resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(done, false);
  clients[1].resolve();
  assert.deepEqual(await pending, { pubClient: clients[0], subClient: clients[1] });
});
test('a startup connection failure closes both clients', async () => {
  const { clients, createConnection } = fixture();
  const pending = connectSocketRedis({ createConnection });
  clients[0].reject(new Error('connection failed'));
  await assert.rejects(pending, /connection failed/);
  assert.ok(clients.every(c => c.closed));
});
test('startup timeout closes both clients rather than hanging indefinitely', async () => {
  const { clients, createConnection } = fixture();
  await assert.rejects(connectSocketRedis({ createConnection, timeoutMs: 10 }), /Tiempo de espera/);
  assert.ok(clients.every(c => c.closed));
});
