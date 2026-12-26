import { initializeApp } from 'firebase/app';
import { getAuth, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Synchronized verbatim with firebase-blueprint.json
export const USERNAME_MIN = 1;
export const USERNAME_MAX = 24;
export const EMAIL_MIN = 3;
export const EMAIL_MAX = 120;
export const BEST_SURVIVED_MAX = 360;
export const UID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  wins: number;
  losses: number;
  bestSurvivedSec: number;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
    // permission-denied is expected on /test/connection because default-deny catch-all blocks it.
  }
}

export function sanitizeUsername(raw: string, fallbackEmail?: string | null): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length >= USERNAME_MIN) {
    return trimmed.slice(0, USERNAME_MAX);
  }
  const emailPrefix = (fallbackEmail ?? 'NguoiChoi').split('@')[0]?.trim() || 'NguoiChoi';
  return emailPrefix.slice(0, USERNAME_MAX);
}

export async function ensureUserProfile(
  user: User,
  preferredUsername?: string
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      uid: String(data.uid ?? user.uid),
      username: sanitizeUsername(String(data.username ?? ''), user.email),
      email: String(data.email ?? user.email ?? ''),
      wins: Number.isInteger(data.wins) && data.wins >= 0 ? data.wins : 0,
      losses: Number.isInteger(data.losses) && data.losses >= 0 ? data.losses : 0,
      bestSurvivedSec:
        Number.isInteger(data.bestSurvivedSec) && data.bestSurvivedSec >= 0
          ? Math.min(BEST_SURVIVED_MAX, data.bestSurvivedSec)
          : 0,
    };
  }

  const email = (user.email ?? '').trim().toLowerCase().slice(0, EMAIL_MAX);
  const username = sanitizeUsername(preferredUsername ?? user.displayName ?? '', email);
  const initialProfile = {
    uid: user.uid,
    username,
    email,
    wins: 0,
    losses: 0,
    bestSurvivedSec: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, initialProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid: user.uid,
    username,
    email,
    wins: 0,
    losses: 0,
    bestSurvivedSec: 0,
  };
}

export async function recordMatchResult(
  user: User,
  currentProfile: UserProfile,
  outcome: 'win' | 'caught',
  survivedSec: number
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const clampedSurvived = Math.min(BEST_SURVIVED_MAX, Math.max(0, Math.round(survivedSec)));
  const nextBest = Math.max(currentProfile.bestSurvivedSec, clampedSurvived);

  try {
    await updateDoc(ref, {
      wins: outcome === 'win' ? increment(1) : currentProfile.wins,
      losses: outcome === 'caught' ? increment(1) : currentProfile.losses,
      bestSurvivedSec: nextBest,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...currentProfile,
    wins: currentProfile.wins + (outcome === 'win' ? 1 : 0),
    losses: currentProfile.losses + (outcome === 'caught' ? 1 : 0),
    bestSurvivedSec: nextBest,
  };
}
