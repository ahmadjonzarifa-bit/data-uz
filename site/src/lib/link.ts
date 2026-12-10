// Внутренние ссылки с учётом базового пути (на GitHub Pages сайт живёт в подпапке /data-uz/)
import { resolve } from '$app/paths';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const r = resolve as (p: string) => string;
export const homeHref = () => r('/');
export const indHref = (id: string) => r(`/i/${id}`);
export const banksHref = () => r('/sectors/banks');
export const bankHref = (slug: string) => r(`/sectors/banks/${slug}`);
export const oilGasHref = () => r('/sectors/oil-gas');
export const ogHref = (slug: string) => r(`/sectors/oil-gas/${slug}`);
