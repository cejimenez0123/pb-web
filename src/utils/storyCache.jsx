
import { Preferences } from "@capacitor/preferences";

const CACHE_PREFIX = "plumbum:story-cache:";
const CACHE_VERSION = 1;

/*
 * Preferences operations are serialized. This prevents an earlier
 * asynchronous write from finishing after and overwriting a newer one.
 */
let operationQueue = Promise.resolve();

function enqueue(operation) {
  const next = operationQueue.then(operation, operation);

  operationQueue = next.catch((error) => {
    console.error("[StoryCache] Operation failed:", error);
  });

  return next;
}

function getKey(userId, storyId) {
  return (
    CACHE_PREFIX +
    encodeURIComponent(String(userId)) +
    ":" +
    encodeURIComponent(String(storyId))
  );
}

function snapshotsMatch(first, second) {
  if (!first || !second) return false;

  return JSON.stringify(first) === JSON.stringify(second);
}

async function readRecord(key) {
  const { value } = await Preferences.get({ key });

  if (!value) return null;

  try {
    const record = JSON.parse(value);

    if (
      record?.version !== CACHE_VERSION ||
      !record?.draft
    ) {
      return null;
    }

    return record;
  } catch (error) {
    console.error(
      "[StoryCache] Could not parse cached draft:",
      error
    );

    return null;
  }
}

async function writeRecord(key, record) {
  await Preferences.set({
    key,
    value: JSON.stringify(record),
  });
}

/*
 * Save the latest local working copy.
 *
 * baseSnapshot and baseUpdated identify the server version
 * from which the local draft was created.
 */
export function saveDraft({
  userId,
  storyId,
  draft,
  baseSnapshot = null,
  baseUpdated = null,
}) {
  if (!userId || !storyId || !draft) {
    return Promise.resolve(null);
  }

  return enqueue(async () => {
    const key = getKey(userId, storyId);
    let previous = await readRecord(key);

    /*
     * If the server baseline changed while an older local draft
     * was still unsynchronized, preserve that older draft under
     * a separate recovery key before starting a new cache record.
     */
    const hasUnsyncedWork =
      previous &&
      previous.revision > previous.syncedRevision;

    const baselineChanged =
      previous?.baseUpdated &&
      baseUpdated &&
      previous.baseUpdated !== baseUpdated;

    if (hasUnsyncedWork && baselineChanged) {
      const recoveryKey =
        `${key}:recovery:${Date.now()}`;

      await writeRecord(recoveryKey, {
        ...previous,
        recovery: true,
        recoveredAt: new Date().toISOString(),
      });

      previous = null;
    }

    const revision = (previous?.revision || 0) + 1;

    const record = {
      version: CACHE_VERSION,
      userId: String(userId),
      storyId: String(storyId),
      draft,
      revision,
      syncedRevision: previous?.syncedRevision || 0,
      baseSnapshot:
        baseSnapshot ??
        previous?.baseSnapshot ??
        null,
      baseUpdated:
        baseUpdated ??
        previous?.baseUpdated ??
        null,
      cachedAt: new Date().toISOString(),
    };

    await writeRecord(key, record);

    return record;
  });
}

/*
 * Retrieve a draft without changing or deleting it.
 */
export function getDraft(userId, storyId) {
  if (!userId || !storyId) {
    return Promise.resolve(null);
  }

  return enqueue(() =>
    readRecord(getKey(userId, storyId))
  );
}

/*
 * Record that a particular snapshot was successfully persisted.
 *
 * If the user has edited again while the request was running,
 * the newer cached draft remains unsynchronized.
 */
export function markDraftSynced({
  userId,
  storyId,
  snapshot,
  serverUpdated,
}) {
  if (!userId || !storyId || !snapshot) {
    return Promise.resolve(null);
  }

  return enqueue(async () => {
    const key = getKey(userId, storyId);
    const record = await readRecord(key);

    if (!record) return null;

    const isSameRevision =
      snapshotsMatch(record.draft, snapshot);

    const updatedRecord = {
      ...record,
      baseSnapshot: snapshot,
      baseUpdated: serverUpdated || record.baseUpdated,
      syncedRevision: isSameRevision
        ? record.revision
        : record.syncedRevision,
      syncedAt: new Date().toISOString(),
    };

    await writeRecord(key, updatedRecord);

    return updatedRecord;
  });
}

/*
 * Move a temporary new-story draft to its permanent server ID.
 */
export function moveDraft({
  userId,
  fromStoryId,
  toStoryId,
}) {
  if (
    !userId ||
    !fromStoryId ||
    !toStoryId ||
    fromStoryId === toStoryId
  ) {
    return Promise.resolve(null);
  }

  return enqueue(async () => {
    const fromKey = getKey(userId, fromStoryId);
    const toKey = getKey(userId, toStoryId);

    const source = await readRecord(fromKey);

    if (!source) return null;

    const destination = await readRecord(toKey);

    const recordToKeep =
      destination &&
      destination.revision > source.revision
        ? destination
        : {
            ...source,
            storyId: String(toStoryId),
          };

    await writeRecord(toKey, recordToKeep);

    await Preferences.remove({
      key: fromKey,
    });

    return recordToKeep;
  });
}

/*
 * This is intentionally explicit. It is not called by route
 * changes, component unmounts, or successful saves.
 */
export function deleteDraft(userId, storyId) {
  if (!userId || !storyId) {
    return Promise.resolve();
  }

  return enqueue(async () => {
    await Preferences.remove({
      key: getKey(userId, storyId),
    });
  });
}
