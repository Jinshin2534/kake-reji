import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Firestore,
} from 'firebase/firestore';

import type { Session } from '@/lib/types';

/** ルームのドキュメント構造。 */
export type RoomDoc = {
  session: Session;
  updatedAt: number;
  updatedBy: string;
};

const COLLECTION = 'rooms';
// 紛らわしい文字（0/O/1/I）を除いたコード用文字。
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 6 桁のルームコードを生成。 */
export function genRoomCode(): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

/** Firestore が undefined を拒否するため、JSON 経由で取り除く。 */
function sanitize(session: Session): Session {
  return JSON.parse(JSON.stringify(session));
}

/** ルームへセッション全体を書き込む（作成・更新共通）。 */
export async function pushRoom(
  db: Firestore,
  code: string,
  session: Session,
  clientId: string,
  updatedAt: number,
): Promise<void> {
  const payload: RoomDoc = { session: sanitize(session), updatedAt, updatedBy: clientId };
  await setDoc(doc(db, COLLECTION, code), payload);
}

/** ルームを 1 回だけ取得。存在しなければ null。 */
export async function fetchRoom(db: Firestore, code: string): Promise<RoomDoc | null> {
  const snap = await getDoc(doc(db, COLLECTION, code));
  return snap.exists() ? (snap.data() as RoomDoc) : null;
}

/** ルームの変更を購読。解除関数を返す。 */
export function subscribeRoom(
  db: Firestore,
  code: string,
  cb: (room: RoomDoc | null) => void,
): () => void {
  return onSnapshot(
    doc(db, COLLECTION, code),
    (snap) => cb(snap.exists() ? (snap.data() as RoomDoc) : null),
    () => cb(null),
  );
}
