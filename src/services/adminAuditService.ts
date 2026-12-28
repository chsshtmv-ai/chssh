import { collection, doc, getDocs, setDoc, deleteDoc, query, limit } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, auth, storage } from '../lib/firebase';
import {
  AdminActivityLogEntry,
  AdminActivityOperation,
  CmsTrashContentType,
  CmsTrashItem
} from '../types';
import { cleanForFirestore } from '../utils/cleanFirestore';

export const CHSSH_AUTHORIZED_ADMIN_EMAIL = 'chsshtmv@gmail.com';
const MAX_SNAPSHOT_JSON_LENGTH = 650_000; // Safely under 1 MB Firestore doc limit

export function getVerifiedAdminEmail(): string | null {
  const user = auth.currentUser;
  const email = (user?.email || '').toLowerCase().trim();
  if (!user || email !== CHSSH_AUTHORIZED_ADMIN_EMAIL) return null;
  if (user.emailVerified === false) return null;
  return user.email || CHSSH_AUTHORIZED_ADMIN_EMAIL;
}

/**
 * Records an immutable administrator activity log entry in Firestore (`admin_activity_logs`).
 */
export async function recordAdminActivity(params: {
  contentType: string;
  recordId: string;
  contentTitle: string;
  operation: AdminActivityOperation;
  status: 'success' | 'failure';
  details?: string;
  errorMessage?: string;
}): Promise<AdminActivityLogEntry | null> {
  const adminEmail = getVerifiedAdminEmail() || CHSSH_AUTHORIZED_ADMIN_EMAIL;
  const now = new Date().toISOString();
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const entry: AdminActivityLogEntry = {
    id,
    adminEmail,
    timestamp: now,
    contentType: params.contentType.slice(0, 80),
    recordId: String(params.recordId || 'unknown').slice(0, 140),
    contentTitle: String(params.contentTitle || params.recordId || 'Untitled').slice(0, 240),
    operation: params.operation,
    status: params.status,
    ...(params.details ? { details: params.details.slice(0, 500) } : {}),
    ...(params.errorMessage ? { errorMessage: params.errorMessage.slice(0, 500) } : {})
  };

  try {
    if (getVerifiedAdminEmail()) {
      await setDoc(doc(db, 'admin_activity_logs', id), cleanForFirestore(entry));
    }
  } catch (err) {
    console.warn('Admin activity log write note:', (err as { message?: string })?.message || err);
  }

  return entry;
}

/**
 * Fetches recent administrator activity logs (bounded for quota efficiency).
 */
export async function fetchAdminActivityLogs(maxCount: number = 100): Promise<AdminActivityLogEntry[]> {
  if (!getVerifiedAdminEmail()) return [];
  try {
    const snap = await getDocs(query(collection(db, 'admin_activity_logs'), limit(maxCount)));
    const logs: AdminActivityLogEntry[] = [];
    snap.forEach((d) => {
      const data = d.data() as AdminActivityLogEntry;
      logs.push({ ...data, id: d.id || data.id });
    });
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return logs;
  } catch (err) {
    console.warn('Admin activity log read note:', (err as { message?: string })?.message || err);
    return [];
  }
}

/**
 * Strips oversized inline base64 strings from a backup snapshot if needed so the
 * recovery document always fits safely inside Firestore's 1 MB document limit.
 */
function buildSafeSnapshotJson(record: unknown): { json: string; canRestore: boolean } {
  try {
    const raw = JSON.stringify(record);
    if (raw.length <= MAX_SNAPSHOT_JSON_LENGTH) {
      return { json: raw, canRestore: true };
    }
    // Strip large base64 data URLs while preserving all metadata and Storage URLs
    const stripped = JSON.stringify(record, (_key, val) => {
      if (typeof val === 'string' && val.startsWith('data:') && val.length > 50_000) {
        return '';
      }
      return val;
    });
    if (stripped.length <= MAX_SNAPSHOT_JSON_LENGTH) {
      return { json: stripped, canRestore: true };
    }
    return {
      json: JSON.stringify({
        summaryOnly: true,
        note: 'Original payload exceeded 650 KB backup limit; metadata preserved.'
      }),
      canRestore: false
    };
  } catch {
    return { json: '{}', canRestore: false };
  }
}

/**
 * Saves a recoverable backup snapshot to Firestore (`cms_trash_bin`) before permanent deletion.
 */
export async function saveToRecoveryBin(params: {
  contentType: CmsTrashContentType;
  originalId: string;
  sourceCollection?: string;
  title: string;
  subtitle?: string;
  record: unknown;
  storagePath?: string;
}): Promise<CmsTrashItem | null> {
  const adminEmail = getVerifiedAdminEmail();
  if (!adminEmail) return null;

  const { json, canRestore } = buildSafeSnapshotJson(params.record);
  const now = new Date().toISOString();
  const id = `trash_${params.contentType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const item: CmsTrashItem = {
    id,
    contentType: params.contentType,
    originalId: String(params.originalId).slice(0, 140),
    ...(params.sourceCollection ? { sourceCollection: params.sourceCollection.slice(0, 80) } : {}),
    title: String(params.title || params.originalId).slice(0, 240),
    ...(params.subtitle ? { subtitle: params.subtitle.slice(0, 300) } : {}),
    deletedAt: now,
    deletedBy: adminEmail,
    ...(params.storagePath ? { storagePath: params.storagePath.slice(0, 500) } : {}),
    snapshotJson: json,
    canRestore
  };

  try {
    await setDoc(doc(db, 'cms_trash_bin', id), cleanForFirestore(item));
    return item;
  } catch (err) {
    console.warn('Recovery bin backup note:', (err as { message?: string })?.message || err);
    return null;
  }
}

/**
 * Fetches deleted items from the Recovery Bin (bounded for quota efficiency).
 */
export async function fetchRecoveryBinItems(maxCount: number = 60): Promise<CmsTrashItem[]> {
  if (!getVerifiedAdminEmail()) return [];
  try {
    const snap = await getDocs(query(collection(db, 'cms_trash_bin'), limit(maxCount)));
    const items: CmsTrashItem[] = [];
    snap.forEach((d) => {
      const data = d.data() as CmsTrashItem;
      items.push({ ...data, id: d.id || data.id });
    });
    items.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
    return items;
  } catch (err) {
    console.warn('Recovery bin read note:', (err as { message?: string })?.message || err);
    return [];
  }
}

export async function removeFromRecoveryBin(trashId: string): Promise<void> {
  if (!getVerifiedAdminEmail()) {
    throw new Error('Unauthorized: Verified CHSSH administrator sign-in required.');
  }
  await deleteDoc(doc(db, 'cms_trash_bin', trashId));
}

/**
 * Safely deletes a Firebase Storage object ONLY if no other active database record references it.
 */
export async function safeDeleteStorageObjectIfUnreferenced(
  storagePath: string | undefined,
  activeStoragePaths: Set<string> | string[]
): Promise<{ deleted: boolean; skippedReason?: string }> {
  if (!storagePath || !storagePath.trim()) {
    return { deleted: false, skippedReason: 'No storage path' };
  }
  if (
    storagePath.startsWith('firestore_cloud://') ||
    storagePath.startsWith('firestore_chunked://') ||
    storagePath.startsWith('data:')
  ) {
    return { deleted: false, skippedReason: 'Not a Firebase Storage object' };
  }
  const activeSet = activeStoragePaths instanceof Set ? activeStoragePaths : new Set(activeStoragePaths);
  if (activeSet.has(storagePath)) {
    return { deleted: false, skippedReason: 'Still referenced by another active record' };
  }
  try {
    await deleteObject(ref(storage, storagePath));
    return { deleted: true };
  } catch (err: any) {
    // Object already absent in Storage is not a fatal inconsistency
    if (err?.code === 'storage/object-not-found') {
      return { deleted: true };
    }
    console.warn('Firebase Storage delete note:', err?.code || err?.message || err);
    return { deleted: false, skippedReason: err?.message || 'Storage object could not be removed' };
  }
}
