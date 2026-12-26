import { useEffect, useMemo, useState } from 'react';
import type { AppSettings, PomodoroPresetId, StudyTask, TimerMode } from '../types';
import { formatClock } from '../utils/date';
import { PRESET_DURATIONS } from '../utils/storage';
import { BottomSheet } from './BottomSheet';
import {
  CheckIcon,
  ChevronRightIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  SlidersIcon,
} from './Icons';

interface FocusViewProps {
  mode: TimerMode;
  remainingSeconds: number;
  totalSeconds: number;
  focusMinutes: number;
  breakMinutes: number;
  isRunning: boolean;
  hasStarted: boolean;
  completedBanner: TimerMode | null;
  completedCyclesToday: number;
  todayMinutes: number;
  todaySessionsCount: number;
  tasks: StudyTask[];
  activeTaskId: string | null;
  settings: AppSettings;
  onSelectMode: (mode: TimerMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkipBreak: () => void;
  onSavePartial: () => void;
  onSelectTask: (taskId: string | null) => void;
  onDismissBanner: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onModalOpenChange: (isOpen: boolean) => void;
  onOpenAbout: () => void;
}

const RING_SIZE = 248;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2 - 14;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_COUNT = 60;
const PRESET_ORDER: PomodoroPresetId[] = ['classic', 'deep', 'quick'];

export function FocusView({
  mode,
  remainingSeconds,
  totalSeconds,
  focusMinutes,
  breakMinutes,
  isRunning,
  hasStarted,
  completedBanner,
  completedCyclesToday,
  todayMinutes,
  todaySessionsCount,
  tasks,
  activeTaskId,
  settings,
  onSelectMode,
  onToggleRun,
  onReset,
  onSkipBreak,
  onSavePartial,
  onSelectTask,
  onDismissBanner,
  onUpdateSettings,
  onModalOpenChange,
  onOpenAbout,
}: FocusViewProps) {
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [settingsSheetOpen, setSettingsSheetOpen] = useState(false);

  useEffect(() => {
    onModalOpenChange(taskSheetOpen || settingsSheetOpen);
  }, [taskSheetOpen, settingsSheetOpen, onModalOpenChange]);

  const incompleteTasks = tasks.filter((t) => !t.completed);
  const activeTask = tasks.find((t) => t.id === activeTaskId && !t.completed) ?? null;

  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, elapsedSeconds / totalSeconds)) : 0;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const litTicks = Math.round(progress * TICK_COUNT);

  const ticks = useMemo(() => {
    const cx = RING_SIZE / 2;
    const cy = RING_SIZE / 2;
    const outerR = RING_SIZE / 2 - 2;
    return Array.from({ length: TICK_COUNT }, (_, i) => {
      const isMajor = i % 5 === 0;
      const innerR = outerR - (isMajor ? 8 : 4.5);
      const angleRad = ((i * 6 - 90) * Math.PI) / 180;
      return {
        index: i,
        isMajor,
        x1: cx + Math.cos(angleRad) * innerR,
        y1: cy + Math.sin(angleRad) * innerR,
        x2: cx + Math.cos(angleRad) * outerR,
        y2: cy + Math.sin(angleRad) * outerR,
      };
    });
  }, []);

  const cycleIndex = completedCyclesToday % 4;
  const displayCyclesDone =
    cycleIndex === 0 && completedCyclesToday > 0 && mode === 'break' ? 4 : cycleIndex;

  let phaseLabel = mode === 'focus' ? 'Sẵn sàng' : 'Nghỉ ngắn';
  if (isRunning) {
    phaseLabel = mode === 'focus' ? 'Đang tập trung' : 'Đang nghỉ';
  } else if (hasStarted && remainingSeconds > 0 && remainingSeconds < totalSeconds) {
    phaseLabel = 'Đã tạm dừng';
  }

  let primaryLabel = 'Bắt đầu';
  if (isRunning) {
    primaryLabel = 'Tạm dừng';
  } else if (hasStarted && remainingSeconds > 0 && remainingSeconds < totalSeconds) {
    primaryLabel = 'Tiếp tục';
  }

  return (
    <div className="view-panel">
      <header className="screen-header">
        <div className="screen-header__row screen-header__row--actions">
          <div>
            <h1 className="screen-header__title">Tập trung</h1>
            <p className="screen-header__submeta">
              Hôm nay: {todaySessionsCount} phiên · {todayMinutes}p
            </p>
          </div>
          <button
            type="button"
            className="btn btn--plain header-action-btn"
            onClick={() => setSettingsSheetOpen(true)}
            aria-label="Tùy chỉnh Pomodoro"
          >
            <SlidersIcon size={18} />
            <span>Tùy chỉnh</span>
          </button>
        </div>
      </header>

      <div className="focus-layout">
        <div className="focus-mode-bar">
          <div className="segmented" role="group" aria-label="Chế độ hẹn giờ Pomodoro">
            <button
              type="button"
              aria-pressed={mode === 'focus'}
              onClick={() => onSelectMode('focus')}
            >
              Tập trung · {focusMinutes}p
            </button>
            <button
              type="button"
              aria-pressed={mode === 'break'}
              onClick={() => onSelectMode('break')}
            >
              Nghỉ ngắn · {breakMinutes}p
            </button>
          </div>
        </div>

        <div className="list focus-task-picker">
          <button
            type="button"
            className="list-row"
            onClick={() => setTaskSheetOpen(true)}
            aria-label="Chọn việc học cho phiên tập trung"
          >
            <div className="focus-task-picker__label">
              <span className="focus-task-picker__eyebrow">Việc học hiện tại</span>
              <span className="focus-task-picker__value">
                {activeTask ? activeTask.title : 'Chọn việc học (không bắt buộc)'}
              </span>
            </div>
            <span className="chevron" aria-hidden="true">
              <ChevronRightIcon size={18} />
            </span>
          </button>
        </div>

        {completedBanner && (
          <div
            className={`completion-banner${completedBanner === 'focus' ? '' : ' is-break'}`}
            role="status"
            aria-live="polite"
          >
            <div>
              <h2 className="completion-banner__title">
                {completedBanner === 'focus'
                  ? 'Hoàn thành phiên tập trung!'
                  : 'Hết giờ nghỉ ngắn'}
              </h2>
              <p className="completion-banner__desc">
                {completedBanner === 'focus'
                  ? `Đã cộng ${focusMinutes} phút vào thống kê hôm nay. Bạn muốn nghỉ ${breakMinutes} phút không?`
                  : `Bạn đã sẵn sàng quay lại phiên tập trung ${focusMinutes} phút chưa?`}
              </p>
            </div>
            <div className="completion-banner__actions">
              {completedBanner === 'focus' ? (
                <button
                  type="button"
                  className="btn btn--prominent"
                  onClick={() => {
                    onDismissBanner();
                    onSelectMode('break');
                  }}
                >
                  Nghỉ ngắn {breakMinutes} phút
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--prominent"
                  onClick={() => {
                    onDismissBanner();
                    onSelectMode('focus');
                  }}
                >
                  Bắt đầu phiên mới
                </button>
              )}
              <button
                type="button"
                className="btn btn--tinted"
                onClick={onDismissBanner}
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        <section className="card timer-card" aria-label="Đồng hồ Pomodoro">
          <div
            className={`timer-ring-wrap${completedBanner ? ' is-celebrating' : ''}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            aria-label={
              mode === 'focus'
                ? `Tiến độ phiên tập trung: còn ${formatClock(remainingSeconds)}`
                : `Tiến độ giờ nghỉ: còn ${formatClock(remainingSeconds)}`
            }
          >
            {/* Outer 60-tick precision radial dial */}
            <svg
              className="timer-dial-svg"
              viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
              aria-hidden="true"
            >
              {ticks.map((t) => {
                const isLit = t.index < litTicks;
                return (
                  <line
                    key={t.index}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    className={[
                      'timer-tick',
                      t.isMajor ? 'is-major' : '',
                      isLit ? (mode === 'break' ? 'is-break-lit' : 'is-lit') : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  />
                );
              })}
            </svg>

            {/* Inner determinate progress ring */}
            <svg
              className="timer-ring-svg"
              viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
              aria-hidden="true"
            >
              <circle
                className="timer-ring-track"
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
              />
              <circle
                className={`timer-ring-progress${mode === 'break' ? ' is-break' : ''}`}
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>

            <div className="timer-ring-center">
              <span
                className={`timer-phase-label${
                  isRunning
                    ? mode === 'focus'
                      ? ' is-active'
                      : ' is-break-active'
                    : ''
                }`}
              >
                {phaseLabel}
              </span>
              <span className="timer-digits">{formatClock(remainingSeconds)}</span>
              <div
                className="timer-cycles"
                aria-label={`Đã hoàn thành ${displayCyclesDone} trên 4 phiên`}
              >
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`timer-cycle-dot${idx < displayCyclesDone ? ' is-done' : ''}`}
                  />
                ))}
                <span className="timer-cycle-text">Phiên {displayCyclesDone}/4</span>
              </div>
            </div>
          </div>

          <div className="timer-controls">
            <button
              type="button"
              className="btn btn--prominent"
              onClick={onToggleRun}
            >
              {isRunning ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
              <span>{primaryLabel}</span>
            </button>

            <button type="button" className="btn btn--tinted" onClick={onReset}>
              <ResetIcon size={18} />
              <span>Đặt lại</span>
            </button>
          </div>

          {mode === 'break' ? (
            <button
              type="button"
              className="btn btn--plain timer-secondary-action"
              onClick={onSkipBreak}
            >
              Bỏ qua nghỉ
            </button>
          ) : (
            !isRunning &&
            elapsedMinutes >= 1 && (
              <button
                type="button"
                className="btn btn--plain timer-secondary-action"
                onClick={onSavePartial}
              >
                Lưu {elapsedMinutes} phút
              </button>
            )
          )}
        </section>
      </div>

      {/* Task Picker Bottom Sheet */}
      <BottomSheet
        open={taskSheetOpen}
        title="Chọn việc học"
        cancelLabel="Hủy"
        confirmLabel="Xong"
        onClose={() => setTaskSheetOpen(false)}
        onConfirm={() => setTaskSheetOpen(false)}
        initialDetent="medium"
      >
        <div className="list" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="list-row"
            onClick={() => {
              onSelectTask(null);
              setTaskSheetOpen(false);
            }}
          >
            <span>Tập trung tự do</span>
            {activeTask === null && (
              <span className="sheet-row-check">
                <CheckIcon size={18} />
              </span>
            )}
          </button>
          {incompleteTasks.map((task) => {
            const selected = activeTask?.id === task.id;
            return (
              <button
                key={task.id}
                type="button"
                className="list-row"
                onClick={() => {
                  onSelectTask(task.id);
                  setTaskSheetOpen(false);
                }}
              >
                <div className="focus-task-picker__label">
                  <span className="focus-task-picker__value">{task.title}</span>
                  <span className="focus-task-picker__eyebrow">
                    {task.completedPomodoros}/{task.estimatedPomodoros} phiên
                    {task.tag ? ` · ${task.tag}` : ''}
                  </span>
                </div>
                {selected && (
                  <span className="sheet-row-check">
                    <CheckIcon size={18} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {incompleteTasks.length === 0 && (
          <p className="t-footnote t-secondary" style={{ textAlign: 'center', marginTop: 12 }}>
            Tất cả việc học hôm nay đã xong. Bạn vẫn có thể tập trung tự do.
          </p>
        )}
      </BottomSheet>

      {/* Pomodoro Settings Bottom Sheet */}
      <BottomSheet
        open={settingsSheetOpen}
        title="Tùy chỉnh Pomodoro"
        cancelLabel="Hủy"
        confirmLabel="Xong"
        onClose={() => setSettingsSheetOpen(false)}
        onConfirm={() => setSettingsSheetOpen(false)}
        initialDetent="medium"
      >
        <div className="settings-section-label">Nhịp tập trung</div>
        <div className="list">
          {PRESET_ORDER.map((id) => {
            const p = PRESET_DURATIONS[id];
            const selected = settings.preset === id;
            return (
              <button
                key={id}
                type="button"
                className="list-row"
                onClick={() => onUpdateSettings({ preset: id })}
              >
                <div className="focus-task-picker__label">
                  <span className="focus-task-picker__value">{p.label}</span>
                  <span className="focus-task-picker__eyebrow">{p.desc}</span>
                </div>
                {selected && (
                  <span className="sheet-row-check">
                    <CheckIcon size={18} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="settings-section-label">Phản hồi &amp; Tự động</div>
        <div className="list">
          <div className="list-row">
            <span id="setting-sound-label">Âm báo khi hết phiên</span>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={settings.soundEnabled}
              aria-labelledby="setting-sound-label"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            />
          </div>
          <div className="list-row">
            <span id="setting-autobreak-label">Tự động chuyển sang giờ nghỉ</span>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={settings.autoStartBreak}
              aria-labelledby="setting-autobreak-label"
              onClick={() => onUpdateSettings({ autoStartBreak: !settings.autoStartBreak })}
            />
          </div>
          <div className="list-row">
            <span id="setting-haptics-label">Phản hồi rung nhẹ</span>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              aria-labelledby="setting-haptics-label"
              onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
            />
          </div>
        </div>

        <div className="list" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="list-row"
            onClick={() => {
              setSettingsSheetOpen(false);
              onOpenAbout();
            }}
          >
            <span className="about-settings-label">
              <InfoIcon size={18} />
              <span>Giới thiệu FocusFlow</span>
            </span>
            <span className="chevron" aria-hidden="true">
              <ChevronRightIcon size={18} />
            </span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
