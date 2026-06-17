"use client";

import { useState, useRef, useCallback, useEffect } from "react";

// ── Types ──────────────────────────────────
interface GenerateResult {
  imagePrompt: string;
  klingPrompt: string;
  cameraLanguage: string;
  cameraMovement: string;
  narration: string;
  douyinTitle: string;
}

interface QuotaInfo {
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
}

type AppStage = "password" | "generate";

// ── Field descriptors ──────────────────────
const FIELDS: { key: keyof GenerateResult; label: string; icon: string; accent: string }[] = [
  { key: "imagePrompt", label: "画面描述词", icon: "🖼️", accent: "border-l-blue-500" },
  { key: "klingPrompt",  label: "可灵提示词", icon: "🎬", accent: "border-l-purple-500" },
  { key: "cameraLanguage", label: "镜头语言", icon: "📷", accent: "border-l-emerald-500" },
  { key: "cameraMovement", label: "运镜方式", icon: "🎥", accent: "border-l-orange-500" },
  { key: "narration",   label: "旁白文案", icon: "🎙️", accent: "border-l-pink-500" },
  { key: "douyinTitle", label: "抖音标题", icon: "📱", accent: "border-l-yellow-500" },
];

// ── Copy button ────────────────────────────
function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }, [text]);

  return (
    <button onClick={copy} className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1 shrink-0">
      {copied ? (
        <><svg className="w-3.5 h-3.5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>已复制</>
      ) : (
        <><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeWidth={2} /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeWidth={2} /></svg>复制</>
      )}
    </button>
  );
}

// ── Password screen ────────────────────────
function PasswordScreen({ onUnlock }: { onUnlock: (pw: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pw = ref.current?.value || "";
    if (!pw) return;
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (res.ok) onUnlock(pw);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-gray-900/50 p-8 text-center animate-fade-in">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-lg font-bold shadow-lg shadow-blue-600/20">
          AV
        </div>
        <h1 className="mb-1 text-lg font-bold text-gray-100">AI Video Factory</h1>
        <p className="mb-6 text-sm text-gray-500">请输入访问密码</p>
        <form onSubmit={submit} className="space-y-4">
          <input
            ref={ref}
            type="password"
            placeholder="密码"
            className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 text-center"
            autoFocus
          />
          {error && <p className="text-xs text-red-400 animate-slide-down">密码错误，请重试</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 transition-all duration-200"
          >
            {loading ? "验证中..." : "进入"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Quota badge ────────────────────────────
function QuotaBadge({ quota }: { quota: QuotaInfo | null }) {
  if (!quota) return null;
  const pct = (quota.used / quota.limit) * 100;
  const isLow = quota.remaining <= 1;
  return (
    <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-800/40 rounded-full px-3 py-1.5 border border-gray-700/50">
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
      <span>今日已用 <strong className={isLow ? "text-red-400" : "text-gray-300"}>{quota.used}</strong> / {quota.limit}</span>
      <div className="w-16 h-1.5 rounded-full bg-gray-700 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isLow ? "bg-red-500" : pct > 60 ? "bg-yellow-500" : "bg-blue-500"
          }`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

// ── Generate form ──────────────────────────
function GenerateForm({
  onGenerate,
  loading,
}: {
  onGenerate: (topic: string) => void;
  loading: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = ref.current?.value.trim();
    if (topic) onGenerate(topic);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="topic" className="block text-sm font-medium text-gray-300 mb-2">
          输入视频主题
        </label>
        <textarea
          ref={ref}
          id="topic"
          rows={4}
          placeholder="例如：春日西湖边的晨跑，展现城市与自然的融合..."
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-3 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none transition-colors"
          disabled={loading}
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            生成中...
          </>
        ) : (
          "生成内容"
        )}
      </button>
    </form>
  );
}

// ── Results display ─────────────────────────
function ResultsCard({
  result,
  error,
}: {
  result: GenerateResult | null;
  error: string | null;
}) {
  if (error) {
    return (
      <div className="rounded-lg border border-red-800/50 bg-red-900/20 p-4 animate-fade-in">
        <p className="text-sm text-red-400">{error}</p>
      </div>
    );
  }
  if (!result) return null;

  return (
    <div className="space-y-3 animate-fade-in">
      <h2 className="text-lg font-semibold text-gray-200 flex items-center gap-2">
        <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        生成结果
      </h2>

      <div className="grid gap-3">
        {FIELDS.map((f) => {
          const text = result[f.key];
          return (
            <div
              key={f.key}
              className={`rounded-lg border border-gray-700/50 bg-gray-800/30 border-l-4 ${f.accent} p-4 transition-colors hover:bg-gray-800/50`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{f.icon}</span>
                  <span className="text-sm font-medium text-gray-300">{f.label}</span>
                </div>
                <CopyBtn text={text} />
              </div>
              <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">{text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Loading skeleton ────────────────────────
function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-fade-in">
      <h2 className="text-lg font-semibold text-gray-200 flex items-center gap-2">
        <svg className="w-5 h-5 text-blue-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        AI 正在创作...
      </h2>
      <div className="grid gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-lg border border-gray-700/50 bg-gray-800/20 border-l-4 border-l-gray-600 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 rounded bg-gray-700 animate-pulse" />
              <div className="w-16 h-3 rounded bg-gray-700 animate-pulse" />
            </div>
            <div className="space-y-2">
              <div className="w-full h-3 rounded bg-gray-700/60 animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
              <div className="w-3/4 h-3 rounded bg-gray-700/60 animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ──────────────────────────────
export default function Home() {
  const [stage, setStage] = useState<AppStage>("password");
  const [password, setPassword] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [quotaLoading, setQuotaLoading] = useState(false);

  // Fetch quota on mount and after each generation
  const fetchQuota = useCallback(async () => {
    setQuotaLoading(true);
    try {
      const res = await fetch("/api/check-quota");
      if (res.ok) {
        const data = await res.json();
        if (data.success) setQuota(data.data);
      }
    } catch { /* ignore */ }
    finally { setQuotaLoading(false); }
  }, []);

  useEffect(() => { if (stage === "generate") fetchQuota(); }, [stage, fetchQuota]);

  const handleUnlock = (pw: string) => {
    setPassword(pw);
    setStage("generate");
  };

  const handleGenerate = async (topic: string) => {
    if (!password) return;
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) { setStage("password"); setPassword(null); return; }
        if (res.status === 429) { setError(data.error || "今日生成次数已达上限"); return; }
        setError(data.error || "请求失败");
        return;
      }
      if (data.success && data.data) {
        setResult(data.data);
        fetchQuota(); // refresh quota
      } else {
        setError("返回数据格式异常");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "网络错误，请检查连接");
    } finally {
      setLoading(false);
    }
  };

  if (stage === "password") {
    return <PasswordScreen onUnlock={handleUnlock} />;
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-3xl px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-sm font-bold shadow-lg shadow-blue-600/20">
                AV
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-100">AI Video Factory</h1>
                <p className="text-xs text-gray-500">智能短视频创意生成器</p>
              </div>
            </div>
            <QuotaBadge quota={quota} />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-8 space-y-8">
        <div className="text-center space-y-2">
          <p className="text-sm text-gray-500">
            输入一个主题，AI 将为你生成画面描述、提示词、镜头语言、运镜方式、旁白文案和抖音标题
          </p>
          {quota && quota.remaining <= 1 && (
            <p className="text-xs text-red-400/80">⚠️ 今日剩余次数不多了，请合理使用</p>
          )}
        </div>

        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
          <GenerateForm onGenerate={handleGenerate} loading={loading} />
        </div>

        {loading && <LoadingSkeleton />}
        <ResultsCard result={result} error={error} />
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 bg-gray-900/50">
        <div className="mx-auto max-w-3xl px-4 py-4 text-center">
          <p className="text-xs text-gray-600">Powered by DeepSeek API · AI Video Factory · 每日免费 {quota?.limit ?? 5} 次</p>
        </div>
      </footer>
    </div>
  );
}
