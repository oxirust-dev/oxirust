'use strict';

class Room {
  constructor(id, name, maxPlayers, io) {
    this.id = id;
    this.name = name;
    this.maxPlayers = maxPlayers;
    this.io = io;
    this.players = new Map(); 
    this.timeOfDay = 0.3;
  }

  hasPlayer(playerId) { 
    return this.players.has(playerId); 
  }

  addPlayer(socket, playerId, nickname) {
    if (this.players.has(playerId)) {
      this.players.get(playerId).socketId = socket.id;
      return;
    }
    this.players.set(playerId, { 
      socketId: socket.id, 
      nickname: nickname, 
      x: 0, 
      z: 8, 
      hp: 100 
    });
    
    socket.to(this.id).emit('player_joined', { 
      playerId: playerId, 
      nickname: nickname, 
      x: 0, 
      z: 8, 
      hp: 100 
    });
  }

  removePlayer(playerId) {
    if (this.players.has(playerId)) {
      this.players.delete(playerId);
      this.io.to(this.id).emit('player_left', { playerId: playerId });
    }
  }

  getPlayersSnapshot() {
    const snap = [];
    this.players.forEach((p, id) => {
      snap.push({
        playerId: id, 
        nickname: p.nickname, 
        x: p.x, 
        z: p.z, 
        hp: p.hp
      });
    });
    return snap;
  }

  handleMove(playerId, data) {
    const p = this.players.get(playerId);
    if (!p || !data) return;
    
    // Захист від телепортації (античіт)
    const dist = Math.hypot(data.x - p.x, data.z - p.z);
    if (dist > 3.0) return; 

    p.x = data.x;
    p.z = data.z;
  }

  handleAttack(playerId, data) {
    this.io.to(this.id).emit('player_attack', { 
      playerId: playerId, 
      targetId: data ? data.targetId : null 
    });
  }

  tick(dt) {
    // Логіка сервера (наприклад, голод) буде тут пізніше
  }

  broadcastState() {
    this.io.to(this.id).emit('state', { 
      players: this.getPlayersSnapshot() 
    });
  }
}

module.exports = { Room };
