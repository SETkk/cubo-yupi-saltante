// Servidor de señalización (PeerJS) ultra-ligero para Render Free (bajo RAM / CPU).
// Solo conecta jugadores entre sí; las partidas viajan directo P2P (WebRTC).
const http = require('http');

// Intercepta /health antes de PeerJS para responder 200 ok al instante en cualquier versión de peer.
let httpServer = null;
const _createServer = http.createServer;
http.createServer = function (...args) {
  const srv = _createServer.apply(this, args);
  httpServer = srv;
  const origEmit = srv.emit;
  srv.emit = function (event, req, res) {
    if (event === 'request' && req && req.url) {
      const pathOnly = req.url.split('?')[0];
      if (pathOnly === '/health') {
        res.writeHead(200, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        if (req.method === 'HEAD') res.end();
        else res.end('ok');
        return true;
      }
    }
    return origEmit.apply(this, arguments);
  };
  return srv;
};

const { PeerServer } = require('peer');

const port = Number(process.env.PORT) || 9000;
const key = process.env.PEER_KEY || 'peerjs';
const maxClients = Number(process.env.MAX_CLIENTS) || 150;
const logConn = process.env.LOG_CONN === '1';

const server = PeerServer({
  port,
  path: '/',
  key,
  allow_discovery: true,  // Requerido por "Ver salas activas" (GET /:key/peers)
  proxied: true,          // Requerido detrás del proxy HTTPS de Render
  concurrent_limit: maxClients,
  alive_timeout: 25000,   // Desconecta sockets muertos en 25s para liberar RAM
  expire_timeout: 2500,   // Purga mensajes expirados rápido
  cleanup_out_msgs: 250   // Cola de salida pequeña para evitar picos de memoria
});

// Restaura http.createServer para no afectar nada más
http.createServer = _createServer;

if (logConn) {
  server.on('connection', client => console.log('+', client.getId()));
  server.on('disconnect', client => console.log('-', client.getId()));
  setInterval(() => {
    const mb = (process.memoryUsage().rss / 1048576).toFixed(1);
    console.log(`[ram] ${mb} MB`);
  }, 60000).unref();
}

server.on('error', err => console.error('err:', err && err.message));

// Cierre limpio cuando Render reinicia o duerme el contenedor
const shutdown = () => {
  try {
    const target = httpServer || server._server;
    if (target && target.close) target.close(() => process.exit(0));
    else process.exit(0);
  } catch (_e) {
    process.exit(0);
  }
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

console.log(`PeerJS listo en :${port} (key=${key}, max=${maxClients}, alive=25s, heap=160MB)`);