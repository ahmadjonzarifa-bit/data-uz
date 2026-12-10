import { error } from '@sveltejs/kit';
import { BANKS, bankSlug } from '#lib/data/store.ts';
import type { EntryGenerator, PageLoad } from './$types';

// карточки всех банков из данных ЦБ собираются заранее
export const entries: EntryGenerator = () => (BANKS?.banks ?? []).map((b) => ({ bank: bankSlug(b.name) }));

export const load: PageLoad = ({ params }) => {
	const bank = BANKS?.banks.find((b) => bankSlug(b.name) === params.bank);
	if (!bank) error(404, 'Банк не найден');
	return { bank };
};
