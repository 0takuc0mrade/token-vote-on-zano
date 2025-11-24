import { Link } from 'react-router-dom';
import { Calendar, TrendingUp } from 'lucide-react';
import { Badge } from './ui/badge'; // Importing your local Badge component

// 1. Define the interface to match your Firestore data structure
// We make the "UI-only" fields optional (?) so it works with your existing data
export interface Proposal {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'closed' | 'pending';
  category?: string;
  endDate?: string;
  yesVotes?: number;
  noVotes?: number;
  totalVotes?: number;
}

interface ProposalCardProps {
  proposal: Proposal;
}

export const ProposalCard = ({ proposal }: ProposalCardProps) => {
  // 2. HYDRATION: Set defaults for data that might be missing in Firestore
  const yesVotes = proposal.yesVotes || 0;
  const noVotes = proposal.noVotes || 0;
  const totalVotes = proposal.totalVotes || 0;
  const endDate = proposal.endDate ? new Date(proposal.endDate) : new Date(); // Default to now if missing
  const category = proposal.category || 'Governance'; // Default category

  // Calculate percentages safely (avoid NaN if 0 votes)
  const yesPercentage = totalVotes > 0 ? (yesVotes / totalVotes) * 100 : 0;
  const noPercentage = totalVotes > 0 ? (noVotes / totalVotes) * 100 : 0;

  // 3. UI LOGIC: Color helpers
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'closed':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'pending':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  // 4. RENDER: The beautiful Lovable UI structure
  return (
    <Link to={`/proposal/${proposal.id}`}>
      <div className="bg-gray-800/40 backdrop-blur-md border border-white/5 rounded-xl p-6 hover:bg-gray-800/60 transition-all cursor-pointer group h-full flex flex-col hover:shadow-lg hover:shadow-primary/5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-primary transition-colors line-clamp-1">
              {proposal.title}
            </h3>
            <p className="text-sm text-gray-400 line-clamp-2 h-10">
              {proposal.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Badge className={`${getStatusColor(proposal.status)} border`}>
            {proposal.status.toUpperCase()}
          </Badge>
          <Badge variant="outline" className="border-white/10 text-primary">
            {category}
          </Badge>
        </div>

        <div className="space-y-3 mt-auto">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>Ends {endDate.toLocaleDateString()}</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-green-400 font-medium">
                {yesPercentage.toFixed(1)}% Yes
              </span>
              <span className="text-red-400 font-medium">
                {noPercentage.toFixed(1)}% No
              </span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden flex">
              <div
                className="bg-green-500 transition-all duration-500"
                style={{ width: `${yesPercentage}%` }}
              />
              <div
                className="bg-red-500 transition-all duration-500"
                style={{ width: `${noPercentage}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-500 pt-2 border-t border-white/5">
            <TrendingUp className="w-4 h-4" />
            <span>{totalVotes.toLocaleString()} votes</span>
          </div>
        </div>
      </div>
    </Link>
  );
};
