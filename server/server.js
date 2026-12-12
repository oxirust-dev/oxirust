'use strict';

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { Room } = require('./room');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 10;

// Залишаємо поки що один сервер для тесту
const ROOM_DEFS = [
  { id: 'main', name: 'Головний Сервер' }
];

const app = express();
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/health', (req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const rooms = new Map();
for (const def of ROOM_DEFS) {
  rooms.set(def.id, new Room(def.id, def.name, MAX_PLAYERS, io));
}

app.get('/api/rooms', (req, res) => {
  const list = [];
  for (const room of rooms.values()) {
    list.push({
      id: room.id,
      name: room.name,
      players: room.players.size,
      max: room.maxPlayers,
      full: room.players.size >= room.maxPlayers
    });
  }
  res.json(list);
});

io.on('connection', (socket) => {
  let joinedRoomId = null;
  let playerId = null;

  socket.on('join', (data, cb) => {
    if (joinedRoomId) return cb && cb({ ok: false, error: 'Already joined' });
    const { roomId, playerId: pid, nickname } = data || {};
    if (!roomId || !rooms.has(roomId)) return cb && cb({ ok: false, error: 'Кімнату не знайдено' });
    if (!pid || !nickname) return cb && cb({ ok: false, error: 'Введи нікнейм' });

    const room = rooms.get(roomId);
    if (room.players.size >= room.maxPlayers && !room.hasPlayer(pid)) {
      return cb && cb({ ok: false, error: 'Сервер повний (10/10)' });
    }

    room.addPlayer(socket, pid, nickname.slice(0, 16));
    joinedRoomId = roomId;
    playerId = pid;
    socket.join(roomId);

    cb && cb({ ok: true, players: room.getPlayersSnapshot(), spawnPoint: { x: 0, z: 8 } });
  });

  socket.on('move', (data) => {
    if (joinedRoomId && playerId) rooms.get(joinedRoomId).handleMove(playerId, data);
  });

  socket.on('attack', (data) => {
    if (joinedRoomId && playerId) rooms.get(joinedRoomId).handleAttack(playerId, data);
  });

  socket.on('disconnect', () => {
    if (joinedRoomId && playerId) rooms.get(joinedRoomId).removePlayer(playerId);
  });
});

setInterval(() => { for (const r of rooms.values()) r.tick(1/15); }, 1000/15);
setInterval(() => { for (const r of rooms.values()) r.broadcastState(); }, 100);

server.listen(PORT, () => console.log('Server on port ' + PORT));
