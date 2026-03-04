import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Trophy, Frown, ArrowRight, ArrowLeft, X, PartyPopper } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDate } from '../utils/date';

export default function PresentationMode() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState<any>(null);
  const [votes, setVotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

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
      navigate(`/admin/matches/${id}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">Loading...</div>;
  if (!match) return null;

  // Prepare slides
  const slides: any[] = [];
  
  // 1. Intro
  slides.push({ 
    type: 'intro', 
    title: match.title, 
    subtitle: `The Results Are In • ${formatDate(match.date)}` 
  });

  // 2. Votes
  const motmVotes = votes.filter(v => v.vote_type === 'motm');
  const dotdVotes = votes.filter(v => v.vote_type === 'dotd');

  // Shuffle function
  const shuffle = (array: any[]) => array.sort(() => Math.random() - 0.5);

  slides.push({ type: 'section', title: 'Man of the Match', subtitle: 'Let\'s see what you had to say...', icon: 'trophy' });
  shuffle(motmVotes).forEach(vote => {
    slides.push({ type: 'vote', voteType: 'motm', voter: vote.voter_name, player: vote.player_name, note: vote.note });
  });

  slides.push({ type: 'section', title: 'Dick of the Day', subtitle: 'Time for the naming and shaming...', icon: 'frown' });
  shuffle(dotdVotes).forEach(vote => {
    slides.push({ type: 'vote', voteType: 'dotd', voter: vote.voter_name, player: vote.player_name, note: vote.note });
  });

  // Calculate winners
  const motmResults = votes.filter(v => v.vote_type === 'motm').reduce((acc: any, vote: any) => {
    acc[vote.player_id] = acc[vote.player_id] || { name: vote.player_name, count: 0 };
    acc[vote.player_id].count += 1;
    return acc;
  }, {});
  const dotdResults = votes.filter(v => v.vote_type === 'dotd').reduce((acc: any, vote: any) => {
    acc[vote.player_id] = acc[vote.player_id] || { name: vote.player_name, count: 0 };
    acc[vote.player_id].count += 1;
    return acc;
  }, {});

  const sortedMotm = Object.values(motmResults).sort((a: any, b: any) => b.count - a.count) as any[];
  const sortedDotd = Object.values(dotdResults).sort((a: any, b: any) => b.count - a.count) as any[];

  slides.push({ type: 'drumroll', title: 'And the Dick of the Day is...' });
  if (sortedDotd.length > 0) {
    slides.push({ type: 'winner', voteType: 'dotd', player: sortedDotd[0].name, count: sortedDotd[0].count });
  } else {
    slides.push({ type: 'winner', voteType: 'dotd', player: 'No votes cast!', count: 0 });
  }

  slides.push({ type: 'drumroll', title: 'And the Man of the Match is...' });
  if (sortedMotm.length > 0) {
    slides.push({ type: 'winner', voteType: 'motm', player: sortedMotm[0].name, count: sortedMotm[0].count });
  } else {
    slides.push({ type: 'winner', voteType: 'motm', player: 'No votes cast!', count: 0 });
  }

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) setCurrentSlide(c => c + 1);
  };

  const prevSlide = () => {
    if (currentSlide > 0) setCurrentSlide(c => c - 1);
  };

  const slide = slides[currentSlide];

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col relative overflow-hidden">
      {/* Close Button */}
      <button 
        onClick={() => navigate(`/admin/matches/${id}`)}
        className="absolute top-6 right-6 z-50 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Progress Bar */}
      <div className="absolute top-0 left-0 w-full h-1 bg-white/10 z-50">
        <div 
          className="h-full bg-indigo-500 transition-all duration-300 ease-out"
          style={{ width: `${((currentSlide + 1) / slides.length) * 100}%` }}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-8 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 1.05 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="w-full max-w-4xl text-center"
          >
            {slide.type === 'intro' && (
              <div className="space-y-6">
                <Trophy className="w-24 h-24 mx-auto text-yellow-500 mb-8" />
                <h1 className="text-5xl md:text-7xl font-bold tracking-tight">{slide.title}</h1>
                <p className="text-2xl text-slate-400">{slide.subtitle}</p>
              </div>
            )}

            {slide.type === 'section' && (
              <div className="space-y-6">
                {slide.icon === 'trophy' ? (
                  <Trophy className="w-24 h-24 mx-auto text-yellow-500 mb-8" />
                ) : (
                  <Frown className="w-24 h-24 mx-auto text-red-500 mb-8" />
                )}
                <h1 className="text-5xl md:text-7xl font-bold tracking-tight">{slide.title}</h1>
                <p className="text-2xl text-slate-400">{slide.subtitle}</p>
              </div>
            )}

            {slide.type === 'vote' && (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8 md:p-16 backdrop-blur-sm">
                <div className="flex items-center justify-center space-x-3 mb-8">
                  {slide.voteType === 'motm' ? (
                    <Trophy className="w-8 h-8 text-yellow-500" />
                  ) : (
                    <Frown className="w-8 h-8 text-red-500" />
                  )}
                  <span className="text-xl font-medium text-slate-300 uppercase tracking-widest">
                    {slide.voteType === 'motm' ? 'Man of the Match' : 'Dick of the Day'}
                  </span>
                </div>
                
                <div className="space-y-8">
                  <div>
                    <p className="text-lg text-slate-400 mb-2">{slide.voter} voted for...</p>
                    <h2 className="text-5xl font-bold text-white">{slide.player}</h2>
                  </div>
                  
                  {slide.note && (
                    <div className="pt-8 border-t border-white/10">
                      <p className="text-2xl md:text-3xl font-serif italic text-slate-300 leading-relaxed">
                        "{slide.note}"
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {slide.type === 'drumroll' && (
              <div className="space-y-6">
                <h1 className="text-4xl md:text-6xl font-bold tracking-tight animate-pulse">{slide.title}</h1>
              </div>
            )}

            {slide.type === 'winner' && (
              <div className="space-y-8">
                {slide.voteType === 'motm' ? (
                  <PartyPopper className="w-32 h-32 mx-auto text-yellow-500 mb-8 animate-bounce" />
                ) : (
                  <Frown className="w-32 h-32 mx-auto text-red-500 mb-8" />
                )}
                <div className="space-y-4">
                  <p className="text-2xl text-slate-400 uppercase tracking-widest">
                    {slide.voteType === 'motm' ? 'Man of the Match' : 'Dick of the Day'}
                  </p>
                  <h1 className="text-6xl md:text-8xl font-black text-white tracking-tight">{slide.player}</h1>
                  <p className="text-2xl text-indigo-400 font-medium pt-4">{slide.count} {slide.count === 1 ? 'vote' : 'votes'}</p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="p-8 flex justify-between items-center relative z-50">
        <Button 
          variant="outline" 
          size="lg"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          className="bg-transparent border-white/20 text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5 mr-2" /> Previous
        </Button>
        
        <span className="text-slate-500 font-mono">
          {currentSlide + 1} / {slides.length}
        </span>

        <Button 
          variant="default" 
          size="lg"
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          className="bg-white text-slate-900 hover:bg-slate-200"
        >
          Next <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
