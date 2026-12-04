import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
  type UserCredential,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { extractSafeAuthErrorDiagnostics } from '../engines/authPolicy';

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
auth.languageCode = 'id';

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let nativeSocialLoginInitialized = false;

export function isNativeMobilePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function logSafeAuthDiagnostic(stage: string, error: unknown): void {
  const diag = extractSafeAuthErrorDiagnostics(error);
  console.error(
    `[LIFORA Auth Diagnostic] stage=${stage}`,
    JSON.stringify({
      platform: isNativeMobilePlatform() ? Capacitor.getPlatform() : 'web',
      projectId: firebaseConfig.projectId,
      authDomain: firebaseConfig.authDomain,
      hasWebClientId: Boolean(firebaseConfig.oAuthClientId),
      code: diag.code,
      message: diag.message,
      ...(diag.customData ? { customData: diag.customData } : {}),
    })
  );
}

async function ensureNativeGoogleSignInInitialized(): Promise<void> {
  if (nativeSocialLoginInitialized) return;
  const webClientId = (firebaseConfig.oAuthClientId || '').trim();
  if (!webClientId) {
    throw new Error('Konfigurasi Google Web Client ID (oAuthClientId) tidak ditemukan.');
  }
  await SocialLogin.initialize({
    google: {
      webClientId,
      mode: 'online',
    },
  });
  nativeSocialLoginInitialized = true;
}

async function obtainNativeGoogleCredential() {
  await ensureNativeGoogleSignInInitialized();
  const response = await SocialLogin.login({
    provider: 'google',
    options: {
      style: 'standard',
      filterByAuthorizedAccounts: false,
      autoSelectEnabled: false,
    },
  });

  if (response.result.responseType !== 'online' || !response.result.idToken) {
    throw new Error('Google Sign-In Android tidak mengembalikan ID token yang valid.');
  }

  return GoogleAuthProvider.credential(
    response.result.idToken,
    response.result.accessToken?.token || undefined
  );
}

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    firebaseApp,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  firestoreInstance = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreInstance;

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
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; offline?: boolean }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
      return { ok: false, offline: true };
    }
    // Permission denied on test/connection confirms live server reachability
    return { ok: true };
  }
}

export async function configureAuthPersistence(rememberSession: boolean): Promise<void> {
  await setPersistence(auth, rememberSession ? browserLocalPersistence : browserSessionPersistence);
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
  rememberSession: boolean
) {
  try {
    await configureAuthPersistence(rememberSession);
    return await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  } catch (error) {
    logSafeAuthDiagnostic('email_password_sign_in', error);
    throw error;
  }
}

export async function registerWithEmailPassword(
  displayName: string,
  email: string,
  password: string
) {
  try {
    await configureAuthPersistence(true);
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );
    const cleanName = displayName.trim();
    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName });
    }
    await sendEmailVerification(credential.user);
    return credential;
  } catch (error) {
    logSafeAuthDiagnostic('email_password_register', error);
    throw error;
  }
}

export async function resendCurrentUserVerification(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Tidak ada sesi akun aktif untuk mengirim ulang verifikasi.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function refreshCurrentUserSession(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  if (auth.currentUser.emailVerified) {
    await auth.currentUser.getIdToken(true);
  }
  return auth.currentUser;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

/**
 * Unified Google Sign-In:
 * - Native Capacitor Android: uses Android Credential Manager via @capgo/capacitor-social-login,
 *   then exchanges the native Google ID token into Firebase Auth via signInWithCredential.
 * - Web / PWA: uses Firebase Web SDK signInWithPopup.
 */
export async function signInWithGoogle(rememberSession = true): Promise<UserCredential> {
  try {
    await configureAuthPersistence(rememberSession);
    if (isNativeMobilePlatform()) {
      const firebaseCredential = await obtainNativeGoogleCredential();
      return await signInWithCredential(auth, firebaseCredential);
    }
    return await signInWithPopup(auth, googleProvider);
  } catch (error) {
    logSafeAuthDiagnostic(
      isNativeMobilePlatform() ? 'google_sign_in_native' : 'google_sign_in_web',
      error
    );
    throw error;
  }
}

export async function signOutUser() {
  if (isNativeMobilePlatform() && nativeSocialLoginInitialized) {
    try {
      await SocialLogin.logout({ provider: 'google' });
    } catch {
      // Non-fatal: still clear Firebase Auth session below
    }
  }
  return signOut(auth);
}

export function getPrimaryAuthProvider(user: User | null): 'password' | 'google' | 'other' {
  if (!user) return 'other';
  const providers = user.providerData.map((p) => p.providerId);
  if (providers.includes('password')) return 'password';
  if (providers.includes('google.com')) return 'google';
  return 'other';
}

export async function reauthenticateCurrentUser(password?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sesi pengguna tidak ditemukan.');
  }
  const provider = getPrimaryAuthProvider(user);
  if (provider === 'password') {
    if (!password || !user.email) {
      const err = new Error('Masukkan password Anda untuk verifikasi keamanan.') as Error & {
        code?: string;
      };
      err.code = 'auth/wrong-password';
      throw err;
    }
    const cred = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, cred);
    return;
  }
  if (provider === 'google') {
    try {
      if (isNativeMobilePlatform()) {
        const firebaseCredential = await obtainNativeGoogleCredential();
        await reauthenticateWithCredential(user, firebaseCredential);
        return;
      }
      await reauthenticateWithPopup(user, googleProvider);
    } catch (error) {
      logSafeAuthDiagnostic('google_reauthenticate', error);
      throw error;
    }
  }
}

export async function deleteCurrentFirebaseUser(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sesi pengguna tidak ditemukan.');
  }
  await deleteUser(user);
}
