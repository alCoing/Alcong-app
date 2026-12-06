export interface TimeParts {
  pm: boolean;
  /** 1~12 */
  hour12: number;
  minute: number;
}

/** `HH:MM` → 오전/오후, 12시간제. 잘못된 값이면 오전 9:00 */
export function toTimeParts(value: string): TimeParts {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  const h = m ? Math.min(23, Number(m[1])) : 9;
  const minute = m ? Math.min(59, Number(m[2])) : 0;
  return { pm: h >= 12, hour12: h % 12 === 0 ? 12 : h % 12, minute };
}

export function fromTimeParts({ pm, hour12, minute }: TimeParts): string {
  const h = (hour12 % 12) + (pm ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** "오전 09:00" (Figma 143:122) */
export function formatAlarmTime(value: string): string {
  const { pm, hour12, minute } = toTimeParts(value);
  return `${pm ? '오후' : '오전'} ${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
