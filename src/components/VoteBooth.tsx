import { useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Loader2, Vote, Wallet, ThumbsUp, ThumbsDown } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import axios from 'axios'; // Import axios for IPFS
import { useZanoAuth } from '../context/MockAuthContext'; // Swap to useZanoAuth when ready

interface VoteBoothProps {
  proposalId: string;
  proposalStatus: 'active' | 'closed' | 'pending';
  proposalTitle?: string;
  proposalCategory?: string;
  proposalDescription?: string;
}

export const VoteBooth = ({
  proposalId,
  proposalStatus,
  proposalTitle,
  proposalCategory = 'General',
  proposalDescription,
}: VoteBoothProps) => {
  const { address, zanoBalance, connect } = useZanoAuth(); // Swap to useZanoAuth
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'signing' | 'uploading' | 'success'
  >('idle');

  // --- IPFS UPLOAD HELPER ---
  const uploadToIPFS = async (data: object) => {
    const PINATA_JWT = import.meta.env.VITE_PINATA_JWT_KEY;
    if (!PINATA_JWT) throw new Error('Missing Pinata JWT key');

    const res = await axios.post(
      'https://api.pinata.cloud/pinning/pinJSONToIPFS',
      {
        pinataContent: data,
        pinataMetadata: { name: `vote-${proposalId}-${Date.now()}` },
      },
      { headers: { Authorization: `Bearer ${PINATA_JWT}` } },
    );
    return res.data.IpfsHash;
  };

  const handleVote = async (choice: 'yes' | 'no') => {
    if (!address) return;
    setStatus('loading');

    try {
      // 1. Create the Message
      const message = JSON.stringify({
        proposalId,
        choice,
        timestamp: Date.now(),
      });

      // 2. Sign Message (Real Zano Logic)
      setStatus('signing');
      // In a real app, you'd use window.zano.request.
      // For now, we simulate it or use the real call if the extension is ready.
      if (!window.zano) {
        throw new Error('Zano wallet is not available');
      }
      const signResult = await window.zano.request('REQUEST_MESSAGE_SIGN', {
        message,
      });
      console.log('Vote Signature Result:', signResult);

      // FIX: Handle nested result objects safely
      const sig =
        signResult?.result?.sig ||
        signResult?.sig ||
        signResult?.data?.result?.sig;
      const pkey =
        signResult?.result?.pkey ||
        signResult?.pkey ||
        signResult?.data?.result?.pkey;

      if (!sig || !pkey) {
        console.error('Signature structure mismatch:', signResult);
        throw new Error('Failed to capture signature from wallet');
      }

      // --- TEMPORARY MOCK FOR TESTING WITHOUT TOKENS ---
      // (Replace this block with the commented line above when you have tokens)
      // await new Promise((r) => setTimeout(r, 1000)); // Fake delay
      // const sig = 'mock-real-signature-' + Date.now();
      // const pkey = 'mock-real-pkey';
      // ------------------------------------------------

      // 3. Upload Proof to IPFS
      setStatus('uploading');
      const proof = { address, choice, sig, pkey, message };
      const ipfsHash = await uploadToIPFS(proof);

      // 4. Submit to Firebase
      const functions = getFunctions();
      const submitVote = httpsCallable(functions, 'submitVote');

      await submitVote({
        proposalId,
        address,
        choice,
        sig,
        pkey,
        message,
        ipfsHash, // Sending the REAL IPFS hash!
      });

      setStatus('success');
      toast.success(`Vote cast: ${choice.toUpperCase()}`, {
        description: 'Vote recorded on-chain & IPFS',
        duration: 5000,
      });
      setTimeout(() => setStatus('idle'), 3000);
    } catch (err: any) {
      console.error(err);
      setStatus('idle');
      toast.error('Vote Failed', { description: err.message });
    }
  };

  // ... (Keep the rest of your UI code exactly the same) ...
  // Just ensure you render the new "uploading" state in the Status Area if you want:
  /*
    {status === "uploading" && (
      <div className="flex items-center gap-3 text-primary">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-lg font-semibold">Uploading Proof to IPFS...</span>
      </div>
    )}
  */

  // ... (Copy the UI return statement from your previous file) ...
  // I will provide the full file below to avoid confusion.

  const isVotingClosed = proposalStatus !== 'active';
  //const hasNoTokens = zanoBalance <= 0;

  if (isVotingClosed) {
    return (
      <div className="glass-card p-8 rounded-2xl border border-white/10 bg-card/30 text-center">
        <h3 className="text-xl font-semibold text-muted-foreground">
          Voting Period Ended
        </h3>
        <p className="text-sm text-muted-foreground/60 mt-2">
          This proposal is no longer accepting votes.
        </p>
      </div>
    );
  }

  if (!address) {
    return (
      <div className="glass-card p-10 rounded-2xl border border-white/10 bg-card/30 text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <Wallet className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-white mb-2">
            Connect to Vote
          </h3>
          <p className="text-muted-foreground">
            Connect your Zano wallet to participate in governance.
          </p>
        </div>
        <Button
          onClick={connect}
          size="lg"
          className="w-full bg-primary hover:bg-primary/90 text-lg py-6 rounded-xl shadow-[0_0_20px_-5px_rgba(var(--primary),0.4)]"
        >
          Connect Wallet
        </Button>
      </div>
    );
  }

  // if (hasNoTokens) {
  //   return (
  //     <div className="glass-card p-8 rounded-2xl border border-destructive/20 bg-destructive/5 text-center">
  //       <h3 className="text-xl font-semibold text-destructive-foreground">
  //         Insufficient Balance
  //       </h3>
  //       <p className="text-sm text-muted-foreground mt-2">
  //         You need Zano tokens to vote on this proposal.
  //       </p>
  //     </div>
  //   );
  // }

  if (status === 'success') {
    return (
      <div className="glass-card p-8 rounded-2xl border border-green-500/30 bg-green-500/10 text-center animate-in zoom-in duration-300">
        <div className="mx-auto w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
          <Vote className="w-8 h-8 text-green-400" />
        </div>
        <h3 className="text-2xl font-bold text-green-400 mb-2">
          Vote Confirmed!
        </h3>
        <p className="text-green-400/80">Your vote has been recorded.</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-8 rounded-2xl border border-white/10 bg-card/30 backdrop-blur-xl">
      {proposalTitle && (
        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">
            {proposalTitle}
          </h1>
          <div className="flex gap-2 mb-4">
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
              {proposalStatus.toUpperCase()}
            </Badge>
            <Badge variant="outline" className="border-primary/30 text-primary">
              {proposalCategory}
            </Badge>
          </div>
          {proposalDescription && (
            <p className="text-lg text-muted-foreground leading-relaxed mb-8">
              {proposalDescription}
            </p>
          )}
        </div>
      )}

      <div className="space-y-4 mb-6">
        <Button
          onClick={() => handleVote('yes')}
          disabled={status !== 'idle'}
          className="w-full h-20 bg-green-600 hover:bg-green-500 text-white font-bold text-2xl shadow-[0_0_15px_rgba(34,197,94,0.4)] transition-all duration-300 hover:scale-[1.02] group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ThumbsUp className="w-8 h-8 mr-4 group-hover:scale-110 transition-transform" />{' '}
          Vote YES
        </Button>
        <Button
          onClick={() => handleVote('no')}
          disabled={status !== 'idle'}
          variant="destructive"
          className="w-full h-20 bg-red-600 hover:bg-red-500 text-white font-bold text-2xl shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all duration-300 hover:scale-[1.02] group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ThumbsDown className="w-8 h-8 mr-4 group-hover:scale-110 transition-transform" />{' '}
          Vote NO
        </Button>
      </div>

      <div className="min-h-[40px] flex items-center justify-center">
        {status === 'loading' && (
          <div className="flex items-center gap-3 text-primary animate-pulse">
            <Loader2 className="w-5 h-5 animate-spin" />{' '}
            <span className="text-lg font-semibold">Processing...</span>
          </div>
        )}
        {status === 'signing' && (
          <div className="flex items-center gap-3 text-primary">
            <Loader2 className="w-5 h-5 animate-spin" />{' '}
            <span className="text-lg font-semibold">
              Sign Message in Wallet...
            </span>
          </div>
        )}
        {status === 'uploading' && (
          <div className="flex items-center gap-3 text-primary">
            <Loader2 className="w-5 h-5 animate-spin" />{' '}
            <span className="text-lg font-semibold">
              Uploading Proof to IPFS...
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
