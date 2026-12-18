// Servidor de señalización (PeerJS) ultra-ligero para Render Free (bajo RAM / CPU).
// Solo conecta jugadores entre sí; las partidas viajan directo P2P (WebRTC).
const { PeerServer } = require('peer');

const port = Number(process.env.PORT) || 9000;
const key = process.env.PEER_KEY || 'peerjs';
const maxClients = Number(process.env.MAX_CLIENTS) || 200;
const logConn = process.env.LOG_CONN === '1';

const server = PeerServer({
  port,
  path: '/',
  key,
  allow_discovery: true, // Requerido por "Ver salas activas" (GET /:key/peers)
  proxied: true,
  concurrent_limit: maxClients,
  alive_timeout: 30000,  // Libera sockets muertos antes para ahorrar RAM
  expire_timeout: 3000,  // Limpia mensajes expirados rápidamente
  cleanup_out_msgs: 500  // Cola de salida compacta para evitar picos de memoria
});

if (logConn) {
  server.on('connection', client => console.log('+', client.getId()));
  server.on('disconnect', client => console.log('-', client.getId()));
}
server.on('error', err => console.error('err:', err && err.message));

const shutdown = () => {
  try {
    if (server._server && server._server.close) server._server.close(() => process.exit(0));
    else process.exit(0);
  } catch (e) {
    process.exit(0);
  }
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

console.log(`PeerJS listo en :${port} (key=${key}, max=${maxClients}, alive=30s)`);