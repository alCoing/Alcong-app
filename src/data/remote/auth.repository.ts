import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Dimensions, PixelRatio, Platform } from 'react-native';

import type { AuthRepository } from '@/data/repositories';

import type { ApiLoginResponse, ApiUser } from './apiTypes';
import { resetChatCache } from './chatCache';
import { isApiError } from './errors';
import { api, toTokens } from './http';
import { setMyId } from './identity';
import { toUser } from './mappers';
import { remoteRealtime } from './realtime';
import { setCanvasSessionId } from './session';
import { clearSocialSession, getSocialToken } from './socialAuth';
import { clearTokens, loadTokens, onTokensChange, saveTokens } from './tokens';

function deviceInfo() {
  const { width, height } = Dimensions.get('screen');
  const ratio = PixelRatio.get();
  return {
    platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
    screenWidth: Math.max(1, Math.round(width * ratio)),
    screenHeight: Math.max(1, Math.round(height * ratio)),
    osVersion: Device.osVersion ?? undefined,
    appVersion: Constants.expoConfig?.version,
  };
}

function reset() {
  setMyId(null);
  setCanvasSessionId(null);
  resetChatCache();
  remoteRealtime.stop();
}

// 토큰이 지워지면(로그아웃, 갱신 실패) 실시간 연결도 끊음
onTokensChange((tokens) => {
  if (!tokens) reset();
});

export const remoteAuthRepository: AuthRepository = {
  async signIn(provider) {
    const token = await getSocialToken(provider);
    const res = await api.post<ApiLoginResponse>(
      '/auth/login',
      { provider: provider.toUpperCase(), token, device: deviceInfo() },
      { auth: false },
    );
    await saveTokens(toTokens(res));
    setMyId(res.user.id);
    remoteRealtime.start();
    return { user: toUser(res.user) };
  },

  async restoreSession() {
    if (!(await loadTokens())) return null;
    try {
      const me = await api.get<ApiUser>('/me');
      setMyId(me.id);
      remoteRealtime.start();
      return { user: toUser(me) };
    } catch (e) {
      // 토큰이 더 못 쓰게 됐으면 로그인 화면으로. 인터넷 문제 등은 그대로 던져 다시 시도하게 함
      if (isApiError(e, 'UNAUTHORIZED')) {
        await clearTokens();
        return null;
      }
      throw e;
    }
  },

  async registerPushToken(token) {
    // 서버는 기기 갱신 때 `platform`을 받지 않아서 뺌
    const { platform: _platform, ...device } = deviceInfo();
    await api.put('/me/devices/current', { pushToken: token, ...device });
  },

  async signOut() {
    await api.post('/auth/logout').catch(() => {});
    await clearSocialSession();
    await clearTokens();
    reset();
  },

  async deleteAccount() {
    await api.delete('/me');
    await clearSocialSession();
    await clearTokens();
    reset();
  },
};
