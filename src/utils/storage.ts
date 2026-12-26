import type {
  AppSettings,
  FocusSession,
  PomodoroPresetId,
  StudyTask,
  TimerPrefs,
} from '../types';
import { getLocalDateKey, getOffsetDate } from './date';

const KEYS = {
  tasks: 'focusflow_tasks_v1',
  sessions: 'focusflow_sessions_v1',
  timer: 'focusflow_timer_v1',
  settings: 'focusflow_settings_v1',
  initialized: 'focusflow_initialized_v1',
} as const;

export const PRESET_DURATIONS: Record<
  PomodoroPresetId,
  { focus: number; break: number; label: string; desc: string }
> = {
  classic: { focus: 25, break: 5, label: 'Cổ điển', desc: '25 / 5 phút' },
  deep: { focus: 50, break: 10, label: 'Chuyên sâu', desc: '50 / 10 phút' },
  quick: { focus: 15, break: 3, label: 'Ngắn', desc: '15 / 3 phút' },
};

export const DEFAULT_SETTINGS: AppSettings = {
  preset: 'classic',
  soundEnabled: true,
  autoStartBreak: false,
  hapticsEnabled: true,
  dailyGoalMinutes: 50,
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createSeedTasks(): StudyTask[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'task_seed_1',
      title: 'Ôn chương 3 Cấu trúc dữ liệu',
      estimatedPomodoros: 2,
      completedPomodoros: 1,
      completed: false,
      tag: 'Lập trình',
      createdAt: now,
    },
    {
      id: 'task_seed_2',
      title: 'Làm đề đọc hiểu Tiếng Anh',
      estimatedPomodoros: 2,
      completedPomodoros: 0,
      completed: false,
      tag: 'Tiếng Anh',
      createdAt: now,
    },
    {
      id: 'task_seed_3',
      title: 'Tóm tắt bài giảng Mạng máy tính',
      estimatedPomodoros: 1,
      completedPomodoros: 1,
      completed: true,
      tag: 'Ôn thi',
      createdAt: now,
      completedAt: now,
    },
  ];
}

export function createSeedSessions(): FocusSession[] {
  // Realistic 7-day sample history (minutes: 25, 50, 25, 75, 50, 50, 25)
  const countsByDaysAgo: Array<{ daysAgo: number; count: number }> = [
    { daysAgo: 6, count: 1 },
    { daysAgo: 5, count: 2 },
    { daysAgo: 4, count: 1 },
    { daysAgo: 3, count: 3 },
    { daysAgo: 2, count: 2 },
    { daysAgo: 1, count: 2 },
    { daysAgo: 0, count: 1 },
  ];

  const sessions: FocusSession[] = [];
  for (const entry of countsByDaysAgo) {
    const dayDate = getOffsetDate(entry.daysAgo);
    const key = getLocalDateKey(dayDate);
    for (let i = 0; i < entry.count; i += 1) {
      const completed = new Date(dayDate);
      completed.setHours(9 + i * 2, 25, 0, 0);
      sessions.push({
        id: `sess_seed_${entry.daysAgo}_${i}`,
        date: key,
        minutes: 25,
        taskId: entry.daysAgo === 0 ? 'task_seed_1' : undefined,
        completedAt: completed.toISOString(),
      });
    }
  }
  return sessions;
}

export function createDefaultTimerPrefs(): TimerPrefs {
  return {
    mode: 'focus',
    activeTaskId: 'task_seed_1',
    completedCyclesToday: 1,
    cyclesDate: getLocalDateKey(),
  };
}

function safeReadJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function loadInitialData(): {
  tasks: StudyTask[];
  sessions: FocusSession[];
  timerPrefs: TimerPrefs;
  settings: AppSettings;
} {
  let initialized = false;
  try {
    initialized = window.localStorage.getItem(KEYS.initialized) === '1';
  } catch {
    initialized = false;
  }

  if (!initialized) {
    const tasks = createSeedTasks();
    const sessions = createSeedSessions();
    const timerPrefs = createDefaultTimerPrefs();
    const settings = { ...DEFAULT_SETTINGS };
    saveTasks(tasks);
    saveSessions(sessions);
    saveTimerPrefs(timerPrefs);
    saveSettings(settings);
    try {
      window.localStorage.setItem(KEYS.initialized, '1');
    } catch {
      // ignore
    }
    return { tasks, sessions, timerPrefs, settings };
  }

  const tasks = safeReadJson<StudyTask[]>(KEYS.tasks) ?? [];
  const sessions = safeReadJson<FocusSession[]>(KEYS.sessions) ?? [];
  const rawPrefs = safeReadJson<TimerPrefs>(KEYS.timer);
  const rawSettings = safeReadJson<Partial<AppSettings>>(KEYS.settings);
  const todayKey = getLocalDateKey();

  const timerPrefs: TimerPrefs = rawPrefs
    ? {
        ...rawPrefs,
        completedCyclesToday:
          rawPrefs.cyclesDate === todayKey ? rawPrefs.completedCyclesToday : 0,
        cyclesDate: todayKey,
      }
    : {
        mode: 'focus',
        activeTaskId: null,
        completedCyclesToday: 0,
        cyclesDate: todayKey,
      };

  const settings: AppSettings = {
    preset:
      rawSettings?.preset && rawSettings.preset in PRESET_DURATIONS
        ? rawSettings.preset
        : DEFAULT_SETTINGS.preset,
    soundEnabled:
      typeof rawSettings?.soundEnabled === 'boolean'
        ? rawSettings.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    autoStartBreak:
      typeof rawSettings?.autoStartBreak === 'boolean'
        ? rawSettings.autoStartBreak
        : DEFAULT_SETTINGS.autoStartBreak,
    hapticsEnabled:
      typeof rawSettings?.hapticsEnabled === 'boolean'
        ? rawSettings.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    dailyGoalMinutes:
      typeof rawSettings?.dailyGoalMinutes === 'number' &&
      rawSettings.dailyGoalMinutes >= 15 &&
      rawSettings.dailyGoalMinutes <= 180
        ? rawSettings.dailyGoalMinutes
        : DEFAULT_SETTINGS.dailyGoalMinutes,
  };

  return { tasks, sessions, timerPrefs, settings };
}

export function saveTasks(tasks: StudyTask[]): void {
  safeWriteJson(KEYS.tasks, tasks);
}

export function saveSessions(sessions: FocusSession[]): void {
  safeWriteJson(KEYS.sessions, sessions);
}

export function saveTimerPrefs(prefs: TimerPrefs): void {
  safeWriteJson(KEYS.timer, prefs);
}

export function saveSettings(settings: AppSettings): void {
  safeWriteJson(KEYS.settings, settings);
}

export { makeId };
