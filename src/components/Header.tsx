import { Button } from './ui/button';
import { Vote, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
// IMPORTANT: If you have switched to the real ZanoAuthContext, change this import!
import { useZanoAuth } from '../context/MockAuthContext';
// import { useZanoAuth } from '../context/ZanoAuthContext'; // Use this if you are ready for real data

export const Header = () => {
  // Switch this hook to useZanoAuth() when you are ready for the real wallet
  const { address, mvtBalance, connect } = useZanoAuth();

  const truncateAddress = (addr: string) => {
    if (!addr) return '';
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  return (
    // Replaced 'glass' class with standard Tailwind/Shadcn backdrop utilities to ensure it works
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* --- Logo Section (From Lovable) --- */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <Vote className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">
                Token Vote
              </h1>
              <p className="text-xs text-muted-foreground">
                Decentralized Governance
              </p>
            </div>
          </Link>

          {/* --- Wallet Section (Merged Logic) --- */}
          <div>
            {address ? (
              // Connected State: Styled to match the Lovable theme
              <div className="flex items-center gap-3 bg-secondary/30 border border-white/5 rounded-full p-1.5 pr-4 backdrop-blur-md">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20">
                  <Wallet className="w-4 h-4 text-primary" />
                </div>
                <div className="flex flex-col items-end leading-none">
                  <span className="text-sm font-bold text-foreground">
                    {mvtBalance} MVT
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {truncateAddress(address)}
                  </span>
                </div>
              </div>
            ) : (
              // Disconnected State: Lovable's Button with YOUR click handler
              <Button
                onClick={connect}
                variant="default"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-[0_0_20px_-5px_rgba(var(--primary),0.3)] transition-all hover:scale-105 active:scale-95"
              >
                Connect Wallet
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
