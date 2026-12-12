"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";

type WorkoutRecord = {
  id: string;
  date: string;
  timestamp: number;
  exercise: string;
  weight: number;
  reps: number;
  estimated1RM: number;
};

const DEFAULT_EXERCISES = [
  "ベンチプレス",
  "スクワット",
  "デッドリフト",
  "ショルダープレス",
  "ラットプルダウン",
  "アームカール",
];

const TIMER_PRESETS = [60, 90, 120, 180];

function calc1RM(weight: number, reps: number): number {
  if (reps <= 1) return Math.round(weight * 10) / 10;
  const raw = weight * (1 + reps / 30);
  return Math.round(raw * 10) / 10;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function playBeepSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const beep = (startTime: number, freq: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.18);
    };

    beep(ctx.currentTime, 880);
    beep(ctx.currentTime + 0.22, 1174.66);
  } catch {
    // ignore
  }
}

export default function MuscleTracker() {
  const [records, setRecords] = useState<WorkoutRecord[]>([]);
  const [exercises, setExercises] = useState<string[]>(DEFAULT_EXERCISES);
  const [selectedExercise, setSelectedExercise] = useState<string>("ベンチプレス");
  const [newExercise, setNewExercise] = useState<string>("");
  const [isAddingExercise, setIsAddingExercise] = useState<boolean>(false);

  const [weight, setWeight] = useState<number>(60);
  const [reps, setReps] = useState<number>(10);
  const [todayStr, setTodayStr] = useState<string>("");
  const [graphMode, setGraphMode] = useState<"1rm" | "weight">("1rm");
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  const [restDuration, setRestDuration] = useState<number>(90);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [autoStartTimer, setAutoStartTimer] = useState<boolean>(true);
  const [timerFinishedBanner, setTimerFinishedBanner] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const formattedToday = new Date().toLocaleDateString("ja-JP", {
      month: "numeric",
      day: "numeric",
    });
    setTodayStr(formattedToday);

    const savedRecords = localStorage.getItem("muscle_records");
    const savedExercises = localStorage.getItem("muscle_exercises");
    const savedRestDuration = localStorage.getItem("muscle_rest_duration");

    if (savedRecords) {
      const parsed = JSON.parse(savedRecords);
      const migrated = parsed.map((r: WorkoutRecord) => ({
        ...r,
        timestamp: r.timestamp || Number(r.id) || Date.now(),
        estimated1RM: r.estimated1RM ?? calc1RM(r.weight, r.reps),
      }));
      setRecords(migrated);
    }
    if (savedExercises) setExercises(JSON.parse(savedExercises));
    if (savedRestDuration) setRestDuration(Number(savedRestDuration));
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem("muscle_records", JSON.stringify(records));
  }, [records, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem("muscle_exercises", JSON.stringify(exercises));
  }, [exercises, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem("muscle_rest_duration", String(restDuration));
  }, [restDuration, isLoaded]);

  useEffect(() => {
    if (!isTimerRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          setTimerFinishedBanner(true);
          playBeepSound();
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  const startTimer = (seconds: number = restDuration) => {
    setTimerFinishedBanner(false);
    setTimeLeft(seconds);
    setIsTimerRunning(true);
  };

  const exerciseRecords = useMemo(
    () => records.filter((r) => r.exercise === selectedExercise),
    [records, selectedExercise]
  );

  const lastRecord = exerciseRecords[0];

  const best1RM = useMemo(() => {
    if (exerciseRecords.length === 0) return 0;
    return Math.max(...exerciseRecords.map((r) => r.estimated1RM));
  }, [exerciseRecords]);

  const chartData = useMemo(() => {
    if (exerciseRecords.length === 0) return [];
    const byDate = new Map<
      string,
      { date: string; max1RM: number; maxWeight: number; order: number }
    >();

    const chronological = [...exerciseRecords].reverse();
    chronological.forEach((r, idx) => {
      const existing = byDate.get(r.date);
      if (!existing) {
        byDate.set(r.date, {
          date: r.date,
          max1RM: r.estimated1RM,
          maxWeight: r.weight,
          order: idx,
        });
      } else {
        existing.max1RM = Math.max(existing.max1RM, r.estimated1RM);
        existing.maxWeight = Math.max(existing.maxWeight, r.weight);
      }
    });

    return Array.from(byDate.values()).slice(-10);
  }, [exerciseRecords]);

  const handleSelectExercise = (ex: string) => {
    setSelectedExercise(ex);
    const prev = records.find((r) => r.exercise === ex);
    if (prev) {
      setWeight(prev.weight);
      setReps(prev.reps);
    }
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newExercise.trim();
    if (!trimmed) return;
    if (!exercises.includes(trimmed)) {
      setExercises([...exercises, trimmed]);
    }
    setSelectedExercise(trimmed);
    setNewExercise("");
    setIsAddingExercise(false);
  };

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (weight < 0 || reps <= 0) return;

    const now = new Date();
    const currentToday = now.toLocaleDateString("ja-JP", {
      month: "numeric",
      day: "numeric",
    });

    const newRecord: WorkoutRecord = {
      id: Date.now().toString(),
      date: currentToday,
      timestamp: now.getTime(),
      exercise: selectedExercise,
      weight,
      reps,
      estimated1RM: calc1RM(weight, reps),
    };

    setRecords([newRecord, ...records]);

    if (autoStartTimer) {
      startTimer(restDuration);
    }
  };

  const handleDelete = (id: string) => {
    setRecords(records.filter((r) => r.id !== id));
  };

  const todayRecords = records.filter((r) => r.date === todayStr);
  const todayVolume = todayRecords.reduce(
    (sum, r) => sum + r.weight * r.reps,
    0
  );

  const preview1RM = calc1RM(weight, reps);
  const isNewRecord = preview1RM > best1RM && weight > 0;

  if (!isLoaded) return null;

  const svgWidth = 340;
  const svgHeight = 140;
  const padX = 28;
  const padY = 24;

  const values = chartData.map((d) =>
    graphMode === "1rm" ? d.max1RM : d.maxWeight
  );
  const minVal = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = values.length > 0 ? Math.max(...values) : 100;
  const range = maxVal - minVal || 10;

  const points = chartData.map((d, i) => {
    const val = graphMode === "1rm" ? d.max1RM : d.maxWeight;
    const x =
      chartData.length === 1
        ? svgWidth / 2
        : padX + (i / (chartData.length - 1)) * (svgWidth - padX * 2);
    const y =
      svgHeight - padY - ((val - minVal) / range) * (svgHeight - padY * 2);
    return { x, y, val, date: d.date };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const progressPercent =
    restDuration > 0 ? Math.min(100, (timeLeft / restDuration) * 100) : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-36">
      <header className="bg-slate-900 border-b border-slate-800 px-4 py-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <h1 className="text-lg font-bold tracking-tight text-emerald-400">
            IRON LOG
          </h1>
          <div className="text-right">
            <span className="text-xs text-slate-400 block">本日の総負荷量</span>
            <span className="text-sm font-bold text-white">
              {todayVolume.toLocaleString()} kg
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 pt-6 space-y-6">
        <section className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              トレーニング種目
            </label>
            <button
              type="button"
              onClick={() => setIsAddingExercise(!isAddingExercise)}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
            >
              {isAddingExercise ? "キャンセル" : "＋ 種目を追加"}
            </button>
          </div>

          {isAddingExercise ? (
            <form onSubmit={handleAddExercise} className="flex gap-2">
              <input
                type="text"
                value={newExercise}
                onChange={(e) => setNewExercise(e.target.value)}
                placeholder="例：インクラインダンベルプレス"
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                autoFocus
              />
              <button
                type="submit"
                className="bg-emerald-500 text-slate-950 font-bold px-4 py-2 rounded-xl text-sm hover:bg-emerald-400"
              >
                追加
              </button>
            </form>
          ) : (
            <select
              value={selectedExercise}
              onChange={(e) => handleSelectExercise(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-3 text-base font-semibold focus:outline-none focus:border-emerald-500"
            >
              {exercises.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="bg-slate-800/70 rounded-xl px-3 py-2">
              <span className="text-[11px] text-slate-400 block">
                自己ベスト (推定1RM)
              </span>
              <span className="text-sm font-bold text-emerald-400">
                {best1RM > 0 ? `${best1RM} kg` : "-"}
              </span>
            </div>
            <div className="bg-slate-800/70 rounded-xl px-3 py-2">
              <span className="text-[11px] text-slate-400 block">前回のセット</span>
              <span className="text-sm font-bold text-amber-400">
                {lastRecord
                  ? `${lastRecord.weight}kg × ${lastRecord.reps}回`
                  : "-"}
              </span>
            </div>
          </div>
        </section>

        <form
          onSubmit={handleAddRecord}
          className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-5"
        >
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-300 font-medium">重量 (kg)</span>
              <div className="space-x-1">
                <button
                  type="button"
                  onClick={() => setWeight(Math.max(0, weight - 2.5))}
                  className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold"
                >
                  -2.5
                </button>
                <button
                  type="button"
                  onClick={() => setWeight(weight + 2.5)}
                  className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold"
                >
                  +2.5
                </button>
              </div>
            </div>
            <input
              type="number"
              step="0.5"
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-2xl font-bold text-center focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-300 font-medium">
                回数 (reps)
              </span>
              <div className="space-x-1">
                <button
                  type="button"
                  onClick={() => setReps(Math.max(1, reps - 1))}
                  className="bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-lg text-xs font-bold"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => setReps(reps + 1)}
                  className="bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-lg text-xs font-bold"
                >
                  +1
                </button>
              </div>
            </div>
            <input
              type="number"
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-2xl font-bold text-center focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="bg-slate-800/60 rounded-xl px-4 py-2.5 flex justify-between items-center">
            <span className="text-xs text-slate-400">今回の推定1RM：</span>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold text-white">
                {preview1RM} kg
              </span>
              {isNewRecord && (
                <span className="bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  NEW RECORD!
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-800">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">
                記録後のインターバル設定
              </span>
              <button
                type="button"
                onClick={() => setAutoStartTimer(!autoStartTimer)}
                className={`text-xs px-2.5 py-1 rounded-full font-semibold transition ${
                  autoStartTimer
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                    : "bg-slate-800 text-slate-500"
                }`}
              >
                自動タイマー: {autoStartTimer ? "ON" : "OFF"}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIMER_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setRestDuration(sec)}
                  className={`py-1.5 rounded-lg text-xs font-bold transition ${
                    restDuration === sec
                      ? "bg-slate-700 text-emerald-400 border border-emerald-500/50"
                      : "bg-slate-800/80 text-slate-400 hover:bg-slate-800"
                  }`}
                >
                  {sec}秒
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-extrabold py-3.5 rounded-xl text-base shadow-lg shadow-emerald-500/20 transition"
          >
            このセットを記録する
          </button>
        </form>

        <section className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              成長グラフ（{selectedExercise}）
            </h2>
            <div className="flex bg-slate-800 rounded-lg p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setGraphMode("1rm")}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  graphMode === "1rm"
                    ? "bg-emerald-500 text-slate-950 font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                推定1RM
              </button>
              <button
                type="button"
                onClick={() => setGraphMode("weight")}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  graphMode === "weight"
                    ? "bg-emerald-500 text-slate-950 font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                最大重量
              </button>
            </div>
          </div>

          {chartData.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-dashed border-slate-800">
              記録を追加すると成長グラフが表示されます
            </div>
          ) : (
            <div className="bg-slate-950/60 rounded-xl p-2 border border-slate-800/80">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-36 overflow-visible"
              >
                <line
                  x1={padX}
                  y1={padY}
                  x2={svgWidth - padX}
                  y2={padY}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                />
                <line
                  x1={padX}
                  y1={svgHeight - padY}
                  x2={svgWidth - padX}
                  y2={svgHeight - padY}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                />

                {points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                  />
                )}

                {points.map((p, idx) => (
                  <g key={idx}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="4"
                      fill="#10b981"
                      stroke="#020617"
                      strokeWidth="2"
                    />
                    <text
                      x={p.x}
                      y={p.y - 9}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="10"
                      fontWeight="bold"
                    >
                      {p.val}
                    </text>
                    <text
                      x={p.x}
                      y={svgHeight - 6}
                      textAnchor="middle"
                      fill="#64748b"
                      fontSize="9"
                    >
                      {p.date}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-300 px-1">
            最近のトレーニング履歴（{records.length}セット）
          </h2>

          {records.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
              上のフォームから最初の1セットを記録しましょう！
            </div>
          ) : (
            <ul className="space-y-2">
              {records.map((record) => (
                <li
                  key={record.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex justify-between items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                        {record.date}
                      </span>
                      <span className="font-bold text-sm text-slate-100">
                        {record.exercise}
                      </span>
                    </div>
                    <p className="text-emerald-400 font-bold text-base mt-1">
                      {record.weight} kg × {record.reps} 回
                      <span className="text-xs text-slate-400 font-normal ml-2">
                        (推定1RM: {record.estimated1RM} kg)
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(record.id)}
                    className="text-xs text-slate-500 hover:text-rose-400 px-2 py-1"
                  >
                    削除
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {(isTimerRunning || timeLeft > 0 || timerFinishedBanner) && (
        <div className="fixed bottom-4 left-0 right-0 px-4 z-30">
          <div
            className={`max-w-md mx-auto rounded-2xl border shadow-2xl overflow-hidden transition-colors ${
              timerFinishedBanner
                ? "bg-amber-950/95 border-amber-500"
                : "bg-slate-900/95 border-emerald-500/50 backdrop-blur"
            }`}
          >
            {!timerFinishedBanner && (
              <div className="w-full h-1 bg-slate-800">
                <div
                  className="h-full bg-emerald-400 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            )}

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider block text-slate-400">
                  {timerFinishedBanner ? "REST COMPLETE!" : "INTERVAL REST"}
                </span>
                {timerFinishedBanner ? (
                  <span className="text-base font-extrabold text-amber-400">
                    休憩完了！次のセットへ
                  </span>
                ) : (
                  <span className="text-2xl font-black font-mono text-emerald-400">
                    {formatSeconds(timeLeft)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {!timerFinishedBanner && (
                  <>
                    <button
                      type="button"
                      onClick={() => setTimeLeft((t) => Math.max(0, t - 15))}
                      className="bg-slate-800 hover:bg-slate-700 text-xs font-bold px-2.5 py-2 rounded-lg"
                    >
                      -15s
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeLeft((t) => t + 15)}
                      className="bg-slate-800 hover:bg-slate-700 text-xs font-bold px-2.5 py-2 rounded-lg"
                    >
                      +15s
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsTimerRunning(false);
                    setTimeLeft(0);
                    setTimerFinishedBanner(false);
                  }}
                  className="bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 text-xs font-bold px-3 py-2 rounded-lg"
                >
                  閉じる
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}