import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { AuthUser } from './auth.firebase';

type AuthClient = ReturnType<typeof import('./auth.firebase').createFirebaseAuth>;
type AuthAction = 'login' | 'register' | 'logout';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly destroyRef = inject(DestroyRef);
  private authClientPromise?: Promise<AuthClient>;
  private unsubscribe?: () => void;
  private readonly readyPromise: Promise<void>;

  private readonly userState = signal<AuthUser | null>(null);
  private readonly initializingState = signal(true);
  private readonly submittingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.userState() !== null);
  readonly initializing = this.initializingState.asReadonly();
  readonly submitting = this.submittingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  constructor() {
    this.readyPromise = this.initialize();
    this.destroyRef.onDestroy(() => this.unsubscribe?.());
  }

  async waitUntilReady(): Promise<void> {
    await this.readyPromise;
  }

  async login(email: string, password: string): Promise<boolean> {
    if (this.submittingState()) {
      return false;
    }

    this.submittingState.set(true);
    this.errorState.set(null);

    try {
      const client = await this.getClient();
      const user = await client.signIn(email, password);
      this.userState.set(user);
      return true;
    } catch (error) {
      console.error('Firebase sign-in failed:', error);
      this.errorState.set(this.formatError(error, 'login'));
      return false;
    } finally {
      this.submittingState.set(false);
    }
  }

  async register(email: string, password: string): Promise<boolean> {
    if (this.submittingState()) {
      return false;
    }

    this.submittingState.set(true);
    this.errorState.set(null);

    try {
      const client = await this.getClient();
      const user = await client.register(email, password);
      this.userState.set(user);
      return true;
    } catch (error) {
      console.error('Firebase registration failed:', error);
      this.errorState.set(this.formatError(error, 'register'));
      return false;
    } finally {
      this.submittingState.set(false);
    }
  }

  async logout(): Promise<boolean> {
    if (this.submittingState()) {
      return false;
    }

    this.submittingState.set(true);
    this.errorState.set(null);

    try {
      const client = await this.getClient();
      await client.signOut();
      this.userState.set(null);
      return true;
    } catch (error) {
      console.error('Firebase sign-out failed:', error);
      this.errorState.set(this.formatError(error, 'logout'));
      return false;
    } finally {
      this.submittingState.set(false);
    }
  }

  clearError(): void {
    this.errorState.set(null);
  }

  private async initialize(): Promise<void> {
    try {
      const client = await this.getClient();
      if (this.destroyRef.destroyed) {
        return;
      }

      this.unsubscribe = client.observe((user) => {
        this.userState.set(user);
      });

      await client.ready();
    } catch (error) {
      console.error('Firebase Auth initialization failed:', error);
      this.errorState.set(
        'Nepavyko inicijuoti autentifikacijos paslaugos. Patikrinkite interneto ryšį ir perkraukite puslapį.',
      );
    } finally {
      this.initializingState.set(false);
    }
  }

  private getClient(): Promise<AuthClient> {
    if (!this.authClientPromise) {
      this.authClientPromise = import('./auth.firebase').then(({ createFirebaseAuth }) =>
        createFirebaseAuth(),
      );
    }
    return this.authClientPromise;
  }

  private formatError(error: unknown, action: AuthAction): string {
    const code =
      typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
        ? error.code
        : '';

    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Neteisingas el. pašto adresas arba slaptažodis.';
      case 'auth/invalid-email':
        return 'Neteisingas el. pašto adreso formatas.';
      case 'auth/email-already-in-use':
        return 'Vartotojas su šiuo el. pašto adresu jau užregistruotas.';
      case 'auth/weak-password':
        return 'Slaptažodis per silpnas. Įveskite bent 6 simbolius.';
      case 'auth/too-many-requests':
        return 'Per daug nesėkmingų bandymų. Palaukite ir bandykite dar kartą.';
      case 'auth/user-disabled':
        return 'Ši vartotojo paskyra yra išjungta.';
      case 'auth/network-request-failed':
        return 'Nepavyko prisijungti prie serverio. Patikrinkite interneto ryšį.';
      case 'auth/operation-not-allowed':
        return 'Prisijungimas el. paštu ir slaptažodžiu neįjungtas Firebase projekte.';
      default:
        break;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'Nėra interneto ryšio. Patikrinkite tinklo prisijungimą ir bandykite dar kartą.';
    }

    if (action === 'register') {
      return 'Nepavyko užregistruoti vartotojo. Bandykite dar kartą.';
    }
    if (action === 'logout') {
      return 'Nepavyko atsijungti. Bandykite dar kartą.';
    }
    return 'Nepavyko prisijungti. Patikrinkite duomenis ir bandykite dar kartą.';
  }
}
