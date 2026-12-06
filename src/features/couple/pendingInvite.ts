import AsyncStorage from '@react-native-async-storage/async-storage';

import { normalizeCode } from '@/lib/inviteCode';

/** 초대 링크로 들어온 코드를 로그인 뒤 연결 화면까지 기억 */
const KEY = 'alcong.pendingInviteCode';

export async function savePendingInvite(code: string) {
  const normalized = normalizeCode(code);
  if (normalized) await AsyncStorage.setItem(KEY, normalized);
}

/** 꺼내면서 지움 */
export async function takePendingInvite(): Promise<string | null> {
  const code = await AsyncStorage.getItem(KEY);
  if (code) await AsyncStorage.removeItem(KEY);
  return code;
}
