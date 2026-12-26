import { useEffect, useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import type { StudyTask, TaskTag } from '../types';
import { TASK_TAGS } from '../types';
import { formatVietnameseToday } from '../utils/date';
import { BottomSheet } from './BottomSheet';
import { ContextMenu } from './ContextMenu';
import type { ContextMenuItem } from './ContextMenu';
import {
  CheckCircleIcon,
  EditIcon,
  InfoIcon,
  PlayIcon,
  PlusIcon,
  TodayIcon,
  TrashIcon,
  UndoIcon,
} from './Icons';
import { Stepper } from './Stepper';
import { SwipeableTaskRow } from './SwipeableTaskRow';

interface TodayViewProps {
  tasks: StudyTask[];
  activeTaskId: string | null;
  focusMinutesPerSession: number;
  undoLabel: string | null;
  hasAccessoryAboveTabBar: boolean;
  quickAddInputRef: RefObject<HTMLInputElement>;
  onAddTask: (title: string, estimatedPomodoros: number) => void;
  onUpdateTask: (
    taskId: string,
    updates: { title: string; estimatedPomodoros: number; tag?: TaskTag }
  ) => void;
  onToggleComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onUndo: () => void;
  onFocusTask: (taskId: string) => void;
  onModalOpenChange: (isOpen: boolean) => void;
  onOpenAbout: () => void;
}

export function TodayView({
  tasks,
  activeTaskId,
  focusMinutesPerSession,
  undoLabel,
  hasAccessoryAboveTabBar,
  quickAddInputRef,
  onAddTask,
  onUpdateTask,
  onToggleComplete,
  onDeleteTask,
  onUndo,
  onFocusTask,
  onModalOpenChange,
  onOpenAbout,
}: TodayViewProps) {
  const [title, setTitle] = useState('');
  const [estimated, setEstimated] = useState(1);
  const [openRow, setOpenRow] = useState<{
    id: string | null;
    dir: 'left' | 'right' | null;
  }>({ id: null, dir: null });

  // Editor sheet state
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editEstimated, setEditEstimated] = useState(1);
  const [editTag, setEditTag] = useState<TaskTag | undefined>(undefined);

  // Context menu state
  const [menuTask, setMenuTask] = useState<StudyTask | null>(null);

  useEffect(() => {
    onModalOpenChange(editingTask !== null || menuTask !== null);
  }, [editingTask, menuTask, onModalOpenChange]);

  const incompleteTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);
  const totalCount = tasks.length;
  const doneCount = completedTasks.length;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask(trimmed, estimated);
    setTitle('');
    setEstimated(1);
    setOpenRow({ id: null, dir: null });
  }

  function handleRequestOpen(taskId: string | null, dir: 'left' | 'right' | null) {
    setOpenRow({ id: taskId, dir });
  }

  function openEditor(task: StudyTask) {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditEstimated(task.estimatedPomodoros);
    setEditTag(task.tag);
  }

  function handleSaveEdit() {
    if (!editingTask) return;
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    onUpdateTask(editingTask.id, {
      title: trimmed,
      estimatedPomodoros: editEstimated,
      tag: editTag,
    });
    setEditingTask(null);
  }

  function buildContextMenuItems(task: StudyTask): ContextMenuItem[] {
    const items: ContextMenuItem[] = [];
    if (!task.completed) {
      items.push({
        id: 'focus',
        label: 'Tập trung ngay',
        icon: <PlayIcon size={18} />,
        onSelect: () => onFocusTask(task.id),
      });
    }
    items.push({
      id: 'edit',
      label: 'Chỉnh sửa…',
      icon: <EditIcon size={18} />,
      onSelect: () => openEditor(task),
    });
    items.push({
      id: 'toggle',
      label: task.completed ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành',
      icon: <CheckCircleIcon size={18} />,
      onSelect: () => onToggleComplete(task.id),
    });
    items.push({
      id: 'delete',
      label: 'Xóa việc học',
      icon: <TrashIcon size={18} />,
      destructive: true,
      separated: true,
      onSelect: () => onDeleteTask(task.id),
    });
    return items;
  }

  return (
    <div className="view-panel">
      <header className="screen-header">
        <p className="screen-header__eyebrow">{formatVietnameseToday()}</p>
        <div className="screen-header__row">
          <h1 className="screen-header__title">Hôm nay</h1>
          {totalCount > 0 && (
            <span className="screen-header__meta">
              {doneCount}/{totalCount} việc xong
            </span>
          )}
        </div>
      </header>

      <form className="card quick-add" onSubmit={handleSubmit}>
        <div className="quick-add__row">
          <input
            ref={quickAddInputRef}
            type="text"
            className="field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Thêm việc học mới…"
            aria-label="Tên việc học mới"
            enterKeyHint="done"
          />
          <button
            type="submit"
            className="btn btn--prominent quick-add__submit"
            disabled={!title.trim()}
          >
            <PlusIcon size={16} />
            <span>Thêm</span>
          </button>
        </div>

        <div className="quick-add__meta">
          <span className="quick-add__label">Dự kiến</span>
          <div
            className="segmented segmented--compact"
            role="group"
            aria-label="Số phiên Pomodoro dự kiến"
          >
            {[1, 2, 3].map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={estimated === count}
                onClick={() => setEstimated(count)}
              >
                {count} phiên
              </button>
            ))}
          </div>
        </div>
      </form>

      {totalCount === 0 ? (
        <div className="card empty-state">
          <div className="empty-state__icon" aria-hidden="true">
            <TodayIcon size={24} />
          </div>
          <h2 className="empty-state__title">Chưa có việc học nào</h2>
          <p className="empty-state__desc">
            Thêm một mục tiêu nhỏ ở trên để bắt đầu phiên học tập trung đầu tiên.
          </p>
        </div>
      ) : (
        <>
          {incompleteTasks.length > 0 && (
            <section className="list-section" aria-label="Việc cần làm">
              <div className="list-section__header">
                <span>Cần làm ({incompleteTasks.length})</span>
              </div>
              <div className="task-list">
                {incompleteTasks.map((task) => (
                  <SwipeableTaskRow
                    key={task.id}
                    task={task}
                    focusMinutesPerSession={focusMinutesPerSession}
                    isActiveFocusTask={activeTaskId === task.id}
                    isOpen={openRow.id === task.id}
                    openDirection={openRow.id === task.id ? openRow.dir : null}
                    onRequestOpen={handleRequestOpen}
                    onToggleComplete={onToggleComplete}
                    onDelete={onDeleteTask}
                    onFocusTask={onFocusTask}
                    onEditTask={openEditor}
                    onOpenContextMenu={setMenuTask}
                  />
                ))}
              </div>
              <p className="list-section__footer">
                Chạm để sửa · Vuốt phải để xong · Vuốt trái để xóa · Nhấn giữ để mở menu
              </p>
            </section>
          )}

          {completedTasks.length > 0 && (
            <section className="list-section" aria-label="Việc đã hoàn thành">
              <div className="list-section__header">
                <span>Đã hoàn thành ({completedTasks.length})</span>
              </div>
              <div className="task-list">
                {completedTasks.map((task) => (
                  <SwipeableTaskRow
                    key={task.id}
                    task={task}
                    focusMinutesPerSession={focusMinutesPerSession}
                    isActiveFocusTask={false}
                    isOpen={openRow.id === task.id}
                    openDirection={openRow.id === task.id ? openRow.dir : null}
                    onRequestOpen={handleRequestOpen}
                    onToggleComplete={onToggleComplete}
                    onDelete={onDeleteTask}
                    onFocusTask={onFocusTask}
                    onEditTask={openEditor}
                    onOpenContextMenu={setMenuTask}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <div className="about-trigger-wrap">
        <button type="button" className="about-trigger" onClick={onOpenAbout}>
          <InfoIcon size={15} />
          <span>Giới thiệu FocusFlow</span>
        </button>
      </div>

      {undoLabel && (
        <div
          className={`undo-toast${hasAccessoryAboveTabBar ? ' is-raised' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span className="undo-toast__text">{undoLabel}</span>
          <button type="button" className="undo-toast__btn" onClick={onUndo}>
            <UndoIcon size={16} />
            <span>Hoàn tác</span>
          </button>
        </div>
      )}

      <BottomSheet
        open={editingTask !== null}
        title="Chỉnh sửa việc học"
        cancelLabel="Hủy"
        confirmLabel="Lưu"
        confirmDisabled={!editTitle.trim()}
        onClose={() => setEditingTask(null)}
        onConfirm={handleSaveEdit}
        initialDetent="medium"
      >
        <div className="editor-stack">
          <div className="editor-field-group">
            <label htmlFor="edit-task-title" className="editor-label">
              Tên việc học
            </label>
            <input
              id="edit-task-title"
              type="text"
              className="field editor-field"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Nhập tên việc học…"
            />
          </div>

          <div className="list">
            <div className="list-row">
              <div className="editor-stepper-label">
                <span className="t-body">Số phiên dự kiến</span>
                <span className="t-footnote t-secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {editEstimated} phiên · {editEstimated * focusMinutesPerSession} phút
                </span>
              </div>
              <Stepper
                value={editEstimated}
                min={1}
                max={8}
                step={1}
                onChange={setEditEstimated}
                decrementLabel="Giảm số phiên dự kiến"
                incrementLabel="Tăng số phiên dự kiến"
              />
            </div>
          </div>

          <div className="editor-field-group">
            <span className="editor-label">Nhãn môn học</span>
            <div className="tag-chips" role="group" aria-label="Chọn nhãn môn học">
              <button
                type="button"
                className={`tag-chip${editTag === undefined ? ' is-selected' : ''}`}
                aria-pressed={editTag === undefined}
                onClick={() => setEditTag(undefined)}
              >
                Không nhãn
              </button>
              {TASK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`tag-chip${editTag === tag ? ' is-selected' : ''}`}
                  aria-pressed={editTag === tag}
                  onClick={() => setEditTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {editingTask && (
            <button
              type="button"
              className="btn btn--destructive btn--block"
              onClick={() => {
                const targetId = editingTask.id;
                setEditingTask(null);
                onDeleteTask(targetId);
              }}
            >
              <TrashIcon size={18} />
              <span>Xóa việc học</span>
            </button>
          )}
        </div>
      </BottomSheet>

      <ContextMenu
        task={menuTask}
        items={menuTask ? buildContextMenuItems(menuTask) : []}
        onClose={() => setMenuTask(null)}
      />
    </div>
  );
}
