const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST"]
  }
});

const MAX_PEERS = 6;
// Keep track of room topologies: roomId -> Set of socketIds
const rooms = new Map();

io.on('connection', (socket) => {
  console.log(`[Socket connected] ${socket.id}`);

  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }
    
    const roomPeers = rooms.get(roomId);
    
    // We notify the new peer about existing peers they should connect to (up to MAX_PEERS limit)
    const existingPeers = Array.from(roomPeers);
    
    // Naive limitation: Tell the new socket to initiate with up to MAX_PEERS random existing peers
    // In a production swarm, the peers themselves rotate connections, but this works for discovery.
    const peersToConnect = existingPeers.slice(0, MAX_PEERS);
    
    // Add self to room
    roomPeers.add(socket.id);
    socket.roomId = roomId;

    console.log(`[Socket ${socket.id}] joined room: ${roomId}. Total peers: ${roomPeers.size}`);

    // Send the joining peer the list of peers to initiate WebRTC offers with
    socket.emit('room-peers', peersToConnect);
  });

  // Targeted signaling
  socket.on('offer', (data) => {
    io.to(data.target).emit('offer', {
      offer: data.offer,
      sender: socket.id
    });
  });

  socket.on('answer', (data) => {
    io.to(data.target).emit('answer', {
      answer: data.answer,
      sender: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    io.to(data.target).emit('ice-candidate', {
      candidate: data.candidate,
      sender: socket.id
    });
  });

  socket.on('disconnect', () => {
    console.log(`[Socket disconnected] ${socket.id}`);
    if (socket.roomId && rooms.has(socket.roomId)) {
      const roomPeers = rooms.get(socket.roomId);
      roomPeers.delete(socket.id);
      if (roomPeers.size === 0) {
        rooms.delete(socket.roomId);
      } else {
        socket.to(socket.roomId).emit('peer-disconnected', socket.id);
      }
    }
  });
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => {
  console.log(`Signaling server listening on port ${PORT}`);
});
