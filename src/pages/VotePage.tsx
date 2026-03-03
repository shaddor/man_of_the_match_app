import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { User, MessageSquare, Trophy, CheckCircle2 } from 'lucide-react';

export default function VotePage() {
  const { matchId } = useParams();
  const [match, setMatch] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [voterName, setVoterName] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [matchRes, playersRes] = await Promise.all([
          fetch(`/api/matches/${matchId}`),
          fetch('/api/players')
        ]);
        
        if (!matchRes.ok) throw new Error('Match not found');
        
        const matchData = await matchRes.json();
        setMatch(matchData);
        setPlayers(await playersRes.json());
      } catch (err) {
        setError('Match not found or voting is unavailable.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [matchId]);

  const handleVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterName.trim() || !selectedPlayer) {
      setError('Please enter your name and select a player.');
      return;
    }

    try {
      const res = await fetch(`/api/matches/${matchId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_id: selectedPlayer,
          voter_name: voterName,
          note: note
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit vote');
      
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  
  if (error && !match) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center py-12">
          <p className="text-red-500 font-medium">{error}</p>
        </Card>
      </div>
    );
  }

  if (match?.status !== 'open') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center py-12">
          <Trophy className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Voting Closed</h2>
          <p className="text-slate-500">Voting for {match?.title} has ended.</p>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center py-12">
          <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Vote Submitted!</h2>
          <p className="text-slate-500">Thank you for voting for Man of the Match.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-md mb-8 text-center">
        <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-slate-900">{match.title}</h1>
        <p className="text-slate-500 mt-2">{match.date}</p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Cast Your Vote</CardTitle>
          <CardDescription>Select the Man of the Match and leave an optional note.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVote} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center">
                <User className="w-4 h-4 mr-2 text-slate-500" />
                Your Name <span className="text-red-500 ml-1">*</span>
              </label>
              <Input 
                placeholder="John Doe" 
                value={voterName}
                onChange={(e) => setVoterName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Select Player <span className="text-red-500 ml-1">*</span></label>
              <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto p-1">
                {players.map(player => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => setSelectedPlayer(player.id)}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      selectedPlayer === player.id 
                        ? 'border-slate-900 bg-slate-900 text-white shadow-md' 
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <span className="font-medium">{player.name}</span>
                    {selectedPlayer === player.id && <CheckCircle2 className="w-5 h-5 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center">
                <MessageSquare className="w-4 h-4 mr-2 text-slate-500" />
                Note (Optional)
              </label>
              <textarea 
                className="flex min-h-[80px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Great performance today!"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}
            
            <Button type="submit" className="w-full h-12 text-lg" disabled={!selectedPlayer || !voterName.trim()}>
              Submit Vote
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
