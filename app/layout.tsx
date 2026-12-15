import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://muscle-app-gray.vercel.app"),
  title: "IRON LOG - 漸進性過負荷＆1RM管理筋トレアプリ",
  description:
    "前回記録から次回狙うべき重量・回数を自動提案。推定1RM計算、部位別管理、PR達成カード生成を1画面で完結できる筋トレ記録アプリ。",
  openGraph: {
    title: "IRON LOG - 漸進性過負荷＆1RM管理筋トレアプリ",
    description:
      "「今日何キロ挙げればいい？」を自動計算。ジムのインターバル中に片手3秒で記録できるトレーニー向けWebアプリ。",
    url: "https://muscle-app-gray.vercel.app",
    siteName: "IRON LOG",
    locale: "ja_JP",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "IRON LOG - 漸進性過負荷＆1RM管理筋トレアプリ",
    description:
      "「今日何キロ挙げればいい？」を自動計算。推定1RM＆PR達成カード生成対応の筋トレ記録アプリ。",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  );
}