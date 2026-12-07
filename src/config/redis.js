const IORedis = require('ioredis');

let commandClient = null;

function redisEnabled() {
  return Boolean(process.env.REDIS_URL);
}

function createRedisConnection({ blocking = false, subscriber = false, lazyConnect = false } = {}) {
  if (!redisEnabled()) return null;
  return new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: blocking ? null : 2,
    // INFO is forbidden in subscriber mode, including during reconnects.
    enableReadyCheck: !subscriber,
    lazyConnect
  });
}

// Socket.IO owns two dedicated connections. Never reuse the command or BullMQ clients.
async function connectSocketRedis({ createConnection = createRedisConnection, timeoutMs = 15000 } = {}) {
  const pubClient = createConnection({ lazyConnect: true });
  let subClient;
  let timeout;
  try {
    subClient = createConnection({ lazyConnect: true, subscriber: true });
    pubClient.on('error', err => console.error('[socket redis pub]', err.message));
    subClient.on('error', err => console.error('[socket redis sub]', err.message));
    await Promise.race([
      Promise.all([pubClient.connect(), subClient.connect()]),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Tiempo de espera de conexión Redis agotado')), timeoutMs);
      })
    ]);
    return { pubClient, subClient };
  } catch (err) {
    pubClient?.disconnect();
    subClient?.disconnect();
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

function getRedis() {
  if (!redisEnabled()) return null;
  if (!commandClient) {
    commandClient = createRedisConnection();
    commandClient.on('error', err => console.error('[redis]', err.message));
  }
  return commandClient;
}

async function closeRedis() {
  if (commandClient) {
    const client = commandClient;
    commandClient = null;
    await client.quit().catch(() => client.disconnect());
  }
}

module.exports = { redisEnabled, createRedisConnection, getRedis, closeRedis, connectSocketRedis };
