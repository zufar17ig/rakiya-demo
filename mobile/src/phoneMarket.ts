import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { createDb, handle, type Db } from './localMarket';

const KEY = 'rakiya.phone.v1';

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(() => undefined, () => undefined);
  return run;
}

async function hash(text: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
}

async function randomToken(): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function readDb(raw: string | null): Db {
  if (!raw) return createDb(new Date());
  try {
    const parsed = JSON.parse(raw) as Db;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.jobs) || !Array.isArray(parsed.users)) {
      throw new Error('bad');
    }
    return parsed;
  } catch {
    throw new Error('Saved data on this phone could not be read. Open settings and erase on-phone data.');
  }
}

export async function localRequest(action: string, data: unknown, token: string): Promise<Record<string, unknown>> {
  return enqueue(async () => {
    const db = readDb(await AsyncStorage.getItem(KEY));
    const [name, queryString] = action.split('?');
    const query = Object.fromEntries(new URLSearchParams(queryString || ''));
    const result = await handle(db, {
      action: name,
      method: data === undefined ? 'GET' : 'POST',
      query,
      body: data,
      token: token || undefined,
    }, { hash, randomToken, now: () => new Date() });
    await AsyncStorage.setItem(KEY, JSON.stringify(result.db));
    if (result.status === 401) {
      const error = new Error(String(result.body.error || 'Session expired. Please sign in again.')) as Error & { status?: number };
      error.status = 401;
      throw error;
    }
    if (result.status !== 200) throw new Error(String(result.body.error || 'Request failed'));
    return result.body;
  });
}

export async function resetPhoneData(): Promise<void> {
  return enqueue(async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(createDb(new Date())));
  });
}
