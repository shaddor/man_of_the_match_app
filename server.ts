import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('app.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT
  );

  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    date TEXT,
    status TEXT DEFAULT 'open'
  );

  CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER,
    player_id INTEGER,
    voter_name TEXT,
    note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_id) REFERENCES matches (id),
    FOREIGN KEY (player_id) REFERENCES players (id)
  );
`);

// Create default admin if not exists
const adminCount = db.prepare('SELECT COUNT(*) as count FROM admin_users').get() as { count: number };
if (adminCount.count === 0) {
  db.prepare('INSERT INTO admin_users (email, password) VALUES (?, ?)').run('admin@example.com', 'admin123');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes

  // Auth
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM admin_users WHERE email = ? AND password = ?').get(email, password);
    if (user) {
      res.json({ success: true, user: { id: (user as any).id, email: (user as any).email } });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });

  // Players
  app.get('/api/players', (req, res) => {
    const players = db.prepare('SELECT * FROM players').all();
    res.json(players);
  });

  app.post('/api/players', (req, res) => {
    const { name } = req.body;
    const result = db.prepare('INSERT INTO players (name) VALUES (?)').run(name);
    res.json({ id: result.lastInsertRowid, name });
  });

  app.delete('/api/players/:id', (req, res) => {
    const { id } = req.params;
    try {
      db.prepare('DELETE FROM votes WHERE player_id = ?').run(id);
      db.prepare('DELETE FROM players WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to delete player' });
    }
  });

  // Matches
  app.get('/api/matches', (req, res) => {
    const matches = db.prepare('SELECT * FROM matches ORDER BY id DESC').all();
    res.json(matches);
  });

  app.get('/api/matches/:id', (req, res) => {
    const { id } = req.params;
    const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(id);
    if (match) {
      res.json(match);
    } else {
      res.status(404).json({ message: 'Match not found' });
    }
  });

  app.post('/api/matches', (req, res) => {
    const { title, date } = req.body;
    const result = db.prepare('INSERT INTO matches (title, date, status) VALUES (?, ?, ?)').run(title, date, 'open');
    res.json({ id: result.lastInsertRowid, title, date, status: 'open' });
  });

  app.patch('/api/matches/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    db.prepare('UPDATE matches SET status = ? WHERE id = ?').run(status, id);
    res.json({ success: true });
  });

  // Votes
  app.post('/api/matches/:id/vote', (req, res) => {
    const { id } = req.params;
    const { player_id, voter_name, note } = req.body;
    
    const match = db.prepare('SELECT status FROM matches WHERE id = ?').get(id) as { status: string };
    if (!match || match.status !== 'open') {
      return res.status(400).json({ message: 'Voting is closed for this match' });
    }

    const result = db.prepare('INSERT INTO votes (match_id, player_id, voter_name, note) VALUES (?, ?, ?, ?)').run(id, player_id, voter_name, note || null);
    res.json({ success: true, voteId: result.lastInsertRowid });
  });

  app.get('/api/matches/:id/results', (req, res) => {
    const { id } = req.params;
    const votes = db.prepare(`
      SELECT v.*, p.name as player_name 
      FROM votes v 
      JOIN players p ON v.player_id = p.id 
      WHERE v.match_id = ?
    `).all(id);
    res.json(votes);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
