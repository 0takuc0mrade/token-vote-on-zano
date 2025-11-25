import * as functions from 'firebase-functions';
import * as logger from 'firebase-functions/logger';
import axios from 'axios';
import cors from 'cors';

// FIX: Reverted to standard namespaced imports for maximum compatibility
import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';

// Initialize App safely
if (admin.apps.length === 0) {
  admin.initializeApp();
}

const adminDb = admin.firestore();
const adminAuth = getAuth();

// 1. Initialize CORS
const corsHandler = cors({ origin: true });

// 2. DEFINE THE RPC URL (Public Node)
const ZANO_RPC_URL = 'http://37.27.100.59:10505/json_rpc';

// Initialize global options
functions.setGlobalOptions({ maxInstances: 10 });

// --- AUTH FUNCTION ---
export const auth = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    const body = req.body.data || req.body;
    logger.info('Incoming Auth Request Body:', body);

    const { alias, pkey, sig, signature, message } = body;

    const walletAddress = req.body.data?.address || body.address;
    const walletPkey = pkey;
    const walletSig = sig || signature;

    if (!walletPkey || !walletSig || !message) {
      logger.error('Missing required fields', { body });
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    try {
      const buff = Buffer.from(message).toString('base64');
      const rpcRequest = {
        jsonrpc: '2.0',
        id: 0,
        method: 'validate_signature',
        params: {
          alias: alias || '',
          buff: buff,
          pkey: walletPkey,
          sig: walletSig,
        },
      };

      const response = await axios.post(ZANO_RPC_URL, rpcRequest);

      if (response.data.result?.status === 'OK') {
        const uid = walletAddress || walletPkey;
        const customToken = await adminAuth.createCustomToken(uid);
        res.status(200).json({ token: customToken, status: 'OK' });
      } else {
        logger.warn('Zano RPC declined:', response.data);
        res
          .status(401)
          .json({ error: 'Invalid signature', details: response.data });
      }
    } catch (err: any) {
      logger.error('Auth validation failed:', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
});

// --- SUBMIT VOTE FUNCTION ---
export const submitVote = functions.https.onCall(async (data, context) => {
  // FIX: Handle potential data wrapping issues.
  // In some emulator versions or direct HTTP calls, data might be nested.
  const payload = data.data || data;

  const { proposalId, address, choice, sig, pkey, message, ipfsHash } =
    payload as any;

  logger.info('Received Vote Payload:', {
    proposalId,
    address,
    choice,
    ipfsHash,
    rawPayloadKeys: Object.keys(payload), // Log keys to help debug what IS being received
  });

  if (
    !proposalId ||
    !address ||
    !choice ||
    !sig ||
    !pkey ||
    !message ||
    !ipfsHash
  ) {
    logger.error('Missing required fields. Received:', payload);
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields (proposalId, address, choice, sig, pkey, message, ipfsHash).',
    );
  }

  // 1. ZANO SIGNATURE VALIDATION
  try {
    const buff = Buffer.from(message).toString('base64');
    const rpcRequest = {
      jsonrpc: '2.0',
      id: 0,
      method: 'validate_signature',
      params: { pkey, sig, buff },
    };

    const response = await axios.post(ZANO_RPC_URL, rpcRequest);

    if (response.data.result?.status !== 'OK') {
      logger.warn('Invalid Signature Logic:', response.data);
      throw new Error('Invalid signature from Zano node');
    }
  } catch (err: any) {
    logger.error('Signature validation failed:', err.message);
    throw new functions.https.HttpsError(
      'unauthenticated',
      'Signature validation failed. The wallet signature provided is invalid.',
    );
  }

  // 2. FIRESTORE TRANSACTION
  const voteRef = adminDb.doc(`proposals/${proposalId}/votes/${address}`);
  const tallyRef = adminDb.doc(`proposals/${proposalId}/tally/tally_doc`);
  const auditRef = adminDb
    .collection(`proposals/${proposalId}/audit_trail`)
    .doc();

  try {
    await adminDb.runTransaction(async (t) => {
      // A. Check Double Vote
      const voteDoc = await t.get(voteRef);
      if (voteDoc.exists) {
        throw new functions.https.HttpsError(
          'already-exists',
          'You have already voted on this proposal.',
        );
      }

      // B. Read Current Tally (Manual Increment Strategy)
      // This bypasses the "FieldValue undefined" error by doing math in JS
      const tallyDoc = await t.get(tallyRef);
      const currentTallyData = tallyDoc.exists ? tallyDoc.data() : {};

      const currentChoiceCount = currentTallyData?.[choice] || 0;
      const currentTotal = currentTallyData?.total || 0;

      // C. Record Vote
      t.set(voteRef, {
        choice,
        pkey,
        sig,
        votedAt: new Date(), // Use JS Date instead of serverTimestamp to be safe
      });

      // D. Update Tally (Manual Math)
      t.set(
        tallyRef,
        {
          [choice]: currentChoiceCount + 1,
          total: currentTotal + 1,
        },
        { merge: true },
      );

      // E. Audit Trail
      t.set(auditRef, {
        voter: address,
        cid: ipfsHash,
        timestamp: new Date().toISOString(),
      });
    });

    return { status: 'success', message: 'Vote recorded successfully.' };
  } catch (err) {
    logger.error('Error during Firestore transaction:', err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError(
      'internal',
      'Error recording vote in database.',
    );
  }
});
