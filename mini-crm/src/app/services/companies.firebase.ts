import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getDatabase,
  onValue,
  push,
  ref,
  remove,
  serverTimestamp,
  set,
  type DataSnapshot,
} from 'firebase/database';
import { firebaseConfig } from '../firebase.config';
import type { Company, CompanyInput, ContactPerson } from '../models/company.model';

const CONNECTION_TIMEOUT_MS = 6000;
const OPERATION_TIMEOUT_MS = 10000;

export class DatabaseTimeoutError extends Error {
  constructor(message = 'Prisijungimo prie duomenų bazės laikas baigėsi.') {
    super(message);
    this.name = 'DatabaseTimeoutError';
  }
}

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConfigError';
  }
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parseContacts(raw: unknown): ContactPerson[] {
  if (!raw || typeof raw !== 'object') {
    return [];
  }

  const list = Array.isArray(raw) ? raw : Object.values(raw as Record<string, unknown>);
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      firstName: normalizeText(item['firstName']),
      lastName: normalizeText(item['lastName']),
      position: normalizeText(item['position']),
      phone: normalizeText(item['phone']),
    }));
}

function parseCompanies(snapshot: DataSnapshot): Company[] {
  const companies: Company[] = [];
  snapshot.forEach((child) => {
    const id = child.key;
    const raw = child.val() as Record<string, unknown> | null;
    if (!id || !raw || typeof raw !== 'object') {
      return;
    }

    companies.push({
      id,
      companyName: normalizeText(raw['companyName']),
      companyCode: normalizeText(raw['companyCode']),
      vatCode: normalizeText(raw['vatCode']),
      address: normalizeText(raw['address']),
      email: normalizeText(raw['email']),
      phone: normalizeText(raw['phone']),
      contacts: parseContacts(raw['contacts']),
      createdAt: typeof raw['createdAt'] === 'number' ? raw['createdAt'] : 0,
    });
  });

  return companies.sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new DatabaseTimeoutError()), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function sanitizeCompanyInput(input: CompanyInput) {
  return {
    companyName: input.companyName.trim(),
    companyCode: input.companyCode.trim(),
    vatCode: input.vatCode.trim(),
    address: input.address.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    contacts: input.contacts.map((contact) => ({
      firstName: contact.firstName.trim(),
      lastName: contact.lastName.trim(),
      position: contact.position.trim(),
      phone: contact.phone.trim(),
    })),
    createdAt: serverTimestamp(),
  };
}

export function createCompaniesDatabase() {
  const databaseURL = firebaseConfig.databaseURL?.trim();
  if (!databaseURL || !databaseURL.startsWith('https://') || databaseURL.includes('PAKEISTI_')) {
    throw new DatabaseConfigError(
      'Nenurodytas galiojantis Firebase Realtime Database adresas (databaseURL) faile src/app/firebase.config.ts.',
    );
  }

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const db = getDatabase(app);
  const companiesRef = ref(db, 'companies');
  const connectedRef = ref(db, '.info/connected');

  let connected = false;
  const connectionWaiters = new Set<() => void>();

  const unsubscribeConnection = onValue(connectedRef, (snapshot) => {
    connected = Boolean(snapshot.val());
    if (connected) {
      for (const resolve of connectionWaiters) {
        resolve();
      }
      connectionWaiters.clear();
    }
  });

  function waitForConnection(timeoutMs: number): Promise<void> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return Promise.reject(
        new DatabaseTimeoutError('Nėra interneto ryšio. Patikrinkite tinklo prisijungimą.'),
      );
    }

    if (connected) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      const onConnected = () => {
        clearTimeout(timer);
        connectionWaiters.delete(onConnected);
        resolve();
      };
      const timer = setTimeout(() => {
        connectionWaiters.delete(onConnected);
        reject(new DatabaseTimeoutError());
      }, timeoutMs);

      connectionWaiters.add(onConnected);
    });
  }

  return {
    listen(onChange: (companies: readonly Company[]) => void, onError: (error: unknown) => void) {
      return onValue(
        companiesRef,
        (snapshot) => onChange(parseCompanies(snapshot)),
        (error) => onError(error),
      );
    },

    async add(input: CompanyInput): Promise<string> {
      await waitForConnection(CONNECTION_TIMEOUT_MS);
      const newCompanyRef = push(companiesRef);
      const payload = sanitizeCompanyInput(input);
      await withTimeout(set(newCompanyRef, payload), OPERATION_TIMEOUT_MS);
      return newCompanyRef.key ?? '';
    },

    async remove(id: string): Promise<void> {
      await waitForConnection(CONNECTION_TIMEOUT_MS);
      await withTimeout(remove(ref(db, `companies/${id}`)), OPERATION_TIMEOUT_MS);
    },

    dispose(): void {
      unsubscribeConnection();
      connectionWaiters.clear();
    },
  };
}
