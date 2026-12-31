export interface CachedMember {
  id: string;
  name: string;
  phone?: string;
  phone_last4: string;
  stamps: number;
  last_visit_at: string | null;
  /** Which card this member joined. Older cached rows carry neither field. */
  program?: string;
  points?: number;
  /**
   * The member's card token, so the staff can open the card at the counter for a
   * customer who lost their phone or their wallet pass. Older cached rows do not
   * carry it, and the link simply does not render for those.
   */
  card_token?: string;
  /** Gifts already handed over in the current cycle (preloaded for 0ms sheet render). */
  gifts_taken?: number[];
}

export interface OutboxItem {
  id: string;
  memberId: string;
  kind: "stamp" | "redeem";
  idempotencyKey: string;
  createdAt: number;
  amount?: number;
  branchName?: string;
}

const DB_NAME = "stamp-staff-db";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("members")) {
        db.createObjectStore("members", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("outbox")) {
        db.createObjectStore("outbox", { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMembersCache(members: CachedMember[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("members", "readwrite");
  const store = tx.objectStore("members");
  store.clear();
  for (const m of members.slice(0, 500)) {
    store.put(m);
  }
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMembersCache(): Promise<CachedMember[]> {
  const db = await openDb();
  const tx = db.transaction("members", "readonly");
  const store = tx.objectStore("members");
  const req = store.getAll();
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve((req.result as CachedMember[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function addToOutbox(item: OutboxItem): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("outbox", "readwrite");
  tx.objectStore("outbox").put(item);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOutbox(): Promise<OutboxItem[]> {
  const db = await openDb();
  const tx = db.transaction("outbox", "readonly");
  const req = tx.objectStore("outbox").getAll();
  return new Promise((resolve, reject) => {
    req.onsuccess = () => {
      const items = (req.result as OutboxItem[]) || [];
      items.sort((a, b) => a.createdAt - b.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function removeFromOutbox(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("outbox", "readwrite");
  tx.objectStore("outbox").delete(id);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
