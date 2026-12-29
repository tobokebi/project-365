import type { SupabaseClient } from "@supabase/supabase-js";

export class OfflineWorkspaceConflictError extends Error {
  constructor() {
    super("This workspace changed on another device. Your offline copy is preserved and was not uploaded.");
    this.name = "OfflineWorkspaceConflictError";
  }
}

export interface OfflineWorkspaceRecord<T> {
  userId: string;
  data: T;
  revision: number;
  syncedRevision: number;
  cloudUpdatedAt: string | null;
  updatedAt: string;
}

const DATABASE_NAME = "project-365-offline";
const DATABASE_VERSION = 1;
const STORE_NAME = "workspaces";
const syncLocks = new Map<string, Promise<boolean>>();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Offline storage is unavailable in this browser."));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "userId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open offline storage."));
    request.onblocked = () => reject(new Error("Offline storage is blocked by another tab."));
  });
}

export async function readOfflineWorkspace<T>(userId: string): Promise<OfflineWorkspaceRecord<T> | null> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(userId);
      request.onsuccess = () => resolve((request.result as OfflineWorkspaceRecord<T> | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read offline workspace."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Offline workspace read was aborted."));
    });
  } finally {
    database.close();
  }
}

export async function writeOfflineWorkspace<T>(userId: string, data: T): Promise<OfflineWorkspaceRecord<T>> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      let saved: OfflineWorkspaceRecord<T> | null = null;
      const request = store.get(userId);

      request.onsuccess = () => {
        const previous = request.result as OfflineWorkspaceRecord<T> | undefined;
        const revision = (previous?.revision ?? 0) + 1;
        saved = {
          userId,
          data,
          revision,
          syncedRevision: previous?.syncedRevision ?? 0,
          cloudUpdatedAt: previous?.cloudUpdatedAt ?? null,
          updatedAt: new Date().toISOString(),
        };
        store.put(saved);
      };
      request.onerror = () => transaction.abort();
      transaction.oncomplete = () => {
        if (saved) resolve(saved);
        else reject(new Error("Offline workspace could not be saved."));
      };
      transaction.onerror = () => reject(transaction.error ?? new Error("Offline workspace save failed."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Offline workspace save was aborted."));
    });
  } finally {
    database.close();
  }
}

export async function replaceOfflineWorkspaceFromCloud<T>(userId: string, data: T, cloudUpdatedAt: string | null): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(userId);
      request.onsuccess = () => {
        const previous = request.result as OfflineWorkspaceRecord<T> | undefined;
        const revision = (previous?.revision ?? 0) + 1;
        store.put({
          userId,
          data,
          revision,
          syncedRevision: revision,
          cloudUpdatedAt,
          updatedAt: new Date().toISOString(),
        } satisfies OfflineWorkspaceRecord<T>);
      };
      request.onerror = () => transaction.abort();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not cache cloud workspace."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Cloud workspace cache was aborted."));
    });
  } finally {
    database.close();
  }
}

async function markRevisionSynced(userId: string, revision: number, cloudUpdatedAt: string): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(userId);
      request.onsuccess = () => {
        const record = request.result as OfflineWorkspaceRecord<unknown> | undefined;
        if (record && record.syncedRevision < revision) {
          store.put({ ...record, syncedRevision: revision, cloudUpdatedAt });
        }
      };
      request.onerror = () => transaction.abort();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not update sync state."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Sync state update was aborted."));
    });
  } finally {
    database.close();
  }
}

export function syncOfflineWorkspace<T extends Record<string, unknown>>(
  userId: string,
  supabase: SupabaseClient,
): Promise<boolean> {
  const existing = syncLocks.get(userId);
  if (existing) return existing;

  const operation = (async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return false;

    for (let attempt = 0; attempt < 10; attempt += 1) {
      if (typeof navigator !== "undefined" && !navigator.onLine) return false;
      const record = await readOfflineWorkspace<T>(userId);
      if (!record || record.revision <= record.syncedRevision) return true;

      const nextCloudUpdatedAt = new Date().toISOString();
      let savedCloudUpdatedAt: string;

      if (record.cloudUpdatedAt) {
        const { data, error } = await supabase
          .from("workspaces")
          .update({ data: record.data, updated_at: nextCloudUpdatedAt })
          .eq("user_id", userId)
          .eq("updated_at", record.cloudUpdatedAt)
          .select("updated_at")
          .maybeSingle();

        if (error) throw error;
        if (!data) throw new OfflineWorkspaceConflictError();
        savedCloudUpdatedAt = data.updated_at as string;
      } else {
        const { data, error } = await supabase
          .from("workspaces")
          .insert({ user_id: userId, data: record.data, updated_at: nextCloudUpdatedAt })
          .select("updated_at")
          .single();

        if (error) {
          if ("code" in error && error.code === "23505") throw new OfflineWorkspaceConflictError();
          throw error;
        }
        savedCloudUpdatedAt = data.updated_at as string;
      }

      await markRevisionSynced(userId, record.revision, savedCloudUpdatedAt);
    }

    const latest = await readOfflineWorkspace<T>(userId);
    return !latest || latest.revision <= latest.syncedRevision;
  })().finally(() => {
    syncLocks.delete(userId);
  });

  syncLocks.set(userId, operation);
  return operation;
}
