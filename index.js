// Servidor de señalización (PeerJS) para las salas online de Cubo Saltante Yupi e Infierno 3D.
// Solo pone en contacto a los jugadores; la partida viaja directamente entre ellos (WebRTC).
const { PeerServer } = require('peer');

const port = Number(process.env.PORT) || 9000;
const key = process.env.PEER_KEY || 'peerjs';

const server = PeerServer({
  port,
  path: '/',
  key,
  allow_discovery: true, // Habilitado para que "Ver salas activas" funcione (GET /:key/peers)
  proxied: true,
  concurrent_limit: 500,
  alive_timeout: 60000,
  expire_timeout: 5000
});

server.on('connection', client => console.log('conectado:', client.getId()));
server.on('disconnect', client => console.log('desconectado:', client.getId()));
server.on('error', err => console.error('error del servidor:', err && err.message));

console.log(`Servidor de salas listo en el puerto ${port} (clave: ${key}, discovery: ON)`);