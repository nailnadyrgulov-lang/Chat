const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const users = new Map(); // name -> socket.id

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

io.on('connection', (socket) => {
  let myName = null;

  socket.on('login', (name) => {
    name = String(name || '').trim().slice(0, 20);
    if (!name) return;
    myName = name;
    users.set(name, socket.id);
    socket.emit('logged', name);
    io.emit('online', Array.from(users.keys()));
  });

  socket.on('message', (text, to) => {
    if (!myName) return;
    text = String(text || '').trim().slice(0, 1000);
    if (!text) return;
    const payload = { from: myName, text, time: Date.now() };
    if (to && users.has(to)) {
      socket.emit('message', { ...payload, to });
      io.to(users.get(to)).emit('message', { ...payload, to });
    } else {
      io.emit('message', payload);
    }
  });

  socket.on('peer-id', (pid) => {
    if (myName && pid) socket.broadcast.emit('peer-online', { name: myName, pid });
  });

  socket.on('disconnect', () => {
    if (myName) {
      users.delete(myName);
      io.emit('online', Array.from(users.keys()));
      io.emit('peer-offline', myName);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Chat running on port ' + PORT));
