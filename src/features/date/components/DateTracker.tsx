import { useActiveDate } from '../hooks/useDates';
import { useDateTracking } from '../hooks/useDateTracking';
import { useDateUploads } from '../hooks/useDateUploads';

/** 화면 없이 진행 중인 데이트의 위치 기록과 업로드만 맡는다. 로그인된 앱 화면 위에 한 번 둔다 */
export function DateTracker() {
  const { data: active } = useActiveDate();
  useDateTracking(active);
  useDateUploads();
  return null;
}
