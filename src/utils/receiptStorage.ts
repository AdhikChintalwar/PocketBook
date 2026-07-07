import {
  copyAsync,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
} from 'expo-file-system/legacy';

const RECEIPTS_DIR = `${documentDirectory}receipts/`;

export async function ensureReceiptsDir(): Promise<void> {
  const info = await getInfoAsync(RECEIPTS_DIR);
  if (!info.exists) {
    await makeDirectoryAsync(RECEIPTS_DIR, { intermediates: true });
  }
}

export async function saveReceiptFromUri(sourceUri: string): Promise<string> {
  await ensureReceiptsDir();
  const filename = `receipt-${Date.now()}.jpg`;
  const dest = `${RECEIPTS_DIR}${filename}`;
  await copyAsync({ from: sourceUri, to: dest });
  return dest;
}

export async function deleteReceiptFile(uri: string | null | undefined): Promise<void> {
  if (!uri) return;
  try {
    const info = await getInfoAsync(uri);
    if (info.exists) {
      await deleteAsync(uri, { idempotent: true });
    }
  } catch {
    // Ignore missing or inaccessible files
  }
}

export async function receiptFileExists(uri: string | null | undefined): Promise<boolean> {
  if (!uri) return false;
  try {
    const info = await getInfoAsync(uri);
    return info.exists;
  } catch {
    return false;
  }
}
