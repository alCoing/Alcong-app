import { useCallback, useEffect, useState } from 'react';

import { now } from '@/lib/clock';

import { resolveGuide, type GuideKey, type GuideVars } from './messages';
import { useGuideStore } from './store';
import { shouldShow } from './visibility';

/**
 * 화면에서 한 줄로 쓰는 마스코트 안내.
 *
 *   const guide = useMascotGuide('home.greeting', { name, days });
 *   {guide.visible ? <MascotGuide {...guide.props} /> : null}
 *
 * 저장된 기록을 읽은 뒤 화면이 열릴 때 한 번만 보여 줄지 정한다. 한 번 보이기로 했으면
 * 화면이 다시 그려져도 닫기 전까지 유지된다. `enabled`가 false인 동안에는 정하지 않고 기다린다
 * (예: 값을 불러오는 중). `vars`는 보이는 동안 최신 값을 반영한다.
 */
export function useMascotGuide(key: GuideKey, vars: GuideVars = {}, enabled = true) {
  const hydrated = useGuideStore((s) => s.hydrated);
  const markShown = useGuideStore((s) => s.markShown);
  const dismissForever = useGuideStore((s) => s.dismiss);
  const [state, setState] = useState<'pending' | 'shown' | 'hidden'>('pending');
  const [hour, setHour] = useState(() => new Date(now()).getHours());

  // 렌더 중에 한 번만 정한다 (effect에서 setState하지 않으려고 React의 "렌더 중 상태 조정" 방식을 쓴다)
  if (state === 'pending' && hydrated && enabled) {
    const show = shouldShow(key, useGuideStore.getState().guides, now());
    setState(show ? 'shown' : 'hidden');
    if (show) setHour(new Date(now()).getHours());
  }

  // 보여 주기로 한 순간에 기록
  useEffect(() => {
    if (state === 'shown') markShown(key);
  }, [state, key, markShown]);

  const close = useCallback(() => setState('hidden'), []);
  const neverShowAgain = useCallback(() => {
    dismissForever(key);
    setState('hidden');
  }, [dismissForever, key]);

  const resolved = resolveGuide(key, vars, hour);
  return {
    visible: state === 'shown',
    pose: resolved.pose,
    text: resolved.text,
    /** `MascotGuide`에 그대로 펼쳐 넘기는 값 */
    props: {
      pose: resolved.pose,
      text: resolved.text,
      onClose: close,
      onNeverShowAgain: resolved.dismissible ? neverShowAgain : undefined,
    },
  };
}
