import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import type { FocusSession, StudyTask } from '../types';
import { getLast7Days } from '../utils/date';
import { BottomSheet } from './BottomSheet';
import { CheckIcon, InfoIcon, TargetIcon } from './Icons';
import { Stepper } from './Stepper';

interface StatsViewProps {
  sessions: FocusSession[];
  tasks: StudyTask[];
  dailyGoalMinutes: number;
  onChangeDailyGoal: (minutes: number) => void;
  onModalOpenChange: (isOpen: boolean) => void;
  onOpenAbout: () => void;
}

const GOAL_PRESETS = [25, 50, 75, 100];

function getNiceMaxMinutes(rawMax: number): number {
  if (rawMax <= 30) return 30;
  if (rawMax <= 60) return 60;
  if (rawMax <= 90) return 90;
  return Math.ceil(rawMax / 30) * 30;
}

export function StatsView({
  sessions,
  tasks,
  dailyGoalMinutes,
  onChangeDailyGoal,
  onModalOpenChange,
  onOpenAbout,
}: StatsViewProps) {
  const days = useMemo(() => getLast7Days(), []);
  const todayKey = days[days.length - 1].key;
  const dayKeySet = useMemo(() => new Set(days.map((d) => d.key)), [days]);
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);
  const [isScrubbing, setIsScrubbing] = useState(false);

  // Daily goal sheet state
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [draftGoal, setDraftGoal] = useState(dailyGoalMinutes);

  const plotRef = useRef<HTMLDivElement | null>(null);
  const barRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrubbingPointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    onModalOpenChange(goalSheetOpen);
  }, [goalSheetOpen, onModalOpenChange]);

  const dailyTotals = useMemo(() => {
    const map = new Map<string, { minutes: number; count: number }>();
    for (const s of sessions) {
      const prev = map.get(s.date) ?? { minutes: 0, count: 0 };
      map.set(s.date, {
        minutes: prev.minutes + s.minutes,
        count: prev.count + 1,
      });
    }
    return days.map((day) => {
      const agg = map.get(day.key) ?? { minutes: 0, count: 0 };
      return {
        ...day,
        minutes: agg.minutes,
        count: agg.count,
        metGoal: agg.minutes >= dailyGoalMinutes,
      };
    });
  }, [days, sessions, dailyGoalMinutes]);

  const total7Days = dailyTotals.reduce((sum, d) => sum + d.minutes, 0);
  const avgPerDay = Math.round(total7Days / 7);
  const daysMetGoal = dailyTotals.filter((d) => d.metGoal).length;
  const todayMinutes = dailyTotals[dailyTotals.length - 1]?.minutes ?? 0;

  const bestDay = useMemo(() => {
    return dailyTotals.reduce(
      (best, d) => (d.minutes > best.minutes ? d : best),
      dailyTotals[0]
    );
  }, [dailyTotals]);

  // Subject breakdown across the last 7 days
  const subjectBreakdown = useMemo(() => {
    const taskTagMap = new Map<string, string>();
    for (const t of tasks) {
      if (t.tag) taskTagMap.set(t.id, t.tag);
    }
    const totals = new Map<string, number>();
    let grand = 0;
    for (const s of sessions) {
      if (!dayKeySet.has(s.date) || s.minutes <= 0) continue;
      const subject = (s.taskId && taskTagMap.get(s.taskId)) || 'Tự do';
      totals.set(subject, (totals.get(subject) ?? 0) + s.minutes);
      grand += s.minutes;
    }
    return Array.from(totals.entries())
      .map(([name, minutes]) => ({
        name,
        minutes,
        pct: grand > 0 ? Math.round((minutes / grand) * 100) : 0,
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }, [sessions, tasks, dayKeySet]);

  const streak = useMemo(() => {
    const studyDates = new Set(sessions.filter((s) => s.minutes > 0).map((s) => s.date));
    let count = 0;
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);

    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;

    if (!studyDates.has(fmt(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (studyDates.has(fmt(cursor))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [sessions]);

  const rawMax = Math.max(...dailyTotals.map((d) => d.minutes), dailyGoalMinutes, 0);
  const chartMax = getNiceMaxMinutes(rawMax);
  const chartMid = Math.round(chartMax / 2);
  const goalPct = Math.min(100, Math.max(0, (dailyGoalMinutes / chartMax) * 100));

  const selectedIndex = Math.max(
    0,
    dailyTotals.findIndex((d) => d.key === selectedKey)
  );
  const selectedDay = dailyTotals[selectedIndex];

  function selectByClientX(clientX: number) {
    const plot = plotRef.current;
    if (!plot) return;
    const rect = plot.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(0.999, Math.max(0, (clientX - rect.left) / rect.width));
    const idx = Math.floor(ratio * dailyTotals.length);
    const target = dailyTotals[idx];
    if (target && target.key !== selectedKey) {
      setSelectedKey(target.key);
    }
  }

  function handlePlotPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    scrubbingPointerIdRef.current = e.pointerId;
    setIsScrubbing(true);
    selectByClientX(e.clientX);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  function handlePlotPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (scrubbingPointerIdRef.current !== e.pointerId) return;
    selectByClientX(e.clientX);
  }

  function handlePlotPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (scrubbingPointerIdRef.current !== e.pointerId) return;
    scrubbingPointerIdRef.current = null;
    setIsScrubbing(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  function handleBarKeyDown(idx: number, e: ReactKeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = Math.min(dailyTotals.length - 1, idx + 1);
      setSelectedKey(dailyTotals[next].key);
      barRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = Math.max(0, idx - 1);
      setSelectedKey(dailyTotals[prev].key);
      barRefs.current[prev]?.focus();
    }
  }

  function openGoalSheet() {
    setDraftGoal(dailyGoalMinutes);
    setGoalSheetOpen(true);
  }

  function saveGoalSheet() {
    onChangeDailyGoal(draftGoal);
    setGoalSheetOpen(false);
  }

  return (
    <div className="view-panel">
      <header className="screen-header">
        <div className="screen-header__row screen-header__row--actions">
          <h1 className="screen-header__title">Thống kê</h1>
          <button
            type="button"
            className="btn btn--plain header-action-btn"
            onClick={openGoalSheet}
            aria-label={`Chỉnh mục tiêu hàng ngày, hiện tại ${dailyGoalMinutes} phút`}
          >
            <TargetIcon size={18} />
            <span>Mục tiêu · {dailyGoalMinutes}p</span>
          </button>
        </div>
      </header>

      <div className="stats-layout">
        <section className="card" aria-label="Tổng quan 7 ngày">
          <h2 className="stats-summary-headline">
            Trung bình {avgPerDay} phút/ngày · {daysMetGoal}/7 ngày đạt mục tiêu
          </h2>
          <div className="stats-metrics">
            <div className="stat-tile">
              <span className="stat-tile__label">Tổng 7 ngày</span>
              <span className="stat-tile__value">{total7Days}</span>
              <span className="stat-tile__unit">phút</span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile__label">Hôm nay</span>
              <span className="stat-tile__value">{todayMinutes}</span>
              <span className="stat-tile__unit">phút</span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile__label">Chuỗi ngày</span>
              <span className="stat-tile__value">{streak}</span>
              <span className="stat-tile__unit">ngày liên tiếp</span>
            </div>
          </div>
          {bestDay && bestDay.minutes > 0 && (
            <p className="stats-best-day">
              Ngày cao nhất: <strong>{bestDay.fullLabel}</strong> · {bestDay.minutes} phút
            </p>
          )}
        </section>

        <section className="card chart-card" aria-label="Biểu đồ số phút học 7 ngày gần nhất">
          <p className="visually-hidden">
            Biểu đồ cột thể hiện số phút học trong 7 ngày gần nhất, trục ngang từ trái sang
            phải là ngày, trục dọc là phút từ 0 đến {chartMax}, đường nét đứt là mục tiêu{' '}
            {dailyGoalMinutes} phút mỗi ngày.
          </p>

          <div className="chart-header">
            <h2 className="chart-header__day">
              {selectedDay.isToday
                ? `Hôm nay · ${selectedDay.fullLabel}`
                : selectedDay.fullLabel}
            </h2>
            <span className="chart-header__value">
              {selectedDay.minutes} phút · {selectedDay.count} phiên
              {selectedDay.metGoal ? ' · Đạt mục tiêu' : ''}
            </span>
          </div>

          <div className="chart-legend" aria-hidden="true">
            <span className="chart-legend__item">
              <span className="chart-legend__dash" />
              Mục tiêu {dailyGoalMinutes}p/ngày
            </span>
            <span className="chart-legend__item">
              <span className="chart-legend__check">
                <CheckIcon size={9} />
              </span>
              Đạt mục tiêu
            </span>
          </div>

          <div className="bar-chart bar-chart--trailing">
            <div
              ref={plotRef}
              className={`bar-chart__plot${isScrubbing ? ' is-scrubbing' : ''}`}
              role="group"
              aria-label="Chọn hoặc kéo ngang qua các cột ngày để xem chi tiết"
              onPointerDown={handlePlotPointerDown}
              onPointerMove={handlePlotPointerMove}
              onPointerUp={handlePlotPointerUp}
              onPointerCancel={handlePlotPointerUp}
            >
              <div className="bar-chart__gridlines" aria-hidden="true">
                <div className="bar-chart__gridline" />
                <div className="bar-chart__gridline" />
                <div className="bar-chart__gridline" />
              </div>

              {/* Combined mark: dashed daily goal rule line */}
              <div
                className="bar-chart__goal-line"
                aria-hidden="true"
                style={{ bottom: `calc(26px + (100% - 26px) * ${goalPct / 100})` }}
              />

              {/* Scrubbing vertical indicator hairline */}
              <div
                className={`bar-chart__scrub-line${isScrubbing ? ' is-active' : ''}`}
                aria-hidden="true"
                style={{
                  left: `${((selectedIndex + 0.5) / dailyTotals.length) * 100}%`,
                }}
              />

              {dailyTotals.map((day, idx) => {
                const heightPct =
                  day.minutes > 0 ? Math.max(6, (day.minutes / chartMax) * 100) : 0;
                const isSelected = day.key === selectedDay.key;
                return (
                  <button
                    key={day.key}
                    ref={(el) => {
                      barRefs.current[idx] = el;
                    }}
                    type="button"
                    className="bar-col"
                    aria-pressed={isSelected}
                    aria-label={`${day.spokenDate}: ${day.minutes} phút học, ${day.count} phiên hoàn thành, ${
                      day.metGoal
                        ? `đạt mục tiêu ${dailyGoalMinutes} phút`
                        : `chưa đạt mục tiêu ${dailyGoalMinutes} phút`
                    }`}
                    onClick={() => setSelectedKey(day.key)}
                    onKeyDown={(e) => handleBarKeyDown(idx, e)}
                  >
                    <div className="bar-col__track">
                      <div
                        className="bar-col__bar-wrap"
                        style={{ height: day.minutes > 0 ? `${heightPct}%` : '4px' }}
                      >
                        {day.metGoal && (
                          <span className="bar-col__goal-mark" aria-hidden="true">
                            <CheckIcon size={10} />
                          </span>
                        )}
                        <div
                          className={`bar-col__bar${day.minutes === 0 ? ' is-zero' : ''}${
                            day.metGoal ? ' is-goal-met' : ''
                          }`}
                          style={{ animationDelay: `${idx * 35}ms` }}
                        />
                      </div>
                    </div>
                    <span className="bar-col__label">{day.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="bar-chart__yaxis bar-chart__yaxis--trailing" aria-hidden="true">
              <span>{chartMax}p</span>
              <span>{chartMid}p</span>
              <span>0p</span>
            </div>
          </div>

          <p className="chart-hint">Kéo ngang qua biểu đồ hoặc dùng phím ← → để xem từng ngày</p>
        </section>

        {subjectBreakdown.length > 0 && (
          <section className="card subject-card" aria-label="Phân bổ theo môn học trong 7 ngày">
            <h2 className="subject-card__title">Phân bổ theo môn học</h2>
            <div className="subject-list">
              {subjectBreakdown.map((item) => (
                <div key={item.name} className="subject-row">
                  <div className="subject-row__head">
                    <span className="subject-row__name">{item.name}</span>
                    <span className="subject-row__meta">
                      {item.minutes} phút · {item.pct}%
                    </span>
                  </div>
                  <div
                    className="subject-row__track"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.pct}
                    aria-label={`${item.name}: ${item.minutes} phút (${item.pct}%)`}
                  >
                    <div
                      className="subject-row__fill"
                      style={{ width: `${Math.max(4, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="list-section" aria-label="Chi tiết 7 ngày qua">
          <div className="list-section__header">
            <span>Chi tiết 7 ngày qua</span>
          </div>
          <div className="list">
            {[...dailyTotals].reverse().map((day) => (
              <div key={day.key} className="list-row">
                <div className="stats-breakdown-row">
                  <div className="stats-breakdown-row__day">
                    <span
                      className={`stats-breakdown-row__title${day.isToday ? ' is-today' : ''}`}
                    >
                      {day.isToday ? `Hôm nay (${day.fullLabel})` : day.fullLabel}
                    </span>
                    <span className="stats-breakdown-row__sub">
                      {day.count > 0 ? `${day.count} phiên hoàn thành` : 'Chưa có phiên học'}
                      {day.metGoal ? ' · Đạt mục tiêu' : ''}
                    </span>
                  </div>
                  <span className="stats-breakdown-row__mins">{day.minutes} phút</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="about-trigger-wrap">
          <button type="button" className="about-trigger" onClick={onOpenAbout}>
            <InfoIcon size={15} />
            <span>Giới thiệu FocusFlow</span>
          </button>
        </div>
      </div>

      <BottomSheet
        open={goalSheetOpen}
        title="Mục tiêu hàng ngày"
        cancelLabel="Hủy"
        confirmLabel="Lưu"
        onClose={() => setGoalSheetOpen(false)}
        onConfirm={saveGoalSheet}
        initialDetent="medium"
      >
        <div className="editor-stack">
          <div className="goal-display">
            <span className="goal-display__value">{draftGoal}</span>
            <span className="goal-display__unit">phút / ngày</span>
          </div>

          <div className="list" style={{ marginBottom: 0 }}>
            <div className="list-row">
              <span>Điều chỉnh từng 5 phút</span>
              <Stepper
                value={draftGoal}
                min={15}
                max={180}
                step={5}
                shiftStep={25}
                onChange={setDraftGoal}
                decrementLabel="Giảm mục tiêu 5 phút"
                incrementLabel="Tăng mục tiêu 5 phút"
              />
            </div>
          </div>

          <div className="editor-field-group">
            <span className="editor-label">Mức gợi ý nhanh</span>
            <div className="tag-chips" role="group" aria-label="Chọn nhanh mục tiêu phút mỗi ngày">
              {GOAL_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`tag-chip${draftGoal === mins ? ' is-selected' : ''}`}
                  aria-pressed={draftGoal === mins}
                  onClick={() => setDraftGoal(mins)}
                >
                  {mins} phút
                </button>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
