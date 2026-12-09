// Клиент Supabase для админки. Ключ публичный (publishable): читать данные он не даёт —
// чтение разрешено только вошедшим админам (правила доступа в supabase/schema.sql).
import { createClient } from '@supabase/supabase-js';
// публичные значения подставляются при сборке (Vercel → Environment Variables, префикс PUBLIC_)
const env = { PUBLIC_SUPABASE_URL: import.meta.env.PUBLIC_SUPABASE_URL as string | undefined, PUBLIC_SUPABASE_KEY: import.meta.env.PUBLIC_SUPABASE_KEY as string | undefined };

export const configured = !!(env.PUBLIC_SUPABASE_URL && env.PUBLIC_SUPABASE_KEY);
export const supabase = createClient(env.PUBLIC_SUPABASE_URL || 'https://example.supabase.co', env.PUBLIC_SUPABASE_KEY || 'missing', {
	auth: { persistSession: true, storageKey: 'data-uz-admin:auth' }
});
