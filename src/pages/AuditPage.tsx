import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  collection,
  getDocs,
  query,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import {
  ArrowLeft,
  FileJson,
  ExternalLink,
  Clock,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { clientDb } from '../lib/firebaseClient';
import { Header } from '../components/Header';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

interface AuditEntry {
  id: string;
  cid: string;
  // FIX: Allow both Timestamp (old data) and string (new data)
  timestamp: Timestamp | string;
}

const AuditPage = () => {
  const { proposalId } = useParams<{ proposalId: string }>();
  const [auditTrail, setAuditTrail] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!proposalId) return;
    const fetchAuditTrail = async () => {
      try {
        const trailCollection = collection(
          clientDb,
          `proposals/${proposalId}/audit_trail`,
        );
        const q = query(trailCollection, orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(q);
        const trailData = querySnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as AuditEntry),
        );
        setAuditTrail(trailData);
      } catch (error) {
        console.error('Error fetching audit trail:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAuditTrail();
  }, [proposalId]);

  // FIX: Helper function to safely format timestamp regardless of type
  const formatTimestamp = (ts: AuditEntry['timestamp']) => {
    if (!ts) return 'Unknown Date';

    // If it's a string (ISO format from new backend code)
    if (typeof ts === 'string') {
      return new Date(ts).toLocaleString();
    }

    // If it's a Firestore Timestamp (has toDate method)
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toLocaleString();
    }

    // Fallback for plain objects (seconds/nanoseconds)
    if ((ts as any).seconds) {
      return new Date((ts as any).seconds * 1000).toLocaleString();
    }

    return 'Invalid Date';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />

      <main className="container mx-auto px-6 py-12 animate-in fade-in duration-500">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Link to={`/proposal/${proposalId}`}>
              <Button
                variant="ghost"
                className="mb-4 hover:bg-white/5 pl-0 hover:pl-2 transition-all"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Proposal
              </Button>
            </Link>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-primary" />
              Audit Trail
            </h1>
            <p className="text-muted-foreground mt-2">
              Cryptographic proof of every vote cast for proposal{' '}
              <span className="font-mono text-primary">{proposalId}</span>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/30 text-primary bg-primary/5 px-3 py-1"
            >
              {auditTrail.length} Records Found
            </Badge>
          </div>
        </div>

        <div className="glass-card rounded-xl border border-white/10 overflow-hidden">
          {auditTrail.length > 0 ? (
            <div className="divide-y divide-white/5">
              {auditTrail.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 hover:bg-white/5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-secondary/50">
                      <FileJson className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-mono text-white/80 truncate max-w-[200px] sm:max-w-md">
                        CID: {entry.cid}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>
                          {/* FIX: Use helper function instead of direct .toDate() */}
                          {formatTimestamp(entry.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={`https://ipfs.io/ipfs/${entry.cid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 px-4 py-2 rounded-lg hover:bg-primary/10 transition-all group"
                  >
                    View Proof
                    <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <FileJson className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>No audit records found for this proposal yet.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AuditPage;
