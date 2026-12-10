import { error } from '@sveltejs/kit';
import { OILGAS, ogSlug } from '#lib/data/oilgas.ts';
import type { EntryGenerator, PageLoad } from './$types';

// карточки всех нефтегазовых АО из данных openinfo.uz собираются заранее
export const entries: EntryGenerator = () => (OILGAS?.companies ?? []).map((c) => ({ company: ogSlug(c) }));

export const load: PageLoad = ({ params }) => {
	const company = OILGAS?.companies.find((c) => ogSlug(c) === params.company);
	if (!company) error(404, 'Компания не найдена');
	return { company };
};
