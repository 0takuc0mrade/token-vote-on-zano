import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { TrendingUp, CheckCircle2, XCircle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clientDb } from '../lib/firebaseClient';

interface Tally {
  yes: number;
  no: number;
  total: number;
}

export const LiveResults = ({ proposalId }: { proposalId: string }) => {
  // --- LOGIC (The Brain) ---
  const [tally, setTally] = useState<Tally>({ yes: 0, no: 0, total: 0 });

  useEffect(() => {
    if (!proposalId) return;
    const tallyRef = doc(clientDb, `proposals/${proposalId}/tally/tally_doc`);
    const unsubscribe = onSnapshot(tallyRef, (docSnap) => {
      if (docSnap.exists()) {
        setTally(docSnap.data() as Tally);
      }
    });
    return () => unsubscribe();
  }, [proposalId]);

  // Derived state
  const totalVotes = tally.total || 0;
  const yesVotes = tally.yes || 0;
  const noVotes = tally.no || 0;

  // Calculate percentages (safely)
  const yesPercentage = totalVotes > 0 ? (yesVotes / totalVotes) * 100 : 0;
  const noPercentage = totalVotes > 0 ? (noVotes / totalVotes) * 100 : 0;

  // Determine leader for UI flair
  const isLeading =
    yesVotes > noVotes ? 'YES' : noVotes > yesVotes ? 'NO' : 'TIE';

  // --- UI (The Body from Lovable) ---
  return (
    <div className="glass-card p-8 sticky top-24 rounded-2xl border border-white/10 bg-card/30 backdrop-blur-xl shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary" />
          Live Results
        </h2>
        <div className="flex items-center gap-2 text-primary animate-pulse bg-primary/10 px-3 py-1 rounded-full">
          <div className="w-2 h-2 rounded-full bg-primary"></div>
          <span className="text-xs font-bold tracking-wider">LIVE</span>
        </div>
      </div>

      <div className="space-y-8">
        {/* Yes Votes Section */}
        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <div className="flex items-center gap-2 text-green-400 font-semibold text-lg">
              <CheckCircle2 className="w-5 h-5" />
              <span>YES</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-green-400">
                {yesPercentage.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Animated Bar */}
          <div className="h-4 bg-black/20 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
            <div
              className="h-full bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.5)] transition-all duration-1000 ease-out relative overflow-hidden"
              style={{ width: `${yesPercentage}%` }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </div>
          </div>

          <p className="text-sm text-muted-foreground text-right font-mono">
            {yesVotes.toLocaleString()} votes
          </p>
        </div>

        {/* No Votes Section */}
        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <div className="flex items-center gap-2 text-red-400 font-semibold text-lg">
              <XCircle className="w-5 h-5" />
              <span>NO</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-red-400">
                {noPercentage.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Animated Bar */}
          <div className="h-4 bg-black/20 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
            <div
              className="h-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] transition-all duration-1000 ease-out relative overflow-hidden"
              style={{ width: `${noPercentage}%` }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </div>
          </div>

          <p className="text-sm text-muted-foreground text-right font-mono">
            {noVotes.toLocaleString()} votes
          </p>
        </div>

        {/* Stats Grid */}
        <div className="pt-6 border-t border-white/10 grid grid-cols-2 gap-4">
          <div className="bg-black/20 p-3 rounded-lg">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              Total Votes
            </p>
            <p className="text-lg font-bold text-white">
              {totalVotes.toLocaleString()}
            </p>
          </div>
          <div className="bg-black/20 p-3 rounded-lg">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              Leading
            </p>
            <p
              className={`text-lg font-bold ${
                isLeading === 'YES'
                  ? 'text-green-400'
                  : isLeading === 'NO'
                  ? 'text-red-400'
                  : 'text-gray-400'
              }`}
            >
              {isLeading}
            </p>
          </div>
        </div>

        {/* IPFS Audit Trail Link */}
        <div className="pt-2">
          <Link
            to={`/proposal/${proposalId}/audit`}
            className="flex items-center justify-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors group w-full py-3 rounded-lg hover:bg-primary/5 border border-transparent hover:border-primary/20"
          >
            <span>View Audit Trail (IPFS)</span>
            <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
};
