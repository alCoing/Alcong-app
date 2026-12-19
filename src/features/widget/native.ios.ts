/** iOS: WidgetKit 타임라인으로 넘김 (자정마다 D+N이 앱 없이 바뀜) */
import AlcongWidget from '@/widgets/AlcongWidget';
import LockWidget from '@/widgets/LockWidget';

import { withoutNulls } from './data';
import type { WidgetEntry } from './native';

const WIDGETS = [AlcongWidget, LockWidget];

export function updateWidgets(entries: WidgetEntry[]) {
  const clean = entries.map((entry) => ({ ...entry, props: withoutNulls(entry.props) }));
  for (const widget of WIDGETS) widget.updateTimeline(clean);
}
