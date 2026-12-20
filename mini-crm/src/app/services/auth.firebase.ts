import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirebaseApp } from '../firebase.app';

export interface AuthUser {
  readonly uid: string;
  readonly email: string;
}

function toAuthUser(user: User | null): AuthUser | null {
  if (!user) {
    return null;
  }

  return {
    uid: user.uid,
    email: user.email ?? '',
  };
}

export function createFirebaseAuth() {
  const auth = getAuth(getFirebaseApp());

  return {
    ready(): Promise<void> {
      return auth.authStateReady();
    },

    observe(onChange: (user: AuthUser | null) => void): () => void {
      return onAuthStateChanged(auth, (user) => onChange(toAuthUser(user)));
    },

    async signIn(email: string, password: string): Promise<AuthUser> {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = toAuthUser(credential.user);
      if (!user) {
        throw new Error('Nepavyko gauti prisijungusio vartotojo duomenų.');
      }
      return user;
    },

    async register(email: string, password: string): Promise<AuthUser> {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = toAuthUser(credential.user);
      if (!user) {
        throw new Error('Nepavyko sukurti vartotojo paskyros.');
      }
      return user;
    },

    async signOut(): Promise<void> {
      await signOut(auth);
    },
  };
}
