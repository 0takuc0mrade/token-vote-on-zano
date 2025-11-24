import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { zanoWallet } from 'zano_web3/web';
import type { Wallet } from 'zano_web3';
import { signInWithCustomToken } from 'firebase/auth';
import { clientAuth } from '../lib/firebaseClient';

declare global {
  interface Window {
    zano?: {
      request: (method: string, params?: any) => Promise<any>;
    };
  }
}

interface ZanoAuthContextType {
  address: string | null;
  mvtBalance: number;
  connect: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
  signMessage: (message: string) => Promise<{ sig: string; pkey: string }>;
}

const ZanoAuthContext = createContext<ZanoAuthContextType | undefined>(
  undefined,
);

const MVT_ASSET_ID = import.meta.env.VITE_ZANO_ASSET_ID;

// Backend URL
const BACKEND_URL = 'http://127.0.0.1:5001/token-vote-6489b/us-central1/auth';

export const ZanoAuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [address, setAddress] = useState<string | null>(null);
  const [mvtBalance, setMvtBalance] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [zanoWalletInstance] = useState<any>(
    () =>
      new zanoWallet({
        authPath: BACKEND_URL,
        onConnectStart: () => setIsLoading(true),
        onConnectEnd: () => setIsLoading(false),
        onConnectError: (err: any) => {
          console.warn('Zano Lib Warning (Safe to ignore):', err);
          setIsLoading(false);
        },
      }),
  );

  const fetchWalletData = async () => {
    try {
      const wallet: Wallet = await zanoWalletInstance.getWallet();
      if (wallet) {
        setAddress(wallet.address);
        const mvt = wallet.assets.find(
          (asset) => asset.assetId === MVT_ASSET_ID,
        );
        const decimals = 100000000;
        const rawBalance = mvt ? Number(mvt.unlockedBalance) : 0;
        setMvtBalance(rawBalance / decimals);
        return wallet;
      }
    } catch (err: any) {
      console.error('Error fetching wallet data:', err);
    }
    return null;
  };

  const signMessage = async (message: string) => {
    if (!window.zano) throw new Error('Zano extension not found');
    return await window.zano.request('REQUEST_MESSAGE_SIGN', { message });
  };

  const connect = async () => {
    setIsLoading(true);
    setError(null);

    try {
      try {
        await zanoWalletInstance.connect();
      } catch (libError) {
        console.warn(
          'Library auth check skipped, verifying connection manually...',
        );
      }

      const wallet = await fetchWalletData();
      if (!wallet) throw new Error('Could not retrieve wallet address.');

      console.log('Wallet Connected:', wallet.address);

      const message = `Login to TokenVote: ${Date.now()}`;
      if (!window.zano) throw new Error('Zano extension not found');

      // 1. GET RAW RESULT
      const signResult = await window.zano.request('REQUEST_MESSAGE_SIGN', {
        message,
      });
      console.log('Raw Sign Result:', signResult);

      // 2. EXTRACT SIGNATURE
      const signature =
        signResult?.data?.result?.sig ||
        signResult?.result?.sig ||
        signResult?.sig ||
        signResult?.signature;

      // 3. EXTRACT PUBLIC KEY (THE FIX)
      // The RPC needs the Hex Public Key, NOT the Wallet Address.
      // The extension returns this key in the same object as the signature.
      const publicKey =
        signResult?.data?.result?.pkey ||
        signResult?.result?.pkey ||
        signResult?.pkey;

      if (!signature || !publicKey) {
        console.error('Missing Data:', { signature, publicKey, signResult });
        throw new Error('Signature or Public Key not found in response');
      }

      console.log('Signature:', signature);
      console.log('Public Key (Hex):', publicKey);

      // 4. SEND CORRECT DATA TO BACKEND
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // SEND THE HEX PUBLIC KEY AS 'pkey'
          pkey: publicKey,
          // SEND THE WALLET ADDRESS AS 'address' (for User ID creation)
          address: wallet.address,
          sig: signature,
          message: message,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Backend rejected signature');
      }

      console.log('Backend Success! Token:', data.token);
      await signInWithCustomToken(clientAuth, data.token);
      console.log('User fully logged in to Firebase.');
    } catch (err: any) {
      console.error('Auth Sequence Failed:', err);
      setError(err.message || 'Authentication failed');
      setAddress(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => setIsLoading(false);
    init();
  }, [zanoWalletInstance]);

  const value = { address, mvtBalance, connect, isLoading, error, signMessage };

  return (
    <ZanoAuthContext.Provider value={value}>
      {children}
    </ZanoAuthContext.Provider>
  );
};

export const useZanoAuth = () => {
  const context = useContext(ZanoAuthContext);
  if (context === undefined) {
    throw new Error('useZanoAuth must be used within a ZanoAuthProvider');
  }
  return context;
};
