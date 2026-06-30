import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

const CONFIG_KEY = 'kake-reji/firebaseConfig';
const CLIENT_KEY = 'kake-reji/clientId';

/** firebaseConfig として最低限必要なキー。 */
const REQUIRED = ['apiKey', 'projectId', 'appId'] as const;

function isValidConfig(c: unknown): c is FirebaseOptions {
  if (!c || typeof c !== 'object') return false;
  const o = c as Record<string, unknown>;
  return REQUIRED.every((k) => typeof o[k] === 'string' && (o[k] as string).length > 0);
}

/**
 * Firebase 設定を解決する。優先順位: アプリ内設定(AsyncStorage) → app.json の extra.firebase。
 * 未設定なら null（＝ルーム共有は無効、ローカル専用で動作）。
 */
export async function loadFirebaseConfig(): Promise<FirebaseOptions | null> {
  try {
    const saved = await AsyncStorage.getItem(CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (isValidConfig(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  const fromExtra = (Constants.expoConfig?.extra as Record<string, unknown> | undefined)?.firebase;
  if (isValidConfig(fromExtra)) return fromExtra;
  return null;
}

/** アプリ内に Firebase 設定を保存（設定画面から）。null で消去。 */
export async function saveFirebaseConfig(config: FirebaseOptions | null): Promise<void> {
  if (config == null) {
    await AsyncStorage.removeItem(CONFIG_KEY);
  } else {
    await AsyncStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  }
}

/** 入力テキスト（JSON or `apiKey: "..."` 形式）を firebaseConfig にパースする。 */
export function parseFirebaseConfig(text: string): FirebaseOptions | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  // 1) 素直に JSON
  try {
    const parsed = JSON.parse(trimmed);
    if (isValidConfig(parsed)) return parsed;
  } catch {
    // 2) `key: "value"` の羅列（コンソールの貼り付け）から拾う
    const obj: Record<string, string> = {};
    const re = /(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(trimmed)) !== null) obj[m[1]] = m[2];
    if (isValidConfig(obj)) return obj;
  }
  return null;
}

let app: FirebaseApp | null = null;
let emulatorConnected = false;

/**
 * 設定から Firestore を初期化して返す。
 * config に `emulatorHost`（例: "127.0.0.1:8080"）があればエミュレータに接続する（ローカル検証用）。
 */
export function initFirestore(config: FirebaseOptions & { emulatorHost?: string }): Firestore {
  const { emulatorHost, ...options } = config;
  app = getApps().length ? getApp() : initializeApp(options);
  const db = getFirestore(app);
  if (emulatorHost && !emulatorConnected) {
    const [host, port] = emulatorHost.split(':');
    connectFirestoreEmulator(db, host, Number(port) || 8080);
    emulatorConnected = true;
  }
  return db;
}

/** この端末の安定 ID（同期のエコー防止に使う）。 */
export async function getClientId(): Promise<string> {
  let id = await AsyncStorage.getItem(CLIENT_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    await AsyncStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}
