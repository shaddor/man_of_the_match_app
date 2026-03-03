import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ArrowLeft, CheckCircle2, QrCode, Lock, Unlock, Trophy } from 'lucide-react';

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

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!match) return null;

  const voteUrl = `${window.location.origin}/vote/${id}`;

  // Calculate results
  const results = votes.reduce((acc: any, vote: any) => {
    acc[vote.player_id] = acc[vote.player_id] || { name: vote.player_name, count: 0, notes: [] };
    acc[vote.player_id].count += 1;
    if (vote.note) acc[vote.player_id].notes.push({ voter: vote.voter_name, text: vote.note });
    return acc;
  }, {});

  const sortedResults = Object.values(results).sort((a: any, b: any) => b.count - a.count) as any[];
  const winner = sortedResults[0];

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
              <p className="text-slate-500">{match.date}</p>
            </div>
          </div>
          <Button 
            variant={match.status === 'open' ? 'destructive' : 'default'}
            onClick={toggleStatus}
          >
            {match.status === 'open' ? <><Lock className="w-4 h-4 mr-2" /> Close Voting</> : <><Unlock className="w-4 h-4 mr-2" /> Open Voting</>}
          </Button>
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
              <div className="text-center w-full">
                <p className="text-sm text-slate-500 mb-2 truncate px-4">{voteUrl}</p>
                <Button variant="outline" className="w-full" onClick={() => navigator.clipboard.writeText(voteUrl)}>
                  Copy Link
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
              {sortedResults.length === 0 ? (
                <div className="text-center py-12 text-slate-500">No votes cast yet.</div>
              ) : (
                <div className="space-y-6">
                  {/* Winner Banner */}
                  {winner && match.status === 'closed' && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 flex items-center justify-between">
                      <div>
                        <h3 className="text-yellow-800 font-semibold text-lg">Man of the Match</h3>
                        <p className="text-yellow-900 text-2xl font-bold">{winner.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-yellow-800 font-medium">{winner.count} votes</p>
                      </div>
                    </div>
                  )}

                  {/* Leaderboard */}
                  <div className="space-y-4">
                    {sortedResults.map((result: any, index: number) => (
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
                              <div key={i} className="bg-slate-50 rounded p-3 text-sm">
                                <span className="font-medium text-slate-700">{note.voter}: </span>
                                <span className="text-slate-600 italic">"{note.text}"</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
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
