"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";

type BodyPart = "胸" | "背中" | "脚" | "肩" | "腕" | "体幹";

interface ExerciseItem {
  name: string;
  part: BodyPart;
}

interface WorkoutSet {
  id: string;
  exercise: string;
  part?: BodyPart;
  weight: number;
  reps: number;
  estimated1RM: number;
  timestamp: number;
  dateStr: string;
}

const DEFAULT_EXERCISES: ExerciseItem[] = [
  { name: "ベンチプレス", part: "胸" },
  { name: "インクラインダンベルプレス", part: "胸" },
  { name: "ダンベルフライ", part: "胸" },
  { name: "デッドリフト", part: "背中" },
  { name: "ラットプルダウン", part: "背中" },
  { name: "ベントオーバーロウ", part: "背中" },
  { name: "スクワット", part: "脚" },
  { name: "レッグプレス", part: "脚" },
  { name: "ルーマニアンデッドリフト", part: "脚" },
  { name: "オーバーヘッドプレス", part: "肩" },
  { name: "サイドレイズ", part: "肩" },
  { name: "バーベルカール", part: "腕" },
  { name: "トライセプスプレスダウン", part: "腕" },
  { name: "アブローラー", part: "体幹" },
];

const BODY_PARTS: ("すべて" | BodyPart)[] = ["すべて", "胸", "背中", "脚", "肩", "腕", "体幹"];

const STORAGE_KEYS = {
  RECORDS: "iron_log_records_v1",
  CUSTOM_EXERCISES: "iron_log_custom_exercises_v2",
  LEGACY_CUSTOM_EXERCISES: "iron_log_custom_exercises_v1",
};

function calc1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function IronLogPage() {
  const [records, setRecords] = useState<WorkoutSet[]>([]);
  const [customExercises, setCustomExercises] = useState<ExerciseItem[]>([]);
  const [selectedPart, setSelectedPart] = useState<"すべて" | BodyPart>("すべて");
  const [selectedExercise, setSelectedExercise] = useState<string>("ベンチプレス");

  const [weight, setWeight] = useState<number>(60);
  const [reps, setReps] = useState<number>(10);

  // カスタム種目追加UI
  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newExercisePart, setNewExercisePart] = useState<BodyPart>("胸");

  // グラフ表示モード
  const [chartMetric, setChartMetric] = useState<"1rm" | "weight">("1rm");

  // インターバルタイマー
  const [timerPreset, setTimerPreset] = useState<number>(90);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [autoTimer, setAutoTimer] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // 初期データ読み込み（旧バージョンデータとも互換維持）
  useEffect(() => {
    try {
      const savedRecords = localStorage.getItem(STORAGE_KEYS.RECORDS);
      if (savedRecords) {
        setRecords(JSON.parse(savedRecords));
      }

      const savedCustomV2 = localStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES);
      if (savedCustomV2) {
        setCustomExercises(JSON.parse(savedCustomV2));
      } else {
        const legacyCustom = localStorage.getItem(STORAGE_KEYS.LEGACY_CUSTOM_EXERCISES);
        if (legacyCustom) {
          const parsedLegacy: string[] = JSON.parse(legacyCustom);
          const migrated: ExerciseItem[] = parsedLegacy.map((name) => ({ name, part: "胸" }));
          setCustomExercises(migrated);
          localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(migrated));
        }
      }
    } catch (e) {
      console.error("Failed to load localStorage", e);
    }
  }, []);

  // 全種目リスト
  const allExercises = useMemo(() => {
    return [...DEFAULT_EXERCISES, ...customExercises];
  }, [customExercises]);

  // 部位で絞り込まれた種目リスト
  const filteredExercises = useMemo(() => {
    if (selectedPart === "すべて") return allExercises;
    return allExercises.filter((item) => item.part === selectedPart);
  }, [allExercises, selectedPart]);

  // 部位タブ切り替え時に種目選択を連動
  const handleSelectPart = (part: "すべて" | BodyPart) => {
    setSelectedPart(part);
    const list = part === "すべて" ? allExercises : allExercises.filter((item) => item.part === part);
    if (list.length > 0 && !list.some((item) => item.name === selectedExercise)) {
      setSelectedExercise(list[0].name);
    }
  };

  // 現在選択中の種目の部位を取得
  const currentExercisePart = useMemo<BodyPart>(() => {
    const found = allExercises.find((item) => item.name === selectedExercise);
    return found ? found.part : "胸";
  }, [allExercises, selectedExercise]);

  // 選択中種目の過去履歴
  const exerciseRecords = useMemo(() => {
    return records
      .filter((r) => r.exercise === selectedExercise)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [records, selectedExercise]);

  // 選択中種目の歴代ベスト1RM
  const best1RM = useMemo(() => {
    if (exerciseRecords.length === 0) return 0;
    return Math.max(...exerciseRecords.map((r) => r.estimated1RM));
  }, [exerciseRecords]);

  // 次回目標重量・回数の自動サジェスト（漸進性過負荷ナビ）
  const nextTargetSuggestion = useMemo(() => {
    if (exerciseRecords.length === 0) {
      return null;
    }

    // 直近トレーニング日の最高1RMセット、または歴代最高1RMセットを基準にする
    const latestDate = exerciseRecords[exerciseRecords.length - 1].dateStr;
    const latestDaySets = exerciseRecords.filter((r) => r.dateStr === latestDate);
    const referenceSet = latestDaySets.reduce((best, cur) =>
      cur.estimated1RM > best.estimated1RM ? cur : best
    );

    const baseWeight = referenceSet.weight;
    const baseReps = referenceSet.reps;

    // 10回以上できていれば重量アップ優先、10回未満なら回数アップ優先
    if (baseReps >= 10) {
      const nextWeight = Math.round((baseWeight + 2.5) * 10) / 10;
      const targetReps = Math.max(6, baseReps - 2);
      return {
        mode: "weight_up" as const,
        badge: "重量ステップアップ推奨",
        referenceText: `直近ベスト: ${baseWeight}kg × ${baseReps}回 (1RM: ${referenceSet.estimated1RM}kg)`,
        recommendedWeight: nextWeight,
        recommendedReps: targetReps,
        headline: `${nextWeight}kg × ${targetReps}〜${targetReps + 2}回`,
        reason: `${baseWeight}kgで${baseReps}回クリア済み。+2.5kg負荷を上げて筋肥大・筋力向上を狙いましょう。`,
        expected1RM: calc1RM(nextWeight, targetReps),
      };
    } else {
      const targetReps = baseReps + 1;
      return {
        mode: "reps_up" as const,
        badge: "レップ数更新推奨",
        referenceText: `直近ベスト: ${baseWeight}kg × ${baseReps}回 (1RM: ${referenceSet.estimated1RM}kg)`,
        recommendedWeight: baseWeight,
        recommendedReps: targetReps,
        headline: `${baseWeight}kg × ${targetReps}〜${baseReps + 2}回`,
        reason: `まずは同じ${baseWeight}kgで前回より+1〜2回多く挙上し、総負荷量（ボリューム）を更新しましょう。`,
        expected1RM: calc1RM(baseWeight, targetReps),
      };
    }
  }, [exerciseRecords]);

  // 種目変更時に直近重量を自動セット
  useEffect(() => {
    if (exerciseRecords.length > 0) {
      const last = exerciseRecords[exerciseRecords.length - 1];
      setWeight(last.weight);
      setReps(last.reps);
    }
  }, [selectedExercise, exerciseRecords]);

  // 通知音（Web Audio API）
  const playBeep = () => {
    try {
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      [0, 0.22].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.18);
      });
    } catch {
      // 音声再生非対応環境は無視
    }
  };

  // タイマーカウントダウン処理
  useEffect(() => {
    if (!isTimerRunning) return;
    if (timeLeft <= 0) {
      setIsTimerRunning(false);
      playBeep();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isTimerRunning, timeLeft]);

  const startTimer = (seconds: number) => {
    setTimeLeft(seconds);
    setIsTimerRunning(true);
  };

  // セット記録保存
  const handleAddSet = () => {
    if (weight <= 0 || reps <= 0) return;

    const est1RM = calc1RM(weight, reps);
    const newRecord: WorkoutSet = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      exercise: selectedExercise,
      part: currentExercisePart,
      weight,
      reps,
      estimated1RM: est1RM,
      timestamp: Date.now(),
      dateStr: getTodayStr(),
    };

    const updated = [...records, newRecord];
    setRecords(updated);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));

    if (autoTimer) {
      startTimer(timerPreset);
    }
  };

  // セット削除
  const handleDeleteSet = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
  };

  // カスタム種目追加
  const handleCreateExercise = () => {
    const trimmed = newExerciseName.trim();
    if (!trimmed) return;
    if (allExercises.some((item) => item.name === trimmed)) {
      setSelectedExercise(trimmed);
      setIsAddingExercise(false);
      setNewExerciseName("");
      return;
    }

    const newItem: ExerciseItem = { name: trimmed, part: newExercisePart };
    const updatedCustom = [...customExercises, newItem];
    setCustomExercises(updatedCustom);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(updatedCustom));

    if (selectedPart !== "すべて" && selectedPart !== newExercisePart) {
      setSelectedPart(newExercisePart);
    }
    setSelectedExercise(trimmed);
    setNewExerciseName("");
    setIsAddingExercise(false);
  };

  // 今日の記録＆ボリューム計算
  const todayStr = getTodayStr();
  const todayRecords = useMemo(() => {
    return records
      .filter((r) => r.dateStr === todayStr)
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [records, todayStr]);

  const todayVolume = useMemo(() => {
    return todayRecords.reduce((sum, r) => sum + r.weight * r.reps, 0);
  }, [todayRecords]);

  // 前回トレーニング日のボリューム
  const previousVolume = useMemo(() => {
    const pastDates = Array.from(
      new Set(records.filter((r) => r.dateStr < todayStr).map((r) => r.dateStr))
    ).sort();
    if (pastDates.length === 0) return 0;
    const lastDate = pastDates[pastDates.length - 1];
    return records
      .filter((r) => r.dateStr === lastDate)
      .reduce((sum, r) => sum + r.weight * r.reps, 0);
  }, [records, todayStr]);

  const volumeDiff = todayVolume - previousVolume;
  const currentEst1RM = calc1RM(weight, reps);
  const isNewPR = currentEst1RM > 0 && currentEst1RM > best1RM;

  // 日別集計データ（SVGグラフ用）
  const chartData = useMemo(() => {
    const byDate: Record<string, { max1RM: number; maxWeight: number }> = {};
    exerciseRecords.forEach((r) => {
      if (!byDate[r.dateStr]) {
        byDate[r.dateStr] = { max1RM: r.estimated1RM, maxWeight: r.weight };
      } else {
        byDate[r.dateStr].max1RM = Math.max(byDate[r.dateStr].max1RM, r.estimated1RM);
        byDate[r.dateStr].maxWeight = Math.max(byDate[r.dateStr].maxWeight, r.weight);
      }
    });

    return Object.entries(byDate)
      .sort(([d1], [d2]) => d1.localeCompare(d2))
      .slice(-10)
      .map(([date, val]) => ({
        date: date.slice(5), // MM-DD
        value: chartMetric === "1rm" ? val.max1RM : val.maxWeight,
      }));
  }, [exerciseRecords, chartMetric]);

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-24 font-sans">
      {/* ヘッダー */}
      <header className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold tracking-wider text-emerald-400">IRON LOG</h1>
          <p className="text-[11px] text-slate-400">漸進性過負荷＆1RM管理</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">本日の総負荷量</div>
          <div className="text-base font-bold text-white">
            {todayVolume.toLocaleString()} <span className="text-xs font-normal text-slate-400">kg</span>
          </div>
          {previousVolume > 0 && (
            <div
              className={`text-[11px] font-semibold ${
                volumeDiff >= 0 ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              前回比 {volumeDiff >= 0 ? `+${volumeDiff.toLocaleString()}` : volumeDiff.toLocaleString()} kg
            </div>
          )}
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* 部位フィルタータブ */}
        <section className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {BODY_PARTS.map((part) => {
            const active = selectedPart === part;
            return (
              <button
                key={part}
                onClick={() => handleSelectPart(part)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? "bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30"
                    : "bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700"
                }`}
              >
                {part}
              </button>
            );
          })}
        </section>

        {/* 種目選択＆カスタム追加 */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">種目を選択</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-400 border border-slate-700">
                {currentExercisePart}
              </span>
            </div>
            <button
              onClick={() => setIsAddingExercise(!isAddingExercise)}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              {isAddingExercise ? "閉じる" : "+ 種目追加"}
            </button>
          </div>

          {isAddingExercise && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex gap-2">
                <select
                  value={newExercisePart}
                  onChange={(e) => setNewExercisePart(e.target.value as BodyPart)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {(["胸", "背中", "脚", "肩", "腕", "体幹"] as BodyPart[]).map((bp) => (
                    <option key={bp} value={bp}>
                      {bp}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newExerciseName}
                  onChange={(e) => setNewExerciseName(e.target.value)}
                  placeholder="種目名を入力 (例: ブルガリアンスクワット)"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={handleCreateExercise}
                className="w-full py-2 bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg hover:bg-emerald-400"
              >
                カスタム種目を保存する
              </button>
            </div>
          )}

          <select
            value={selectedExercise}
            onChange={(e) => setSelectedExercise(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-3 text-base font-bold text-white focus:outline-none focus:border-emerald-500"
          >
            {filteredExercises.map((item) => (
              <option key={item.name} value={item.name}>
                [{item.part}] {item.name}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-slate-400">
              歴代ベスト推定1RM:{" "}
              <strong className="text-emerald-400 text-sm">{best1RM > 0 ? `${best1RM} kg` : "未記録"}</strong>
            </span>
            <span className="text-slate-500">累計 {exerciseRecords.length} セット</span>
          </div>
        </section>

        {/* 次回目標重量・回数の自動サジェストカード */}
        {nextTargetSuggestion && (
          <section className="bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900 border border-emerald-500/40 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full">
                NEXT TARGET｜{nextTargetSuggestion.badge}
              </span>
              <span className="text-[11px] text-slate-400">
                達成時1RM: <strong className="text-white">{nextTargetSuggestion.expected1RM}kg</strong>
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-0.5">
              <div>
                <div className="text-xl font-black text-white tracking-tight">
                  {nextTargetSuggestion.headline}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {nextTargetSuggestion.referenceText}
                </div>
              </div>
              <button
                onClick={() => {
                  setWeight(nextTargetSuggestion.recommendedWeight);
                  setReps(nextTargetSuggestion.recommendedReps);
                }}
                className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 active:scale-95 transition shrink-0"
              >
                目標をセット
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 rounded-lg px-3 py-2 border border-slate-800/80">
              {nextTargetSuggestion.reason}
            </p>
          </section>
        )}

        {/* 重量・回数入力＆セット記録 */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          {/* 重量 */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-400">重量 (kg)</label>
              <div className="flex gap-1.5">
                {[-5, -2.5, +2.5, +5].map((delta) => (
                  <button
                    key={delta}
                    onClick={() => setWeight((w) => Math.max(0, Math.round((w + delta) * 10) / 10))}
                    className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              value={weight}
              onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-2xl font-extrabold text-center text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* 回数 */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-400">回数 (reps)</label>
              <div className="flex gap-1.5">
                {[-2, -1, +1, +2].map((delta) => (
                  <button
                    key={delta}
                    onClick={() => setReps((r) => Math.max(1, r + delta))}
                    className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number"
              inputMode="numeric"
              value={reps}
              onChange={(e) => setReps(parseInt(e.target.value, 10) || 0)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-2xl font-extrabold text-center text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* 推定1RMリアルタイムプレビュー */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs text-slate-400">今回の推定1RM</span>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-white">{currentEst1RM} kg</span>
              {isNewPR && (
                <span className="px-2 py-0.5 text-[10px] font-black bg-amber-400 text-slate-950 rounded-full animate-pulse">
                  NEW PR!
                </span>
              )}
            </div>
          </div>

          {/* インターバルタイマー設定＆記録ボタン */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">インターバル自動タイマー</span>
              <button
                onClick={() => setAutoTimer(!autoTimer)}
                className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                  autoTimer ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-400"
                }`}
              >
                {autoTimer ? "自動ON" : "自動OFF"}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  onClick={() => setTimerPreset(sec)}
                  className={`py-1.5 rounded-lg text-xs font-bold border ${
                    timerPreset === sec
                      ? "bg-slate-800 border-emerald-500 text-emerald-400"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  {sec}秒
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleAddSet}
            className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-black text-base tracking-wide shadow-lg shadow-emerald-500/20 transition"
          >
            セットを記録する
          </button>
        </section>

        {/* インターバルタイマー表示 */}
        {(isTimerRunning || timeLeft > 0) && (
          <section className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-400 font-bold">REST TIMER</div>
              <div className="text-3xl font-black tabular-nums text-white mt-0.5">
                {formatSeconds(timeLeft)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTimeLeft((t) => Math.max(0, t - 15))}
                className="px-2.5 py-2 rounded-lg bg-slate-800 text-xs font-bold text-slate-200"
              >
                -15s
              </button>
              <button
                onClick={() => setTimeLeft((t) => t + 15)}
                className="px-2.5 py-2 rounded-lg bg-slate-800 text-xs font-bold text-slate-200"
              >
                +15s
              </button>
              <button
                onClick={() => {
                  setIsTimerRunning(false);
                  setTimeLeft(0);
                }}
                className="px-3 py-2 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-bold"
              >
                停止
              </button>
            </div>
          </section>
        )}

        {/* 成長グラフ（SVG） */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-300">成長推移 ({selectedExercise})</h2>
            <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
              <button
                onClick={() => setChartMetric("1rm")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                  chartMetric === "1rm" ? "bg-emerald-500 text-slate-950" : "text-slate-400"
                }`}
              >
                推定1RM
              </button>
              <button
                onClick={() => setChartMetric("weight")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                  chartMetric === "weight" ? "bg-emerald-500 text-slate-950" : "text-slate-400"
                }`}
              >
                最大重量
              </button>
            </div>
          </div>

          {chartData.length < 2 ? (
            <div className="h-32 flex items-center justify-center text-xs text-slate-500 bg-slate-950 rounded-xl border border-slate-800/60">
              2日以上の記録がたまると成長グラフが表示されます
            </div>
          ) : (
            <div className="bg-slate-950 rounded-xl p-3 border border-slate-800/60">
              <svg viewBox="0 0 320 120" className="w-full h-32 overflow-visible">
                {(() => {
                  const vals = chartData.map((d) => d.value);
                  const minVal = Math.min(...vals) * 0.95;
                  const maxVal = Math.max(...vals) * 1.03;
                  const range = maxVal - minVal || 1;

                  const points = chartData.map((d, idx) => {
                    const x = 24 + (idx / (chartData.length - 1)) * 272;
                    const y = 95 - ((d.value - minVal) / range) * 70;
                    return { x, y, ...d };
                  });

                  const polylineStr = points.map((p) => `${p.x},${p.y}`).join(" ");

                  return (
                    <>
                      <polyline
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={polylineStr}
                      />
                      {points.map((p, i) => (
                        <g key={i}>
                          <circle cx={p.x} cy={p.y} r="4" fill="#10b981" />
                          <text
                            x={p.x}
                            y={p.y - 8}
                            textAnchor="middle"
                            fill="#e2e8f0"
                            fontSize="9"
                            fontWeight="bold"
                          >
                            {p.value}
                          </text>
                          <text x={p.x} y="114" textAnchor="middle" fill="#64748b" fontSize="8">
                            {p.date}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
          )}
        </section>

        {/* 本日のセット履歴 */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-300">本日のセット履歴 ({todayRecords.length}セット)</h2>
            <span className="text-[11px] text-slate-500">{todayStr}</span>
          </div>

          {todayRecords.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">まだ本日の記録はありません</p>
          ) : (
            <div className="space-y-2">
              {todayRecords.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      {item.part && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400">
                          {item.part}
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-200">{item.exercise}</span>
                    </div>
                    <div className="text-sm font-extrabold text-white mt-0.5">
                      {item.weight} kg × {item.reps} 回{" "}
                      <span className="text-xs font-normal text-emerald-400 ml-1">
                        (1RM: {item.estimated1RM}kg)
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteSet(item.id)}
                    className="text-xs text-slate-500 hover:text-rose-400 px-2 py-1"
                  >
                    削除
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}