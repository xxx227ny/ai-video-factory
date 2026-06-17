const DAILY_LIMIT = 5;

interface QuotaEntry {
  count: number;
}

interface QuotaStore {
  [date: string]: {
    [ip: string]: QuotaEntry;
  };
}

// 内存存储，兼容 serverless 环境（Cloudflare Pages 无本地文件系统）
const memStore: QuotaStore = {};

function getDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function readStore(): QuotaStore {
  return memStore;
}

function writeStore(store: QuotaStore): void {
  Object.assign(memStore, store);
}

export interface QuotaInfo {
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
}

export function getQuota(ip: string): QuotaInfo {
  const store = readStore();
  const date = getDateKey();
  const used = store[date]?.[ip]?.count ?? 0;

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  return {
    used,
    limit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - used),
    resetAt: tomorrow.toISOString(),
  };
}

export function checkQuota(ip: string): QuotaInfo {
  return getQuota(ip);
}

export function consumeQuota(ip: string): QuotaInfo {
  const store = readStore();
  const date = getDateKey();

  if (!store[date]) store[date] = {};
  if (!store[date][ip]) store[date][ip] = { count: 0 };
  store[date][ip].count += 1;

  writeStore(store);
  return getQuota(ip);
}
