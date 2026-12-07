import { error } from '@sveltejs/kit';
import { BY_ID, INDICATORS } from '#lib/data/catalog.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => INDICATORS.map((i) => ({ id: i.id }));

export const load: PageLoad = ({ params }) => {
	if (!BY_ID[params.id]) error(404, 'Показатель не найден');
	return { id: params.id };
};
