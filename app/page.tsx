"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";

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

interface TargetSuggestion {
  mode: "weight_up" | "reps_up";
  badge: string;
  referenceText: string;
  recommendedWeight: number;
  recommendedReps: number;
  headline: string;
  reason: string;
  expected1RM: number;
}

interface ShareCardData {
  exercise: string;
  part: BodyPart;
  weight: number;
  reps: number;
  estimated1RM: number;
  previousBest1RM: number;
  dateStr: string;
  isNewPR: boolean;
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
  IS_PRO: "iron_log_pro_unlocked_v1",
};

// 初期ライセンスキー（大文字・小文字を区別せず判定）
const VALID_PRO_CODES = ["IRONPRO2026", "IRONLOGPRO"];

// 販売ページURL（note有料記事やStripe Payment LinkのURLに差し替え可能）
const PRO_PURCHASE_URL = "https://note.com/fresh_zebra1753/n/n04c3034e4d78";

const FREE_CUSTOM_EXERCISE_LIMIT = 2;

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
  const [todayStr, setTodayStr] = useState<string>("");

  // Pro課金状態
  const [isPro, setIsPro] = useState<boolean>(false);
  const [isProModalOpen, setIsProModalOpen] = useState<boolean>(false);
  const [proModalReason, setProModalReason] = useState<string>("");
  const [licenseInput, setLicenseInput] = useState<string>("");
  const [licenseError, setLicenseError] = useState<string>("");

  // バックアップ復元UI
  const [isBackupOpen, setIsBackupOpen] = useState<boolean>(false);
  const [backupText, setBackupText] = useState<string>("");
  const [backupMsg, setBackupMsg] = useState<string>("");

  const [weight, setWeight] = useState<number>(60);
  const [reps, setReps] = useState<number>(10);

  const [isAddingExercise, setIsAddingExercise] = useState<boolean>(false);
  const [newExerciseName, setNewExerciseName] = useState<string>("");
  const [newExercisePart, setNewExercisePart] = useState<BodyPart>("胸");

  const [chartMetric, setChartMetric] = useState<"1rm" | "weight">("1rm");

  const [timerPreset, setTimerPreset] = useState<number>(90);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [autoTimer, setAutoTimer] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // SNSシェアカードモーダル状態
  const [shareData, setShareData] = useState<ShareCardData | null>(null);
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string>("");
  const [shareStatusMsg, setShareStatusMsg] = useState<string>("");
  const [isImageSaved, setIsImageSaved] = useState<boolean>(false);

  useEffect(() => {
    setTodayStr(getTodayStr());

    try {
      const savedPro = localStorage.getItem(STORAGE_KEYS.IS_PRO);
      if (savedPro === "true") {
        setIsPro(true);
      }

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

  const openProUpgrade = (reason?: string) => {
    setProModalReason(reason || "");
    setLicenseError("");
    setIsProModalOpen(true);
  };

  const handleActivatePro = () => {
    const normalized = licenseInput.trim().toUpperCase();
    if (!normalized) {
      setLicenseError("解除コードを入力してください");
      return;
    }
    if (VALID_PRO_CODES.includes(normalized)) {
      setIsPro(true);
      localStorage.setItem(STORAGE_KEYS.IS_PRO, "true");
      setIsProModalOpen(false);
      setLicenseInput("");
      setLicenseError("");
    } else {
      setLicenseError("解除コードが正しくありません。購入完了ページをご確認ください。");
    }
  };

  const allExercises = useMemo(() => {
    return [...DEFAULT_EXERCISES, ...customExercises];
  }, [customExercises]);

  const filteredExercises = useMemo(() => {
    if (selectedPart === "すべて") return allExercises;
    return allExercises.filter((item) => item.part === selectedPart);
  }, [allExercises, selectedPart]);

  const handleSelectPart = (part: "すべて" | BodyPart) => {
    setSelectedPart(part);
    const list = part === "すべて" ? allExercises : allExercises.filter((item) => item.part === part);
    if (list.length > 0 && !list.some((item) => item.name === selectedExercise)) {
      setSelectedExercise(list[0].name);
    }
  };

  const currentExercisePart = useMemo<BodyPart>(() => {
    const found = allExercises.find((item) => item.name === selectedExercise);
    return found ? found.part : "胸";
  }, [allExercises, selectedExercise]);

  const exerciseRecords = useMemo(() => {
    return records
      .filter((r) => r.exercise === selectedExercise)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [records, selectedExercise]);

  const best1RM = useMemo(() => {
    if (exerciseRecords.length === 0) return 0;
    return Math.max(...exerciseRecords.map((r) => r.estimated1RM));
  }, [exerciseRecords]);

  // 無料版は「ベンチプレス」のみ次回目標サジェストを体験可能、その他種目はPro限定
  const isTargetUnlockedForExercise = isPro || selectedExercise === "ベンチプレス";

  const nextTargetSuggestion = useMemo<TargetSuggestion | null>(() => {
    if (exerciseRecords.length === 0) {
      return null;
    }

    const latestDate = exerciseRecords[exerciseRecords.length - 1].dateStr;
    const latestDaySets = exerciseRecords.filter((r) => r.dateStr === latestDate);
    const referenceSet = latestDaySets.reduce((best, cur) =>
      cur.estimated1RM > best.estimated1RM ? cur : best
    );

    const baseWeight = referenceSet.weight;
    const baseReps = referenceSet.reps;

    if (baseReps >= 10) {
      const nextWeight = Math.round((baseWeight + 2.5) * 10) / 10;
      const targetReps = Math.max(6, baseReps - 2);
      return {
        mode: "weight_up",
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
        mode: "reps_up",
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

  useEffect(() => {
    if (exerciseRecords.length > 0) {
      const last = exerciseRecords[exerciseRecords.length - 1];
      setWeight(last.weight);
      setReps(last.reps);
    }
  }, [selectedExercise, exerciseRecords]);

  // Canvasで高画質シェアカード（1080x1350）を生成（Pro版はゴールド特別テーマ）
  const renderShareCardImage = useCallback(
    (data: ShareCardData): string => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";

      const accentPrimary = isPro ? "#fbbf24" : "#10b981";
      const accentSoft = isPro ? "#fcd34d" : "#34d399";

      const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
      bgGrad.addColorStop(0, "#020617");
      bgGrad.addColorStop(0.55, "#0f172a");
      if (isPro) {
        bgGrad.addColorStop(1, "#451a03");
      } else {
        bgGrad.addColorStop(1, data.isNewPR ? "#064e3b" : "#0f172a");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1080, 1350);

      ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = 2;
      for (let x = 90; x < 1080; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 1350);
        ctx.stroke();
      }
      for (let y = 90; y < 1350; y += 90) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1080, y);
        ctx.stroke();
      }

      ctx.strokeStyle = isPro
        ? "rgba(251, 191, 36, 0.65)"
        : data.isNewPR
        ? "rgba(16, 185, 129, 0.55)"
        : "rgba(71, 85, 105, 0.5)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(48, 48, 984, 1254, 48);
      ctx.stroke();

      ctx.fillStyle = accentPrimary;
      ctx.font = "900 42px sans-serif";
      ctx.fillText(isPro ? "IRON LOG PRO" : "IRON LOG", 104, 145);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 32px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(data.dateStr, 976, 145);
      ctx.textAlign = "left";

      const badgeText = data.isNewPR ? "NEW PERSONAL RECORD" : "WORKOUT LOG";
      ctx.fillStyle = isPro
        ? "rgba(251, 191, 36, 0.2)"
        : data.isNewPR
        ? "rgba(16, 185, 129, 0.2)"
        : "rgba(51, 65, 85, 0.5)";
      ctx.beginPath();
      ctx.roundRect(104, 210, data.isNewPR ? 490 : 330, 62, 31);
      ctx.fill();

      ctx.fillStyle = accentSoft;
      ctx.font = "800 28px sans-serif";
      ctx.fillText(badgeText, 134, 251);

      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(104, 330, 140, 54, 16);
      ctx.fill();
      ctx.fillStyle = accentPrimary;
      ctx.font = "800 30px sans-serif";
      ctx.fillText(`# ${data.part}`, 130, 368);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 68px sans-serif";
      const displayTitle =
        data.exercise.length > 13 ? `${data.exercise.slice(0, 13)}…` : data.exercise;
      ctx.fillText(displayTitle, 104, 475);

      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.beginPath();
      ctx.roundRect(104, 540, 872, 260, 36);
      ctx.fill();
      ctx.strokeStyle = "rgba(51, 65, 85, 0.8)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 30px sans-serif";
      ctx.fillText("LIFTED WEIGHT × REPS", 152, 608);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 108px sans-serif";
      ctx.fillText(`${data.weight}kg × ${data.reps}`, 152, 735);

      ctx.fillStyle = isPro
        ? "rgba(251, 191, 36, 0.14)"
        : data.isNewPR
        ? "rgba(16, 185, 129, 0.14)"
        : "rgba(15, 23, 42, 0.9)";
      ctx.beginPath();
      ctx.roundRect(104, 840, 872, 240, 36);
      ctx.fill();
      ctx.strokeStyle = isPro ? "#fbbf24" : data.isNewPR ? "#10b981" : "rgba(51, 65, 85, 0.8)";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = accentSoft;
      ctx.font = "800 30px sans-serif";
      ctx.fillText("ESTIMATED 1RM (推定最大挙上重量)", 152, 908);

      ctx.fillStyle = accentPrimary;
      ctx.font = "900 104px sans-serif";
      ctx.fillText(`${data.estimated1RM} kg`, 152, 1022);

      if (data.isNewPR && data.previousBest1RM > 0) {
        const diff = Math.round((data.estimated1RM - data.previousBest1RM) * 10) / 10;
        ctx.fillStyle = "#fbbf24";
        ctx.font = "900 38px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`+${diff} kg UP!`, 928, 1012);
        ctx.textAlign = "left";
      }

      if (!isPro) {
        ctx.fillStyle = "#64748b";
        ctx.font = "600 28px sans-serif";
        ctx.fillText("漸進性過負荷＆1RM管理アプリ", 104, 1215);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 28px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("#IRONLOG #筋トレ記録", 976, 1215);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = "#fbbf24";
        ctx.font = "700 28px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("PRO EDITION", 976, 1215);
        ctx.textAlign = "left";
      }

      return canvas.toDataURL("image/png");
    },
    [isPro]
  );

  useEffect(() => {
    if (!shareData) {
      setSharePreviewUrl("");
      setShareStatusMsg("");
      setIsImageSaved(false);
      return;
    }
    const url = renderShareCardImage(shareData);
    setSharePreviewUrl(url);
    setIsImageSaved(false);
  }, [shareData, renderShareCardImage]);

  const handleSaveForInstagram = async () => {
    if (!sharePreviewUrl || !shareData) return;

    const shareText = shareData.isNewPR
      ? `【自己ベスト更新！】${shareData.exercise} ${shareData.weight}kg×${shareData.reps}回（推定1RM: ${shareData.estimated1RM}kg）達成！ #IRONLOG #筋トレ`
      : `${shareData.exercise} ${shareData.weight}kg×${shareData.reps}回（推定1RM: ${shareData.estimated1RM}kg）を記録！ #IRONLOG #筋トレ`;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // ignore
    }

    const fileName = `iron-log-${shareData.dateStr}.png`;

    try {
      const res = await fetch(sharePreviewUrl);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        "share" in navigator &&
        "canShare" in navigator &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
        });
        setIsImageSaved(true);
        setShareStatusMsg("「画像を保存」を選んだら、下のボタンからInstagramを開けます！");
        return;
      }
    } catch {
      // fallback
    }

    const link = document.createElement("a");
    link.href = sharePreviewUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsImageSaved(true);
    setShareStatusMsg("画像を保存＆投稿文をコピーしました！Instagramで貼り付けできます");
  };

  const handleOpenInstagram = () => {
    window.location.href = "instagram://story-camera";
  };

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
      // ignore
    }
  };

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

  const handleAddSet = () => {
    if (weight <= 0 || reps <= 0) return;

    const currentDate = todayStr || getTodayStr();
    const est1RM = calc1RM(weight, reps);
    const prevBest = best1RM;
    const achievedNewPR = est1RM > prevBest;

    const newRecord: WorkoutSet = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      exercise: selectedExercise,
      part: currentExercisePart,
      weight,
      reps,
      estimated1RM: est1RM,
      timestamp: Date.now(),
      dateStr: currentDate,
    };

    const updated = [...records, newRecord];
    setRecords(updated);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));

    if (autoTimer) {
      startTimer(timerPreset);
    }

    if (achievedNewPR) {
      setShareData({
        exercise: selectedExercise,
        part: currentExercisePart,
        weight,
        reps,
        estimated1RM: est1RM,
        previousBest1RM: prevBest,
        dateStr: currentDate,
        isNewPR: true,
      });
    }
  };

  const handleDeleteSet = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
  };

  const handleToggleAddExercise = () => {
    if (!isAddingExercise && !isPro && customExercises.length >= FREE_CUSTOM_EXERCISE_LIMIT) {
      openProUpgrade(
        `無料版でのカスタム種目追加は${FREE_CUSTOM_EXERCISE_LIMIT}種目までです。Pro版で無制限に追加できます！`
      );
      return;
    }
    setIsAddingExercise(!isAddingExercise);
  };

  const handleCreateExercise = () => {
    const trimmed = newExerciseName.trim();
    if (!trimmed) return;
    if (allExercises.some((item) => item.name === trimmed)) {
      setSelectedExercise(trimmed);
      setIsAddingExercise(false);
      setNewExerciseName("");
      return;
    }

    if (!isPro && customExercises.length >= FREE_CUSTOM_EXERCISE_LIMIT) {
      openProUpgrade(
        `無料版でのカスタム種目追加は${FREE_CUSTOM_EXERCISE_LIMIT}種目までです。Pro版で無制限に追加できます！`
      );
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

  // バックアップ出力・復元（Pro限定機能）
  const handleExportBackup = async () => {
    if (!isPro) {
      openProUpgrade("データのバックアップ＆機種変更引き継ぎ機能はPro版限定です。");
      return;
    }
    const payload = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
      customExercises,
    });
    setBackupText(payload);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(payload);
        setBackupMsg("バックアップデータをクリップボードにコピーしました！");
      }
    } catch {
      setBackupMsg("下のテキストを全選択してコピーしてください");
    }
  };

  const handleImportBackup = () => {
    if (!isPro) {
      openProUpgrade("データの復元機能はPro版限定です。");
      return;
    }
    try {
      const parsed = JSON.parse(backupText);
      if (Array.isArray(parsed.records)) {
        setRecords(parsed.records);
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(parsed.records));
      }
      if (Array.isArray(parsed.customExercises)) {
        setCustomExercises(parsed.customExercises);
        localStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(parsed.customExercises));
      }
      setBackupMsg("トレーニングデータを復元しました！");
    } catch {
      setBackupMsg("エラー：正しいバックアップJSON形式ではありません");
    }
  };

  const todayRecords = useMemo(() => {
    if (!todayStr) return [];
    return records
      .filter((r) => r.dateStr === todayStr)
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [records, todayStr]);

  const todayVolume = useMemo(() => {
    return todayRecords.reduce((sum, r) => sum + r.weight * r.reps, 0);
  }, [todayRecords]);

  const previousVolume = useMemo(() => {
    if (!todayStr) return 0;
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

    const limit = isPro ? 30 : 7;
    return Object.entries(byDate)
      .sort(([d1], [d2]) => d1.localeCompare(d2))
      .slice(-limit)
      .map(([date, val]) => ({
        date: date.slice(5),
        value: chartMetric === "1rm" ? val.max1RM : val.maxWeight,
      }));
  }, [exerciseRecords, chartMetric, isPro]);

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-24 font-sans">
      {/* ヘッダー */}
      <header className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-extrabold tracking-wider text-emerald-400">IRON LOG</h1>
              {isPro ? (
                <span className="px-1.5 py-0.5 text-[10px] font-black bg-amber-400 text-slate-950 rounded">
                  PRO
                </span>
              ) : (
                <button
                  onClick={() => openProUpgrade()}
                  className="px-2 py-0.5 text-[10px] font-black bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 rounded-full hover:opacity-90 transition"
                >
                  PRO解放
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-400">漸進性過負荷＆1RM管理</p>
          </div>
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
        <section className="flex gap-1.5 overflow-x-auto pb-1">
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
              onClick={handleToggleAddExercise}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>{isAddingExercise ? "閉じる" : "+ 種目追加"}</span>
              {!isPro && (
                <span className="text-[10px] text-slate-400">
                  ({customExercises.length}/{FREE_CUSTOM_EXERCISE_LIMIT})
                </span>
              )}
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
            {exerciseRecords.length > 0 ? (
              <button
                onClick={() => {
                  const bestSet = exerciseRecords.reduce((best, cur) =>
                    cur.estimated1RM > best.estimated1RM ? cur : best
                  );
                  setShareData({
                    exercise: selectedExercise,
                    part: currentExercisePart,
                    weight: bestSet.weight,
                    reps: bestSet.reps,
                    estimated1RM: bestSet.estimated1RM,
                    previousBest1RM: 0,
                    dateStr: bestSet.dateStr,
                    isNewPR: true,
                  });
                }}
                className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg hover:bg-emerald-500/20"
              >
                PRカードをシェア
              </button>
            ) : (
              <span className="text-slate-500">累計 0 セット</span>
            )}
          </div>
        </section>

        {/* 次回目標重量・回数の自動サジェストカード */}
        {nextTargetSuggestion && (
          <section className="bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900 border border-emerald-500/40 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full">
                NEXT TARGET｜{nextTargetSuggestion.badge}
              </span>
              {!isTargetUnlockedForExercise && (
                <span className="px-2 py-0.5 text-[10px] font-black bg-amber-400 text-slate-950 rounded">
                  PRO限定
                </span>
              )}
            </div>

            {isTargetUnlockedForExercise ? (
              <>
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
              </>
            ) : (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-200">
                    「{selectedExercise}」の次回目標重量を自動算出済み
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    無料版はベンチプレスのみ表示。Pro版で全種目の次回重量ナビを解放！
                  </div>
                </div>
                <button
                  onClick={() =>
                    openProUpgrade("全種目の「次回目標重量・回数（漸進性過負荷）自動サジェスト」はPro版で解放されます。")
                  }
                  className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-black shrink-0 hover:bg-amber-300"
                >
                  ロック解除
                </button>
              </div>
            )}
          </section>
        )}

        {/* 重量・回数入力＆セット記録 */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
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
            <div>
              <h2 className="text-xs font-bold text-slate-300">成長推移 ({selectedExercise})</h2>
              <p className="text-[10px] text-slate-500">
                {isPro ? "長期推移表示中（PRO）" : "直近7回分を表示中（PROで全期間解放）"}
              </p>
            </div>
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
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setShareData({
                          exercise: item.exercise,
                          part: item.part || "胸",
                          weight: item.weight,
                          reps: item.reps,
                          estimated1RM: item.estimated1RM,
                          previousBest1RM: 0,
                          dateStr: item.dateStr,
                          isNewPR: false,
                        })
                      }
                      className="text-xs text-emerald-400 hover:text-emerald-300 px-2 py-1 font-semibold"
                    >
                      画像
                    </button>
                    <button
                      onClick={() => handleDeleteSet(item.id)}
                      className="text-xs text-slate-500 hover:text-rose-400 px-2 py-1"
                    >
                      削除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* データバックアップ＆Pro設定フッター */}
        <section className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setIsBackupOpen(!isBackupOpen)}
              className="text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1.5"
            >
              <span>データバックアップ・復元</span>
              {!isPro && (
                <span className="px-1.5 py-0.5 text-[9px] font-black bg-amber-400/20 text-amber-300 rounded">
                  PRO
                </span>
              )}
            </button>
            {!isPro && (
              <button
                onClick={() => openProUpgrade()}
                className="text-xs font-extrabold text-amber-400 hover:text-amber-300"
              >
                Pro版（980円買い切り）を見る →
              </button>
            )}
          </div>

          {isBackupOpen && (
            <div className="space-y-2 pt-1">
              <div className="flex gap-2">
                <button
                  onClick={handleExportBackup}
                  className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-400"
                >
                  バックアップを書き出す
                </button>
                <button
                  onClick={handleImportBackup}
                  className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                >
                  貼り付けて復元する
                </button>
              </div>
              <textarea
                rows={3}
                value={backupText}
                onChange={(e) => setBackupText(e.target.value)}
                placeholder="ここにバックアップ文字列が出力されます（復元時はここに貼り付け）"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-300 focus:outline-none focus:border-emerald-500"
              />
              {backupMsg && <p className="text-[11px] text-emerald-400">{backupMsg}</p>}
            </div>
          )}
        </section>
      </div>

      {/* SNSシェアカード モーダル */}
      {shareData && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-sm w-full p-4 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-emerald-400">
                  {shareData.isNewPR ? "自己ベスト達成カード" : "トレーニング記録カード"}
                </h3>
                <p className="text-[11px] text-slate-400">①画像を保存 → ②Instagramストーリーに貼付</p>
              </div>
              <button
                onClick={() => setShareData(null)}
                className="text-xs font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-full"
              >
                閉じる
              </button>
            </div>

            {sharePreviewUrl && (
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                <img
                  src={sharePreviewUrl}
                  alt="IRON LOG Share Card"
                  className="w-full h-auto max-h-[46vh] object-contain mx-auto"
                />
              </div>
            )}

            {shareStatusMsg && (
              <p className="text-center text-xs font-semibold text-emerald-400">{shareStatusMsg}</p>
            )}

            <div className="space-y-2">
              <button
                onClick={handleSaveForInstagram}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-emerald-500/20 transition"
              >
                ① 画像を保存（＆キャプションコピー）
              </button>
              <button
                onClick={handleOpenInstagram}
                className={`w-full py-3 rounded-xl font-bold text-xs transition ${
                  isImageSaved
                    ? "bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white shadow-lg"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
              >
                ② Instagramストーリーを開いて画像を貼る
              </button>
              <a
                href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                  shareData.isNewPR
                    ? `【自己ベスト更新！】${shareData.exercise} ${shareData.weight}kg×${shareData.reps}回（推定1RM: ${shareData.estimated1RM}kg）達成！ #IRONLOG #筋トレ`
                    : `${shareData.exercise} ${shareData.weight}kg×${shareData.reps}回（推定1RM: ${shareData.estimated1RM}kg）を記録！ #IRONLOG #筋トレ`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold text-xs text-center transition"
              >
                X (Twitter) で記録をポストする
              </a>
            </div>
          </div>
        </div>
      )}

      {/* PRO版アップグレード＆解除コード認証モーダル */}
      {isProModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2 py-0.5 text-[10px] font-black bg-amber-400 text-slate-950 rounded">
                  LIFETIME ACCESS
                </span>
                <h3 className="text-lg font-black text-white mt-1">IRON LOG PRO 永久ライセンス</h3>
                <p className="text-xs text-slate-400">月額課金なし・一度の購入で全機能を永久解放</p>
              </div>
              <button
                onClick={() => setIsProModalOpen(false)}
                className="text-xs font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-full"
              >
                閉じる
              </button>
            </div>

            {proModalReason && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-amber-200">
                {proModalReason}
              </div>
            )}

            <ul className="space-y-2 text-xs text-slate-200 bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5">
              <li className="flex items-center gap-2">
                <span className="text-amber-400 font-black">✓</span>
                <span>
                  <strong>全種目の次回目標重量・回数サジェスト</strong>を完全解放
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-amber-400 font-black">✓</span>
                <span>
                  <strong>カスタム種目の無制限登録</strong>（無料は2種目まで）
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-amber-400 font-black">✓</span>
                <span>
                  <strong>PRシェアカードのPROゴールド特別デザイン</strong>（広告透かしなし）
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-amber-400 font-black">✓</span>
                <span>
                  <strong>長期成長グラフ（30回分）＆バックアップ復元</strong>機能
                </span>
              </li>
            </ul>

            <a
              href={PRO_PURCHASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-black text-sm text-center shadow-lg shadow-amber-500/20 transition"
            >
              解除コードを購入する（980円・買い切り）
            </a>

            <div className="border-t border-slate-800 pt-3 space-y-2">
              <label className="block text-[11px] font-bold text-slate-400">
                すでに解除コードをお持ちの方はこちら
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder="コードを入力 (例: IRONPRO2026)"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white uppercase focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={handleActivatePro}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0"
                >
                  認証
                </button>
              </div>
              {licenseError && <p className="text-[11px] text-rose-400 font-semibold">{licenseError}</p>}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}