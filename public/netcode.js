const socket = io();

let myId = localStorage.getItem('oxirust_player_id');
if (!myId) {
  myId = 'p_' + Math.random().toString(36).substr(2, 9);
  localStorage.setItem('oxirust_player_id', myId);
}

let isConnected = false;

function joinServer(roomId, nickname) {
  socket.emit('join', { roomId: roomId, playerId: myId, nickname: nickname }, (res) => {
    if (res.ok) {
      isConnected = true;
      startGame(res.players);
    } else {
      alert(res.error);
    }
  });
}

function sendMove(x, z) {
  if (isConnected) socket.emit('move', { x: x, z: z });
}

socket.on('state', (data) => {
  if (window.updateOtherPlayers) window.updateOtherPlayers(data.players);
});

socket.on('player_joined', (player) => {
  if (window.addOtherPlayer) window.addOtherPlayer(player);
});

socket.on('player_left', (data) => {
  if (window.removeOtherPlayer) window.removeOtherPlayer(data.playerId);
});
