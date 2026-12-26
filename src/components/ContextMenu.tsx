import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { StudyTask } from '../types';

export interface ContextMenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  destructive?: boolean;
  separated?: boolean;
  onSelect: () => void;
}

interface ContextMenuProps {
  task: StudyTask | null;
  items: ContextMenuItem[];
  onClose: () => void;
}

export function ContextMenu({ task, items, onClose }: ContextMenuProps) {
  useEffect(() => {
    if (!task) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const totalMinutes = task.estimatedPomodoros * 25;

  return createPortal(
    <div
      className="ctx-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Tùy chọn cho ${task.title}`}
      onClick={onClose}
    >
      <div className="ctx-stack" onClick={(e) => e.stopPropagation()}>
        <div className="ctx-preview">
          <p className={`ctx-preview__title${task.completed ? ' is-completed' : ''}`}>
            {task.title}
          </p>
          <p className="ctx-preview__meta">
            {task.completedPomodoros}/{task.estimatedPomodoros} phiên · {totalMinutes} phút
            {task.tag ? ` · ${task.tag}` : ''}
          </p>
        </div>

        <div className="ctx-menu" role="menu">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className={[
                'ctx-item',
                item.destructive ? 'is-destructive' : '',
                item.separated ? 'has-separator' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                onClose();
                item.onSelect();
              }}
            >
              <span className="ctx-item__label">{item.label}</span>
              <span className="ctx-item__icon" aria-hidden="true">
                {item.icon}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
