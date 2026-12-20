import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import type { Company, CompanyInput } from '../models/company.model';
import { AuthService } from './auth.service';

const INITIAL_LOAD_TIMEOUT_MS = 8000;

type CompaniesDb = ReturnType<typeof import('./companies.firebase').createCompaniesDatabase>;
type ErrorAction = 'load' | 'save' | 'delete';

@Injectable({ providedIn: 'root' })
export class CompaniesService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private db?: CompaniesDb;
  private unsubscribeCompanies?: () => void;
  private loadTimer?: ReturnType<typeof setTimeout>;
  private activeUid: string | null = null;

  private readonly companiesState = signal<readonly Company[]>([]);
  private readonly loadingState = signal(false);
  private readonly loadedState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly savingState = signal(false);
  private readonly saveErrorState = signal<string | null>(null);
  private readonly deletingIdsState = signal<readonly string[]>([]);
  private readonly deleteErrorState = signal<string | null>(null);

  readonly companies = this.companiesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly loaded = this.loadedState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly saveError = this.saveErrorState.asReadonly();
  readonly deletingIds = this.deletingIdsState.asReadonly();
  readonly deleteError = this.deleteErrorState.asReadonly();
  readonly count = computed(() => this.companies().length);

  constructor() {
    effect(() => {
      const user = this.authService.user();
      untracked(() => {
        if (user) {
          if (this.activeUid !== user.uid) {
            this.activeUid = user.uid;
            void this.connect();
          }
        } else {
          this.activeUid = null;
          this.disconnect();
        }
      });
    });

    this.destroyRef.onDestroy(() => {
      this.disconnect();
      this.db?.dispose();
    });
  }

  async connect(): Promise<void> {
    if (!this.authService.isAuthenticated()) {
      this.disconnect();
      this.errorState.set('Norėdami pasiekti duomenų bazę, turite prisijungti.');
      return;
    }

    if (this.loadingState()) {
      return;
    }

    this.clearLoadTimer();
    this.unsubscribeCompanies?.();
    this.unsubscribeCompanies = undefined;
    this.loadingState.set(true);
    this.errorState.set(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.loadingState.set(false);
      this.errorState.set(
        'Nėra interneto ryšio. Patikrinkite tinklo prisijungimą ir bandykite dar kartą.',
      );
      return;
    }

    const expectedUid = this.authService.user()?.uid ?? null;

    this.loadTimer = setTimeout(() => {
      if (this.loadingState() && this.authService.user()?.uid === expectedUid) {
        this.loadingState.set(false);
        this.errorState.set(
          'Nepavyko prisijungti prie Firebase Realtime Database. Patikrinkite interneto ryšį ir ar duomenų bazė pasiekiama.',
        );
      }
    }, INITIAL_LOAD_TIMEOUT_MS);

    try {
      const db = await this.getDatabase();
      if (this.destroyRef.destroyed || this.authService.user()?.uid !== expectedUid) {
        this.clearLoadTimer();
        return;
      }

      this.unsubscribeCompanies = db.listen(
        (companies) => {
          if (this.authService.user()?.uid !== expectedUid) {
            return;
          }
          this.clearLoadTimer();
          this.companiesState.set(companies);
          this.loadingState.set(false);
          this.loadedState.set(true);
          this.errorState.set(null);
        },
        (error) => {
          if (this.authService.user()?.uid !== expectedUid) {
            return;
          }
          this.clearLoadTimer();
          console.error('Firebase Realtime Database read failed:', error);
          this.loadingState.set(false);
          this.errorState.set(this.formatError(error, 'load'));
        },
      );
    } catch (error) {
      this.clearLoadTimer();
      console.error('Firebase Realtime Database connection failed:', error);
      this.loadingState.set(false);
      this.errorState.set(this.formatError(error, 'load'));
    }
  }

  async addCompany(input: CompanyInput): Promise<boolean> {
    if (!this.authService.isAuthenticated()) {
      this.saveErrorState.set('Norėdami išsaugoti įmonės duomenis, turite prisijungti.');
      return false;
    }

    if (this.savingState()) {
      return false;
    }

    this.savingState.set(true);
    this.saveErrorState.set(null);

    try {
      const db = await this.getDatabase();
      await db.add(input);
      return true;
    } catch (error) {
      console.error('Firebase Realtime Database write failed:', error);
      this.saveErrorState.set(this.formatError(error, 'save'));
      return false;
    } finally {
      this.savingState.set(false);
    }
  }

  async deleteCompany(id: string): Promise<boolean> {
    if (!this.authService.isAuthenticated()) {
      this.deleteErrorState.set('Norėdami ištrinti įrašą, turite prisijungti.');
      return false;
    }

    if (this.deletingIdsState().includes(id)) {
      return false;
    }

    this.deletingIdsState.update((ids) => [...ids, id]);
    this.deleteErrorState.set(null);

    try {
      const db = await this.getDatabase();
      await db.remove(id);
      return true;
    } catch (error) {
      console.error('Firebase Realtime Database delete failed:', error);
      this.deleteErrorState.set(this.formatError(error, 'delete'));
      return false;
    } finally {
      this.deletingIdsState.update((ids) => ids.filter((pendingId) => pendingId !== id));
    }
  }

  clearSaveError(): void {
    this.saveErrorState.set(null);
  }

  clearDeleteError(): void {
    this.deleteErrorState.set(null);
  }

  private disconnect(): void {
    this.clearLoadTimer();
    this.unsubscribeCompanies?.();
    this.unsubscribeCompanies = undefined;
    this.companiesState.set([]);
    this.loadingState.set(false);
    this.loadedState.set(false);
    this.errorState.set(null);
    this.saveErrorState.set(null);
    this.deleteErrorState.set(null);
    this.deletingIdsState.set([]);
  }

  private async getDatabase(): Promise<CompaniesDb> {
    if (this.db) {
      return this.db;
    }

    const { createCompaniesDatabase } = await import('./companies.firebase');
    this.db = createCompaniesDatabase();
    return this.db;
  }

  private clearLoadTimer(): void {
    if (this.loadTimer) {
      clearTimeout(this.loadTimer);
      this.loadTimer = undefined;
    }
  }

  private formatError(error: unknown, action: ErrorAction): string {
    if (error instanceof Error) {
      if (error.name === 'DatabaseConfigError') {
        return error.message;
      }

      const lower = error.message.toLowerCase();
      if (lower.includes('permission_denied') || lower.includes('permission denied')) {
        if (action === 'load') {
          return 'Trūksta teisių nuskaityti duomenų iš Firebase Realtime Database. Patikrinkite, ar esate prisijungę, ir duomenų bazės taisykles.';
        }
        if (action === 'save') {
          return 'Trūksta teisių įrašyti duomenų į Firebase Realtime Database. Patikrinkite, ar esate prisijungę, ir duomenų bazės taisykles.';
        }
        return 'Trūksta teisių ištrinti įrašo iš Firebase Realtime Database.';
      }

      if (error.name === 'DatabaseTimeoutError') {
        if (action === 'save') {
          return 'Nepavyko prisijungti prie Firebase Realtime Database ir išsaugoti įmonės. Patikrinkite interneto ryšį ir bandykite dar kartą.';
        }
        if (action === 'delete') {
          return 'Nepavyko prisijungti prie Firebase Realtime Database ir ištrinti įrašo. Bandykite dar kartą.';
        }
        return error.message;
      }
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'Nėra interneto ryšio. Patikrinkite tinklo prisijungimą ir bandykite dar kartą.';
    }

    if (action === 'save') {
      return 'Nepavyko išsaugoti įmonės duomenų į Firebase Realtime Database. Bandykite dar kartą.';
    }
    if (action === 'delete') {
      return 'Nepavyko ištrinti įmonės įrašo. Bandykite dar kartą.';
    }
    return 'Nepavyko užkrauti įmonių duomenų iš Firebase Realtime Database. Bandykite dar kartą.';
  }
}
