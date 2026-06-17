import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Video Factory - 智能短视频创意生成器",
  description: "AI 驱动的短视频创意工具，一键生成画面描述、提示词、镜头语言、运镜方式、旁白文案和抖音标题",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-gray-950 text-gray-100">
        {children}
      </body>
    </html>
  );
}
