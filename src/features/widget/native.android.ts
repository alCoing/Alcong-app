/**
 * Android: 타임라인이 없어서 지금 값만 넘김 (expo-widgets는 Android에서 updateSnapshot만 지원).
 * 그래서 앱을 열지 않으면 자정에 D+N이 바뀌지 않고, 앱이 다시 열릴 때 갱신됩니다.
 */
import {
  AndroidAlcongMedium,
  AndroidAlcongSmall,
  AndroidTopic,
} from '@/widgets/android/AndroidAlcongWidgets';

import type { WidgetEntry } from './native';

const WIDGETS = [AndroidAlcongSmall, AndroidAlcongMedium, AndroidTopic];

export function updateWidgets(entries: WidgetEntry[]) {
  const now = entries[0];
  if (!now) return;
  for (const widget of WIDGETS) widget.updateSnapshot(now.props);
}

export { saveWidgetImage } from './images';
