/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https"; import
 * {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';
import { adminDb } from '../firebaseAdmin'; // Ensure this path is correct for your project structure
import axios from 'axios';
import cors from 'cors';

// 1. Initialize CORS
const corsHandler = cors({ origin: true });

// 2. DEFINE THE RPC URL (Public Node)
const ZANO_RPC_URL = 'http://37.27.100.59:10505/json_rpc';

// Initialize global options
functions.setGlobalOptions({ maxInstances: 10 });

// --- AUTH FUNCTION ---
export const auth = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    // 1. Unwrap 'data' wrapper if it exists (fixes the nesting issue)
    const body = req.body.data || req.body;

    logger.info('Incoming Auth Request Body:', body);

    // 2. Destructure ALL possible field names
    const { alias, pkey, sig, signature, message } = body;

    // 3. The Flexible Fix:
    // Frontend sends 'pkey', logic accepts 'pkey' OR 'address'
    const walletAddress = pkey;

    // Frontend sends 'sig', logic accepts 'sig' OR 'signature'
    const walletSig = sig || signature;

    // 4. Validate
    if (!walletAddress || !walletSig || !message) {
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
          alias: alias || '', // Send empty string if undefined
          buff: buff,
          pkey: walletAddress,
          sig: walletSig,
        },
      };

      // 5. FIX IS HERE: Use the Public URL Variable!
      // Old code (broken): 'http://127.0.0.1:12111/json_rpc'
      const response = await axios.post(ZANO_RPC_URL, rpcRequest);

      if (response.data.result?.status === 'OK') {
        const customToken = await admin.auth().createCustomToken(walletAddress);
        res.status(200).json({ token: customToken, status: 'OK' });
      } else {
        logger.warn('Zano RPC declined:', response.data);
        res
          .status(401)
          .json({ error: 'Invalid signature', details: response.data });
      }
    } catch (err: any) {
      logger.error('Auth validation failed:', err.message);
      // This is why you saw the 500 error:
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
});

// --- SUBMIT VOTE FUNCTION ---
export const submitVote = functions.https.onCall(async (request) => {
  // 1. GET YOUR DATA FROM 'request.data'
  const { proposalId, address, choice, sig, pkey, message, ipfsHash } =
    request.data;

  if (
    !proposalId ||
    !address ||
    !choice ||
    !sig ||
    !pkey ||
    !message ||
    !ipfsHash
  ) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields.',
    );
  }

  // 2. ZANO SIGNATURE VALIDATION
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
      throw new Error('Invalid signature from Zano node');
    }
  } catch (err: any) {
    logger.error('Signature validation failed:', err.message);
    throw new functions.https.HttpsError(
      'unauthenticated',
      'Signature validation failed. Check RPC node.',
    );
  }

  // 3. FIRESTORE TRANSACTION
  const voteRef = adminDb.doc(`proposals/${proposalId}/votes/${address}`);
  const tallyRef = adminDb.doc(`proposals/${proposalId}/tally/tally_doc`);
  const auditRef = adminDb
    .collection(`proposals/${proposalId}/audit_trail`)
    .doc();

  try {
    await adminDb.runTransaction(async (t) => {
      const voteDoc = await t.get(voteRef);
      if (voteDoc.exists) {
        throw new functions.https.HttpsError(
          'already-exists',
          'You have already voted.',
        );
      }

      t.set(voteRef, { choice, pkey });
      t.set(
        tallyRef,
        {
          [choice]: admin.firestore.FieldValue.increment(1),
          total: admin.firestore.FieldValue.increment(1),
        },
        { merge: true },
      );
      t.set(auditRef, {
        cid: ipfsHash,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });
    });
    return { status: 'success', message: 'Vote recorded.' };
  } catch (err) {
    logger.error('Error during Firestore transaction:', err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', 'Error recording vote.');
  }
});
