import { fromDataUrl, toDataUrl } from './photo';

// FILE-2 to FILE-4: one unfinished report per student, kept in this browser.
const keyOf = (userId) => `umyfind.draft.${userId}`;

export async function saveDraft(userId, values, photo) {
  const draft = { values, photo: photo ? await toDataUrl(photo) : null };
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify(draft));
    return true;
  } catch {
    return false; // storage is full or blocked
  }
}

export async function readDraft(userId) {
  try {
    const draft = JSON.parse(localStorage.getItem(keyOf(userId)));
    return draft && { values: draft.values, photo: draft.photo ? await fromDataUrl(draft.photo) : null };
  } catch {
    return null;
  }
}

export const clearDraft = (userId) => localStorage.removeItem(keyOf(userId));
