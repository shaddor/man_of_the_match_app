import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ArrowLeft, CheckCircle2, QrCode, Lock, Unlock, Trophy, Frown, Trash2, Star, Share2, PlayCircle, Mail } from 'lucide-react';
import { formatDate } from '../utils/date';

export default function MatchDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState<any>(null);
  const [votes, setVotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = localStorage.getItem('adminUser');
    if (!user) {
      navigate('/');
      return;
    }
    fetchMatchData();
  }, [id, navigate]);

  const fetchMatchData = async () => {
    try {
      const [matchRes, votesRes] = await Promise.all([
        fetch(`/api/matches/${id}`),
        fetch(`/api/matches/${id}/results`)
      ]);
      
      if (!matchRes.ok) throw new Error('Match not found');
      
      setMatch(await matchRes.json());
      setVotes(await votesRes.json());
    } catch (err) {
      console.error(err);
      navigate('/admin');
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async () => {
    const newStatus = match.status === 'open' ? 'closed' : 'open';
    await fetch(`/api/matches/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    fetchMatchData();
  };

  const handleDeleteVote = async (voteId: number) => {
    if (!confirm('Are you sure you want to delete this vote?')) return;
    await fetch(`/api/votes/${voteId}`, { method: 'DELETE' });
    fetchMatchData();
  };

  const handleToggleHighlight = async (voteId: number, currentStatus: number) => {
    await fetch(`/api/votes/${voteId}/highlight`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_highlighted: currentStatus ? 0 : 1 })
    });
    fetchMatchData();
  };

  const handleNotifyTeam = async () => {
    try {
      const res = await fetch(`/api/matches/${id}/players/active`);
      if (!res.ok) throw new Error('Failed to fetch players');
      const players = await res.json();
      
      const emails = players
        .map((p: any) => p.email)
        .filter((email: string) => email && email.trim() !== '');
        
      if (emails.length === 0) {
        alert('No email addresses found for the players in this team.');
        return;
      }

      const voteUrl = `${window.location.origin}/vote/${id}`;
      const subject = encodeURIComponent(`Voting is open for ${match.title}!`);
      const body = encodeURIComponent(`Hi team,\n\nVoting is now open for ${match.title}.\n\nPlease cast your votes for Man of the Match and Dick of the Day here:\n${voteUrl}\n\nThanks!`);
      
      window.location.href = `mailto:?bcc=${emails.join(',')}&subject=${subject}&body=${body}`;
    } catch (err) {
      console.error(err);
      alert('Failed to notify team.');
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!match) return null;

  const voteUrl = `${window.location.origin}/vote/${id}`;

  // Calculate results
  const motmResults = votes.filter(v => v.vote_type === 'motm').reduce((acc: any, vote: any) => {
    acc[vote.player_id] = acc[vote.player_id] || { name: vote.player_name, count: 0, notes: [] };
    acc[vote.player_id].count += 1;
    if (vote.note) acc[vote.player_id].notes.push({ id: vote.id, voter: vote.voter_name, text: vote.note, is_highlighted: vote.is_highlighted });
    return acc;
  }, {});

  const dotdResults = votes.filter(v => v.vote_type === 'dotd').reduce((acc: any, vote: any) => {
    acc[vote.player_id] = acc[vote.player_id] || { name: vote.player_name, count: 0, notes: [] };
    acc[vote.player_id].count += 1;
    if (vote.note) acc[vote.player_id].notes.push({ id: vote.id, voter: vote.voter_name, text: vote.note, is_highlighted: vote.is_highlighted });
    return acc;
  }, {});

  const sortedMotmResults = Object.values(motmResults).sort((a: any, b: any) => b.count - a.count) as any[];
  const sortedDotdResults = Object.values(dotdResults).sort((a: any, b: any) => b.count - a.count) as any[];
  
  const motmWinner = sortedMotmResults[0];
  const dotdWinner = sortedDotdResults[0];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link to="/admin">
              <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{match.title}</h1>
              <p className="text-slate-500">{formatDate(match.date)}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {match.status === 'closed' && (
              <Link to={`/admin/matches/${id}/presentation`}>
                <Button variant="default" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <PlayCircle className="w-4 h-4 mr-2" /> Presentation Mode
                </Button>
              </Link>
            )}
            <Button 
              variant={match.status === 'open' ? 'destructive' : 'outline'}
              onClick={toggleStatus}
            >
              {match.status === 'open' ? <><Lock className="w-4 h-4 mr-2" /> Close Voting</> : <><Unlock className="w-4 h-4 mr-2" /> Open Voting</>}
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* QR Code Section */}
          <Card className="md:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center">
                <QrCode className="w-5 h-5 mr-2" />
                Voting Link
              </CardTitle>
              <CardDescription>Scan to vote for Man of the Match</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center p-8 space-y-6">
              <div className="p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                <QRCodeSVG value={voteUrl} size={200} />
              </div>
              <div className="text-center w-full space-y-3">
                <p className="text-sm text-slate-500 mb-2 truncate px-4">{voteUrl}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="w-full" onClick={() => navigator.clipboard.writeText(voteUrl)}>
                    Copy Link
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => {
                    const message = `🚨 Voting is now open for ${match.title}! 🚨\n\nCast your votes for Man of the Match and Dick of the Day here:\n${voteUrl}`;
                    navigator.clipboard.writeText(message);
                    alert('Message copied to clipboard! You can now paste it into your team WhatsApp group.');
                  }}>
                    <Share2 className="w-4 h-4 mr-2" /> Share
                  </Button>
                </div>
                <Button variant="default" className="w-full bg-slate-900 hover:bg-slate-800" onClick={handleNotifyTeam}>
                  <Mail className="w-4 h-4 mr-2" /> Notify Team via Email
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trophy className="w-5 h-5 mr-2 text-yellow-500" />
                Results ({votes.length} total votes)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {votes.length === 0 ? (
                <div className="text-center py-12 text-slate-500">No votes cast yet.</div>
              ) : (
                <div className="space-y-8">
                  {/* Winners Banner */}
                  {match.status === 'closed' && (motmWinner || dotdWinner) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {motmWinner && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 flex flex-col justify-between">
                          <h3 className="text-yellow-800 font-semibold text-lg flex items-center">
                            <Trophy className="w-4 h-4 mr-2" /> Man of the Match
                          </h3>
                          <p className="text-yellow-900 text-2xl font-bold mt-2">{motmWinner.name}</p>
                          <p className="text-yellow-800 font-medium mt-1">{motmWinner.count} votes</p>
                        </div>
                      )}
                      {dotdWinner && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col justify-between">
                          <h3 className="text-red-800 font-semibold text-lg flex items-center">
                            <Frown className="w-4 h-4 mr-2" /> Dick of the Day
                          </h3>
                          <p className="text-red-900 text-2xl font-bold mt-2">{dotdWinner.name}</p>
                          <p className="text-red-800 font-medium mt-1">{dotdWinner.count} votes</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* MOTM Leaderboard */}
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-4 flex items-center">
                        <Trophy className="w-4 h-4 mr-2 text-yellow-500" /> Man of the Match Votes
                      </h3>
                      {sortedMotmResults.length === 0 ? (
                        <p className="text-sm text-slate-500">No votes yet.</p>
                      ) : (
                        <div className="space-y-4">
                          {sortedMotmResults.map((result: any, index: number) => (
                            <div key={index} className="bg-white border border-slate-200 rounded-lg p-4">
                              <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center space-x-3">
                                  <span className="text-lg font-bold text-slate-400 w-6">{index + 1}.</span>
                                  <span className="text-lg font-semibold text-slate-900">{result.name}</span>
                                </div>
                                <span className="bg-slate-100 text-slate-800 px-3 py-1 rounded-full text-sm font-medium">
                                  {result.count} {result.count === 1 ? 'vote' : 'votes'}
                                </span>
                              </div>
                              
                              {result.notes.length > 0 && (
                                <div className="mt-4 space-y-2 pl-9">
                                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Notes</p>
                                  {result.notes.map((note: any, i: number) => (
                                    <div key={i} className={`rounded p-3 text-sm flex justify-between items-start group ${note.is_highlighted ? 'bg-yellow-100 border border-yellow-300' : 'bg-slate-50'}`}>
                                      <div>
                                        <span className="font-medium text-slate-700">{note.voter}: </span>
                                        <span className="text-slate-600 italic">"{note.text}"</span>
                                      </div>
                                      <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleToggleHighlight(note.id, note.is_highlighted)} className={`p-1 rounded hover:bg-slate-200 ${note.is_highlighted ? 'text-yellow-600' : 'text-slate-400'}`}>
                                          <Star className="w-4 h-4" fill={note.is_highlighted ? "currentColor" : "none"} />
                                        </button>
                                        <button onClick={() => handleDeleteVote(note.id)} className="p-1 rounded hover:bg-red-100 text-red-500">
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* DOTD Leaderboard */}
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-4 flex items-center">
                        <Frown className="w-4 h-4 mr-2 text-red-400" /> Dick of the Day Votes
                      </h3>
                      {sortedDotdResults.length === 0 ? (
                        <p className="text-sm text-slate-500">No votes yet.</p>
                      ) : (
                        <div className="space-y-4">
                          {sortedDotdResults.map((result: any, index: number) => (
                            <div key={index} className="bg-white border border-slate-200 rounded-lg p-4">
                              <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center space-x-3">
                                  <span className="text-lg font-bold text-slate-400 w-6">{index + 1}.</span>
                                  <span className="text-lg font-semibold text-slate-900">{result.name}</span>
                                </div>
                                <span className="bg-slate-100 text-slate-800 px-3 py-1 rounded-full text-sm font-medium">
                                  {result.count} {result.count === 1 ? 'vote' : 'votes'}
                                </span>
                              </div>
                              
                              {result.notes.length > 0 && (
                                <div className="mt-4 space-y-2 pl-9">
                                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Notes</p>
                                  {result.notes.map((note: any, i: number) => (
                                    <div key={i} className={`rounded p-3 text-sm flex justify-between items-start group ${note.is_highlighted ? 'bg-red-100 border border-red-300' : 'bg-slate-50'}`}>
                                      <div>
                                        <span className="font-medium text-slate-700">{note.voter}: </span>
                                        <span className="text-slate-600 italic">"{note.text}"</span>
                                      </div>
                                      <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleToggleHighlight(note.id, note.is_highlighted)} className={`p-1 rounded hover:bg-slate-200 ${note.is_highlighted ? 'text-red-600' : 'text-slate-400'}`}>
                                          <Star className="w-4 h-4" fill={note.is_highlighted ? "currentColor" : "none"} />
                                        </button>
                                        <button onClick={() => handleDeleteVote(note.id)} className="p-1 rounded hover:bg-red-100 text-red-500">
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
