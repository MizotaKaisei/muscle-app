export interface ExerciseMaster {
  id: string;
  name: string;
  bodyPart: "胸" | "背中" | "脚" | "肩" | "腕" | "体幹";
  keywords: string;
  defaultWeight: number;
  defaultReps: number;
  isCustom?: boolean;
}

export const INITIAL_EXERCISES: ExerciseMaster[] = [
  // 胸 (Chest)
  { id: "bench-press", name: "ベンチプレス", bodyPart: "胸", keywords: "べんちぷれす chest むね 大胸筋 バーベル", defaultWeight: 60, defaultReps: 10 },
  { id: "incline-bench-press", name: "インクラインベンチプレス", bodyPart: "胸", keywords: "いんくらいんべんちぷれす chest むね 上部", defaultWeight: 50, defaultReps: 10 },
  { id: "dumbbell-bench-press", name: "ダンベルベンチプレス", bodyPart: "胸", keywords: "だんべるべんちぷれす db chest むね", defaultWeight: 20, defaultReps: 10 },
  { id: "incline-dumbbell-press", name: "インクラインダンベルプレス", bodyPart: "胸", keywords: "いんくらいんだんべるぷれす db chest むね 上部", defaultWeight: 18, defaultReps: 10 },
  { id: "dumbbell-fly", name: "ダンベルフライ", bodyPart: "胸", keywords: "だんべるふらい db chest むね", defaultWeight: 12, defaultReps: 12 },
  { id: "cable-crossover", name: "ケーブルクロスオーバー", bodyPart: "胸", keywords: "けーぶるくろすおーばー cable chest むね", defaultWeight: 15, defaultReps: 15 },
  { id: "pec-deck-fly", name: "ペックデックフライ（マシンフライ）", bodyPart: "胸", keywords: "ぺっくでっくふらい ましんふらい chest むね", defaultWeight: 35, defaultReps: 12 },
  { id: "chest-press-machine", name: "チェストプレス（マシン）", bodyPart: "胸", keywords: "ちぇすとぷれす ましん chest むね", defaultWeight: 40, defaultReps: 12 },
  { id: "dips", name: "ディップス", bodyPart: "胸", keywords: "でぃっぷす dips chest むね 三頭", defaultWeight: 0, defaultReps: 10 },
  { id: "push-up", name: "プッシュアップ（腕立て伏せ）", bodyPart: "胸", keywords: "ぷっしゅあっぷ うでたてふせ chest むね 自重", defaultWeight: 0, defaultReps: 15 },

  // 背中 (Back)
  { id: "deadlift", name: "デッドリフト", bodyPart: "背中", keywords: "でっどりふと back せなか 脊柱起立筋 バーベル", defaultWeight: 80, defaultReps: 8 },
  { id: "lat-pulldown", name: "ラットプルダウン", bodyPart: "背中", keywords: "らっとぷるだうん back せなか 広背筋 マシン", defaultWeight: 45, defaultReps: 10 },
  { id: "chin-up", name: "チンニング（懸垂）", bodyPart: "背中", keywords: "ちんにんぐ けんすい pullup back せなか 広背筋", defaultWeight: 0, defaultReps: 8 },
  { id: "bent-over-row", name: "ベントオーバーロウ", bodyPart: "背中", keywords: "べんとおーばーろう back せなか バーベル", defaultWeight: 50, defaultReps: 10 },
  { id: "one-hand-dumbbell-row", name: "ワンハンドダンベルロウ", bodyPart: "背中", keywords: "わんはんどだんべるろう db back せなか", defaultWeight: 22, defaultReps: 10 },
  { id: "seated-cable-row", name: "シーテッドケーブルロウ", bodyPart: "背中", keywords: "しーてっどけーぶるろう back せなか 僧帽筋", defaultWeight: 45, defaultReps: 12 },
  { id: "t-bar-row", name: "Tバーロウ", bodyPart: "背中", keywords: "てぃーばーろう tbar back せなか", defaultWeight: 40, defaultReps: 10 },
  { id: "straight-arm-pulldown", name: "ストレートアームプルダウン", bodyPart: "背中", keywords: "すとれーとあーむぷるだうん cable back せなか", defaultWeight: 20, defaultReps: 12 },
  { id: "back-extension", name: "バックエクステンション", bodyPart: "背中", keywords: "ばっくえくすてんしょん back せなか 腰", defaultWeight: 10, defaultReps: 15 },

  // 脚 (Legs)
  { id: "barbell-squat", name: "バーベルスクワット", bodyPart: "脚", keywords: "ばーべるすくわっと squat legs あし 大腿四頭筋", defaultWeight: 80, defaultReps: 8 },
  { id: "leg-press", name: "レッグプレス", bodyPart: "脚", keywords: "れっぐぷれす legs あし マシン", defaultWeight: 100, defaultReps: 12 },
  { id: "bulgarian-squat", name: "ブルガリアンスクワット", bodyPart: "脚", keywords: "ぶるがりあんすくわっと legs あし お尻", defaultWeight: 16, defaultReps: 10 },
  { id: "romanian-deadlift", name: "ルーマニアンデッドリフト（RDL）", bodyPart: "脚", keywords: "るーまにあんでっどりふと rdl legs あし ハムストリングス", defaultWeight: 60, defaultReps: 10 },
  { id: "leg-extension", name: "レッグエクステンション", bodyPart: "脚", keywords: "れっぐえくすてんしょん legs あし 前もも マシン", defaultWeight: 40, defaultReps: 12 },
  { id: "leg-curl", name: "レッグカール", bodyPart: "脚", keywords: "れっぐかーる legs あし 裏もも ハム マシン", defaultWeight: 35, defaultReps: 12 },
  { id: "hip-thrust", name: "ヒップスラスト", bodyPart: "脚", keywords: "ひっぷすらすと legs あし お尻 大殿筋", defaultWeight: 60, defaultReps: 12 },
  { id: "standing-calf-raise", name: "スタンディングカーフレイズ", bodyPart: "脚", keywords: "すたんでぃんぐかーふれいず legs あし ふくらはぎ", defaultWeight: 40, defaultReps: 15 },
  { id: "hack-squat", name: "ハックスクワット", bodyPart: "脚", keywords: "はっくすくわっと legs あし マシン", defaultWeight: 60, defaultReps: 10 },

  // 肩 (Shoulders)
  { id: "overhead-press", name: "オーバーヘッドプレス（ミリタリープレス）", bodyPart: "肩", keywords: "おーばーへっどぷれす みりたりーぷれす ohp shoulder かた 三角筋", defaultWeight: 35, defaultReps: 10 },
  { id: "dumbbell-shoulder-press", name: "ダンベルショルダープレス", bodyPart: "肩", keywords: "だんべるしょるだーぷれす db shoulder かた", defaultWeight: 16, defaultReps: 10 },
  { id: "side-raise", name: "ダンベルサイドレイズ", bodyPart: "肩", keywords: "さいどれいず side raise shoulder かた 三角筋中部", defaultWeight: 8, defaultReps: 15 },
  { id: "cable-side-raise", name: "ケーブルサイドレイズ", bodyPart: "肩", keywords: "けーぶるさいどれいず cable shoulder かた", defaultWeight: 5, defaultReps: 15 },
  { id: "rear-delt-fly", name: "リアデルトフライ（ペックデックリア）", bodyPart: "肩", keywords: "りあでるとふらい shoulder かた 三角筋後部", defaultWeight: 25, defaultReps: 15 },
  { id: "dumbbell-rear-raise", name: "ダンベルリアレイズ", bodyPart: "肩", keywords: "りあれいず db shoulder かた 後部", defaultWeight: 6, defaultReps: 15 },
  { id: "upright-row", name: "アップライトロウ", bodyPart: "肩", keywords: "あっぷらいとろう shoulder かた 僧帽筋", defaultWeight: 25, defaultReps: 12 },
  { id: "face-pull", name: "フェイスプル", bodyPart: "肩", keywords: "ふぇいすぷる cable shoulder かた リア", defaultWeight: 15, defaultReps: 15 },
  { id: "front-raise", name: "フロントレイズ", bodyPart: "肩", keywords: "ふろんとれいず shoulder かた 前部", defaultWeight: 8, defaultReps: 12 },

  // 腕 (Arms)
  { id: "barbell-curl", name: "バーベルカール", bodyPart: "腕", keywords: "ばーべるかーる arm うで 上腕二頭筋", defaultWeight: 25, defaultReps: 10 },
  { id: "dumbbell-curl", name: "ダンベルカール", bodyPart: "腕", keywords: "だんべるかーる db arm うで 二頭", defaultWeight: 12, defaultReps: 10 },
  { id: "incline-dumbbell-curl", name: "インクラインダンベルカール", bodyPart: "腕", keywords: "いんくらいんだんべるかーる db arm うで 二頭", defaultWeight: 10, defaultReps: 10 },
  { id: "hammer-curl", name: "ハンマーカール", bodyPart: "腕", keywords: "はんまーかーる db arm うで 上腕筋 前腕", defaultWeight: 12, defaultReps: 12 },
  { id: "preacher-curl", name: "プリチャーカール", bodyPart: "腕", keywords: "ぷりちゃーかーる arm うで 二頭", defaultWeight: 20, defaultReps: 10 },
  { id: "cable-pushdown", name: "ケーブルプレスダウン", bodyPart: "腕", keywords: "けーぶるぷれすだうん cable arm うで 上腕三頭筋", defaultWeight: 20, defaultReps: 12 },
  { id: "skull-crusher", name: "スカルクラッシャー（ライイングトライセプス）", bodyPart: "腕", keywords: "すかるくらっしゃー ezバー arm うで 三頭", defaultWeight: 20, defaultReps: 10 },
  { id: "overhead-triceps-extension", name: "オーバーヘッドトライセプスエクステンション", bodyPart: "腕", keywords: "おーばーへっどとらいせぷす arm うで 三頭", defaultWeight: 14, defaultReps: 12 },
  { id: "wrist-curl", name: "リストカール", bodyPart: "腕", keywords: "りすとかーる arm うで 前腕", defaultWeight: 15, defaultReps: 15 },

  // 体幹 (Core)
  { id: "ab-roller", name: "アブローラー（腹筋ローラー）", bodyPart: "体幹", keywords: "あぶろーらー ふっきんろーらー core たいかん 腹直筋", defaultWeight: 0, defaultReps: 12 },
  { id: "hanging-leg-raise", name: "ハンギングレッグレイズ", bodyPart: "体幹", keywords: "はんぎんぐれっぐれいず core たいかん 腹筋 下部", defaultWeight: 0, defaultReps: 12 },
  { id: "cable-crunch", name: "ケーブルクランチ", bodyPart: "体幹", keywords: "けーぶるくらんち cable core たいかん 腹筋", defaultWeight: 25, defaultReps: 15 },
  { id: "plank", name: "プランク（秒数入力推奨）", bodyPart: "体幹", keywords: "ぷらんく core たいかん インナー", defaultWeight: 0, defaultReps: 60 },
  { id: "side-bend", name: "ダンベルサイドベンド", bodyPart: "体幹", keywords: "さいどべんど core たいかん 腹斜筋", defaultWeight: 16, defaultReps: 15 },
];