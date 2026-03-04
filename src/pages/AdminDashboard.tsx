import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LogOut, Plus, Trash2, Users, Calendar, Trophy, Frown, Settings, Mail, Edit2, Check, X } from 'lucide-react';
import { formatDate } from '../utils/date';

export default function AdminDashboard() {
  const [team, setTeam] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [playerStats, setPlayerStats] = useState<any[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerEmail, setNewPlayerEmail] = useState('');
  const [editingPlayerId, setEditingPlayerId] = useState<number | null>(null);
  const [editingPlayerEmail, setEditingPlayerEmail] = useState('');
  const [newMatchTitle, setNewMatchTitle] = useState('');
  const [newMatchDate, setNewMatchDate] = useState('');
  const [teamName, setTeamName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [admins, setAdmins] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  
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
    const userStr = localStorage.getItem('adminUser');
    if (!userStr) return;
    const user = JSON.parse(userStr);
    const teamId = user.team_id || 1;

    const [teamRes, playersRes, matchesRes, statsRes, adminsRes] = await Promise.all([
      fetch(`/api/teams/${teamId}`),
      fetch(`/api/teams/${teamId}/players`),
      fetch(`/api/teams/${teamId}/matches`),
      fetch(`/api/teams/${teamId}/stats/players`),
      fetch(`/api/teams/${teamId}/admins`)
    ]);
    
    const teamData = await teamRes.json();
    setTeam(teamData);
    setTeamName(teamData.name);
    setPlayers(await playersRes.json());
    setMatches(await matchesRes.json());
    setPlayerStats(await statsRes.json());
    setAdmins(await adminsRes.json());
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim() || !team) return;
    
    await fetch(`/api/teams/${team.id}/players`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newPlayerName, email: newPlayerEmail }),
    });
    setNewPlayerName('');
    setNewPlayerEmail('');
    fetchData();
  };

  const handleUpdatePlayerEmail = async (id: number) => {
    await fetch(`/api/players/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: editingPlayerEmail }),
    });
    setEditingPlayerId(null);
    setEditingPlayerEmail('');
    fetchData();
  };

  const handleDeletePlayer = async (id: number) => {
    await fetch(`/api/players/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const handleAddMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatchTitle.trim() || !newMatchDate || !team) return;
    
    await fetch(`/api/teams/${team.id}/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newMatchTitle, date: newMatchDate }),
    });
    setNewMatchTitle('');
    setNewMatchDate('');
    fetchData();
  };

  const handleUpdateTeamName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !team) return;

    await fetch(`/api/teams/${team.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: teamName }),
    });
    fetchData();
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim() || !newAdminPassword.trim() || !team) return;

    await fetch(`/api/teams/${team.id}/admins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newAdminEmail, password: newAdminPassword }),
    });
    setNewAdminEmail('');
    setNewAdminPassword('');
    fetchData();
  };

  const handleLogout = () => {
    localStorage.removeItem('adminUser');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <h1 className="text-3xl font-bold text-slate-900">{team?.name || 'Admin Dashboard'}</h1>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        <div className="flex space-x-1 border-b border-slate-200 pb-px overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Matches Overview
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap ${
              activeTab === 'team'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Team Overview
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap ${
              activeTab === 'stats'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            All-Time Stats
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap ${
              activeTab === 'settings'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            Settings
          </button>
        </div>

        {activeTab === 'settings' && (
          <div className="grid md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Team Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateTeamName} className="flex gap-2">
                  <Input 
                    placeholder="Team Name" 
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                  />
                  <Button type="submit">Save</Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Team Admins</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddAdmin} className="flex gap-2 mb-4">
                  <Input 
                    type="email"
                    placeholder="Email" 
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                  />
                  <Input 
                    type="password"
                    placeholder="Password" 
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                  />
                  <Button type="submit"><Plus className="w-4 h-4" /></Button>
                </form>
                <div className="space-y-2">
                  {admins.map(admin => (
                    <div key={admin.id} className="p-2 bg-slate-50 rounded border border-slate-100 text-sm">
                      {admin.email}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="grid md:grid-cols-1 gap-8">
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
                          <p className="text-sm text-slate-500">{formatDate(match.date)}</p>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-sm text-slate-500">
                            {match.total_votes || 0} votes
                          </div>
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
          </div>
        )}

        {activeTab === 'team' && (
          <div className="grid md:grid-cols-1 gap-8">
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
                    className="flex-1"
                  />
                  <Input 
                    type="email"
                    placeholder="Email Address (Optional)" 
                    value={newPlayerEmail}
                    onChange={(e) => setNewPlayerEmail(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="submit"><Plus className="w-4 h-4" /></Button>
                </form>

                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {players.filter(p => p.active === 1).map(player => (
                    <div key={player.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg bg-white border border-slate-100 gap-2">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-700">{player.name}</span>
                        {editingPlayerId === player.id ? (
                          <div className="flex items-center mt-1 gap-2">
                            <Input 
                              type="email" 
                              size={1}
                              className="h-7 text-xs w-48" 
                              value={editingPlayerEmail} 
                              onChange={(e) => setEditingPlayerEmail(e.target.value)} 
                              placeholder="Enter email to link account"
                            />
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600" onClick={() => handleUpdatePlayerEmail(player.id)}>
                              <Check className="w-3 h-3" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400" onClick={() => setEditingPlayerId(null)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center text-xs text-slate-500 mt-1">
                            <Mail className="w-3 h-3 mr-1" />
                            {player.email || 'N/A'}
                            <button 
                              onClick={() => {
                                setEditingPlayerId(player.id);
                                setEditingPlayerEmail(player.email || '');
                              }}
                              className="ml-2 text-indigo-500 hover:text-indigo-700 flex items-center"
                            >
                              <Edit2 className="w-3 h-3 mr-1" /> Assign Account
                            </button>
                          </div>
                        )}
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => handleDeletePlayer(player.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50 self-end sm:self-auto">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {players.filter(p => p.active === 1).length === 0 && <p className="text-sm text-slate-500 text-center py-4">No active players.</p>}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'stats' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trophy className="w-5 h-5 mr-2" />
                All-Time Player Stats
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                      <th className="px-6 py-3">Player</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-center">Man of the Match Votes</th>
                      <th className="px-6 py-3 text-center">Dick of the Day Votes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {playerStats.map(stat => (
                      <tr key={stat.id} className="bg-white border-b border-slate-100">
                        <td className="px-6 py-4 font-medium text-slate-900">{stat.name}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs rounded-full ${stat.active === 1 ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                            {stat.active === 1 ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center">
                            <Trophy className="w-4 h-4 text-yellow-500 mr-1" />
                            {stat.total_motm_votes}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center">
                            <Frown className="w-4 h-4 text-red-400 mr-1" />
                            {stat.total_dotd_votes}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {playerStats.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-slate-500">No stats available yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
