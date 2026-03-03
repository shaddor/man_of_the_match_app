import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LogOut, Plus, Trash2, Users, Calendar } from 'lucide-react';

export default function AdminDashboard() {
  const [players, setPlayers] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newMatchTitle, setNewMatchTitle] = useState('');
  const [newMatchDate, setNewMatchDate] = useState('');
  
  const navigate = useNavigate();

  useEffect(() => {
    const user = localStorage.getItem('adminUser');
    if (!user) {
      navigate('/');
      return;
    }
    fetchData();
  }, [navigate]);

  const fetchData = async () => {
    const [playersRes, matchesRes] = await Promise.all([
      fetch('/api/players'),
      fetch('/api/matches')
    ]);
    setPlayers(await playersRes.json());
    setMatches(await matchesRes.json());
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    
    await fetch('/api/players', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newPlayerName }),
    });
    setNewPlayerName('');
    fetchData();
  };

  const handleDeletePlayer = async (id: number) => {
    await fetch(`/api/players/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const handleAddMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatchTitle.trim() || !newMatchDate) return;
    
    await fetch('/api/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newMatchTitle, date: newMatchDate }),
    });
    setNewMatchTitle('');
    setNewMatchDate('');
    fetchData();
  };

  const handleLogout = () => {
    localStorage.removeItem('adminUser');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Matches Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Matches
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddMatch} className="flex gap-2 mb-6">
                <Input 
                  placeholder="Match Title (e.g. vs Eagles)" 
                  value={newMatchTitle}
                  onChange={(e) => setNewMatchTitle(e.target.value)}
                  className="flex-1"
                />
                <Input 
                  type="date"
                  value={newMatchDate}
                  onChange={(e) => setNewMatchDate(e.target.value)}
                  className="w-40"
                />
                <Button type="submit"><Plus className="w-4 h-4" /></Button>
              </form>

              <div className="space-y-3">
                {matches.map(match => (
                  <Link key={match.id} to={`/admin/matches/${match.id}`}>
                    <div className="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors mb-2">
                      <div>
                        <h3 className="font-medium text-slate-900">{match.title}</h3>
                        <p className="text-sm text-slate-500">{match.date}</p>
                      </div>
                      <div className="flex items-center">
                        <span className={`px-2 py-1 text-xs rounded-full ${match.status === 'open' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'}`}>
                          {match.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
                {matches.length === 0 && <p className="text-sm text-slate-500 text-center py-4">No matches created yet.</p>}
              </div>
            </CardContent>
          </Card>

          {/* Players Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Team Roster
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddPlayer} className="flex gap-2 mb-6">
                <Input 
                  placeholder="Player Name" 
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                />
                <Button type="submit"><Plus className="w-4 h-4" /></Button>
              </form>

              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {players.map(player => (
                  <div key={player.id} className="flex items-center justify-between p-3 rounded-lg bg-white border border-slate-100">
                    <span className="font-medium text-slate-700">{player.name}</span>
                    <Button variant="ghost" size="icon" onClick={() => handleDeletePlayer(player.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {players.length === 0 && <p className="text-sm text-slate-500 text-center py-4">No players added yet.</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
