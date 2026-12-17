"use client";

import React, { useState, useEffect, useMemo } from "react";
import { INITIAL_EXERCISES, ExerciseMaster } from "./exercises";
import {
  WorkoutRecord,
  WeightEntry,
  SessionMeta,
  WorkoutSummaryModal,
  ReportView,
} from "./AnalyticsViews";

// ==========================================
// 収益化・解除コード設定
// ==========================================
const PRO_PURCHASE_URL = "https://note.com/fresh_zebra1753/n/n04c3034e4d78";
const VALID_UNLOCK_CODES = ["IRONPRO2026", "MUSCLE980", "VIP777"];

interface Routine {
  id: string;
  name: string;
  exerciseIds: string[];
}

export default function IronLogPage() {
  // 画面タブ（記録 / レポート）
  const [activeTab, setActiveTab] = useState<"workout" | "report">("workout");

  // 基本データ・PRO状態
  const [isPro, setIsPro] = useState(false);
  const [records, setRecords] = useState<WorkoutRecord[]>([]);
  const [todayStr, setTodayStr] = useState<string>("");
  const [customExercises, setCustomExercises] = useState<ExerciseMaster[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightEntry[]>([]);
  const [sessionMeta, setSessionMeta] = useState<SessionMeta>({});

  // 選択中の種目・検索状態
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("bench-press");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBodyPart, setSelectedBodyPart] = useState<string>("すべて");

  // 入力値（直接テンキー入力に対応）
  const [weightInput, setWeightInput] = useState<string>("60");
  const [repsInput, setRepsInput] = useState<string>("10");

  // アクティブなルーティン進行状態
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);
  const [completedInSession, setCompletedInSession] = useState<string[]>([]);

  // 左上のレスト経過ストップウォッチ（秒）
  const [restSeconds, setRestSeconds] = useState<number>(0);
  const [isResting, setIsResting] = useState<boolean>(false);

  // トースト通知
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // モーダル類
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [lastFinishedMinutes, setLastFinishedMinutes] = useState<number>(30);

  const [showProModal, setShowProModal] = useState(false);
  const [unlockCodeInput, setUnlockCodeInput] = useState("");
  const [unlockError, setUnlockError] = useState("");

  const [showRoutineBuilder, setShowRoutineBuilder] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState("");
  const [newRoutineSelectedIds, setNewRoutineSelectedIds] = useState<string[]>([]);
  const [builderSearch, setBuilderSearch] = useState("");

  const [showCustomExModal, setShowCustomExModal] = useState(false);
  const [customExName, setCustomExName] = useState("");
  const [customExPart, setCustomExPart] = useState<ExerciseMaster["bodyPart"]>("胸");

  // 初期データ読み込み（クライアント側のみで日付を確定）
  useEffect(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    setTodayStr(`${yyyy}-${mm}-${dd}`);

    const savedPro = localStorage.getItem("ironlog_pro_v1");
    if (savedPro === "true") setIsPro(true);

    const savedRecords = localStorage.getItem("ironlog_records_v1");
    if (savedRecords) {
      try {
        setRecords(JSON.parse(savedRecords));
      } catch (e) {
        console.error(e);
      }
    }

    const savedCustom = localStorage.getItem("ironlog_custom_ex_v1");
    if (savedCustom) {
      try {
        setCustomExercises(JSON.parse(savedCustom));
      } catch (e) {
        console.error(e);
      }
    }

    const savedRoutines = localStorage.getItem("ironlog_routines_v1");
    if (savedRoutines) {
      try {
        setRoutines(JSON.parse(savedRoutines));
      } catch (e) {
        console.error(e);
      }
    }

    const savedWeights = localStorage.getItem("ironlog_weights_v1");
    if (savedWeights) {
      try {
        setWeightLogs(JSON.parse(savedWeights));
      } catch (e) {
        console.error(e);
      }
    }

    const savedMeta = localStorage.getItem("ironlog_session_meta_v1");
    if (savedMeta) {
      try {
        setSessionMeta(JSON.parse(savedMeta));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // レスト経過ストップウォッチのカウントアップ処理
  useEffect(() => {
    if (!isResting) return;
    const timer = setInterval(() => {
      setRestSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isResting]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const allExercises = useMemo(() => {
    return [...customExercises, ...INITIAL_EXERCISES];
  }, [customExercises]);

  const currentExercise = useMemo(() => {
    return allExercises.find((e) => e.id === selectedExerciseId) || allExercises[0];
  }, [allExercises, selectedExerciseId]);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allExercises.filter((ex) => {
      const matchPart = selectedBodyPart === "すべて" || ex.bodyPart === selectedBodyPart;
      if (!matchPart) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.bodyPart.toLowerCase().includes(q) ||
        ex.keywords.toLowerCase().includes(q)
      );
    });
  }, [allExercises, searchQuery, selectedBodyPart]);

  // 今日のセット履歴＆直近の前回トレーニング日の全セット履歴
  const { todaySets, allTodayRecords, lastSessionDate, lastSessionSets, best1RM } = useMemo(() => {
    if (!todayStr) {
      return {
        todaySets: [],
        allTodayRecords: [],
        lastSessionDate: null,
        lastSessionSets: [],
        best1RM: 0,
      };
    }
    const allToday = records.filter((r) => r.date === todayStr);
    const exRecords = records.filter((r) => r.exerciseId === currentExercise.id);

    const todayList = exRecords.filter((r) => r.date === todayStr);
    const pastList = exRecords.filter((r) => r.date !== todayStr);

    let prevDate: string | null = null;
    let prevSets: WorkoutRecord[] = [];
    if (pastList.length > 0) {
      const sortedDates = Array.from(new Set(pastList.map((r) => r.date))).sort().reverse();
      prevDate = sortedDates[0];
      prevSets = pastList.filter((r) => r.date === prevDate);
    }

    const max1RM = exRecords.reduce((max, r) => (r.estimated1RM > max ? r.estimated1RM : max), 0);

    return {
      todaySets: todayList,
      allTodayRecords: allToday,
      lastSessionDate: prevDate,
      lastSessionSets: prevSets,
      best1RM: max1RM,
    };
  }, [records, currentExercise.id, todayStr]);

  // 漸進性過負荷（次回目標サジェスト）計算
  const suggestedTarget = useMemo(() => {
    const isUnlocked = isPro || currentExercise.id === "bench-press";
    if (!isUnlocked) return null;

    if (lastSessionSets.length === 0) {
      return {
        weight: currentExercise.defaultWeight,
        reps: currentExercise.defaultReps,
        reason: "初回基準値からスタートしましょう",
      };
    }

    const topSet = [...lastSessionSets].sort((a, b) => b.estimated1RM - a.estimated1RM)[0];
    if (topSet.reps >= 10) {
      return {
        weight: topSet.weight + 2.5,
        reps: 8,
        reason: `前回 ${topSet.weight}kg×${topSet.reps}回 クリア → +2.5kg に挑戦！`,
      };
    }
    return {
      weight: topSet.weight,
      reps: topSet.reps + 1,
      reason: `前回 ${topSet.weight}kg×${topSet.reps}回 → まずは +1回 更新を狙おう！`,
    };
  }, [isPro, currentExercise, lastSessionSets]);

  const handleSelectExercise = (exId: string) => {
    setSelectedExerciseId(exId);
    const targetEx = allExercises.find((e) => e.id === exId);
    if (!targetEx) return;

    const exRecords = records.filter((r) => r.exerciseId === exId);
    const todayEx = todayStr ? exRecords.filter((r) => r.date === todayStr) : [];

    if (todayEx.length > 0) {
      const latest = todayEx[todayEx.length - 1];
      setWeightInput(String(latest.weight));
      setRepsInput(String(latest.reps));
    } else if (exRecords.length > 0) {
      const sortedDates = Array.from(new Set(exRecords.map((r) => r.date))).sort().reverse();
      const lastDaySets = exRecords.filter((r) => r.date === sortedDates[0]);
      setWeightInput(String(lastDaySets[0].weight));
      setRepsInput(String(lastDaySets[0].reps));
    } else {
      setWeightInput(String(targetEx.defaultWeight));
      setRepsInput(String(targetEx.defaultReps));
    }
  };

  const adjustWeight = (delta: number) => {
    const current = parseFloat(weightInput) || 0;
    const next = Math.max(0, Math.round((current + delta) * 100) / 100);
    setWeightInput(String(next));
  };

  const adjustReps = (delta: number) => {
    const current = parseInt(repsInput, 10) || 0;
    const next = Math.max(1, current + delta);
    setRepsInput(String(next));
  };

  // セット記録アクション
  const handleRecordSet = () => {
    const w = parseFloat(weightInput);
    const r = parseInt(repsInput, 10);

    if (isNaN(w) || w < 0 || isNaN(r) || r <= 0) {
      triggerToast("⚠️ 重量と回数を正しく入力してください");
      return;
    }

    const activeDate = todayStr || new Date().toISOString().split("T")[0];
    const est1RM = w === 0 ? r : Math.round(w * (1 + r / 30) * 10) / 10;
    const isNewPR = est1RM > best1RM && best1RM > 0;

    const newRecord: WorkoutRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: activeDate,
      exerciseId: currentExercise.id,
      exerciseName: currentExercise.name,
      weight: w,
      reps: r,
      estimated1RM: est1RM,
      isPR: isNewPR,
    };

    const updatedRecords = [...records, newRecord];
    setRecords(updatedRecords);
    localStorage.setItem("ironlog_records_v1", JSON.stringify(updatedRecords));

    // 本日の開始時刻が未記録なら現在時刻を保存（所要時間計測用）
    if (!sessionMeta[activeDate]?.startTime) {
      const updatedMeta: SessionMeta = {
        ...sessionMeta,
        [activeDate]: { ...sessionMeta[activeDate], startTime: Date.now() },
      };
      setSessionMeta(updatedMeta);
      localStorage.setItem("ironlog_session_meta_v1", JSON.stringify(updatedMeta));
    }

    if (activeRoutineId && !completedInSession.includes(currentExercise.id)) {
      setCompletedInSession((prev) => [...prev, currentExercise.id]);
    }

    setRestSeconds(0);
    setIsResting(true);

    if (isNewPR) {
      triggerToast(`🔥 自己ベスト更新！ ${w}kg × ${r}回（推定1RM: ${est1RM}kg）`);
    } else {
      triggerToast(`✅ 記録完了：${w}kg × ${r}回（次のセットへ自動コピー済）`);
    }
  };

  // 「終了しました」完了サマリー起動
  const handleFinishWorkout = () => {
    const activeDate = todayStr || new Date().toISOString().split("T")[0];
    if (allTodayRecords.length === 0) {
      triggerToast("⚠️ まずは1セット以上記録してから終了してください");
      return;
    }

    const start = sessionMeta[activeDate]?.startTime;
    const mins = start
      ? Math.max(5, Math.round((Date.now() - start) / 60000))
      : allTodayRecords.length * 3;

    const updatedMeta: SessionMeta = {
      ...sessionMeta,
      [activeDate]: { ...sessionMeta[activeDate], durationMinutes: mins },
    };
    setSessionMeta(updatedMeta);
    localStorage.setItem("ironlog_session_meta_v1", JSON.stringify(updatedMeta));

    setIsResting(false);
    setLastFinishedMinutes(mins);
    setShowSummaryModal(true);
  };

  const handleDeleteRecord = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    localStorage.setItem("ironlog_records_v1", JSON.stringify(updated));
    triggerToast("🗑️ セットを削除しました");
  };

  const handleSaveRoutine = () => {
    if (!newRoutineName.trim()) {
      triggerToast("⚠️ ルーティン名を入力してください");
      return;
    }
    if (newRoutineSelectedIds.length === 0) {
      triggerToast("⚠️ 種目を1つ以上選択してください");
      return;
    }
    if (!isPro && routines.length >= 1) {
      setShowRoutineBuilder(false);
      setShowProModal(true);
      return;
    }

    const created: Routine = {
      id: `routine-${Date.now()}`,
      name: newRoutineName.trim(),
      exerciseIds: newRoutineSelectedIds,
    };

    const updated = [...routines, created];
    setRoutines(updated);
    localStorage.setItem("ironlog_routines_v1", JSON.stringify(updated));

    setActiveRoutineId(created.id);
    setCompletedInSession([]);
    handleSelectExercise(created.exerciseIds[0]);

    setNewRoutineName("");
    setNewRoutineSelectedIds([]);
    setShowRoutineBuilder(false);
    triggerToast(`📋 ルーティン「${created.name}」を保存しました`);
  };

  const handleActivateRoutine = (routine: Routine) => {
    setActiveRoutineId(routine.id);
    setCompletedInSession([]);
    if (routine.exerciseIds.length > 0) {
      handleSelectExercise(routine.exerciseIds[0]);
    }
    triggerToast(`🏋️ 「${routine.name}」を開始しました`);
  };

  const handleDeleteRoutine = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = routines.filter((r) => r.id !== id);
    setRoutines(updated);
    localStorage.setItem("ironlog_routines_v1", JSON.stringify(updated));
    if (activeRoutineId === id) {
      setActiveRoutineId(null);
      setCompletedInSession([]);
    }
    triggerToast("🗑️ ルーティンを削除しました");
  };

  const handleAddCustomExercise = () => {
    if (!customExName.trim()) {
      triggerToast("⚠️ 種目名を入力してください");
      return;
    }
    if (!isPro && customExercises.length >= 2) {
      setShowCustomExModal(false);
      setShowProModal(true);
      return;
    }

    const newEx: ExerciseMaster = {
      id: `custom-${Date.now()}`,
      name: customExName.trim(),
      bodyPart: customExPart,
      keywords: `${customExName.trim()} ${customExPart} カスタム`,
      defaultWeight: 20,
      defaultReps: 10,
      isCustom: true,
    };

    const updated = [newEx, ...customExercises];
    setCustomExercises(updated);
    localStorage.setItem("ironlog_custom_ex_v1", JSON.stringify(updated));
    setSelectedExerciseId(newEx.id);
    setWeightInput("20");
    setRepsInput("10");
    setCustomExName("");
    setShowCustomExModal(false);
    triggerToast(`✨ オリジナル種目「${newEx.name}」を追加しました`);
  };

  const handleAddWeightLog = (w: number) => {
    const activeDate = todayStr || new Date().toISOString().split("T")[0];
    const filtered = weightLogs.filter((entry) => entry.date !== activeDate);
    const updated = [...filtered, { date: activeDate, weight: w }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    setWeightLogs(updated);
    localStorage.setItem("ironlog_weights_v1", JSON.stringify(updated));
    triggerToast(`⚖️ 体重 ${w}kg を記録しました`);
  };

  const handleUnlockPro = () => {
    const code = unlockCodeInput.trim().toUpperCase();
    if (VALID_UNLOCK_CODES.includes(code)) {
      setIsPro(true);
      localStorage.setItem("ironlog_pro_v1", "true");
      setShowProModal(false);
      setUnlockError("");
      triggerToast("👑 IRON LOG PRO が解放されました！");
    } else {
      setUnlockError("解除コードが正しくありません。note記事内のコードをご確認ください。");
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const activeRoutine = routines.find((r) => r.id === activeRoutineId) || null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-28 font-sans">
      {/* トースト通知 */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-full shadow-lg border border-emerald-400/40 whitespace-nowrap">
          {toastMessage}
        </div>
      )}

      {/* ヘッダー：左上にレスト経過ストップウォッチ */}
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800 px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (isResting) {
                  setIsResting(false);
                  setRestSeconds(0);
                } else {
                  setRestSeconds(0);
                  setIsResting(true);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition ${
                isResting
                  ? "bg-emerald-950/80 border-emerald-500 text-emerald-400 animate-pulse"
                  : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200"
              }`}
              title="タップでレストタイマー開始/リセット"
            >
              <span>⏱️ REST</span>
              <span className="text-sm">{formatTime(restSeconds)}</span>
            </button>
          </div>

          <div className="text-center">
            <h1 className="text-base sm:text-lg font-black tracking-wider text-white">
              IRON <span className="text-emerald-400">LOG</span>
            </h1>
          </div>

          <div>
            {isPro ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-bold">
                👑 PRO
              </span>
            ) : (
              <button
                onClick={() => setShowProModal(true)}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 text-xs font-black shadow hover:opacity-90 transition"
              >
                PRO解放
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-4">
        {activeTab === "report" ? (
          <ReportView
            todayStr={todayStr}
            records={records}
            sessionMeta={sessionMeta}
            weightLogs={weightLogs}
            onAddWeightLog={handleAddWeightLog}
            isPro={isPro}
            onOpenPro={() => setShowProModal(true)}
            onToast={triggerToast}
          />
        ) : (
          <div className="space-y-5">
            {/* 1. マイ・ルーティーンバー */}
            <section className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-bold text-zinc-400 tracking-wide">
                  📋 マイ・ルーティーン {isPro ? "(無制限)" : `(無料枠 ${routines.length}/1)`}
                </span>
                <button
                  onClick={() => {
                    if (!isPro && routines.length >= 1) {
                      setShowProModal(true);
                    } else {
                      setNewRoutineName("");
                      setNewRoutineSelectedIds([currentExercise.id]);
                      setShowRoutineBuilder(true);
                    }
                  }}
                  className="text-xs font-bold text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded bg-emerald-950/60 border border-emerald-700/50"
                >
                  ＋ 新規ルーティーン作成
                </button>
              </div>

              {routines.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  「胸・三頭の日」「背中の日」など好きな名前でメニューを保存し、順番に消化できます。
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {routines.map((rt) => {
                    const isActive = rt.id === activeRoutineId;
                    return (
                      <div
                        key={rt.id}
                        onClick={() => handleActivateRoutine(rt)}
                        className={`cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                          isActive
                            ? "bg-emerald-600 text-white border-emerald-400 shadow"
                            : "bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-zinc-500"
                        }`}
                      >
                        <span>{rt.name}</span>
                        <span className="opacity-75">({rt.exerciseIds.length}種目)</span>
                        <button
                          onClick={(e) => handleDeleteRoutine(rt.id, e)}
                          className="ml-1 text-zinc-400 hover:text-red-300"
                          title="削除"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* アクティブルーティーン進行バナー */}
              {activeRoutine && (
                <div className="mt-3 pt-3 border-t border-zinc-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
                    <span>進行中：{activeRoutine.name}</span>
                    <button
                      onClick={() => {
                        setActiveRoutineId(null);
                        setCompletedInSession([]);
                      }}
                      className="text-zinc-500 hover:text-zinc-300 underline"
                    >
                      解除
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {activeRoutine.exerciseIds.map((exId, idx) => {
                      const exObj = allExercises.find((e) => e.id === exId);
                      if (!exObj) return null;
                      const isDone = completedInSession.includes(exId);
                      const isCurrent = exId === currentExercise.id;

                      return (
                        <button
                          key={`${exId}-${idx}`}
                          onClick={() => handleSelectExercise(exId)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-bold border transition ${
                            isDone
                              ? "bg-emerald-600/25 border-emerald-500 text-emerald-300"
                              : isCurrent
                              ? "bg-zinc-800 border-zinc-400 text-white"
                              : "bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:bg-zinc-800/60"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black ${
                                isDone
                                  ? "bg-emerald-500 text-zinc-950"
                                  : "bg-zinc-800 text-zinc-400 border border-zinc-600"
                              }`}
                            >
                              {isDone ? "✓" : idx + 1}
                            </span>
                            <span>{exObj.name}</span>
                          </div>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-400">
                            {exObj.bodyPart}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* 2. 種目検索＆部位フィルター */}
            <section className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-400">
                  🔍 種目検索（種目名・部位で絞り込み）
                </label>
                <button
                  onClick={() => setShowCustomExModal(true)}
                  className="text-xs text-zinc-300 hover:text-white underline"
                >
                  ＋ オリジナル種目追加
                </button>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="例：ベンチ、ラット、スクワット、胸..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {["すべて", "胸", "背中", "脚", "肩", "腕", "体幹"].map((part) => (
                  <button
                    key={part}
                    onClick={() => setSelectedBodyPart(part)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                      selectedBodyPart === part
                        ? "bg-emerald-500 text-zinc-950"
                        : "bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {part}
                  </button>
                ))}
              </div>

              <select
                value={currentExercise.id}
                onChange={(e) => handleSelectExercise(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
              >
                {filteredExercises.length === 0 ? (
                  <option value={currentExercise.id}>該当する種目がありません</option>
                ) : (
                  filteredExercises.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      [{ex.bodyPart}] {ex.name}
                    </option>
                  ))
                )}
              </select>
            </section>

            {/* 3. 前回の全セット履歴＆次回目標サジェスト＆テンキー入力 */}
            <section className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 mr-2">
                    {currentExercise.bodyPart}
                  </span>
                  <h2 className="inline text-base sm:text-lg font-black text-white">
                    {currentExercise.name}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-zinc-400">歴代ベスト1RM</div>
                  <div className="text-sm font-black text-amber-400">
                    {best1RM > 0 ? `${best1RM} kg` : "---"}
                  </div>
                </div>
              </div>

              {/* 前回の全セット履歴表示 */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3">
                <div className="text-xs font-bold text-zinc-400 mb-1.5">
                  📅 前回の記録 {lastSessionDate ? `(${lastSessionDate})` : ""}
                </div>
                {lastSessionSets.length === 0 ? (
                  <p className="text-xs text-zinc-500">まだ過去のトレーニング履歴がありません</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {lastSessionSets.map((s, idx) => (
                      <span
                        key={s.id}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-mono text-zinc-200"
                      >
                        <span className="text-zinc-500 mr-1">{idx + 1}set:</span>
                        <strong className="text-white">{s.weight}kg</strong>×{s.reps}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 次回目標サジェスト */}
              {suggestedTarget ? (
                <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-400">
                      🎯 今日狙うべきクリア目標
                    </div>
                    <div className="text-sm font-black text-white mt-0.5">
                      {suggestedTarget.weight} kg × {suggestedTarget.reps} 回
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{suggestedTarget.reason}</div>
                  </div>
                  <button
                    onClick={() => {
                      setWeightInput(String(suggestedTarget.weight));
                      setRepsInput(String(suggestedTarget.reps));
                      triggerToast("🎯 目標値を入力欄にセットしました");
                    }}
                    className="px-3 py-2 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-black whitespace-nowrap hover:bg-emerald-400"
                  >
                    目標をセット
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => setShowProModal(true)}
                  className="cursor-pointer bg-zinc-950/80 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between"
                >
                  <div className="text-xs text-zinc-400">
                    🔒 <strong className="text-amber-300">PRO版</strong> で全種目の「次回目標重量・回数」を自動提案
                  </div>
                  <span className="text-xs font-bold text-amber-400">解放 →</span>
                </div>
              )}

              {/* 重量・回数の直接テンキー入力 */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-center">
                  <div className="text-xs font-bold text-zinc-400 mb-1">重量 (kg)</div>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className="w-full text-center text-2xl sm:text-3xl font-black text-white bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 focus:outline-none focus:border-emerald-500"
                  />
                  <div className="grid grid-cols-4 gap-1 mt-2">
                    {[-5, -2.5, 2.5, 5].map((d) => (
                      <button
                        key={d}
                        onClick={() => adjustWeight(d)}
                        className="py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-center">
                  <div className="text-xs font-bold text-zinc-400 mb-1">回数 (reps)</div>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={repsInput}
                    onChange={(e) => setRepsInput(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className="w-full text-center text-2xl sm:text-3xl font-black text-white bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 focus:outline-none focus:border-emerald-500"
                  />
                  <div className="grid grid-cols-4 gap-1 mt-2">
                    {[-2, -1, 1, 2].map((d) => (
                      <button
                        key={d}
                        onClick={() => adjustReps(d)}
                        className="py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={handleRecordSet}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-black text-base shadow-lg shadow-emerald-500/20 transition"
              >
                ＋ 次のセットを記録（{weightInput || 0}kg × {repsInput || 0}回）
              </button>
            </section>

            {/* 4. 本日の記録一覧＆「終了しました」ボタン */}
            <section className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-zinc-400">
                  🔥 本日のセット履歴（{currentExercise.name}）
                </h3>
                <span className="text-xs font-bold text-emerald-400">
                  計 {todaySets.length} セット（本日全種目 {allTodayRecords.length} セット）
                </span>
              </div>

              {todaySets.length === 0 ? (
                <p className="text-xs text-zinc-500 py-1">
                  まだこの種目の今日の記録はありません。
                </p>
              ) : (
                <div className="space-y-2">
                  {todaySets.map((set, index) => (
                    <div
                      key={set.id}
                      className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-black text-zinc-500">SET {index + 1}</span>
                        <span className="text-sm font-black text-white">
                          {set.weight} kg × {set.reps} 回
                        </span>
                        {set.isPR && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-black">
                            PR更新
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-zinc-400">1RM: {set.estimated1RM}kg</span>
                        <button
                          onClick={() => handleDeleteRecord(set.id)}
                          className="text-xs text-zinc-500 hover:text-red-400"
                        >
                          削除
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 終了しましたボタン（完了サマリー＆LIFETIME IRON＆筋肉ヒートマップへ） */}
              <button
                onClick={handleFinishWorkout}
                className="w-full py-3.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-black text-sm tracking-wide shadow transition flex items-center justify-center gap-2"
              >
                <span>🏁 終了しました（完了サマリー・筋肉図を見る）</span>
              </button>
            </section>
          </div>
        )}
      </main>

      {/* 下部タブナビゲーションバー */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-zinc-950/95 backdrop-blur border-t border-zinc-800">
        <div className="max-w-xl mx-auto grid grid-cols-2">
          <button
            onClick={() => setActiveTab("workout")}
            className={`py-3 flex flex-col items-center justify-center text-xs font-black transition ${
              activeTab === "workout" ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <span className="text-base mb-0.5">🏋️</span>
            <span>記録・ルーティン</span>
          </button>
          <button
            onClick={() => setActiveTab("report")}
            className={`py-3 flex flex-col items-center justify-center text-xs font-black transition ${
              activeTab === "report" ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <span className="text-base mb-0.5">📊</span>
            <span>レポート・カレンダー</span>
          </button>
        </div>
      </nav>

      {/* 完了サマリーモーダル */}
      {showSummaryModal && (
        <WorkoutSummaryModal
          todayStr={todayStr}
          records={records}
          allExercises={allExercises}
          durationMinutes={lastFinishedMinutes}
          isPro={isPro}
          onClose={() => setShowSummaryModal(false)}
          onOpenPro={() => {
            setShowSummaryModal(false);
            setShowProModal(true);
          }}
          onToast={triggerToast}
        />
      )}

      {/* ルーティン作成モーダル */}
      {showRoutineBuilder && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-5 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">📋 新しいルーティーンを作成</h3>
              <button
                onClick={() => setShowRoutineBuilder(false)}
                className="text-zinc-400 hover:text-white text-lg"
              >
                ×
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1">
                ルーティーン名（自由に入力）
              </label>
              <input
                type="text"
                value={newRoutineName}
                onChange={(e) => setNewRoutineName(e.target.value)}
                placeholder="例：胸・三頭の日 / PUSH DAY"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              <label className="block text-xs font-bold text-zinc-400">
                含める種目を選択（{newRoutineSelectedIds.length}種目選択中）
              </label>
              <input
                type="text"
                value={builderSearch}
                onChange={(e) => setBuilderSearch(e.target.value)}
                placeholder="種目名や部位で検索..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                {allExercises
                  .filter(
                    (ex) =>
                      !builderSearch.trim() ||
                      ex.name.toLowerCase().includes(builderSearch.toLowerCase()) ||
                      ex.bodyPart.includes(builderSearch)
                  )
                  .map((ex) => {
                    const checked = newRoutineSelectedIds.includes(ex.id);
                    return (
                      <div
                        key={ex.id}
                        onClick={() => {
                          setNewRoutineSelectedIds((prev) =>
                            checked ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
                          );
                        }}
                        className={`cursor-pointer flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold border ${
                          checked
                            ? "bg-emerald-950/60 border-emerald-500 text-emerald-300"
                            : "bg-zinc-950 border-zinc-800 text-zinc-300"
                        }`}
                      >
                        <span>
                          [{ex.bodyPart}] {ex.name}
                        </span>
                        <span>{checked ? "✓ 選択済" : "＋"}</span>
                      </div>
                    );
                  })}
              </div>
            </div>

            <button
              onClick={handleSaveRoutine}
              className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-black text-sm hover:bg-emerald-400"
            >
              この内容でルーティーンを保存
            </button>
          </div>
        </div>
      )}

      {/* オリジナル種目追加モーダル */}
      {showCustomExModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">＋ オリジナル種目を追加</h3>
              <button
                onClick={() => setShowCustomExModal(false)}
                className="text-zinc-400 hover:text-white text-lg"
              >
                ×
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1">部位</label>
              <select
                value={customExPart}
                onChange={(e) => setCustomExPart(e.target.value as ExerciseMaster["bodyPart"])}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              >
                {["胸", "背中", "脚", "肩", "腕", "体幹"].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1">種目名</label>
              <input
                type="text"
                value={customExName}
                onChange={(e) => setCustomExName(e.target.value)}
                placeholder="例：スミスマシン・インクラインプレス"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              onClick={handleAddCustomExercise}
              className="w-full py-3 rounded-xl bg-emerald-500 text-zinc-950 font-black text-sm"
            >
              種目を登録する
            </button>
          </div>
        </div>
      )}

      {/* PRO版アップグレードモーダル */}
      {showProModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-amber-400">👑 IRON LOG PRO（買い切り）</h3>
              <button
                onClick={() => setShowProModal(false)}
                className="text-zinc-400 hover:text-white text-lg"
              >
                ×
              </button>
            </div>

            <ul className="text-xs sm:text-sm text-zinc-200 space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
              <li>✅ 全50種目以上で「次回狙うべき重量・回数」を自動サジェスト</li>
              <li>✅ マイ・ルーティーン保存が無制限（胸・背中・脚など分割法対応）</li>
              <li>✅ オリジナル種目の追加が無制限</li>
              <li>✅ 1週間平均チャート・全期間の体重推移グラフ＆過去カレンダー解放</li>
              <li>✅ 完了サマリーの「PRO限定ゴールドカード枠」解放</li>
            </ul>

            <a
              href={PRO_PURCHASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 font-black text-sm shadow-lg"
            >
              noteで解除コードを購入する（980円・買い切り）
            </a>

            <div className="pt-2 border-t border-zinc-800 space-y-2">
              <label className="block text-xs text-zinc-400">購入済みの解除コードを入力</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={unlockCodeInput}
                  onChange={(e) => setUnlockCodeInput(e.target.value)}
                  placeholder="例：IRONPRO2026"
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white uppercase"
                />
                <button
                  onClick={handleUnlockPro}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-black text-sm"
                >
                  認証
                </button>
              </div>
              {unlockError && <p className="text-xs text-red-400">{unlockError}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}