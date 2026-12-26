export type TabId = 'today' | 'focus' | 'stats';

export type TaskTag = 'Lập trình' | 'Tiếng Anh' | 'Toán' | 'Ôn thi';

export const TASK_TAGS: TaskTag[] = ['Lập trình', 'Tiếng Anh', 'Toán', 'Ôn thi'];

export interface StudyTask {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  tag?: TaskTag;
  flagged?: boolean;
  note?: string;
  createdAt: string;
  completedAt?: string;
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD in local timezone
  minutes: number;
  taskId?: string;
  completedAt: string;
}

export type TimerMode = 'focus' | 'break' | 'longBreak';

export type PomodoroPresetId = 'classic' | 'deep' | 'quick';

export type AmbientSoundId = 'off' | 'rain' | 'white' | 'cafe';

export type AppIconTheme = 'blue' | 'mint' | 'orange';

export interface AppSettings {
  preset: PomodoroPresetId;
  soundEnabled: boolean;
  autoStartBreak: boolean;
  hapticsEnabled: boolean;
  dailyGoalMinutes: number;
  ambientSound: AmbientSoundId;
  ambientVolume: number; // 0.1 .. 1.0
  appIcon: AppIconTheme;
}

export interface TimerPrefs {
  mode: TimerMode;
  activeTaskId: string | null;
  completedCyclesToday: number;
  cyclesDate: string;
  activeTab?: TabId;
  remainingSeconds?: number;
  isRunning?: boolean;
  endTimestamp?: number | null;
  hasStarted?: boolean;
}

export type UndoSnapshot =
  | {
      id: string;
      type: 'delete';
      label: string;
      task: StudyTask;
      index: number;
    }
  | {
      id: string;
      type: 'toggle';
      label: string;
      taskId: string;
      prevCompleted: boolean;
      prevCompletedAt?: string;
    }
  | {
      id: string;
      type: 'clearCompleted';
      label: string;
      removedTasks: StudyTask[];
    };

export interface DayInfo {
  key: string; // YYYY-MM-DD local
  shortLabel: string; // T2..T7, CN
  fullLabel: string; // e.g. Thứ Bảy, 26/12
  spokenDate: string; // e.g. Thứ Bảy, 26 tháng 12
  isToday: boolean;
}
