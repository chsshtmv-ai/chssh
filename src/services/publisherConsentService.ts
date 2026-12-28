import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, getDoc, writeBatch } from 'firebase/firestore';
import { db, storage, firebaseConfig } from '../lib/firebase';
import { PublisherConsentImageRecord } from '../types';
import { formatBytes } from './documentStorageService';
import { saveAssetFile, getAssetFile } from '../utils/fileStorage';

export const MAX_CONSENT_IMAGE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB max
const INLINE_DATA_URL_LIMIT = 800_000; // ~600 KB binary fits safely inside 1 Firestore doc
const CHUNK_CHAR_SIZE = 700_000; // 700 KB per chunk doc (under 1 MB Firestore doc limit)

export const FIRESTORE_QUOTA_UPGRADE_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

export type SupportedConsentImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ConsentImageValidationResult {
  valid: boolean;
  mimeType?: SupportedConsentImageMime;
  ext?: 'jpg' | 'png' | 'webp';
  error?: string;
}

export function isFirestoreQuotaError(err: unknown): boolean {
  const msg =
    typeof err === 'string'
      ? err
      : (err as { code?: string; message?: string } | null)?.code === 'resource-exhausted'
      ? 'quota'
      : String((err as { message?: string } | null)?.message || '');
  return /quota|resource-exhausted|free daily/i.test(msg);
}

export function formatConsentFirebaseError(err: unknown, fallback: string): string {
  if (isFirestoreQuotaError(err)) {
    return `Firestore daily free-tier quota has been reached. Quota resets at midnight Pacific, or you can upgrade the database at ${FIRESTORE_QUOTA_UPGRADE_URL}`;
  }
  const msg = (err as { message?: string } | null)?.message;
  return msg || fallback;
}

/**
 * Inspects actual binary magic bytes of the file (completely ignoring filename/extension)
 * to verify genuine JPG/JPEG, PNG, or WEBP image format.
 */
async function detectImageFormatFromBytes(
  file: File
): Promise<{ mimeType: SupportedConsentImageMime; ext: 'jpg' | 'png' | 'webp' } | null> {
  try {
    const headerSlice = file.slice(0, 12);
    const buffer = await headerSlice.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    if (bytes.length < 4) return null;

    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { mimeType: 'image/jpeg', ext: 'jpg' };
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    ) {
      return { mimeType: 'image/png', ext: 'png' };
    }

    // WEBP: "RIFF" (52 49 46 46) .... "WEBP" (57 45 42 50)
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return { mimeType: 'image/webp', ext: 'webp' };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Validates actual image binary file type and file size — NEVER restricts based on filename.
 * Accepts ANY filename (spaces, brackets, hyphens, underscores, numbers, special characters, or no extension).
 */
export async function validatePublisherConsentImageFile(
  file: File | null | undefined
): Promise<ConsentImageValidationResult> {
  if (!file) {
    return { valid: false, error: 'Please select an image file (JPG, JPEG, PNG, or WEBP).' };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected image file is empty.' };
  }

  if (file.size > MAX_CONSENT_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Image file size (${formatBytes(file.size)}) exceeds the 20 MB limit.`
    };
  }

  const detected = await detectImageFormatFromBytes(file);
  if (!detected) {
    return {
      valid: false,
      error: 'Unsupported or invalid image file. Please select a valid JPG, JPEG, PNG, or WEBP image.'
    };
  }

  return {
    valid: true,
    mimeType: detected.mimeType,
    ext: detected.ext
  };
}

/**
 * Reads the exact original unmodified binary file as a Data URL
 * (zero canvas redraw, zero compression, zero cropping) and guarantees the verified image MIME prefix.
 */
function readOriginalImageAsDataUrl(
  file: File,
  verifiedMimeType: SupportedConsentImageMime
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const commaIndex = reader.result.indexOf(',');
        if (commaIndex === -1) {
          reject(new Error('Could not read the original image file.'));
          return;
        }
        const base64Payload = reader.result.slice(commaIndex + 1);
        resolve(`data:${verifiedMimeType};base64,${base64Payload}`);
      } else {
        reject(new Error('Could not read the original image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the original image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Generates an internal collision-free storage path completely independent of the user's filename.
 */
function buildUniqueConsentStoragePath(ext: 'jpg' | 'png' | 'webp'): {
  timestamp: number;
  storagePath: string;
} {
  const timestamp = Date.now();
  const uniqueToken =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 10)}`;
  return {
    timestamp,
    storagePath: `publisher_consent/consent_${timestamp}_${uniqueToken}.${ext}`
  };
}

/**
 * Attempts direct Firebase Storage upload with a fast timeout so an unprovisioned
 * or unavailable Storage bucket never blocks or breaks the upload flow.
 */
async function attemptStorageUpload(
  file: File,
  storagePath: string,
  mimeType: SupportedConsentImageMime,
  originalFileName: string,
  timeoutMs: number = 6000
): Promise<string | null> {
  try {
    const storageRef = ref(storage, storagePath);
    const uploadPromise = (async () => {
      await uploadBytes(storageRef, file, {
        contentType: mimeType,
        customMetadata: {
          originalFileName,
          originalName: originalFileName,
          category: 'publisher_consent_image',
          uploadedAt: new Date().toISOString()
        }
      });
      return await getDownloadURL(storageRef);
    })();

    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), timeoutMs);
    });

    return await Promise.race([uploadPromise, timeoutPromise]);
  } catch (err) {
    console.warn(
      'Firebase Storage unavailable for Publisher Consent image; falling back to lossless Firestore storage:',
      (err as { code?: string; message?: string })?.code || err
    );
    return null;
  }
}

export interface UploadedConsentImageResult {
  imageUrl: string;
  resolvedImageUrl: string;
  storagePath?: string;
  storageType: 'firebase_storage' | 'firestore_cloud';
  totalParts?: number;
  chunkPrefix?: string;
  fileName: string;
  fileSize: string;
  mimeType: SupportedConsentImageMime;
}

/**
 * Uploads the exact original unmodified Publisher Consent Letter image with ANY filename.
 * 1. Validates actual binary image type (JPG/JPEG/PNG/WEBP) & size — never restricts filename.
 * 2. Generates a unique internal Firebase Storage filename and preserves the original filename as metadata.
 * 3. Tries existing Firebase Cloud Storage first.
 * 4. If Firebase Storage is unavailable (e.g. storage/unknown), stores the exact unmodified
 *    original image losslessly in existing Firestore (inline or lossless chunks).
 */
export async function uploadPublisherConsentImageToStorage(
  file: File
): Promise<UploadedConsentImageResult> {
  const validation = await validatePublisherConsentImageFile(file);
  if (!validation.valid || !validation.mimeType || !validation.ext) {
    throw new Error(validation.error || 'Please select a valid JPG, JPEG, PNG, or WEBP image.');
  }

  const mimeType = validation.mimeType;
  const originalFileName = (file.name && file.name.trim())
    ? file.name.trim().slice(0, 300)
    : `publisher_consent_image.${validation.ext}`;

  const { timestamp, storagePath } = buildUniqueConsentStoragePath(validation.ext);

  // 1. Try Firebase Storage first with unique internal filename & preserved original filename metadata
  const storageDownloadUrl = await attemptStorageUpload(
    file,
    storagePath,
    mimeType,
    originalFileName
  );
  if (storageDownloadUrl) {
    return {
      imageUrl: storageDownloadUrl,
      resolvedImageUrl: storageDownloadUrl,
      storagePath,
      storageType: 'firebase_storage',
      fileName: originalFileName,
      fileSize: formatBytes(file.size),
      mimeType
    };
  }

  // 2. Lossless Firestore fallback (exact unmodified bytes, zero compression/cropping)
  const originalDataUrl = await readOriginalImageAsDataUrl(file, mimeType);

  if (originalDataUrl.length <= INLINE_DATA_URL_LIMIT) {
    return {
      imageUrl: originalDataUrl,
      resolvedImageUrl: originalDataUrl,
      storageType: 'firestore_cloud',
      fileName: originalFileName,
      fileSize: formatBytes(file.size),
      mimeType
    };
  }

  // Large original image (> ~600 KB): store exact unmodified base64 string across lossless chunks
  const totalParts = Math.ceil(originalDataUrl.length / CHUNK_CHAR_SIZE);
  if (totalParts > 30) {
    throw new Error('Image file is too large for lossless cloud storage. Please ensure the file is under 15 MB.');
  }

  const chunkPrefix = `consent_${timestamp}_`;
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  for (let i = 0; i < totalParts; i++) {
    const chunk = originalDataUrl.slice(i * CHUNK_CHAR_SIZE, (i + 1) * CHUNK_CHAR_SIZE);
    batch.set(doc(db, 'publisher_consent_chunks', `${chunkPrefix}${i}`), {
      index: i,
      chunk,
      prefix: chunkPrefix,
      status: 'draft',
      updatedAt: now
    });
  }
  await batch.commit();

  // Cache locally in IndexedDB for instant preview & zero extra chunk reads
  saveAssetFile(`publisher_consent_${chunkPrefix}`, originalDataUrl).catch(() => {});

  return {
    imageUrl: `firestore_chunked://${chunkPrefix}`,
    resolvedImageUrl: originalDataUrl,
    storageType: 'firestore_cloud',
    totalParts,
    chunkPrefix,
    fileName: originalFileName,
    fileSize: formatBytes(file.size),
    mimeType
  };
}

/**
 * Updates publication status on lossless image chunks when publishing or unpublishing.
 */
export async function updatePublisherConsentChunksStatus(
  chunkPrefix: string | undefined,
  totalParts: number | undefined,
  status: 'draft' | 'published' | 'unpublished'
): Promise<void> {
  if (!chunkPrefix || !totalParts || totalParts <= 0) return;
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  for (let i = 0; i < totalParts; i++) {
    batch.update(doc(db, 'publisher_consent_chunks', `${chunkPrefix}${i}`), {
      status,
      updatedAt: now
    });
  }
  await batch.commit();
}

/**
 * Deletes superseded lossless image chunks from Firestore after replacement.
 */
export async function deletePublisherConsentChunks(
  chunkPrefix: string | undefined,
  totalParts: number | undefined
): Promise<void> {
  if (!chunkPrefix || !totalParts || totalParts <= 0) return;
  try {
    const batch = writeBatch(db);
    for (let i = 0; i < totalParts; i++) {
      batch.delete(doc(db, 'publisher_consent_chunks', `${chunkPrefix}${i}`));
    }
    await batch.commit();
  } catch (err) {
    console.warn('Previous Publisher Consent chunk cleanup note:', err);
  }
}

/**
 * Resolves a PublisherConsentImageRecord into a renderable imageUrl (handles chunked records transparently).
 */
export async function resolvePublisherConsentImageRecord(
  record: PublisherConsentImageRecord | null
): Promise<PublisherConsentImageRecord | null> {
  if (!record) return null;
  if (!record.imageUrl.startsWith('firestore_chunked://')) {
    return record;
  }

  const prefix = record.chunkPrefix || record.imageUrl.replace('firestore_chunked://', '');
  const totalParts = record.totalParts || 0;
  if (!prefix || totalParts <= 0) return record;

  // Check IndexedDB cache first to avoid redundant Firestore reads
  const cacheKey = `publisher_consent_${prefix}`;
  try {
    const cached = await getAssetFile(cacheKey);
    if (cached && cached.startsWith('data:image/')) {
      return { ...record, imageUrl: cached };
    }
  } catch {
    // proceed to Firestore read
  }

  const snaps = await Promise.all(
    Array.from({ length: totalParts }, (_, i) =>
      getDoc(doc(db, 'publisher_consent_chunks', `${prefix}${i}`))
    )
  );

  const combined = snaps.map((s) => (s.exists() ? String(s.data()?.chunk || '') : '')).join('');
  if (combined.startsWith('data:image/')) {
    saveAssetFile(cacheKey, combined).catch(() => {});
    return { ...record, imageUrl: combined };
  }

  return record;
}

/**
 * Safely deletes a superseded Publisher Consent Image from Firebase Storage
 * only after the replacement has been successfully saved.
 */
export async function deleteOldPublisherConsentImageFromStorage(storagePath?: string): Promise<void> {
  if (!storagePath || !storagePath.startsWith('publisher_consent/')) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Previous Publisher Consent image cleanup note:', err);
  }
}
