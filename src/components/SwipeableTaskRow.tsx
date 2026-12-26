import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { StudyTask } from '../types';
import { CheckIcon, FlagIcon, PlayIcon, TrashIcon } from './Icons';

interface SwipeableTaskRowProps {
  task: StudyTask;
  focusMinutesPerSession: number;
  isActiveFocusTask: boolean;
  isOpen: boolean;
  openDirection: 'left' | 'right' | null;
  onRequestOpen: (taskId: string | null, dir: 'left' | 'right' | null) => void;
  onToggleComplete: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onFocusTask: (taskId: string) => void;
  onEditTask: (task: StudyTask) => void;
  onOpenContextMenu: (task: StudyTask) => void;
}

const ACTION_SNAP_WIDTH = 84;
const RIGHT_COMMIT_THRESHOLD = 76;
const LEFT_COMMIT_THRESHOLD = -124;
const MAX_RIGHT = 124;
const MAX_LEFT = -156;
const OPEN_SNAP_THRESHOLD = 40;
const LONG_PRESS_MS = 450;

export function SwipeableTaskRow({
  task,
  focusMinutesPerSession,
  isActiveFocusTask,
  isOpen,
  openDirection,
  onRequestOpen,
  onToggleComplete,
  onDelete,
  onFocusTask,
  onEditTask,
  onOpenContextMenu,
}: SwipeableTaskRowProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    baseOffset: number;
    locked: 'h' | 'v' | null;
    longPressTriggered: boolean;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isDragging) return;
    if (isOpen && openDirection === 'right') {
      setOffsetX(ACTION_SNAP_WIDTH);
    } else if (isOpen && openDirection === 'left') {
      setOffsetX(-ACTION_SNAP_WIDTH);
    } else {
      setOffsetX(0);
    }
  }, [isOpen, openDirection, isDragging]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  function clearLongPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button === 2) return; // right-click handled by onContextMenu
    if ((e.target as HTMLElement).closest('button.task-check-btn, button.task-focus-btn')) {
      return;
    }

    startRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      baseOffset: offsetX,
      locked: null,
      longPressTriggered: false,
    };

    clearLongPress();
    if (e.pointerType === 'touch') {
      longPressTimerRef.current = window.setTimeout(() => {
        if (startRef.current && !startRef.current.locked) {
          startRef.current.longPressTriggered = true;
          onOpenContextMenu(task);
        }
      }, LONG_PRESS_MS);
    }
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const start = startRef.current;
    if (!start || e.pointerId !== start.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      clearLongPress();
    }

    if (start.longPressTriggered) return;

    if (!start.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        start.locked = 'h';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      } else if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        start.locked = 'v';
        return;
      } else {
        return;
      }
    }

    if (start.locked === 'h') {
      const raw = start.baseOffset + dx;
      const clamped = Math.max(MAX_LEFT, Math.min(MAX_RIGHT, raw));
      setOffsetX(clamped);
    }
  }

  function finishGesture(e: ReactPointerEvent<HTMLDivElement>) {
    clearLongPress();
    const start = startRef.current;
    if (!start || e.pointerId !== start.pointerId) return;
    startRef.current = null;

    if (start.longPressTriggered) return;
    if (start.locked !== 'h') return;

    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (offsetX >= RIGHT_COMMIT_THRESHOLD) {
      setOffsetX(0);
      onRequestOpen(null, null);
      onToggleComplete(task.id);
    } else if (offsetX <= LEFT_COMMIT_THRESHOLD) {
      setOffsetX(0);
      onRequestOpen(null, null);
      onDelete(task.id);
    } else if (offsetX >= OPEN_SNAP_THRESHOLD) {
      setOffsetX(ACTION_SNAP_WIDTH);
      onRequestOpen(task.id, 'right');
    } else if (offsetX <= -OPEN_SNAP_THRESHOLD) {
      setOffsetX(-ACTION_SNAP_WIDTH);
      onRequestOpen(task.id, 'left');
    } else {
      setOffsetX(0);
      if (isOpen) onRequestOpen(null, null);
    }
  }

  function handleContextMenu(e: ReactMouseEvent<HTMLDivElement>) {
    e.preventDefault();
    clearLongPress();
    onOpenContextMenu(task);
  }

  function handleBodyClick() {
    if (isOpen) {
      onRequestOpen(null, null);
      return;
    }
    onEditTask(task);
  }

  function handleActionComplete() {
    setOffsetX(0);
    onRequestOpen(null, null);
    onToggleComplete(task.id);
  }

  function handleActionDelete() {
    setOffsetX(0);
    onRequestOpen(null, null);
    onDelete(task.id);
  }

  const rightWidth = offsetX > 0 ? Math.max(ACTION_SNAP_WIDTH, offsetX) : ACTION_SNAP_WIDTH;
  const leftWidth = offsetX < 0 ? Math.max(ACTION_SNAP_WIDTH, -offsetX) : ACTION_SNAP_WIDTH;
  const completeLabel = task.completed ? 'Chưa xong' : 'Xong';
  const totalMinutes = task.estimatedPomodoros * focusMinutesPerSession;

  return (
    <div className="swipe-row">
      {/* Revealed background actions (hidden when at rest to prevent corner bleed, revealed on swipe or focus-within) */}
      <div className={`swipe-row__actions${offsetX !== 0 ? ' is-revealed' : ''}`}>
        <button
          type="button"
          className="swipe-action swipe-action--complete"
          style={{ width: `${rightWidth}px` }}
          onClick={handleActionComplete}
          aria-label={
            task.completed
              ? `Đánh dấu chưa hoàn thành ${task.title}`
              : `Đánh dấu hoàn thành ${task.title}`
          }
        >
          <CheckIcon size={18} />
          <span>{completeLabel}</span>
        </button>

        <button
          type="button"
          className="swipe-action swipe-action--delete"
          style={{ width: `${leftWidth}px` }}
          onClick={handleActionDelete}
          aria-label={`Xóa việc học ${task.title}`}
        >
          <TrashIcon size={18} />
          <span>Xóa</span>
        </button>
      </div>

      {/* Foreground swipeable row surface */}
      <div
        className={`swipe-row__surface${isDragging ? '' : ' is-animating'}`}
        style={{ transform: `translate3d(${offsetX}px, 0, 0)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        onContextMenu={handleContextMenu}
      >
        <button
          type="button"
          className="task-check-btn"
          aria-label={
            task.completed
              ? `Bỏ hoàn thành ${task.title}`
              : `Đánh dấu hoàn thành ${task.title}`
          }
          aria-pressed={task.completed}
          onClick={() => onToggleComplete(task.id)}
        >
          <span className={`task-check-circle${task.completed ? ' is-checked' : ''}`}>
            {task.completed && <CheckIcon size={14} />}
          </span>
        </button>

        <button
          type="button"
          className="task-body-btn"
          onClick={handleBodyClick}
          aria-label={`Chỉnh sửa việc học ${task.title}`}
        >
          <span className={`task-title${task.completed ? ' is-completed' : ''}`}>
            {task.title}
          </span>
          <span className="task-subtitle">
            {task.flagged && !task.completed && (
              <span className="task-flag-badge">
                <FlagIcon size={12} filled />
                <span>Quan trọng</span>
              </span>
            )}
            <span>
              {task.completedPomodoros}/{task.estimatedPomodoros} phiên · {totalMinutes} phút
            </span>
            {task.tag && <span className="task-tag-pill">{task.tag}</span>}
            {isActiveFocusTask && !task.completed && (
              <span className="task-active-badge">· Đang tập trung</span>
            )}
          </span>
          {task.note && (
            <span className="task-note-preview">{task.note}</span>
          )}
        </button>

        {!task.completed && (
          <button
            type="button"
            className="task-focus-btn"
            aria-label={`Tập trung vào ${task.title}`}
            onClick={() => onFocusTask(task.id)}
          >
            <PlayIcon size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
