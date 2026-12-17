"use client";

import React, { useState, useMemo, useRef } from "react";
import { ExerciseMaster } from "./exercises";

export interface WorkoutRecord {
  id: string;
  date: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  estimated1RM: number;
  isPR: boolean;
}

export interface WeightEntry {
  date: string;
  weight: number;
}

export interface SessionMeta {
  [date: string]: {
    startTime?: number;
    durationMinutes?: number;
  };
}

// ==========================================
// 1. 全身筋肉ヒートマップ SVG（前面・背面）
// ==========================================
export function MuscleHeatmap({
  activeParts,
  isGold = false,
}: {
  activeParts: Set<ExerciseMaster["bodyPart"]>;
  isGold?: boolean;
}) {
  const activeColor = isGold ? "#fbbf24" : "#10b981";
  const inactiveColor = "#27272a";
  const strokeColor = "#52525b";

  const fillFor = (part: ExerciseMaster["bodyPart"]) =>
    activeParts.has(part) ? activeColor : inactiveColor;

  return (
    <div className="grid grid-cols-2 gap-3 bg-zinc-950/90 border border-zinc-800 rounded-xl p-3">
      {/* 前面 (FRONT) */}
      <div className="flex flex-col items-center">
        <span className="text-[10px] font-bold tracking-widest text-zinc-400 mb-1">FRONT</span>
        <svg viewBox="0 0 120 220" className="w-28 h-44">
          {/* 頭部 */}
          <circle cx="60" cy="20" r="12" fill={inactiveColor} stroke={strokeColor} strokeWidth="1.5" />
          {/* 首 */}
          <rect x="55" y="32" width="10" height="8" rx="2" fill={inactiveColor} />
          {/* 肩（三角筋前部・中部） */}
          <ellipse cx="33" cy="50" rx="9" ry="11" fill={fillFor("肩")} stroke={strokeColor} strokeWidth="1" />
          <ellipse cx="87" cy="50" rx="9" ry="11" fill={fillFor("肩")} stroke={strokeColor} strokeWidth="1" />
          {/* 胸（大胸筋） */}
          <path d="M41 44 L59 44 L59 66 L42 63 Z" fill={fillFor("胸")} stroke={strokeColor} strokeWidth="1" />
          <path d="M79 44 L61 44 L61 66 L78 63 Z" fill={fillFor("胸")} stroke={strokeColor} strokeWidth="1" />
          {/* 腕（上腕二頭筋・前腕） */}
          <rect x="21" y="61" width="11" height="26" rx="5" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          <rect x="88" y="61" width="11" height="26" rx="5" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          <rect x="19" y="89" width="10" height="25" rx="4" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          <rect x="91" y="89" width="10" height="25" rx="4" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          {/* 体幹（腹直筋・腹斜筋） */}
          <rect x="46" y="68" width="28" height="38" rx="4" fill={fillFor("体幹")} stroke={strokeColor} strokeWidth="1" />
          <line x1="60" y1="68" x2="60" y2="106" stroke="#18181b" strokeWidth="1.5" />
          <line x1="46" y1="80" x2="74" y2="80" stroke="#18181b" strokeWidth="1.2" />
          <line x1="46" y1="93" x2="74" y2="93" stroke="#18181b" strokeWidth="1.2" />
          {/* 脚（大腿四頭筋・下腿） */}
          <path d="M43 110 L58 110 L56 158 L44 158 Z" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <path d="M62 110 L77 110 L76 158 L64 158 Z" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <rect x="45" y="161" width="10" height="42" rx="4" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <rect x="65" y="161" width="10" height="42" rx="4" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
        </svg>
      </div>

      {/* 背面 (BACK) */}
      <div className="flex flex-col items-center">
        <span className="text-[10px] font-bold tracking-widest text-zinc-400 mb-1">BACK</span>
        <svg viewBox="0 0 120 220" className="w-28 h-44">
          {/* 頭部 */}
          <circle cx="60" cy="20" r="12" fill={inactiveColor} stroke={strokeColor} strokeWidth="1.5" />
          {/* 僧帽筋・背中上部 */}
          <path d="M46 36 L74 36 L80 54 L60 66 L40 54 Z" fill={fillFor("背中")} stroke={strokeColor} strokeWidth="1" />
          {/* 肩（三角筋後部） */}
          <ellipse cx="33" cy="50" rx="9" ry="11" fill={fillFor("肩")} stroke={strokeColor} strokeWidth="1" />
          <ellipse cx="87" cy="50" rx="9" ry="11" fill={fillFor("肩")} stroke={strokeColor} strokeWidth="1" />
          {/* 広背筋・脊柱起立筋 */}
          <path d="M40 56 L59 67 L59 102 L46 98 Z" fill={fillFor("背中")} stroke={strokeColor} strokeWidth="1" />
          <path d="M80 56 L61 67 L61 102 L74 98 Z" fill={fillFor("背中")} stroke={strokeColor} strokeWidth="1" />
          {/* 腕（上腕三頭筋・前腕） */}
          <rect x="21" y="61" width="11" height="26" rx="5" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          <rect x="88" y="61" width="11" height="26" rx="5" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          <rect x="19" y="89" width="10" height="25" rx="4" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          <rect x="91" y="89" width="10" height="25" rx="4" fill={fillFor("腕")} stroke={strokeColor} strokeWidth="1" />
          {/* 臀部・ハムストリングス・カーフ */}
          <path d="M43 105 L59 105 L59 124 L43 122 Z" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <path d="M61 105 L77 105 L77 122 L61 124 Z" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <path d="M44 126 L58 126 L56 158 L45 158 Z" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <path d="M62 126 L76 126 L75 158 L64 158 Z" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <rect x="45" y="161" width="10" height="42" rx="4" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
          <rect x="65" y="161" width="10" height="42" rx="4" fill={fillFor("脚")} stroke={strokeColor} strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}

// ==========================================
// 2. ワークアウト完了サマリーモーダル
// ==========================================
export function WorkoutSummaryModal({
  todayStr,
  records,
  allExercises,
  durationMinutes,
  isPro,
  onClose,
  onOpenPro,
  onToast,
}: {
  todayStr: string;
  records: WorkoutRecord[];
  allExercises: ExerciseMaster[];
  durationMinutes: number;
  isPro: boolean;
  onClose: () => void;
  onOpenPro: () => void;
  onToast: (msg: string) => void;
}) {
  const [useGoldTheme, setUseGoldTheme] = useState(isPro);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const summaryData = useMemo(() => {
    const todayRecs = records.filter((r) => r.date === todayStr);
    const todayVolume = todayRecs.reduce((sum, r) => sum + r.weight * r.reps, 0);
    const lifetimeVolume = records.reduce((sum, r) => sum + r.weight * r.reps, 0);
    const lifetimeTons = Math.round((lifetimeVolume / 1000) * 100) / 100;
    const todayTons = Math.round((todayVolume / 1000) * 100) / 100;

    // 鍛えた部位の抽出
    const parts = new Set<ExerciseMaster["bodyPart"]>();
    todayRecs.forEach((r) => {
      const ex = allExercises.find((e) => e.id === r.exerciseId);
      if (ex) parts.add(ex.bodyPart);
    });

    // 連続週ストリーク計算
    const uniqueDates = Array.from(new Set(records.map((r) => r.date))).sort().reverse();
    let streakWeeks = uniqueDates.length > 0 ? 1 : 0;
    if (uniqueDates.length > 1) {
      let prevTime = new Date(uniqueDates[0]).getTime();
      for (let i = 1; i < uniqueDates.length; i++) {
        const currTime = new Date(uniqueDates[i]).getTime();
        const diffDays = (prevTime - currTime) / (1000 * 60 * 60 * 24);
        if (diffDays <= 8) {
          if (diffDays >= 4) streakWeeks += 1;
          prevTime = currTime;
        } else {
          break;
        }
      }
    }

    // 種目ごとのベストセット要約
    const byExercise: { name: string; setsCount: number; topWeight: number; topReps: number }[] = [];
    const seenIds = Array.from(new Set(todayRecs.map((r) => r.exerciseId)));
    seenIds.forEach((id) => {
      const list = todayRecs.filter((r) => r.exerciseId === id);
      const top = [...list].sort((a, b) => b.weight * b.reps - a.weight * a.reps)[0];
      byExercise.push({
        name: list[0].exerciseName,
        setsCount: list.length,
        topWeight: top.weight,
        topReps: top.reps,
      });
    });

    return {
      todayRecs,
      todayVolume,
      todayTons,
      lifetimeTons,
      parts,
      streakWeeks,
      byExercise,
    };
  }, [records, todayStr, allExercises]);

  // シェア用テキスト生成＆コピー
  const shareText = useMemo(() => {
    const lines = summaryData.byExercise.map(
      (e) => `・${e.name}: ${e.topWeight}kg×${e.topReps}回 (${e.setsCount}set)`
    );
    return [
      `🏋️ IRON LOG ワークアウト完了！(${todayStr})`,
      `⏱️ 時間: ${durationMinutes}分 / 🔥 総挙上量: ${summaryData.todayVolume.toLocaleString()}kg (+${summaryData.todayTons}t)`,
      `🏆 LIFETIME IRON: 累計 ${summaryData.lifetimeTons} トン (${summaryData.streakWeeks}週連続継続中)`,
      "",
      ...lines,
      "",
      "#筋トレ #ジム記録 #IRONLOG",
    ].join("\n");
  }, [summaryData, todayStr, durationMinutes]);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      onToast("📋 投稿用テキストをコピーしました！");
    } catch {
      onToast("⚠️ コピーに失敗しました");
    }
  };

  // サマリーカード画像生成＆ダウンロード（1080x1350）
  const handleDownloadImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const accent = useGoldTheme ? "#fbbf24" : "#10b981";

    // 背景
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, 1080, 1350);

    // 外枠フレーム
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(40, 40, 1000, 1270);

    // ヘッダーロゴ
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px sans-serif";
    ctx.fillText("IRON LOG", 90, 125);

    ctx.fillStyle = accent;
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("WORKOUT COMPLETED", 90, 170);

    ctx.fillStyle = "#a1a1aa";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${todayStr}  |  ${durationMinutes} MIN`, 990, 125);
    ctx.textAlign = "left";

    // メイン指標ボックス（LIFETIME IRON）
    ctx.fillStyle = "#18181b";
    ctx.fillRect(90, 220, 900, 250);
    ctx.strokeStyle = "#27272a";
    ctx.lineWidth = 3;
    ctx.strokeRect(90, 220, 900, 250);

    ctx.fillStyle = accent;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("LIFETIME IRON（生涯累計鉄量）", 130, 275);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 84px sans-serif";
    ctx.fillText(`${summaryData.lifetimeTons} TONS`, 130, 375);

    ctx.fillStyle = "#d4d4d8";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(
      `本日: +${summaryData.todayVolume.toLocaleString()} kg (+${summaryData.todayTons}t)   |   🔥 ${summaryData.streakWeeks}週連続キープ中`,
      130,
      435
    );

    // 鍛えた部位バッジ
    ctx.fillStyle = "#a1a1aa";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("TARGET MUSCLES:", 90, 540);
    const partsArray = Array.from(summaryData.parts);
    ctx.fillStyle = accent;
    ctx.font = "900 32px sans-serif";
    ctx.fillText(partsArray.length > 0 ? partsArray.join(" / ") : "FULL BODY", 350, 542);

    // 種目リスト
    ctx.fillStyle = "#a1a1aa";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("TODAY'S HIGHLIGHTS", 90, 615);

    let y = 675;
    summaryData.byExercise.slice(0, 6).forEach((ex) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(90, y - 42, 900, 72);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText(ex.name, 120, y + 4);

      ctx.fillStyle = accent;
      ctx.textAlign = "right";
      ctx.font = "900 30px sans-serif";
      ctx.fillText(`${ex.topWeight}kg × ${ex.topReps} (${ex.setsCount}set)`, 960, y + 4);
      ctx.textAlign = "left";

      y += 92;
    });

    // フッター
    ctx.fillStyle = "#71717a";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("Generated by IRON LOG - 次回重量＆1RM自動計算", 90, 1265);

    const link = document.createElement("a");
    link.download = `ironlog-${todayStr}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    onToast("🖼️ サマリー画像を保存しました！SNSに投稿できます");
  };

  // Web Share API（スマホの共有シート起動）
  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "IRON LOG ワークアウト記録",
          text: shareText,
        });
      } catch {
        // キャンセル時は無視
      }
    } else {
      handleCopyText();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 overflow-y-auto p-4 flex items-start sm:items-center justify-center">
      <div
        className={`bg-zinc-900 border-2 rounded-2xl max-w-md w-full p-5 space-y-4 my-4 ${
          useGoldTheme ? "border-amber-400" : "border-emerald-500"
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <span
              className={`text-xs font-black tracking-wider ${
                useGoldTheme ? "text-amber-400" : "text-emerald-400"
              }`}
            >
              WORKOUT COMPLETED
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
              すごい！素晴らしい進歩です！
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-bold"
          >
            ×
          </button>
        </div>

        {/* LIFETIME IRON & 連続ストリークカード */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>⏱️ 所要時間：{durationMinutes} 分</span>
            <span>🔥 {summaryData.streakWeeks}週連続キープ中</span>
          </div>
          <div className="pt-1">
            <div
              className={`text-[11px] font-bold ${
                useGoldTheme ? "text-amber-400" : "text-emerald-400"
              }`}
            >
              LIFETIME IRON（生涯累計鉄量）
            </div>
            <div className="text-3xl font-black text-white tracking-tight">
              累計 {summaryData.lifetimeTons}{" "}
              <span className="text-base font-bold text-zinc-400">トン</span>
            </div>
            <div className="text-xs text-zinc-300 mt-1">
              本日の挙上量：
              <strong className="text-white">
                {summaryData.todayVolume.toLocaleString()} kg（+{summaryData.todayTons} トン）
              </strong>
            </div>
          </div>
        </div>

        {/* 全身筋肉ヒートマップ（前面・背面） */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-zinc-400">
              💪 本日刺激を与えた部位：{Array.from(summaryData.parts).join("・") || "なし"}
            </span>
            {isPro ? (
              <button
                onClick={() => setUseGoldTheme(!useGoldTheme)}
                className="text-[11px] font-bold text-amber-400 underline"
              >
                {useGoldTheme ? "標準色に戻す" : "👑 ゴールド枠に変更"}
              </button>
            ) : (
              <button
                onClick={onOpenPro}
                className="text-[11px] font-bold text-amber-400 underline"
              >
                👑 PRO限定ゴールド枠
              </button>
            )}
          </div>
          <MuscleHeatmap activeParts={summaryData.parts} isGold={useGoldTheme} />
        </div>

        {/* アクションボタン群（シェア・ダウンロード・テキストコピー） */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={handleNativeShare}
            className={`py-3 rounded-xl font-black text-xs text-zinc-950 shadow ${
              useGoldTheme ? "bg-amber-400 hover:bg-amber-300" : "bg-emerald-500 hover:bg-emerald-400"
            }`}
          >
            📤 SNSシェア
          </button>
          <button
            onClick={handleDownloadImage}
            className="py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs border border-zinc-700"
          >
            🖼️ 画像保存
          </button>
          <button
            onClick={handleCopyText}
            className="py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs border border-zinc-700"
          >
            📋 テキストコピー
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}

// ==========================================
// 3. レポート＆履歴カレンダー画面
// ==========================================
export function ReportView({
  todayStr,
  records,
  sessionMeta,
  weightLogs,
  onAddWeightLog,
  isPro,
  onOpenPro,
  onToast,
}: {
  todayStr: string;
  records: WorkoutRecord[];
  sessionMeta: SessionMeta;
  weightLogs: WeightEntry[];
  onAddWeightLog: (weight: number) => void;
  isPro: boolean;
  onOpenPro: () => void;
  onToast: (msg: string) => void;
}) {
  const [chartMode, setChartMode] = useState<"daily" | "weekly">("daily");
  const [weightVal, setWeightVal] = useState("");
  const [selectedCalDate, setSelectedCalDate] = useState<string>(todayStr);
  const [calMonthOffset, setCalMonthOffset] = useState<number>(0);

  // 3大KPI（ワークアウト数・トレ時間・総ボリューム）
  const kpi = useMemo(() => {
    const workoutDates = Array.from(new Set(records.map((r) => r.date)));
    const totalWorkouts = workoutDates.length;
    const totalVolume = records.reduce((s, r) => s + r.weight * r.reps, 0);

    // トレ時間は保存された実測時間、未計測日はセット数×3分で概算
    let totalMinutes = 0;
    workoutDates.forEach((d) => {
      if (sessionMeta[d]?.durationMinutes) {
        totalMinutes += sessionMeta[d].durationMinutes!;
      } else {
        const setsOnDay = records.filter((r) => r.date === d).length;
        totalMinutes += setsOnDay * 3;
      }
    });

    return { totalWorkouts, totalMinutes, totalVolume };
  }, [records, sessionMeta]);

  // 日ごとチャートデータ（直近7日）
  const dailyChartData = useMemo(() => {
    if (!todayStr) return [];
    const base = new Date(todayStr);
    const days: { label: string; date: string; volume: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      const vol = records
        .filter((r) => r.date === key)
        .reduce((s, r) => s + r.weight * r.reps, 0);
      days.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, date: key, volume: vol });
    }
    return days;
  }, [records, todayStr]);

  // 1週間平均チャートデータ（直近6週間）
  const weeklyChartData = useMemo(() => {
    if (!todayStr) return [];
    const base = new Date(todayStr);
    const weeks: { label: string; avgVolume: number }[] = [];
    for (let w = 5; w >= 0; w--) {
      const end = new Date(base);
      end.setDate(base.getDate() - w * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);

      const startStr = start.toISOString().split("T")[0];
      const endStr = end.toISOString().split("T")[0];

      const weekRecs = records.filter((r) => r.date >= startStr && r.date <= endStr);
      const activeDays = new Set(weekRecs.map((r) => r.date)).size;
      const totalVol = weekRecs.reduce((s, r) => s + r.weight * r.reps, 0);
      weeks.push({
        label: `${start.getMonth() + 1}/${start.getDate()}週`,
        avgVolume: activeDays > 0 ? Math.round(totalVol / activeDays) : 0,
      });
    }
    return weeks;
  }, [records, todayStr]);

  // カレンダー生成
  const calendarGrid = useMemo(() => {
    if (!todayStr) return { year: 2026, month: 1, cells: [] as (string | null)[] };
    const base = new Date(todayStr);
    const target = new Date(base.getFullYear(), base.getMonth() + calMonthOffset, 1);
    const year = target.getFullYear();
    const month = target.getMonth();
    const firstDayOfWeek = target.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (string | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push(`${year}-${mm}-${dd}`);
    }
    return { year, month: month + 1, cells };
  }, [todayStr, calMonthOffset]);

  const workoutDateSet = useMemo(() => new Set(records.map((r) => r.date)), [records]);
  const selectedDayRecords = useMemo(
    () => records.filter((r) => r.date === selectedCalDate),
    [records, selectedCalDate]
  );

  const maxDailyVol = Math.max(...dailyChartData.map((d) => d.volume), 100);
  const maxWeeklyVol = Math.max(...weeklyChartData.map((w) => w.avgVolume), 100);

  return (
    <div className="space-y-5">
      {/* 1. 3大KPIカード */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-bold text-zinc-400">ワークアウト数</div>
          <div className="text-xl sm:text-2xl font-black text-white mt-1">
            {kpi.totalWorkouts}
            <span className="text-xs font-normal text-zinc-400 ml-0.5">回</span>
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-bold text-zinc-400">累計トレ時間</div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">
            {kpi.totalMinutes}
            <span className="text-xs font-normal text-zinc-400 ml-0.5">分</span>
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 text-center">
          <div className="text-[11px] font-bold text-zinc-400">総ボリューム</div>
          <div className="text-xl sm:text-2xl font-black text-amber-400 mt-1">
            {Math.round((kpi.totalVolume / 1000) * 10) / 10}
            <span className="text-xs font-normal text-zinc-400 ml-0.5">t</span>
          </div>
        </div>
      </section>

      {/* 2. ボリューム推移チャート（日ごと / 1週間平均） */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-zinc-300">📊 ボリューム推移（kg）</h3>
          <div className="flex bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              onClick={() => setChartMode("daily")}
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                chartMode === "daily" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400"
              }`}
            >
              日ごと
            </button>
            <button
              onClick={() => {
                if (!isPro) {
                  onOpenPro();
                } else {
                  setChartMode("weekly");
                }
              }}
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                chartMode === "weekly" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400"
              }`}
            >
              1週間平均 {!isPro && "🔒"}
            </button>
          </div>
        </div>

        {chartMode === "daily" ? (
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 px-1">
            {dailyChartData.map((d) => {
              const heightPct = Math.max(6, Math.round((d.volume / maxDailyVol) * 100));
              return (
                <div key={d.date} className="flex flex-col items-center h-full justify-end gap-1">
                  <span className="text-[9px] text-zinc-400 font-mono">
                    {d.volume > 0 ? `${Math.round(d.volume / 100) / 10}t` : ""}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-md transition-all ${
                      d.volume > 0 ? "bg-emerald-500" : "bg-zinc-800"
                    }`}
                  />
                  <span className="text-[10px] text-zinc-400">{d.label}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-6 gap-2 items-end h-36 pt-4 px-1">
            {weeklyChartData.map((w, idx) => {
              const heightPct = Math.max(6, Math.round((w.avgVolume / maxWeeklyVol) * 100));
              return (
                <div key={idx} className="flex flex-col items-center h-full justify-end gap-1">
                  <span className="text-[9px] text-zinc-400 font-mono">
                    {w.avgVolume > 0 ? `${w.avgVolume}kg` : ""}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-md ${
                      w.avgVolume > 0 ? "bg-amber-400" : "bg-zinc-800"
                    }`}
                  />
                  <span className="text-[10px] text-zinc-400">{w.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. 体重の推移トラッカー */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-zinc-300">⚖️ 体重の推移</h3>
          {!isPro && (
            <button onClick={onOpenPro} className="text-xs font-bold text-amber-400">
              👑 PRO版で全履歴グラフ解放
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            value={weightVal}
            onChange={(e) => setWeightVal(e.target.value)}
            placeholder="今日の体重 (kg) 例: 68.5"
            className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
          />
          <button
            onClick={() => {
              const num = parseFloat(weightVal);
              if (isNaN(num) || num <= 20 || num >= 250) {
                onToast("⚠️ 正しい体重を入力してください");
                return;
              }
              onAddWeightLog(num);
              setWeightVal("");
            }}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-black text-xs"
          >
            記録
          </button>
        </div>

        {weightLogs.length === 0 ? (
          <p className="text-xs text-zinc-500">体重を記録すると推移がここに表示されます。</p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(isPro ? weightLogs : weightLogs.slice(-5)).map((entry) => (
              <div
                key={entry.date}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-center min-w-[76px]"
              >
                <div className="text-[10px] text-zinc-500">{entry.date.slice(5)}</div>
                <div className="text-sm font-black text-white mt-0.5">{entry.weight}kg</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. インタラクティブ・カレンダー（日付タップで詳細表示） */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-zinc-300">
            📅 トレーニング履歴カレンダー（{calendarGrid.year}年{calendarGrid.month}月）
          </h3>
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                if (!isPro && calMonthOffset <= 0) {
                  onOpenPro();
                } else {
                  setCalMonthOffset((p) => p - 1);
                }
              }}
              className="px-2.5 py-1 rounded bg-zinc-800 text-xs font-bold text-zinc-300"
            >
              ◀ 前月
            </button>
            <button
              onClick={() => setCalMonthOffset((p) => Math.min(0, p + 1))}
              disabled={calMonthOffset === 0}
              className="px-2.5 py-1 rounded bg-zinc-800 text-xs font-bold text-zinc-300 disabled:opacity-40"
            >
              今月 ▶
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-zinc-500">
          {["日", "月", "火", "水", "木", "金", "土"].map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarGrid.cells.map((dateKey, idx) => {
            if (!dateKey) return <div key={`empty-${idx}`} className="h-9" />;
            const hasWorkout = workoutDateSet.has(dateKey);
            const isSelected = dateKey === selectedCalDate;
            const dayNum = parseInt(dateKey.split("-")[2], 10);

            return (
              <button
                key={dateKey}
                onClick={() => setSelectedCalDate(dateKey)}
                className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-bold border transition ${
                  isSelected
                    ? "bg-emerald-500 text-zinc-950 border-emerald-300"
                    : hasWorkout
                    ? "bg-emerald-950/60 text-emerald-300 border-emerald-600/50"
                    : "bg-zinc-950 text-zinc-400 border-zinc-800/70"
                }`}
              >
                <span>{dayNum}</span>
                {hasWorkout && !isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* 選択した日付のトレーニングデータ詳細 */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-zinc-300">📌 {selectedCalDate} の記録</span>
            <span className="text-emerald-400">
              総負荷:{" "}
              {selectedDayRecords
                .reduce((s, r) => s + r.weight * r.reps, 0)
                .toLocaleString()}{" "}
              kg
            </span>
          </div>

          {selectedDayRecords.length === 0 ? (
            <p className="text-xs text-zinc-500">この日の記録はありません。</p>
          ) : (
            <div className="space-y-1.5">
              {selectedDayRecords.map((rec, i) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between text-xs bg-zinc-900 px-2.5 py-1.5 rounded-lg"
                >
                  <span className="text-zinc-200 font-bold">
                    {i + 1}. {rec.exerciseName}
                  </span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {rec.weight}kg × {rec.reps}回
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}