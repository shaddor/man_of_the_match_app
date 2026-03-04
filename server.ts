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
  CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    team_id INTEGER,
    FOREIGN KEY (team_id) REFERENCES teams (id)
  );

  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    active INTEGER DEFAULT 1,
    team_id INTEGER,
    FOREIGN KEY (team_id) REFERENCES teams (id)
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    date TEXT,
    status TEXT DEFAULT 'open',
    team_id INTEGER,
    FOREIGN KEY (team_id) REFERENCES teams (id)
  );

  CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER,
    player_id INTEGER,
    voter_name TEXT,
    note TEXT,
    vote_type TEXT DEFAULT 'motm',
    is_highlighted INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_id) REFERENCES matches (id),
    FOREIGN KEY (player_id) REFERENCES players (id)
  );
`);

// Create default team if none exists
const teamCount = db.prepare('SELECT COUNT(*) as count FROM teams').get() as { count: number };
let defaultTeamId = 1;
if (teamCount.count === 0) {
  const res = db.prepare('INSERT INTO teams (name) VALUES (?)').run('My Team');
  defaultTeamId = res.lastInsertRowid as number;
}

// Add team_id to admin_users
try {
  db.prepare('ALTER TABLE admin_users ADD COLUMN team_id INTEGER REFERENCES teams(id)').run();
  db.prepare('UPDATE admin_users SET team_id = ? WHERE team_id IS NULL').run(defaultTeamId);
} catch (e) {}

// Add team_id to players
try {
  db.prepare('ALTER TABLE players ADD COLUMN team_id INTEGER REFERENCES teams(id)').run();
  db.prepare('UPDATE players SET team_id = ? WHERE team_id IS NULL').run(defaultTeamId);
} catch (e) {}

// Add team_id to matches
try {
  db.prepare('ALTER TABLE matches ADD COLUMN team_id INTEGER REFERENCES teams(id)').run();
  db.prepare('UPDATE matches SET team_id = ? WHERE team_id IS NULL').run(defaultTeamId);
} catch (e) {}

// Add is_highlighted to votes
try {
  db.prepare('ALTER TABLE votes ADD COLUMN is_highlighted INTEGER DEFAULT 0').run();
} catch (e) {}

// Add email to players
try {
  db.prepare('ALTER TABLE players ADD COLUMN email TEXT').run();
} catch (e) {
  // Column might already exist, ignore error
}

// Add active column to players if it doesn't exist
try {
  db.prepare('ALTER TABLE players ADD COLUMN active INTEGER DEFAULT 1').run();
} catch (e) {
  // Column might already exist, ignore error
}

// Add vote_type column to votes if it doesn't exist
try {
  db.prepare("ALTER TABLE votes ADD COLUMN vote_type TEXT DEFAULT 'motm'").run();
} catch (e) {
  // Column might already exist, ignore error
}

// Create default admin if not exists
const adminCount = db.prepare('SELECT COUNT(*) as count FROM admin_users').get() as { count: number };
if (adminCount.count === 0) {
  db.prepare('INSERT INTO admin_users (email, password, team_id) VALUES (?, ?, ?)').run('admin@example.com', 'admin123', defaultTeamId);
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
      res.json({ success: true, user: { id: (user as any).id, email: (user as any).email, team_id: (user as any).team_id } });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, password } = req.body;
    try {
      // Check if player exists with this email
      const existingPlayer = db.prepare('SELECT * FROM players WHERE email = ?').get(email) as any;
      
      let teamId;
      if (existingPlayer) {
        teamId = existingPlayer.team_id;
      } else {
        // Create a new team for the user
        const teamResult = db.prepare('INSERT INTO teams (name) VALUES (?)').run('My Team');
        teamId = teamResult.lastInsertRowid;
      }
      
      const userResult = db.prepare('INSERT INTO admin_users (email, password, team_id) VALUES (?, ?, ?)').run(email, password, teamId);
      res.json({ success: true, user: { id: userResult.lastInsertRowid, email, team_id: teamId } });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Email already exists' });
    }
  });

  // Team
  app.get('/api/teams/:id', (req, res) => {
    const { id } = req.params;
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
    res.json(team);
  });

  app.patch('/api/teams/:id', (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    db.prepare('UPDATE teams SET name = ? WHERE id = ?').run(name, id);
    res.json({ success: true });
  });

  app.get('/api/teams/:id/admins', (req, res) => {
    const { id } = req.params;
    const admins = db.prepare('SELECT id, email FROM admin_users WHERE team_id = ?').all(id);
    res.json(admins);
  });

  app.post('/api/teams/:id/admins', (req, res) => {
    const { id } = req.params;
    const { email, password } = req.body;
    try {
      const result = db.prepare('INSERT INTO admin_users (email, password, team_id) VALUES (?, ?, ?)').run(email, password, id);
      res.json({ success: true, admin: { id: result.lastInsertRowid, email } });
    } catch (error) {
      res.status(400).json({ success: false, message: 'Email already exists' });
    }
  });

  // Players
  app.get('/api/teams/:teamId/players', (req, res) => {
    const { teamId } = req.params;
    const players = db.prepare('SELECT * FROM players WHERE team_id = ?').all(teamId);
    res.json(players);
  });

  app.get('/api/teams/:teamId/players/active', (req, res) => {
    const { teamId } = req.params;
    const players = db.prepare('SELECT * FROM players WHERE team_id = ? AND active = 1').all(teamId);
    res.json(players);
  });

  app.post('/api/teams/:teamId/players', (req, res) => {
    const { teamId } = req.params;
    const { name, email } = req.body;
    const result = db.prepare('INSERT INTO players (name, email, active, team_id) VALUES (?, ?, 1, ?)').run(name, email || null, teamId);
    res.json({ id: result.lastInsertRowid, name, email: email || null, active: 1, team_id: teamId });
  });

  app.patch('/api/players/:id', (req, res) => {
    const { id } = req.params;
    const { email } = req.body;
    db.prepare('UPDATE players SET email = ? WHERE id = ?').run(email || null, id);
    res.json({ success: true });
  });

  app.delete('/api/players/:id', (req, res) => {
    const { id } = req.params;
    try {
      // Instead of deleting, we mark as inactive to preserve history
      db.prepare('UPDATE players SET active = 0 WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Failed to deactivate player' });
    }
  });

  // Matches
  app.get('/api/teams/:teamId/matches', (req, res) => {
    const { teamId } = req.params;
    const matches = db.prepare(`
      SELECT m.*, 
             COUNT(v.id) as total_votes
      FROM matches m
      LEFT JOIN votes v ON m.id = v.match_id
      WHERE m.team_id = ? 
      GROUP BY m.id
      ORDER BY m.id DESC
    `).all(teamId);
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

  app.get('/api/matches/:id/players/active', (req, res) => {
    const { id } = req.params;
    const match = db.prepare('SELECT team_id FROM matches WHERE id = ?').get(id) as { team_id: number };
    if (match) {
      const players = db.prepare('SELECT * FROM players WHERE team_id = ? AND active = 1').all(match.team_id);
      res.json(players);
    } else {
      res.status(404).json({ message: 'Match not found' });
    }
  });

  app.post('/api/teams/:teamId/matches', (req, res) => {
    const { teamId } = req.params;
    const { title, date } = req.body;
    const result = db.prepare('INSERT INTO matches (title, date, status, team_id) VALUES (?, ?, ?, ?)').run(title, date, 'open', teamId);
    res.json({ id: result.lastInsertRowid, title, date, status: 'open', team_id: teamId });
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
    const { player_id, voter_name, note, vote_type } = req.body;
    
    const match = db.prepare('SELECT status FROM matches WHERE id = ?').get(id) as { status: string };
    if (!match || match.status !== 'open') {
      return res.status(400).json({ message: 'Voting is closed for this match' });
    }

    const type = vote_type || 'motm';
    const result = db.prepare('INSERT INTO votes (match_id, player_id, voter_name, note, vote_type) VALUES (?, ?, ?, ?, ?)').run(id, player_id, voter_name, note || null, type);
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

  app.delete('/api/votes/:id', (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM votes WHERE id = ?').run(id);
    res.json({ success: true });
  });

  app.patch('/api/votes/:id/highlight', (req, res) => {
    const { id } = req.params;
    const { is_highlighted } = req.body;
    db.prepare('UPDATE votes SET is_highlighted = ? WHERE id = ?').run(is_highlighted ? 1 : 0, id);
    res.json({ success: true });
  });

  app.get('/api/teams/:teamId/stats/players', (req, res) => {
    const { teamId } = req.params;
    const stats = db.prepare(`
      SELECT 
        p.id, 
        p.name, 
        p.active,
        SUM(CASE WHEN v.vote_type = 'motm' THEN 1 ELSE 0 END) as total_motm_votes,
        SUM(CASE WHEN v.vote_type = 'dotd' THEN 1 ELSE 0 END) as total_dotd_votes
      FROM players p
      LEFT JOIN votes v ON p.id = v.player_id
      WHERE p.team_id = ?
      GROUP BY p.id
      ORDER BY total_motm_votes DESC, p.name ASC
    `).all(teamId);
    res.json(stats);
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
