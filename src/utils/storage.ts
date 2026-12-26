import type {
  AmbientSoundId,
  AppIconTheme,
  AppSettings,
  FocusSession,
  PomodoroPresetId,
  StudyTask,
  TabId,
  TimerMode,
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
  { focus: number; break: number; longBreak: number; label: string; desc: string }
> = {
  classic: {
    focus: 25,
    break: 5,
    longBreak: 15,
    label: 'Cổ điển',
    desc: '25 / 5 / 15 phút',
  },
  deep: {
    focus: 50,
    break: 10,
    longBreak: 20,
    label: 'Chuyên sâu',
    desc: '50 / 10 / 20 phút',
  },
  quick: {
    focus: 15,
    break: 3,
    longBreak: 10,
    label: 'Ngắn',
    desc: '15 / 3 / 10 phút',
  },
};

export const AMBIENT_OPTIONS: Array<{
  id: AmbientSoundId;
  label: string;
  desc: string;
}> = [
  { id: 'off', label: 'Tắt', desc: 'Im lặng hoàn toàn' },
  { id: 'rain', label: 'Mưa nhẹ', desc: 'Tiếng mưa dịu đều giúp tập trung' },
  { id: 'white', label: 'Ồn trắng ấm', desc: 'Âm nền lọc tần số cao dễ chịu' },
  { id: 'cafe', label: 'Quán cà phê', desc: 'Không khí ấm áp nhẹ nhàng' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  preset: 'classic',
  soundEnabled: true,
  autoStartBreak: false,
  hapticsEnabled: true,
  dailyGoalMinutes: 50,
  ambientSound: 'off',
  ambientVolume: 0.45,
  appIcon: 'blue',
};

const VALID_AMBIENT: AmbientSoundId[] = ['off', 'rain', 'white', 'cafe'];
const VALID_ICONS: AppIconTheme[] = ['blue', 'mint', 'orange'];
const VALID_TABS: TabId[] = ['today', 'focus', 'stats'];
const VALID_MODES: TimerMode[] = ['focus', 'break', 'longBreak'];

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
      flagged: true,
      note: 'Tập trung cây nhị phân và duyệt đệ quy',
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
  const countsByDaysAgo: Array<{ daysAgo: number; count: number; taskId?: string }> = [
    { daysAgo: 6, count: 1, taskId: 'task_seed_2' },
    { daysAgo: 5, count: 2, taskId: 'task_seed_1' },
    { daysAgo: 4, count: 1 },
    { daysAgo: 3, count: 3, taskId: 'task_seed_1' },
    { daysAgo: 2, count: 2, taskId: 'task_seed_2' },
    { daysAgo: 1, count: 2, taskId: 'task_seed_3' },
    { daysAgo: 0, count: 1, taskId: 'task_seed_1' },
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
        taskId: entry.taskId,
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
    activeTab: 'today',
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

export function normalizeSettings(raw?: Partial<AppSettings> | null): AppSettings {
  return {
    preset:
      raw?.preset && raw.preset in PRESET_DURATIONS ? raw.preset : DEFAULT_SETTINGS.preset,
    soundEnabled:
      typeof raw?.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    autoStartBreak:
      typeof raw?.autoStartBreak === 'boolean'
        ? raw.autoStartBreak
        : DEFAULT_SETTINGS.autoStartBreak,
    hapticsEnabled:
      typeof raw?.hapticsEnabled === 'boolean'
        ? raw.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    dailyGoalMinutes:
      typeof raw?.dailyGoalMinutes === 'number' &&
      raw.dailyGoalMinutes >= 15 &&
      raw.dailyGoalMinutes <= 180
        ? raw.dailyGoalMinutes
        : DEFAULT_SETTINGS.dailyGoalMinutes,
    ambientSound:
      raw?.ambientSound && VALID_AMBIENT.includes(raw.ambientSound)
        ? raw.ambientSound
        : DEFAULT_SETTINGS.ambientSound,
    ambientVolume:
      typeof raw?.ambientVolume === 'number' &&
      raw.ambientVolume >= 0.1 &&
      raw.ambientVolume <= 1
        ? raw.ambientVolume
        : DEFAULT_SETTINGS.ambientVolume,
    appIcon:
      raw?.appIcon && VALID_ICONS.includes(raw.appIcon)
        ? raw.appIcon
        : DEFAULT_SETTINGS.appIcon,
  };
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
        mode: VALID_MODES.includes(rawPrefs.mode) ? rawPrefs.mode : 'focus',
        activeTab:
          rawPrefs.activeTab && VALID_TABS.includes(rawPrefs.activeTab)
            ? rawPrefs.activeTab
            : 'today',
        completedCyclesToday:
          rawPrefs.cyclesDate === todayKey ? rawPrefs.completedCyclesToday : 0,
        cyclesDate: todayKey,
      }
    : {
        mode: 'focus',
        activeTaskId: null,
        completedCyclesToday: 0,
        cyclesDate: todayKey,
        activeTab: 'today',
      };

  const settings = normalizeSettings(rawSettings);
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

export interface BackupPayload {
  app: 'FocusFlow';
  version: 3;
  exportedAt: string;
  tasks: StudyTask[];
  sessions: FocusSession[];
  settings: AppSettings;
}

export function exportBackupJson(
  tasks: StudyTask[],
  sessions: FocusSession[],
  settings: AppSettings
): string {
  const payload: BackupPayload = {
    app: 'FocusFlow',
    version: 3,
    exportedAt: new Date().toISOString(),
    tasks,
    sessions,
    settings,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(
  rawText: string
):
  | { ok: true; tasks: StudyTask[]; sessions: FocusSession[]; settings: AppSettings }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Tệp không đúng định dạng JSON.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Nội dung bản sao lưu không hợp lệ.' };
  }
  const obj = parsed as Partial<BackupPayload>;
  if (!Array.isArray(obj.tasks) || !Array.isArray(obj.sessions)) {
    return {
      ok: false,
      error: 'Thiếu danh sách việc học hoặc lịch sử phiên tập trung.',
    };
  }
  const validTasks = obj.tasks.every(
    (t) =>
      t &&
      typeof t.id === 'string' &&
      typeof t.title === 'string' &&
      typeof t.estimatedPomodoros === 'number' &&
      typeof t.completedPomodoros === 'number' &&
      typeof t.completed === 'boolean'
  );
  const validSessions = obj.sessions.every(
    (s) =>
      s &&
      typeof s.id === 'string' &&
      typeof s.date === 'string' &&
      typeof s.minutes === 'number'
  );
  if (!validTasks || !validSessions) {
    return { ok: false, error: 'Một số mục dữ liệu trong tệp bị lỗi.' };
  }
  return {
    ok: true,
    tasks: obj.tasks,
    sessions: obj.sessions,
    settings: normalizeSettings(obj.settings),
  };
}

export { makeId };
