const DB_NAME = "musica";
const STORE = "files";

export interface StoredLocal {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  duration?: number;
  cover?: string;
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbPut(record: StoredLocal): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    await reqToPromise(tx.objectStore(STORE).put(record, record.id));
  } finally {
    db.close();
  }
}

export async function idbGet(id: string): Promise<StoredLocal | undefined> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readonly");
    const val = await reqToPromise(tx.objectStore(STORE).get(id));
    return val as StoredLocal | undefined;
  } finally {
    db.close();
  }
}

export async function idbDelete(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    await reqToPromise(tx.objectStore(STORE).delete(id));
  } finally {
    db.close();
  }
}

export async function idbAll(): Promise<StoredLocal[]> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readonly");
    const val = await reqToPromise(tx.objectStore(STORE).getAll());
    return (val as StoredLocal[]) ?? [];
  } finally {
    db.close();
  }
}
