import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Firestore } from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { getClientId, initFirestore, loadFirebaseConfig } from '@/config/firebase';
import { newSession } from '@/lib/defaults';
import { fetchRoom, genRoomCode, pushRoom, subscribeRoom } from '@/lib/rooms';
import type { Mode, Session } from '@/lib/types';

const STORAGE_KEY = 'kake-reji/sessions/v1';
const PUSH_DEBOUNCE_MS = 600;

type SessionsState = {
  sessions: Session[];
  ready: boolean;
  getSession: (id: string) => Session | undefined;
  createSession: (mode: Mode, title: string) => Session;
  updateSession: (id: string, updater: (s: Session) => Session) => void;
  deleteSession: (id: string) => void;
  duplicateSession: (id: string) => Session | undefined;
  // ルーム共有
  roomsEnabled: boolean;
  roomsReady: boolean;
  reloadRooms: () => Promise<void>;
  createRoom: (id: string) => Promise<string | null>;
  joinRoom: (code: string) => Promise<{ id: string } | { error: string }>;
  leaveRoom: (id: string) => void;
};

const SessionsContext = createContext<SessionsState | null>(null);

export function SessionsProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  // --- ルーム同期用の内部状態 ---
  const dbRef = useRef<Firestore | null>(null);
  const clientIdRef = useRef<string>('');
  const [roomsEnabled, setRoomsEnabled] = useState(false);
  const [roomsReady, setRoomsReady] = useState(false);
  const unsubsRef = useRef<Map<string, () => void>>(new Map());
  const syncedAtRef = useRef<Map<string, number>>(new Map()); // code -> 最後に同期した updatedAt（論理時計）
  const pushTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // セッションの読み込み
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSessions(parsed as Session[]);
        }
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  // 永続化
  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)).catch(() => {});
  }, [sessions]);

  // Firebase 初期化
  const reloadRooms = useCallback(async () => {
    setRoomsReady(false);
    const [config, clientId] = await Promise.all([loadFirebaseConfig(), getClientId()]);
    clientIdRef.current = clientId;
    if (config) {
      try {
        dbRef.current = initFirestore(config);
        setRoomsEnabled(true);
      } catch {
        dbRef.current = null;
        setRoomsEnabled(false);
      }
    } else {
      dbRef.current = null;
      setRoomsEnabled(false);
    }
    setRoomsReady(true);
  }, []);

  useEffect(() => {
    reloadRooms();
  }, [reloadRooms]);

  // リモートのスナップショットをローカルへ反映（自分の書き込み・古い更新は無視）。
  const applyRemote = useCallback(
    (code: string, room: { session: Session; updatedAt: number; updatedBy: string } | null) => {
      if (!room) return;
      // 自分の書き込みは論理時計だけ進めてスキップ。
      if (room.updatedBy === clientIdRef.current) {
        const cur = syncedAtRef.current.get(code) ?? 0;
        if (room.updatedAt > cur) syncedAtRef.current.set(code, room.updatedAt);
        return;
      }
      const synced = syncedAtRef.current.get(code) ?? 0;
      if (room.updatedAt <= synced) return;
      syncedAtRef.current.set(code, room.updatedAt);
      setSessions((prev) =>
        prev.map((s) =>
          s.roomCode === code
            ? { ...room.session, id: s.id, roomCode: code, updatedAt: room.updatedAt }
            : s,
        ),
      );
    },
    [],
  );

  // 購読の張り直し（roomCode を持つセッションだけ購読）。
  useEffect(() => {
    if (!roomsEnabled || !dbRef.current) return;
    const db = dbRef.current;
    const wanted = new Set(sessions.map((s) => s.roomCode).filter((c): c is string => !!c));

    // 不要になった購読を解除
    for (const [code, unsub] of unsubsRef.current) {
      if (!wanted.has(code)) {
        unsub();
        unsubsRef.current.delete(code);
      }
    }
    // 新規購読
    for (const code of wanted) {
      if (!unsubsRef.current.has(code)) {
        unsubsRef.current.set(code, subscribeRoom(db, code, (room) => applyRemote(code, room)));
      }
    }
  }, [sessions, roomsEnabled, applyRemote]);

  // ローカル変更をリモートへ反映（デバウンス）。
  useEffect(() => {
    if (!roomsEnabled || !dbRef.current) return;
    const db = dbRef.current;
    for (const s of sessions) {
      if (!s.roomCode) continue;
      const code = s.roomCode;
      const synced = syncedAtRef.current.get(code) ?? 0;
      if (s.updatedAt <= synced) continue; // ローカルの新しい変更のみ
      const existing = pushTimersRef.current.get(code);
      if (existing) clearTimeout(existing);
      const ts = s.updatedAt;
      pushTimersRef.current.set(
        code,
        setTimeout(() => {
          syncedAtRef.current.set(code, ts); // 楽観的に進める（エコー防止）
          pushRoom(db, code, s, clientIdRef.current, ts).catch(() => {});
          pushTimersRef.current.delete(code);
        }, PUSH_DEBOUNCE_MS),
      );
    }
  }, [sessions, roomsEnabled]);

  // アンマウント時に購読・タイマーを掃除
  useEffect(() => {
    const unsubs = unsubsRef.current;
    const timers = pushTimersRef.current;
    return () => {
      for (const u of unsubs.values()) u();
      unsubs.clear();
      for (const t of timers.values()) clearTimeout(t);
      timers.clear();
    };
  }, []);

  const getSession = useCallback((id: string) => sessions.find((s) => s.id === id), [sessions]);

  const createSession = useCallback((mode: Mode, title: string) => {
    const s = newSession(mode, title);
    setSessions((prev) => [s, ...prev]);
    return s;
  }, []);

  const updateSession = useCallback((id: string, updater: (s: Session) => Session) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...updater(s), updatedAt: Date.now() } : s)),
    );
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const duplicateSession = useCallback(
    (id: string) => {
      const src = sessions.find((s) => s.id === id);
      if (!src) return undefined;
      const now = Date.now();
      const copy: Session = {
        ...JSON.parse(JSON.stringify(src)),
        id: now.toString(36) + Math.random().toString(36).slice(2, 8),
        title: `${src.title} のコピー`,
        status: 'open',
        winningOutcomeId: null,
        roomCode: null, // コピーは共有を引き継がない
        createdAt: now,
        updatedAt: now,
      };
      setSessions((prev) => [copy, ...prev]);
      return copy;
    },
    [sessions],
  );

  const createRoom = useCallback(
    async (id: string): Promise<string | null> => {
      if (!roomsEnabled || !dbRef.current) return null;
      const code = genRoomCode();
      // roomCode を付与（push 用エフェクトが初回ドキュメントを書き込む）
      setSessions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, roomCode: code, updatedAt: Date.now() } : s)),
      );
      return code;
    },
    [roomsEnabled],
  );

  const joinRoom = useCallback(
    async (codeRaw: string): Promise<{ id: string } | { error: string }> => {
      if (!roomsEnabled || !dbRef.current) return { error: 'ルーム共有が無効です（Firebase未設定）' };
      const code = codeRaw.trim().toUpperCase();
      if (!code) return { error: 'コードを入力してください' };
      try {
        const room = await fetchRoom(dbRef.current, code);
        if (!room) return { error: 'そのコードのルームが見つかりません' };
        syncedAtRef.current.set(code, room.updatedAt);
        const incoming: Session = { ...room.session, roomCode: code, updatedAt: room.updatedAt };
        setSessions((prev) => {
          const exists = prev.some((s) => s.id === incoming.id);
          return exists ? prev.map((s) => (s.id === incoming.id ? incoming : s)) : [incoming, ...prev];
        });
        return { id: incoming.id };
      } catch {
        return { error: '接続に失敗しました' };
      }
    },
    [roomsEnabled],
  );

  const leaveRoom = useCallback((id: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, roomCode: null, updatedAt: Date.now() } : s)),
    );
  }, []);

  const value = useMemo<SessionsState>(
    () => ({
      sessions,
      ready,
      getSession,
      createSession,
      updateSession,
      deleteSession,
      duplicateSession,
      roomsEnabled,
      roomsReady,
      reloadRooms,
      createRoom,
      joinRoom,
      leaveRoom,
    }),
    [
      sessions,
      ready,
      getSession,
      createSession,
      updateSession,
      deleteSession,
      duplicateSession,
      roomsEnabled,
      roomsReady,
      reloadRooms,
      createRoom,
      joinRoom,
      leaveRoom,
    ],
  );

  return <SessionsContext.Provider value={value}>{children}</SessionsContext.Provider>;
}

export function useSessions(): SessionsState {
  const ctx = useContext(SessionsContext);
  if (!ctx) throw new Error('useSessions は SessionsProvider の内側で使用してください');
  return ctx;
}
