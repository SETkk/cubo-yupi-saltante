// Servidor de señalización (PeerJS) optimizado para Render Free.
// Solo pone en contacto a los jugadores; la partida viaja directo P2P (WebRTC).
const { PeerServer } = require('peer');

const port = Number(process.env.PORT) || 9000;
const key = process.env.PEER_KEY || 'peerjs';
const logConn = process.env.LOG_CONN === '1';

const server = PeerServer({
  port,
  path: '/',
  key,
  allow_discovery: true, // Necesario para "Ver salas activas" (GET /:key/peers)
  proxied: true,
  concurrent_limit: 200,
  alive_timeout: 45000,   // Limpia sockets muertos más rápido para ahorrar RAM
  expire_timeout: 5000,
  cleanup_out_msgs: 1000
});

if (logConn) {
  server.on('connection', client => console.log('conectado:', client.getId()));
  server.on('disconnect', client => console.log('desconectado:', client.getId()));
}
server.on('error', err => console.error('error del servidor:', err && err.message));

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

console.log(`Servidor P2P optimizado listo en puerto ${port} (clave: ${key}, discovery: ON, max: 200)`);