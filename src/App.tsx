import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AmbientSoundId,
  AppSettings,
  FocusSession,
  StudyTask,
  TabId,
  TaskTag,
  TimerMode,
  TimerPrefs,
  UndoSnapshot,
} from './types';
import { ambientAudio } from './utils/ambientAudio';
import { getLocalDateKey } from './utils/date';
import { triggerHaptic } from './utils/haptics';
import {
  exportBackupJson,
  loadInitialData,
  makeId,
  parseBackupJson,
  PRESET_DURATIONS,
  saveSessions,
  saveSettings,
  saveTasks,
  saveTimerPrefs,
} from './utils/storage';
import { AboutSheet } from './components/AboutSheet';
import { updateDocumentFavicon } from './components/AppIcon';
import { FocusAccessory } from './components/FocusAccessory';
import { FocusView } from './components/FocusView';
import { StatsView } from './components/StatsView';
import { SidebarNav, TabBar } from './components/TabBar';
import { TodayView } from './components/TodayView';

const TAB_TITLES: Record<TabId, string> = {
  today: 'Hôm nay',
  focus: 'Tập trung',
  stats: 'Thống kê',
};

const MAX_UNDO_STACK = 10;

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.56);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Visual banner always announces completion; audio is strictly optional
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialData(), []);

  const initialPreset = PRESET_DURATIONS[initial.settings.preset];
  const initialDurationSecs = initialPreset[initial.timerPrefs.mode] * 60;

  // Restore running/paused timer state cleanly across page reloads (launching.md)
  const restoredTimer = useMemo(() => {
    const p = initial.timerPrefs;
    if (p.isRunning && p.endTimestamp) {
      const left = Math.max(0, Math.ceil((p.endTimestamp - Date.now()) / 1000));
      if (left > 0) {
        return {
          remaining: left,
          isRunning: true,
          hasStarted: true,
          endTs: p.endTimestamp,
        };
      }
      return {
        remaining: initialDurationSecs,
        isRunning: false,
        hasStarted: false,
        endTs: null as number | null,
      };
    }
    if (
      p.hasStarted &&
      typeof p.remainingSeconds === 'number' &&
      p.remainingSeconds > 0 &&
      p.remainingSeconds < initialDurationSecs
    ) {
      return {
        remaining: p.remainingSeconds,
        isRunning: false,
        hasStarted: true,
        endTs: null as number | null,
      };
    }
    return {
      remaining: initialDurationSecs,
      isRunning: false,
      hasStarted: false,
      endTs: null as number | null,
    };
  }, [initial.timerPrefs, initialDurationSecs]);

  const [activeTab, setActiveTab] = useState<TabId>(initial.timerPrefs.activeTab ?? 'today');
  const [tasks, setTasks] = useState<StudyTask[]>(initial.tasks);
  const [sessions, setSessions] = useState<FocusSession[]>(initial.sessions);
  const [timerPrefs, setTimerPrefs] = useState<TimerPrefs>(initial.timerPrefs);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);

  const [scrolled, setScrolled] = useState(false);
  const [hasOpenModal, setHasOpenModal] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [ambientPreview, setAmbientPreview] = useState<AmbientSoundId | null>(null);

  // Multi-step Undo stack (up to 10 snapshots)
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [toastLabel, setToastLabel] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);

  const presetInfo = PRESET_DURATIONS[settings.preset];
  const durationSeconds: Record<TimerMode, number> = useMemo(
    () => ({
      focus: presetInfo.focus * 60,
      break: presetInfo.break * 60,
      longBreak: presetInfo.longBreak * 60,
    }),
    [presetInfo.focus, presetInfo.break, presetInfo.longBreak]
  );

  const [mode, setMode] = useState<TimerMode>(initial.timerPrefs.mode);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    restoredTimer.remaining
  );
  const [isRunning, setIsRunning] = useState(restoredTimer.isRunning);
  const [hasStarted, setHasStarted] = useState(restoredTimer.hasStarted);
  const [completedBanner, setCompletedBanner] = useState<TimerMode | null>(null);
  const endTimestampRef = useRef<number | null>(restoredTimer.endTs);

  // Update dynamic favicon when App Icon theme changes
  useEffect(() => {
    updateDocumentFavicon(settings.appIcon);
  }, [settings.appIcon]);

  // Persist tasks, sessions, settings to localStorage
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Persist timer preferences & live countdown snapshot for instant state restoration
  useEffect(() => {
    const nextPrefs: TimerPrefs = {
      ...timerPrefs,
      mode,
      activeTab,
      remainingSeconds,
      isRunning,
      endTimestamp: isRunning ? endTimestampRef.current : null,
      hasStarted,
    };
    saveTimerPrefs(nextPrefs);
  }, [timerPrefs, mode, activeTab, remainingSeconds, isRunning, hasStarted]);

  // Sync procedural Web Audio ambient soundscape
  useEffect(() => {
    const soundToPlay = ambientPreview ?? settings.ambientSound;
    const shouldPlay =
      ambientPreview !== null
        ? ambientPreview !== 'off'
        : isRunning && mode === 'focus' && settings.ambientSound !== 'off';
    ambientAudio.sync(soundToPlay, settings.ambientVolume, shouldPlay);
  }, [
    ambientPreview,
    settings.ambientSound,
    settings.ambientVolume,
    isRunning,
    mode,
  ]);

  useEffect(() => {
    return () => {
      ambientAudio.stop(true);
    };
  }, []);

  // Listen to scroll for compact glass toolbar & top edge fade
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 44);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showToast = useCallback((label: string) => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setToastLabel(label);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastLabel(null);
      toastTimeoutRef.current = null;
    }, 5000);
  }, []);

  const pushUndo = useCallback(
    (snapshot: UndoSnapshot) => {
      setUndoStack((prev) => [snapshot, ...prev].slice(0, MAX_UNDO_STACK));
      showToast(snapshot.label);
    },
    [showToast]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      if (latest.type === 'delete') {
        setTasks((cur) => {
          if (cur.some((t) => t.id === latest.task.id)) return cur;
          const next = [...cur];
          next.splice(Math.min(latest.index, next.length), 0, latest.task);
          return next;
        });
      } else if (latest.type === 'clearCompleted') {
        setTasks((cur) => {
          const existingIds = new Set(cur.map((t) => t.id));
          const restored = latest.removedTasks.filter((t) => !existingIds.has(t.id));
          return [...cur, ...restored];
        });
      } else {
        setTasks((cur) =>
          cur.map((t) =>
            t.id === latest.taskId
              ? {
                  ...t,
                  completed: latest.prevCompleted,
                  completedAt: latest.prevCompletedAt,
                }
              : t
          )
        );
      }
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = null;
      }
      setToastLabel(null);
      triggerHaptic(settings.hapticsEnabled, 'selection');
      return rest;
    });
  }, [settings.hapticsEnabled]);

  const handleSelectTab = useCallback(
    (tab: TabId) => {
      setActiveTab(tab);
      setHasOpenModal(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      triggerHaptic(settings.hapticsEnabled, 'selection');
    },
    [settings.hapticsEnabled]
  );

  const recordSession = useCallback(
    (minutes: number) => {
      if (minutes <= 0) return;
      const todayKey = getLocalDateKey();
      const activeId = timerPrefs.activeTaskId;
      const newSession: FocusSession = {
        id: makeId('sess'),
        date: todayKey,
        minutes,
        taskId: activeId ?? undefined,
        completedAt: new Date().toISOString(),
      };
      setSessions((prev) => [...prev, newSession]);

      if (activeId) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === activeId
              ? { ...t, completedPomodoros: t.completedPomodoros + 1 }
              : t
          )
        );
      }

      setTimerPrefs((prev) => ({
        ...prev,
        completedCyclesToday:
          prev.cyclesDate === todayKey ? prev.completedCyclesToday + 1 : 1,
        cyclesDate: todayKey,
      }));
    },
    [timerPrefs.activeTaskId]
  );

  // Accurate timestamp-based countdown interval
  useEffect(() => {
    if (!isRunning) return;

    if (endTimestampRef.current === null) {
      endTimestampRef.current = Date.now() + remainingSeconds * 1000;
    }

    const intervalId = window.setInterval(() => {
      const endTs = endTimestampRef.current;
      if (endTs === null) return;
      const nextRemaining = Math.max(0, Math.ceil((endTs - Date.now()) / 1000));
      setRemainingSeconds(nextRemaining);

      if (nextRemaining === 0) {
        endTimestampRef.current = null;
        setIsRunning(false);
        setHasStarted(false);
        setCompletedBanner(mode);
        if (settings.soundEnabled) {
          playGentleChime();
        }
        triggerHaptic(settings.hapticsEnabled, 'success');

        if (mode === 'focus') {
          const todayKey = getLocalDateKey();
          const nextCycles =
            (timerPrefs.cyclesDate === todayKey ? timerPrefs.completedCyclesToday : 0) + 1;
          recordSession(presetInfo.focus);
          if (settings.autoStartBreak) {
            const nextBreakMode: TimerMode =
              nextCycles % 4 === 0 ? 'longBreak' : 'break';
            const breakSecs = presetInfo[nextBreakMode] * 60;
            setMode(nextBreakMode);
            setRemainingSeconds(breakSecs);
            endTimestampRef.current = Date.now() + breakSecs * 1000;
            setHasStarted(true);
            setIsRunning(true);
            setTimerPrefs((prev) => ({ ...prev, mode: nextBreakMode }));
          }
        }
      }
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [
    isRunning,
    mode,
    recordSession,
    settings.soundEnabled,
    settings.autoStartBreak,
    settings.hapticsEnabled,
    presetInfo,
    timerPrefs.cyclesDate,
    timerPrefs.completedCyclesToday,
  ]);

  // Task handlers
  function handleAddTask(title: string, estimatedPomodoros: number) {
    const newTask: StudyTask = {
      id: makeId('task'),
      title,
      estimatedPomodoros,
      completedPomodoros: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);
    triggerHaptic(settings.hapticsEnabled, 'impact');
  }

  function handleUpdateTask(
    taskId: string,
    updates: {
      title: string;
      estimatedPomodoros: number;
      tag?: TaskTag;
      flagged?: boolean;
      note?: string;
    }
  ) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              title: updates.title,
              estimatedPomodoros: updates.estimatedPomodoros,
              tag: updates.tag,
              flagged: updates.flagged,
              note: updates.note,
            }
          : t
      )
    );
    triggerHaptic(settings.hapticsEnabled, 'selection');
  }

  function handleToggleFlag(taskId: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, flagged: !t.flagged } : t))
    );
    triggerHaptic(settings.hapticsEnabled, 'selection');
  }

  function handleToggleComplete(taskId: string) {
    setTasks((prev) => {
      const target = prev.find((t) => t.id === taskId);
      if (!target) return prev;
      const nextCompleted = !target.completed;
      pushUndo({
        id: makeId('undo'),
        type: 'toggle',
        label: nextCompleted
          ? `Đã xong “${target.title}”`
          : `Mở lại “${target.title}”`,
        taskId,
        prevCompleted: target.completed,
        prevCompletedAt: target.completedAt,
      });
      triggerHaptic(settings.hapticsEnabled, nextCompleted ? 'success' : 'selection');
      return prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            }
          : t
      );
    });
  }

  function handleDeleteTask(taskId: string) {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === taskId);
      if (idx === -1) return prev;
      const removed = prev[idx];
      pushUndo({
        id: makeId('undo'),
        type: 'delete',
        label: `Đã xóa “${removed.title}”`,
        task: removed,
        index: idx,
      });
      triggerHaptic(settings.hapticsEnabled, 'impact');
      return prev.filter((t) => t.id !== taskId);
    });

    if (timerPrefs.activeTaskId === taskId) {
      setTimerPrefs((prev) => ({ ...prev, activeTaskId: null }));
    }
  }

  function handleClearCompleted() {
    setTasks((prev) => {
      const completed = prev.filter((t) => t.completed);
      if (completed.length === 0) return prev;
      pushUndo({
        id: makeId('undo'),
        type: 'clearCompleted',
        label: `Đã dọn ${completed.length} việc đã xong`,
        removedTasks: completed,
      });
      triggerHaptic(settings.hapticsEnabled, 'impact');
      return prev.filter((t) => !t.completed);
    });
  }

  function handleFocusTask(taskId: string) {
    setTimerPrefs((prev) => ({ ...prev, activeTaskId: taskId }));
    setActiveTab('focus');
    window.scrollTo({ top: 0, behavior: 'auto' });
    triggerHaptic(settings.hapticsEnabled, 'selection');
  }

  // Timer handlers
  const handleSelectMode = useCallback(
    (nextMode: TimerMode) => {
      endTimestampRef.current = null;
      setIsRunning(false);
      setHasStarted(false);
      setCompletedBanner(null);
      setMode(nextMode);
      setRemainingSeconds(durationSeconds[nextMode]);
      setTimerPrefs((prev) => ({ ...prev, mode: nextMode }));
      triggerHaptic(settings.hapticsEnabled, 'selection');
    },
    [durationSeconds, settings.hapticsEnabled]
  );

  const handleToggleRun = useCallback(() => {
    setCompletedBanner(null);
    if (isRunning) {
      if (endTimestampRef.current !== null) {
        const left = Math.max(0, Math.ceil((endTimestampRef.current - Date.now()) / 1000));
        setRemainingSeconds(left);
      }
      endTimestampRef.current = null;
      setIsRunning(false);
      triggerHaptic(settings.hapticsEnabled, 'selection');
    } else {
      const startSeconds = remainingSeconds > 0 ? remainingSeconds : durationSeconds[mode];
      setRemainingSeconds(startSeconds);
      endTimestampRef.current = Date.now() + startSeconds * 1000;
      setHasStarted(true);
      setIsRunning(true);
      triggerHaptic(settings.hapticsEnabled, 'impact');
    }
  }, [isRunning, remainingSeconds, durationSeconds, mode, settings.hapticsEnabled]);

  const handleReset = useCallback(() => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setHasStarted(false);
    setCompletedBanner(null);
    setRemainingSeconds(durationSeconds[mode]);
    triggerHaptic(settings.hapticsEnabled, 'selection');
  }, [durationSeconds, mode, settings.hapticsEnabled]);

  function handleSkipBreak() {
    handleSelectMode('focus');
  }

  function handleSavePartial() {
    const elapsedSeconds = Math.max(0, durationSeconds.focus - remainingSeconds);
    const elapsedMinutes = Math.floor(elapsedSeconds / 60);
    if (elapsedMinutes >= 1) {
      recordSession(elapsedMinutes);
      showToast(`Đã lưu ${elapsedMinutes} phút học`);
      triggerHaptic(settings.hapticsEnabled, 'success');
    }
    handleReset();
  }

  function handleSelectTimerTask(taskId: string | null) {
    setTimerPrefs((prev) => ({ ...prev, activeTaskId: taskId }));
    triggerHaptic(settings.hapticsEnabled, 'selection');
  }

  function handleUpdateSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.preset && patch.preset !== prev.preset) {
        const nextPreset = PRESET_DURATIONS[patch.preset];
        endTimestampRef.current = null;
        setIsRunning(false);
        setHasStarted(false);
        setCompletedBanner(null);
        setRemainingSeconds(nextPreset[mode] * 60);
      }
      return next;
    });
    triggerHaptic(settings.hapticsEnabled, 'selection');
  }

  // Backup Export / Import
  function handleExportBackup() {
    try {
      const json = exportBackupJson(tasks, sessions, settings);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `focusflow-backup-${getLocalDateKey()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      triggerHaptic(settings.hapticsEnabled, 'success');
    } catch {
      showToast('Không thể xuất bản sao lưu');
    }
  }

  function handleImportBackup(
    rawText: string
  ): { ok: true; summary: string } | { ok: false; error: string } {
    const res = parseBackupJson(rawText);
    if (!res.ok) return res;
    setTasks(res.tasks);
    setSessions(res.sessions);
    setSettings(res.settings);
    const nextPreset = PRESET_DURATIONS[res.settings.preset];
    endTimestampRef.current = null;
    setIsRunning(false);
    setHasStarted(false);
    setCompletedBanner(null);
    setRemainingSeconds(nextPreset[mode] * 60);
    triggerHaptic(res.settings.hapticsEnabled, 'success');
    return {
      ok: true,
      summary: `Đã khôi phục ${res.tasks.length} việc học và ${res.sessions.length} phiên tập trung.`,
    };
  }

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isTyping && undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (isTyping || hasOpenModal || aboutOpen || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '1') {
        e.preventDefault();
        handleSelectTab('today');
      } else if (e.key === '2') {
        e.preventDefault();
        handleSelectTab('focus');
      } else if (e.key === '3') {
        e.preventDefault();
        handleSelectTab('stats');
      } else if (e.key === ' ' && activeTab === 'focus') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key.toLowerCase() === 'r' && activeTab === 'focus') {
        e.preventDefault();
        handleReset();
      } else if (e.key.toLowerCase() === 'n' && activeTab === 'today') {
        e.preventDefault();
        quickAddInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    hasOpenModal,
    aboutOpen,
    undoStack.length,
    handleUndo,
    handleSelectTab,
    handleToggleRun,
    handleReset,
  ]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const todayKey = getLocalDateKey();
  const todaySessions = sessions.filter((s) => s.date === todayKey);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0);

  const activeTimerTask =
    tasks.find((t) => t.id === timerPrefs.activeTaskId && !t.completed) ?? null;
  const timerIsActive =
    isRunning || (hasStarted && remainingSeconds > 0 && remainingSeconds < durationSeconds[mode]);
  const showAccessory = timerIsActive && activeTab !== 'focus';

  return (
    <div className="split">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        appIcon={settings.appIcon}
        sidebarFooter={
          <FocusAccessory
            visible={showAccessory}
            mode={mode}
            remainingSeconds={remainingSeconds}
            totalSeconds={durationSeconds[mode]}
            isRunning={isRunning}
            taskTitle={activeTimerTask?.title ?? null}
            variant="sidebar"
            onOpenFocus={() => handleSelectTab('focus')}
            onToggleRun={handleToggleRun}
          />
        }
      />

      <div className={`app${showAccessory ? ' has-accessory' : ''}`}>
        <div
          className={`scroll-edge-top${scrolled ? ' is-visible' : ''}`}
          aria-hidden="true"
        />
        <header
          className={`sticky-toolbar glass${scrolled ? ' is-visible' : ''}`}
          aria-hidden={!scrolled}
        >
          <p className="sticky-toolbar__title">{TAB_TITLES[activeTab]}</p>
        </header>

        <main className="screen">
          {activeTab === 'today' && (
            <TodayView
              tasks={tasks}
              activeTaskId={timerPrefs.activeTaskId}
              focusMinutesPerSession={presetInfo.focus}
              undoLabel={toastLabel}
              hasAccessoryAboveTabBar={showAccessory}
              quickAddInputRef={quickAddInputRef}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onToggleFlag={handleToggleFlag}
              onToggleComplete={handleToggleComplete}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompleted}
              onUndo={handleUndo}
              onFocusTask={handleFocusTask}
              onModalOpenChange={setHasOpenModal}
              onOpenAbout={() => setAboutOpen(true)}
            />
          )}

          {activeTab === 'focus' && (
            <FocusView
              mode={mode}
              remainingSeconds={remainingSeconds}
              totalSeconds={durationSeconds[mode]}
              focusMinutes={presetInfo.focus}
              breakMinutes={presetInfo.break}
              longBreakMinutes={presetInfo.longBreak}
              isRunning={isRunning}
              hasStarted={hasStarted}
              completedBanner={completedBanner}
              completedCyclesToday={
                timerPrefs.cyclesDate === todayKey ? timerPrefs.completedCyclesToday : 0
              }
              todayMinutes={todayMinutes}
              todaySessionsCount={todaySessions.length}
              tasks={tasks}
              activeTaskId={timerPrefs.activeTaskId}
              settings={settings}
              onSelectMode={handleSelectMode}
              onToggleRun={handleToggleRun}
              onReset={handleReset}
              onSkipBreak={handleSkipBreak}
              onSavePartial={handleSavePartial}
              onSelectTask={handleSelectTimerTask}
              onDismissBanner={() => setCompletedBanner(null)}
              onUpdateSettings={handleUpdateSettings}
              onAmbientPreviewChange={setAmbientPreview}
              onModalOpenChange={setHasOpenModal}
              onOpenAbout={() => setAboutOpen(true)}
            />
          )}

          {activeTab === 'stats' && (
            <StatsView
              sessions={sessions}
              tasks={tasks}
              dailyGoalMinutes={settings.dailyGoalMinutes}
              onChangeDailyGoal={(mins) => handleUpdateSettings({ dailyGoalMinutes: mins })}
              onModalOpenChange={setHasOpenModal}
              onOpenAbout={() => setAboutOpen(true)}
            />
          )}
        </main>

        <AboutSheet
          open={aboutOpen}
          appIcon={settings.appIcon}
          onSelectAppIcon={(appIcon) => handleUpdateSettings({ appIcon })}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onClose={() => setAboutOpen(false)}
        />

        <div className="scroll-edge-bottom" aria-hidden="true" />

        <FocusAccessory
          visible={showAccessory}
          mode={mode}
          remainingSeconds={remainingSeconds}
          totalSeconds={durationSeconds[mode]}
          isRunning={isRunning}
          taskTitle={activeTimerTask?.title ?? null}
          variant="floating"
          onOpenFocus={() => handleSelectTab('focus')}
          onToggleRun={handleToggleRun}
        />

        <TabBar activeTab={activeTab} onSelectTab={handleSelectTab} />
      </div>
    </div>
  );
}
