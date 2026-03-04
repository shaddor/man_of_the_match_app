import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { User, MessageSquare, Trophy, CheckCircle2, Frown } from 'lucide-react';
import { formatDate } from '../utils/date';

export default function VotePage() {
  const { matchId } = useParams();
  const [match, setMatch] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [voterName, setVoterName] = useState('');
  const [selectedMotmPlayer, setSelectedMotmPlayer] = useState<number | null>(null);
  const [selectedDotdPlayer, setSelectedDotdPlayer] = useState<number | null>(null);
  const [motmNote, setMotmNote] = useState('');
  const [dotdNote, setDotdNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [matchRes, playersRes] = await Promise.all([
          fetch(`/api/matches/${matchId}`),
          fetch(`/api/matches/${matchId}/players/active`)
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
    if (!voterName.trim() || !selectedMotmPlayer || !selectedDotdPlayer) {
      setError('Please enter your name and select a player for both categories.');
      return;
    }

    if (selectedMotmPlayer === selectedDotdPlayer) {
      setError('You cannot vote for the same player for both Man of the Match and Dick of the Day.');
      return;
    }

    try {
      // Submit MOTM vote
      const motmRes = await fetch(`/api/matches/${matchId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_id: selectedMotmPlayer,
          voter_name: voterName,
          note: motmNote,
          vote_type: 'motm'
        })
      });

      const motmData = await motmRes.json();
      if (!motmRes.ok) throw new Error(motmData.message || 'Failed to submit MOTM vote');

      // Submit DOTD vote
      const dotdRes = await fetch(`/api/matches/${matchId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          player_id: selectedDotdPlayer,
          voter_name: voterName,
          note: dotdNote,
          vote_type: 'dotd'
        })
      });

      const dotdData = await dotdRes.json();
      if (!dotdRes.ok) throw new Error(dotdData.message || 'Failed to submit DOTD vote');
      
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
        <p className="text-slate-500 mt-2">{formatDate(match.date)}</p>
      </div>

      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Cast Your Vote</CardTitle>
          <CardDescription>Select the Man of the Match and Dick of the Day.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVote} className="space-y-8">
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

            <div className="grid md:grid-cols-2 gap-8">
              {/* MOTM Section */}
              <div className="space-y-4 bg-yellow-50/50 p-4 rounded-xl border border-yellow-100">
                <h3 className="font-semibold text-yellow-800 flex items-center">
                  <Trophy className="w-4 h-4 mr-2" /> Man of the Match <span className="text-red-500 ml-1">*</span>
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto p-1">
                    {players.map(player => (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => setSelectedMotmPlayer(player.id)}
                        className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                          selectedMotmPlayer === player.id 
                            ? 'border-yellow-500 bg-yellow-500 text-white shadow-sm' 
                            : 'border-slate-200 bg-white hover:border-yellow-200 hover:bg-yellow-50 text-slate-900'
                        }`}
                      >
                        <span className="font-medium text-sm">{player.name}</span>
                        {selectedMotmPlayer === player.id && <CheckCircle2 className="w-4 h-4 text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium flex items-center text-slate-600">
                    <MessageSquare className="w-3 h-3 mr-1" /> Note (Optional)
                  </label>
                  <textarea 
                    className="flex min-h-[60px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 focus-visible:ring-offset-2"
                    placeholder="Great performance today!"
                    value={motmNote}
                    onChange={(e) => setMotmNote(e.target.value)}
                  />
                </div>
              </div>

              {/* DOTD Section */}
              <div className="space-y-4 bg-red-50/50 p-4 rounded-xl border border-red-100">
                <h3 className="font-semibold text-red-800 flex items-center">
                  <Frown className="w-4 h-4 mr-2" /> Dick of the Day <span className="text-red-500 ml-1">*</span>
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto p-1">
                    {players.map(player => (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => setSelectedDotdPlayer(player.id)}
                        className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                          selectedDotdPlayer === player.id 
                            ? 'border-red-500 bg-red-500 text-white shadow-sm' 
                            : 'border-slate-200 bg-white hover:border-red-200 hover:bg-red-50 text-slate-900'
                        }`}
                      >
                        <span className="font-medium text-sm">{player.name}</span>
                        {selectedDotdPlayer === player.id && <CheckCircle2 className="w-4 h-4 text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium flex items-center text-slate-600">
                    <MessageSquare className="w-3 h-3 mr-1" /> Note (Optional)
                  </label>
                  <textarea 
                    className="flex min-h-[60px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
                    placeholder="What went wrong?"
                    value={dotdNote}
                    onChange={(e) => setDotdNote(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {error && <p className="text-sm text-red-500 text-center">{error}</p>}
            
            <Button type="submit" className="w-full h-12 text-lg" disabled={!selectedMotmPlayer || !selectedDotdPlayer || !voterName.trim()}>
              Submit Votes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
