import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL ?? '';
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';

function isProjectUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/.test(parsed.hostname)
      && parsed.pathname === '/' && !parsed.port && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
  } catch { return false; }
}

export const supabase = isProjectUrl(url) && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
  ? createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, {
      ...init,
      signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(8500)]) : AbortSignal.timeout(8500),
    }) },
  })
  : null;
export const onlineAvailable = supabase !== null;
export const captchaSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '';

export async function onlineRpc<T>(name: string, parameters: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new OnlineError('not_configured');
  const client = supabase;
  const call = () => client.rpc(name, parameters).abortSignal(AbortSignal.timeout(8500));
  let { data, error, status } = await call();
  if (status === 401 && error?.code === 'PGRST301') {
    const refreshed = await client.auth.refreshSession();
    if (refreshed.error || !refreshed.data.session) throw new OnlineError('expired');
    ({ data, error, status } = await call());
  }
  if (status === 401) throw new OnlineError('expired');
  if (status === 0 || status >= 500) throw new OnlineError('network');
  if (error) throw new OnlineError(error.code === 'P0001' ? error.message : error.code || 'network');
  return data as T;
}

export class OnlineError extends Error {
  constructor(readonly code: string) { super(code); }
}

export function onlineMessage(error: unknown): string {
  const code = error instanceof OnlineError ? error.code : '';
  switch (code) {
    case 'not_configured': return 'Chế độ online đang chờ cấu hình Supabase.';
    case 'question_bank_unavailable': return 'Ngân hàng câu hỏi online chưa được kích hoạt.';
    case 'submission_rate_limit': return 'Máy chủ đang giới hạn tốc độ hoặc số lần nộp. Hãy đợi rồi thử lại.';
    case 'session_rate_limit': return 'Bạn đã mở nhiều phiên trong giờ này. Hãy đợi hoặc luyện tập cục bộ.';
    case 'stale_question': return 'Tiến độ đã thay đổi ở tab khác. Hãy đồng bộ lại từ menu.';
    case 'captcha': return 'Hãy hoàn thành xác minh trước khi vào chế độ online.';
    case 'expired': return 'Phiên đăng nhập đã hết hạn. Hãy về trang chính và chọn chơi xếp hạng để đăng nhập lại.';
    case 'network': return 'Mất kết nối. Khi có mạng, hãy thử lại thao tác hoặc đồng bộ trong menu tạm dừng.';
    case 'auth': return 'Không đăng nhập được. Hãy kiểm tra kết nối hoặc thử lại.';
    case '42501': return 'Danh tính này không còn truy cập được phiên. Hãy về menu và mở phiên online.';
    default: return 'Chưa kết nối được máy chủ. Bạn có thể thử lại hoặc chọn luyện tập.';
  }
}
