import { createContext, useContext, useReducer, useEffect, useCallback, useState } from 'react';

const STORAGE_KEY = 'readingList';
const GUEST_STORAGE_KEY = 'readingList_guest';
const ACCOUNT_STORAGE_PREFIX = 'readingList_account_';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getAccountStorageKey(user) {
  if (!user) return null;
  const identifier = user.email || user.id;
  return identifier ? `${ACCOUNT_STORAGE_PREFIX}${identifier}` : null;
}

function readListFromStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeListToStorage(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.error(`Failed to persist reading list to ${key}:`, err);
  }
}

function deduplicateBooks(books) {
  const seen = new Set();
  const result = [];
  for (const book of books) {
    if (book && book.id !== undefined && !seen.has(book.id)) {
      seen.add(book.id);
      result.push(book);
    }
  }
  return result;
}

function loadInitialReadingList() {
  const active = readListFromStorage(STORAGE_KEY);
  if (active.length > 0) {
    return deduplicateBooks(active);
  }
  const user = getStoredUser();
  const accountKey = getAccountStorageKey(user);
  if (accountKey) {
    return deduplicateBooks(readListFromStorage(accountKey));
  }
  return deduplicateBooks(readListFromStorage(GUEST_STORAGE_KEY));
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || book.id === undefined) return state;
      if (state.some((item) => item.id === book.id)) {
        return state;
      }
      return [...state, book];
    }

    case 'REMOVE_BOOK': {
      const targetId =
        typeof action.payload === 'object' && action.payload !== null
          ? action.payload.id
          : action.payload;
      return state.filter((item) => item.id !== targetId);
    }

    case 'CLEAR_LIST': {
      return [];
    }

    case 'MERGE_LIST': {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      return deduplicateBooks([...state, ...incoming]);
    }

    case 'SET_LIST': {
      const next = Array.isArray(action.payload) ? action.payload : [];
      return deduplicateBooks(next);
    }

    default:
      return state;
  }
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const [items, dispatch] = useReducer(readingListReducer, [], loadInitialReadingList);
  const [mergeNotice, setMergeNotice] = useState(null);

  // Persist reading list changes to localStorage
  useEffect(() => {
    writeListToStorage(STORAGE_KEY, items);

    const user = getStoredUser();
    const accountKey = getAccountStorageKey(user);
    if (accountKey) {
      writeListToStorage(accountKey, items);
    } else {
      writeListToStorage(GUEST_STORAGE_KEY, items);
    }
  }, [items]);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
  }, []);

  const removeBook = useCallback((bookId) => {
    dispatch({ type: 'REMOVE_BOOK', payload: bookId });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
  }, []);

  const isInReadingList = useCallback(
    (bookId) => items.some((item) => String(item.id) === String(bookId)),
    [items],
  );

  // Stretch feature: merge guest localStorage reading list into user's account list on login
  const mergeGuestListOnLogin = useCallback(
    (user) => {
      const accountKey = getAccountStorageKey(user);
      const guestItems = deduplicateBooks([
        ...items,
        ...readListFromStorage(GUEST_STORAGE_KEY),
      ]);
      const accountItems = accountKey ? readListFromStorage(accountKey) : [];

      const merged = deduplicateBooks([...accountItems, ...guestItems]);
      const newlyMergedCount = guestItems.filter(
        (guestBook) => !accountItems.some((accBook) => accBook.id === guestBook.id),
      ).length;

      dispatch({ type: 'SET_LIST', payload: merged });
      writeListToStorage(STORAGE_KEY, merged);

      if (accountKey) {
        writeListToStorage(accountKey, merged);
      }

      try {
        localStorage.removeItem(GUEST_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }

      if (newlyMergedCount > 0) {
        setMergeNotice(
          `Merged ${newlyMergedCount} guest reading list ${
            newlyMergedCount === 1 ? 'book' : 'books'
          } into your account.`,
        );
      } else {
        setMergeNotice(null);
      }

      return merged;
    },
    [items],
  );

  const resetOnLogout = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
    setMergeNotice(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const dismissMergeNotice = useCallback(() => {
    setMergeNotice(null);
  }, []);

  return (
    <ReadingListContext.Provider
      value={{
        items,
        readingList: items,
        count: items.length,
        dispatch,
        addBook,
        removeBook,
        clearList,
        isInReadingList,
        mergeGuestListOnLogin,
        resetOnLogout,
        mergeNotice,
        dismissMergeNotice,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return context;
}

export default ReadingListContext;

