/**
 * Hybrid IndexedDB + Chunked Firestore Binary Storage for Engineering PDFs & Drawings.
 * - Saves blobs locally in IndexedDB for instant offline/low-latency reads.
 * - Mirrors binary chunks (<= 350 KB raw per chunk -> ~467 KB Base64, safely under Firestore's 1 MiB limit)
 *   into Firestore `document_manifests` and `document_chunks` collections so attached PDFs and drawings
 *   survive browser/container reloads and work across devices.
 */
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from './firebase';

const DB_NAME = 'bunyan_documents_db';
const DB_VERSION = 1;
const STORE_NAME = 'document_blobs';
const RAW_CHUNK_SIZE = 350 * 1024; // ~467 KB base64 per chunk (< 1 MiB Firestore doc limit)
const MAX_CHUNKS = 80; // ~28 MB max document size

export interface DocumentChunkRecord {
  docId: string;
  chunkIndex: number;
  totalChunks: number;
  dataBase64: string;
  ownerUid?: string;
}

export interface DocumentManifestRecord {
  docId: string;
  totalChunks: number;
  totalBytes: number;
  mimeType: string;
  updatedAt: string;
  ownerUid?: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeBytesToBase64Chunks(
  docId: string,
  bytes: Uint8Array,
  chunkSize: number = RAW_CHUNK_SIZE
): DocumentChunkRecord[] {
  if (!bytes || bytes.length === 0) return [];
  const totalChunks = Math.ceil(bytes.length / chunkSize);
  const chunks: DocumentChunkRecord[] = [];
  for (let idx = 0; idx < totalChunks; idx++) {
    const start = idx * chunkSize;
    const end = Math.min(start + chunkSize, bytes.length);
    const slice = bytes.subarray(start, end);
    chunks.push({
      docId,
      chunkIndex: idx,
      totalChunks,
      dataBase64: uint8ToBase64(slice),
    });
  }
  return chunks;
}

export function decodeBase64ChunksToBytes(
  chunks: DocumentChunkRecord[],
  expectedTotalBytes?: number
): Uint8Array | null {
  if (!chunks || chunks.length === 0) return null;
  const sorted = [...chunks].sort((a, b) => a.chunkIndex - b.chunkIndex);
  const decodedParts = sorted.map((c) => base64ToUint8(c.dataBase64));
  const totalLen = decodedParts.reduce((sum, p) => sum + p.length, 0);
  if (typeof expectedTotalBytes === 'number' && expectedTotalBytes > 0 && totalLen !== expectedTotalBytes) {
    return null;
  }
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of decodedParts) {
    merged.set(part, offset);
    offset += part.length;
  }
  return merged;
}

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDocumentsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable in current environment'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const dbInstance = request.result;
      if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
        dbInstance.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

async function saveToIndexedDb(docId: string, bytes: Uint8Array): Promise<boolean> {
  if (!isIndexedDbAvailable()) return false;
  try {
    const idb = await openDocumentsDb();
    const buffer = bytes.slice().buffer;
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(buffer, docId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed saving document blob'));
    });
    idb.close();
    return true;
  } catch (err) {
    console.warn('IndexedDB saveDocumentBlob notice:', err);
    return false;
  }
}

async function loadFromIndexedDb(docId: string): Promise<Uint8Array | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const idb = await openDocumentsDb();
    const result = await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(docId);
      req.onsuccess = () => resolve((req.result as ArrayBuffer) || null);
      req.onerror = () => reject(req.error || new Error('Failed reading document blob'));
    });
    idb.close();
    return result ? new Uint8Array(result) : null;
  } catch (err) {
    console.warn('IndexedDB loadDocumentBytes notice:', err);
    return null;
  }
}

function isFirestoreIdSafe(id: string): boolean {
  return /^[a-zA-Z0-9_\-]+$/.test(id) && id.length > 0 && id.length <= 128;
}

async function syncDocumentChunksToFirestore(
  docId: string,
  bytes: Uint8Array,
  mimeType: string
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!isFirestoreIdSafe(docId)) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (!auth?.currentUser || !auth.currentUser.emailVerified) return false;

  const ownerUid = auth.currentUser.uid;
  const chunks = encodeBytesToBase64Chunks(docId, bytes, RAW_CHUNK_SIZE);
  if (chunks.length === 0 || chunks.length > MAX_CHUNKS) return false;

  try {
    for (const chunk of chunks) {
      const chunkId = `${docId}_c${chunk.chunkIndex}`;
      if (!isFirestoreIdSafe(chunkId)) return false;
      await setDoc(doc(db, 'document_chunks', chunkId), { ...chunk, ownerUid });
    }
    const manifest: DocumentManifestRecord = {
      docId,
      totalChunks: chunks.length,
      totalBytes: bytes.length,
      mimeType: mimeType || 'application/octet-stream',
      updatedAt: new Date().toISOString(),
      ownerUid,
    };
    await setDoc(doc(db, 'document_manifests', docId), manifest);
    return true;
  } catch (err) {
    console.warn('Firestore chunk upload notice:', err);
    return false;
  }
}

async function fetchDocumentChunksFromFirestore(docId: string): Promise<Uint8Array | null> {
  if (typeof window === 'undefined') return null;
  if (!isFirestoreIdSafe(docId)) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  if (!auth?.currentUser || !auth.currentUser.emailVerified) return null;

  try {
    const manifestSnap = await getDoc(doc(db, 'document_manifests', docId));
    if (!manifestSnap.exists()) return null;
    const manifest = manifestSnap.data() as DocumentManifestRecord;
    if (!manifest || typeof manifest.totalChunks !== 'number' || manifest.totalChunks < 1) {
      return null;
    }

    const chunkPromises: Promise<DocumentChunkRecord | null>[] = [];
    for (let idx = 0; idx < manifest.totalChunks; idx++) {
      const chunkId = `${docId}_c${idx}`;
      chunkPromises.push(
        getDoc(doc(db, 'document_chunks', chunkId)).then((snap) =>
          snap.exists() ? (snap.data() as DocumentChunkRecord) : null
        )
      );
    }

    const fetched = await Promise.all(chunkPromises);
    if (fetched.some((c) => !c)) return null;

    const bytes = decodeBase64ChunksToBytes(
      fetched as DocumentChunkRecord[],
      manifest.totalBytes
    );
    if (bytes && bytes.length > 0) {
      // Cache locally in IndexedDB for fast future loads
      await saveToIndexedDb(docId, bytes);
    }
    return bytes;
  } catch (err) {
    console.warn('Firestore chunk fetch notice:', err);
    return null;
  }
}

export async function saveDocumentBlob(
  docId: string,
  fileOrBlob: Blob | Uint8Array,
  mimeType?: string
): Promise<boolean> {
  try {
    const buffer =
      fileOrBlob instanceof Uint8Array
        ? fileOrBlob.slice().buffer
        : await fileOrBlob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const resolvedMime =
      mimeType || (fileOrBlob instanceof Blob ? fileOrBlob.type : '') || 'application/octet-stream';

    const localOk = await saveToIndexedDb(docId, bytes);
    const cloudOk = await syncDocumentChunksToFirestore(docId, bytes, resolvedMime);
    return localOk || cloudOk;
  } catch (err) {
    console.warn('saveDocumentBlob notice:', err);
    return false;
  }
}

export async function loadDocumentBytes(docId: string): Promise<Uint8Array | null> {
  const localBytes = await loadFromIndexedDb(docId);
  if (localBytes && localBytes.length > 0) {
    return localBytes;
  }
  return fetchDocumentChunksFromFirestore(docId);
}

export async function deleteDocumentBlob(docId: string): Promise<void> {
  if (isIndexedDbAvailable()) {
    try {
      const idb = await openDocumentsDb();
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(docId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Failed deleting document blob'));
      });
      idb.close();
    } catch (err) {
      console.warn('IndexedDB deleteDocumentBlob notice:', err);
    }
  }

  if (
    isFirestoreIdSafe(docId) &&
    auth?.currentUser?.emailVerified &&
    (typeof navigator === 'undefined' || navigator.onLine !== false)
  ) {
    try {
      const manifestSnap = await getDoc(doc(db, 'document_manifests', docId));
      if (manifestSnap.exists()) {
        const manifest = manifestSnap.data() as DocumentManifestRecord;
        const count = Number(manifest?.totalChunks || 0);
        for (let idx = 0; idx < count; idx++) {
          await deleteDoc(doc(db, 'document_chunks', `${docId}_c${idx}`)).catch(() => {});
        }
        await deleteDoc(doc(db, 'document_manifests', docId)).catch(() => {});
      }
    } catch {
      // ignore offline cleanup
    }
  }
}

export function extractIdbDocId(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('idb://')) {
    const id = trimmed.slice('idb://'.length).trim();
    return id.length > 0 ? id : null;
  }
  return null;
}

export function isIdbUrl(url?: string | null): boolean {
  return extractIdbDocId(url) !== null;
}
