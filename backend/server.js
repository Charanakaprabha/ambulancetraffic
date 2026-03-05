const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Pass io to socket module
require('./socket')(io);

// Simple auth route
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'amb1' && password === 'pass') {
    return res.json({ role: 'ambulance', token: 'dummy_token_amb1' });
  } else if (username === 'pol1' && password === 'pass') {
    return res.json({ role: 'police', token: 'dummy_token_pol1' });
  }
  return res.status(401).json({ error: 'Invalid credentials' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
