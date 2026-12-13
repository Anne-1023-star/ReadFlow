
import { openDB } from 'idb';

const dbPromise = openDB('ReadFlowDB', 3, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('books')) {
      db.createObjectStore('books', { keyPath: 'id' });
    }

    if (!db.objectStoreNames.contains('notes')) {
      db.createObjectStore('notes', { keyPath: 'id' });
    }
  }
});

export default dbPromise;
