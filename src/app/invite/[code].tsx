import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { savePendingInvite } from '@/features/couple/pendingInvite';

/**
 * 초대 링크 `alcong://invite/CODE`로 들어온 경우.
 * 코드를 기억해 두고 처음 화면으로 보냅니다. 로그인 뒤 연결 화면에서 자동으로 입력됩니다.
 */
export default function InviteRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    savePendingInvite(code ?? '').finally(() => setSaved(true));
  }, [code]);

  return saved ? <Redirect href="/" /> : null;
}
