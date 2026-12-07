/** iOS: WidgetKit 타임라인으로 넘김 (자정마다 D+N이 앱 없이 바뀜) */
import AlcongWidget from '@/widgets/AlcongWidget';
import LockWidget from '@/widgets/LockWidget';
import TopicWidget from '@/widgets/TopicWidget';

import type { WidgetEntry } from './native';

const WIDGETS = [AlcongWidget, TopicWidget, LockWidget];

export function updateWidgets(entries: WidgetEntry[]) {
  for (const widget of WIDGETS) widget.updateTimeline(entries);
}

export { saveWidgetImage } from './images';
