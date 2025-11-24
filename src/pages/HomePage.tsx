import { useState, useEffect } from 'react';
import {
  collection,
  getDocs,
  QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import { Filter, Search, Loader2 } from 'lucide-react';

// Import your REAL clientDb
import { clientDb } from '../lib/firebaseClient';

// Import your UI components
import { Header } from '../components/Header';
import { ProposalCard, type Proposal } from '../components/ProposalCard';
import { Button } from '../components/ui/button'; // Ensure you have this from shadcn/Lovable
import { Input } from '../components/ui/input'; // Ensure you have this from shadcn/Lovable

const HomePage = () => {
  // --- LOGIC SECTION (The "Brain") ---
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'closed'>('all');

  useEffect(() => {
    const fetchProposals = async () => {
      try {
        const querySnapshot = await getDocs(collection(clientDb, 'proposals'));
        const proposalsData = querySnapshot.docs.map(
          (doc: QueryDocumentSnapshot<DocumentData>) => ({
            id: doc.id,
            ...doc.data(),
          }),
        ) as Proposal[];
        setProposals(proposalsData);
      } catch (error) {
        console.error('Error fetching proposals:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProposals();
  }, []);

  // Filter logic for the UI
  const displayedProposals = proposals.filter((p) =>
    filter === 'all' ? true : p.status === filter,
  );

  // --- UI SECTION (The "Body" from Lovable) ---
  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20">
      <Header />

      <main className="container mx-auto px-6 py-12 animate-in fade-in duration-500">
        {/* Hero Section */}
        <div className="mb-12 space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent tracking-tight">
            Governance Proposals
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl">
            Participate in the decision-making process. Vote on active proposals
            using your MVT tokens to shape the future of the protocol.
          </p>
        </div>

        {/* Controls Section */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              placeholder="Search proposals..."
              className="pl-10 bg-secondary/30 border-white/5 focus:border-primary/50 transition-all"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              className="w-24"
            >
              All
            </Button>
            <Button
              variant={filter === 'active' ? 'default' : 'outline'}
              onClick={() => setFilter('active')}
              className="w-24"
            >
              Active
            </Button>
          </div>
        </div>

        {/* Grid Section */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : displayedProposals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedProposals.map((proposal) => (
              <ProposalCard key={proposal.id} proposal={proposal} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground bg-secondary/10 rounded-xl border border-dashed border-white/10">
            <p>No proposals found.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default HomePage;
