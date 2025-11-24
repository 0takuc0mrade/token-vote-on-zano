import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Loader2 } from 'lucide-react';

// Imports
import { clientDb } from '../lib/firebaseClient';
import { Header } from '../components/Header';
import { VoteBooth } from '../components/VoteBooth';
import { LiveResults } from '../components/LiveResults';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

// Interface matching your Firestore data
interface Proposal {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'closed' | 'pending';
}

const ProposalPage = () => {
  const { proposalId } = useParams<{ proposalId: string }>();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch Proposal Data
  useEffect(() => {
    if (!proposalId) return;
    const fetchProposal = async () => {
      try {
        const docRef = doc(clientDb, 'proposals', proposalId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProposal({ id: docSnap.id, ...docSnap.data() } as Proposal);
        }
      } catch (error) {
        console.error('Error fetching proposal:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProposal();
  }, [proposalId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!proposal || !proposalId) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-6 py-12 text-center">
          <h2 className="text-xl font-semibold">Proposal not found</h2>
          <Link to="/" className="text-primary hover:underline mt-4 block">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  // --- RENDER (Based on Lovable's ProposalDetail.tsx) ---
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <main className="container mx-auto px-6 py-12 animate-in fade-in duration-500">
        <Link to="/">
          <Button
            variant="ghost"
            className="mb-6 hover:bg-white/5 pl-0 hover:pl-2 transition-all"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Proposals
          </Button>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column: Proposal Info & Vote Booth */}
          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Badge
                  variant="outline"
                  className="border-primary/50 text-primary"
                >
                  Governance
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    proposal.status === 'active'
                      ? 'text-green-400 border-green-500/30'
                      : 'text-gray-400'
                  }
                >
                  {proposal.status.toUpperCase()}
                </Badge>
              </div>
              <h1 className="text-4xl font-bold mb-4 leading-tight">
                {proposal.title}
              </h1>
              <div className="prose prose-invert max-w-none">
                <p className="text-lg text-muted-foreground leading-relaxed">
                  {proposal.description}
                </p>
              </div>
            </div>

            {/* Vote Booth Component */}
            <div className="bg-card/30 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
              <h3 className="text-xl font-semibold mb-6">Cast Your Vote</h3>
              <VoteBooth
                proposalId={proposalId}
                proposalStatus={proposal.status}
              />
            </div>
          </div>

          {/* Right Column: Live Results & Details */}
          <div className="space-y-8">
            <LiveResults proposalId={proposalId} />

            {/* Static/Placeholder Content from Lovable (Optional) */}
            <div className="bg-card/30 border border-white/10 rounded-xl p-6 backdrop-blur-sm">
              <h3 className="text-lg font-semibold mb-4">Proposal Details</h3>
              <div className="space-y-4 text-sm text-muted-foreground">
                <div>
                  <span className="block text-xs uppercase tracking-wider text-gray-500 mb-1">
                    Timeline
                  </span>
                  <p>Voting ends in 2 days</p>
                </div>
                <div>
                  <span className="block text-xs uppercase tracking-wider text-gray-500 mb-1">
                    Threshold
                  </span>
                  <p>Requires 100 MVT quorum</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProposalPage;
