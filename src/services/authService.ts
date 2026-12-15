import { captchaSiteKey, OnlineError, supabase } from '../lib/supabase';

export async function hasPlayerSession(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

export async function signInPlayer(captchaToken?: string): Promise<void> {
  if (!supabase) throw new OnlineError('not_configured');
  if (await hasPlayerSession()) return;
  if (captchaSiteKey && !captchaToken) throw new OnlineError('captcha');
  const { error } = await supabase.auth.signInAnonymously({ options: { captchaToken } });
  if (error) throw new OnlineError('auth');
}
