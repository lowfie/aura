/**
 * Saves objects so that they survive a TV that is switched off at any moment.
 *
 * localStorage can be read at once, when the launcher starts, but Chrome writes it to the disk only
 * seconds later. So what the user has set up is also kept in IndexedDB, which here answers only after
 * it is on the disk. Of two copies the one with the higher revision counts; the clock cannot tell,
 * because right after start the TV does not know the time yet.
 */
import { createSignal } from './signal';

const PREFIX = 'aura.';
const REVISIONS = 'revisions';
/** What cannot be fetched again. */
const DURABLE = ['settings', 'layout'];
const STORE = 'saved';
/** A database that does not answer must not hold up the launcher. */
const CHECK_MS = 4000;

interface Copy {
  revision: number;
  value: object;
}

/** A newer copy has been put back: whoever holds these values has to load them again. */
export const savedRestored = createSignal();

/** Reads a saved object. Anything missing or damaged gives an empty one. */
export function load<T extends object>(key: string): Partial<T> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PREFIX + key) ?? '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export function save(key: string, value: object): void {
  write(key, value);
  if (!DURABLE.includes(key)) return;
  const revision = revisionOf(key) + 1;
  setRevision(key, revision);
  const copy = JSON.parse(JSON.stringify(value)) as object; // structuredClone is missing before webOS 24
  void checked.then((database) => database && put(database, key, { revision, value: copy }));
}

function write(key: string, value: object): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (error) {
    // Storage is full or unavailable: the change lasts until restart.
    console.warn('storage', key, error);
  }
}

const revisionOf = (key: string): number => load<Record<string, number>>(REVISIONS)[key] ?? 0;
const setRevision = (key: string, revision: number): void =>
  write(REVISIONS, { ...load<Record<string, number>>(REVISIONS), [key]: revision });

// ---- the second copy ----

let finishCheck: (database: IDBDatabase | null) => void;
/** Nothing is written over the copies before they have been read. */
const checked = new Promise<IDBDatabase | null>((resolve) => (finishCheck = resolve));

/** Compares both copies once after the start and puts back what is missing in either. */
export async function checkSaved(): Promise<void> {
  let database: IDBDatabase | null = null;
  try {
    const late = new Promise<never>((_, reject) => setTimeout(reject, CHECK_MS, new Error('no answer')));
    database = await Promise.race([openDatabase(), late]);
    const copies = await Promise.race([Promise.all(DURABLE.map((key) => get(database!, key))), late]);
    const restored = DURABLE.filter((key, i) => restore(key, copies[i]));
    if (restored.length) savedRestored.emit();
    for (const [i, key] of DURABLE.entries()) {
      const isBehind = (copies[i]?.revision ?? -1) < revisionOf(key);
      if (isBehind && localStorage.getItem(PREFIX + key)) {
        void put(database, key, { revision: revisionOf(key), value: load(key) });
      }
    }
  } catch (error) {
    console.warn('second copy', error);
  }
  finishCheck(database);
}

/** True when the copy was newer. */
function restore(key: string, copy: Copy | undefined): boolean {
  const isLost = localStorage.getItem(PREFIX + key) === null;
  if (!copy || (!isLost && copy.revision <= revisionOf(key))) return false;
  write(key, copy.value);
  setRevision(key, copy.revision);
  return true;
}

const answerOf = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB'));
  });

function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open('aura', 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return answerOf(request);
}

const get = (database: IDBDatabase, key: string): Promise<Copy | undefined> =>
  answerOf(database.transaction(STORE).objectStore(STORE).get(key) as IDBRequest<Copy | undefined>);

async function put(database: IDBDatabase, key: string, copy: Copy): Promise<void> {
  try {
    const transaction = database.transaction(STORE, 'readwrite', { durability: 'strict' });
    await answerOf(transaction.objectStore(STORE).put(copy, key));
  } catch (error) {
    console.warn('second copy', key, error);
  }
}
