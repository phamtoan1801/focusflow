import type { TimerMode } from '../types';
import { formatClock } from '../utils/date';
import { PauseIcon, PlayIcon } from './Icons';

interface FocusAccessoryProps {
  visible: boolean;
  mode: TimerMode;
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  taskTitle: string | null;
  variant: 'floating' | 'sidebar';
  onOpenFocus: () => void;
  onToggleRun: () => void;
}

const MINI_SIZE = 24;
const MINI_STROKE = 2.6;
const MINI_RADIUS = (MINI_SIZE - MINI_STROKE) / 2;
const MINI_CIRC = 2 * Math.PI * MINI_RADIUS;

export function FocusAccessory({
  visible,
  mode,
  remainingSeconds,
  totalSeconds,
  isRunning,
  taskTitle,
  variant,
  onOpenFocus,
  onToggleRun,
}: FocusAccessoryProps) {
  if (!visible) return null;

  const elapsed = Math.max(0, totalSeconds - remainingSeconds);
  const progress = totalSeconds > 0 ? Math.min(1, elapsed / totalSeconds) : 0;
  const dashOffset = MINI_CIRC * (1 - progress);
  const modeShort =
    mode === 'break' ? 'Nghỉ · ' : mode === 'longBreak' ? 'Nghỉ dài · ' : '';
  const label =
    taskTitle ??
    (mode === 'focus'
      ? 'Phiên tập trung'
      : mode === 'longBreak'
        ? 'Nghỉ dài'
        : 'Nghỉ ngắn');

  return (
    <div
      className={
        variant === 'floating'
          ? 'focus-accessory focus-accessory--floating glass'
          : 'focus-accessory focus-accessory--sidebar'
      }
      role="region"
      aria-label="Đồng hồ đang chạy"
    >
      <button
        type="button"
        className="focus-accessory__body"
        onClick={onOpenFocus}
        aria-label={`Mở tab Tập trung: ${label}, còn ${formatClock(remainingSeconds)}`}
      >
        <svg
          className="focus-accessory__ring"
          width={MINI_SIZE}
          height={MINI_SIZE}
          viewBox={`0 0 ${MINI_SIZE} ${MINI_SIZE}`}
          aria-hidden="true"
        >
          <circle
            className="focus-accessory__track"
            cx={MINI_SIZE / 2}
            cy={MINI_SIZE / 2}
            r={MINI_RADIUS}
            strokeWidth={MINI_STROKE}
          />
          <circle
            className={`focus-accessory__arc${mode !== 'focus' ? ' is-break' : ''}`}
            cx={MINI_SIZE / 2}
            cy={MINI_SIZE / 2}
            r={MINI_RADIUS}
            strokeWidth={MINI_STROKE}
            strokeDasharray={MINI_CIRC}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <span className="focus-accessory__text">
          <span className="focus-accessory__title">{label}</span>
          <span className="focus-accessory__time">
            {modeShort}
            {formatClock(remainingSeconds)}
            {!isRunning ? ' · Tạm dừng' : ''}
          </span>
        </span>
      </button>

      <button
        type="button"
        className="focus-accessory__toggle"
        onClick={onToggleRun}
        aria-label={isRunning ? 'Tạm dừng đồng hồ' : 'Tiếp tục đồng hồ'}
      >
        {isRunning ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
      </button>
    </div>
  );
}
