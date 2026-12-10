// Переводы каталога на английский и узбекский (латиница). Русские тексты — в catalog.ts.
// Узбекские формулировки стоит проверить носителем языка перед запуском.

type Tr = Record<string, string>;
export interface IndTr {
	en: Tr;
	uz: Tr;
}

export const IND_TR: Record<string, IndTr> = {
	cpi_yoy: {
		en: {
			name: 'Inflation',
			short: 'Inflation, % y/y',
			freqLabel: 'monthly',
			code: 'INFLATION',
			definition: 'Growth of the consumer price index over 12 months: how much more a typical basket of goods and services costs than in the same month a year earlier.',
			howToRead: 'Falling inflation gives room to ease monetary policy. The figure is compared with the central bank target and the real interest rate.',
			context: 'The CBU inflation target is 5%.'
		},
		uz: {
			name: 'Inflyatsiya',
			short: 'Inflyatsiya, % y/y',
			freqLabel: 'har oy',
			code: 'INFLYATSIYA',
			definition: 'Isteʼmol narxlari indeksining 12 oylik oʻsishi: odatiy tovar va xizmatlar savatchasi oʻtgan yilning shu oyiga nisbatan qanchaga qimmatlashgani.',
			howToRead: 'Inflyatsiyaning pasayishi pul-kredit siyosatini yumshatish uchun imkoniyat yaratadi. Koʻrsatkich Markaziy bank maqsadi va real stavka bilan solishtiriladi.',
			context: 'Markaziy bankning inflyatsiya boʻyicha maqsadi — 5%.'
		}
	},
	policy_rate: {
		en: {
			name: 'CBU policy rate',
			short: 'Policy rate, %',
			freqLabel: 'by CBU decision, ~8 times a year',
			code: 'POLICY RATE',
			definition: 'The rate at which the central bank provides and absorbs bank liquidity. The main monetary policy instrument.',
			howToRead: 'Economists look at the real rate — the policy rate minus inflation. A positive real rate means tight policy.'
		},
		uz: {
			name: 'Markaziy bankning asosiy stavkasi',
			short: 'Asosiy stavka, %',
			freqLabel: 'MB qarori boʻyicha, yiliga ~8 marta',
			code: 'ASOSIY STAVKA',
			definition: 'Markaziy bank banklarga likvidlik beradigan va ulardan likvidlikni jalb qiladigan stavka. Pul-kredit siyosatining asosiy vositasi.',
			howToRead: 'Real stavkaga qaraladi — asosiy stavka minus inflyatsiya. Ijobiy real stavka qatʼiy siyosatni bildiradi.'
		}
	},
	m2: {
		en: {
			name: 'Money supply M2',
			short: 'M2, UZS trn',
			unit: 'UZS trn',
			freqLabel: 'monthly',
			code: 'M2',
			definition: 'Broad money: cash outside banks, transferable, savings and time deposits in national and foreign currency (IMF methodology). End-of-month stock.',
			howToRead: 'M2 growth is compared with nominal GDP growth: faster growth adds to inflation.'
		},
		uz: {
			name: 'M2 pul massasi',
			short: 'M2, trln soʻm',
			unit: 'trln soʻm',
			freqLabel: 'har oy',
			code: 'M2',
			definition: 'Keng pul massasi: banklardan tashqaridagi naqd pul, milliy va xorijiy valyutadagi oʻtkaziladigan, jamgʻarma va muddatli depozitlar (XVF metodikasi). Oy oxiridagi qoldiq.',
			howToRead: 'M2 oʻsish surʼati nominal YaIM oʻsishi bilan solishtiriladi: tezroq oʻsish inflyatsiya omili hisoblanadi.'
		}
	},
	monetization: {
		en: {
			name: 'Monetization of the economy',
			short: 'Monetization, % of GDP',
			unit: '% of GDP',
			freqLabel: 'annual',
			code: 'MONETIZATION',
			definition: 'Broad money as a percentage of GDP (World Bank methodology): how well the economy is supplied with money.',
			howToRead: 'Low monetization limits credit and investment. Economic security literature uses about 50% as a benchmark.'
		},
		uz: {
			name: 'Iqtisodiyot monetizatsiyasi',
			short: 'Monetizatsiya, YaIMga %',
			unit: 'YaIMga %',
			freqLabel: 'har yili',
			code: 'MONETIZATSIYA',
			definition: 'Keng pul massasining YaIMga nisbati, foizda (Jahon banki metodikasi): iqtisodiyot pul bilan qanchalik taʼminlangani.',
			howToRead: 'Past monetizatsiya kredit va investitsiyalarni cheklaydi. Iqtisodiy xavfsizlik adabiyotida moʻljal — taxminan 50%.'
		}
	},
	usd_uzs: {
		en: {
			name: 'US dollar exchange rate',
			short: 'USD/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'USD/UZS',
			definition: 'The official exchange rate of the sum against the US dollar set by the CBU.',
			howToRead: 'Gradual depreciation within the inflation differential is normal; sharp moves signal balance-of-payments pressure.'
		},
		uz: {
			name: 'AQSh dollari kursi',
			short: 'USD/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'USD/UZS',
			definition: 'Markaziy bank tomonidan belgilanadigan soʻmning AQSh dollariga nisbatan rasmiy kursi.',
			howToRead: 'Inflyatsiya farqi doirasida asta-sekin qadrsizlanish — meʼyor; keskin harakatlar toʻlov balansiga bosim belgisi.'
		}
	},
	eur_uzs: {
		en: {
			name: 'Euro exchange rate',
			short: 'EUR/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'EUR/UZS',
			definition: 'The official exchange rate of the sum against the euro set by the CBU.',
			howToRead: 'The euro is the settlement currency with the EU; EUR/UZS largely mirrors EUR/USD on the world market.'
		},
		uz: {
			name: 'Yevro kursi',
			short: 'EUR/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'EUR/UZS',
			definition: 'Markaziy bank tomonidan belgilanadigan soʻmning yevroga nisbatan rasmiy kursi.',
			howToRead: 'Yevro — Yevropa Ittifoqi bilan hisob-kitob valyutasi; EUR/UZS asosan jahon bozoridagi EUR/USD harakatini takrorlaydi.'
		}
	},
	gbp_uzs: {
		en: {
			name: 'Pound sterling exchange rate',
			short: 'GBP/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'GBP/UZS',
			definition: 'The official exchange rate of the sum against the pound sterling set by the CBU.',
			howToRead: 'Driven mostly by GBP/USD on the world market.'
		},
		uz: {
			name: 'Funt sterling kursi',
			short: 'GBP/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'GBP/UZS',
			definition: 'Markaziy bank tomonidan belgilanadigan soʻmning funt sterlingga nisbatan rasmiy kursi.',
			howToRead: 'Asosan jahon bozoridagi GBP/USD kursi bilan belgilanadi.'
		}
	},
	jpy_uzs: {
		en: {
			name: 'Japanese yen exchange rate',
			short: 'JPY/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'JPY/UZS',
			definition: 'The official exchange rate of the sum against the Japanese yen (sums per 1 yen) set by the CBU.',
			howToRead: 'Reflects USD/JPY on the world market.'
		},
		uz: {
			name: 'Yaponiya iyenasi kursi',
			short: 'JPY/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'JPY/UZS',
			definition: 'Markaziy bank tomonidan belgilanadigan soʻmning Yaponiya iyenasiga nisbatan (1 iyena uchun soʻm) rasmiy kursi.',
			howToRead: 'Jahon bozoridagi USD/JPY kursini aks ettiradi.'
		}
	},
	chf_uzs: {
		en: {
			name: 'Swiss franc exchange rate',
			short: 'CHF/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'CHF/UZS',
			definition: 'The official exchange rate of the sum against the Swiss franc set by the CBU.',
			howToRead: 'The franc is a traditional safe-haven currency and usually strengthens in times of global stress.'
		},
		uz: {
			name: 'Shveytsariya franki kursi',
			short: 'CHF/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'CHF/UZS',
			definition: 'Markaziy bank tomonidan belgilanadigan soʻmning Shveytsariya frankiga nisbatan rasmiy kursi.',
			howToRead: 'Frank — anʼanaviy «himoya» valyutasi: jahon beqarorligi davrida odatda qimmatlashadi.'
		}
	},
	cny_uzs: {
		en: {
			name: 'Chinese yuan exchange rate',
			short: 'CNY/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'CNY/UZS',
			definition: 'The official exchange rate of the sum against the Chinese yuan set by the CBU.',
			howToRead: 'Matters for trade with China, one of Uzbekistan’s largest trading partners.'
		},
		uz: {
			name: 'Xitoy yuani kursi',
			short: 'CNY/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'CNY/UZS',
			definition: 'Markaziy bank tomonidan belgilanadigan soʻmning Xitoy yuaniga nisbatan rasmiy kursi.',
			howToRead: 'Oʻzbekistonning eng yirik savdo hamkorlaridan biri — Xitoy bilan savdo uchun muhim.'
		}
	},
	bank_assets: {
		en: {
			name: 'Banking sector assets',
			short: 'Bank assets, UZS trn',
			unit: 'UZS trn',
			freqLabel: 'monthly, end of month',
			definition: 'Total assets of all commercial banks in Uzbekistan.',
			howToRead: 'Assets growing faster than nominal GDP mean financial deepening; the structure matters — loans and liquid assets.'
		},
		uz: {
			name: 'Bank sektori aktivlari',
			short: 'Bank aktivlari, trln soʻm',
			unit: 'trln soʻm',
			freqLabel: 'har oy, oy oxirida',
			definition: 'Oʻzbekistondagi barcha tijorat banklarining jami aktivlari.',
			howToRead: 'Aktivlarning nominal YaIMdan tezroq oʻsishi bank tizimining chuqurlashuvini bildiradi; tarkib — kreditlar va likvid aktivlar muhim.'
		}
	},
	bank_loans: {
		en: {
			name: 'Bank loan portfolio',
			short: 'Bank loans, UZS trn',
			unit: 'UZS trn',
			freqLabel: 'monthly, end of month',
			definition: 'Outstanding loans issued by commercial banks.',
			howToRead: 'Loan growth is compared with inflation and deposit growth: fast growth without deposits raises reliance on external and state funding.'
		},
		uz: {
			name: 'Banklarning kredit portfeli',
			short: 'Bank kreditlari, trln soʻm',
			unit: 'trln soʻm',
			freqLabel: 'har oy, oy oxirida',
			definition: 'Tijorat banklari bergan kreditlar qoldigʻi.',
			howToRead: 'Kreditlar oʻsishi inflyatsiya va depozitlar oʻsishi bilan solishtiriladi: depozitlarsiz tez oʻsish tashqi va davlat moliyalashtirishiga bogʻliqlikni oshiradi.'
		}
	},
	bank_deposits: {
		en: {
			name: 'Bank deposits',
			short: 'Deposits, UZS trn',
			unit: 'UZS trn',
			freqLabel: 'monthly, end of month',
			definition: 'Outstanding client deposits in commercial banks.',
			howToRead: 'The main funding source for banks; when loans exceed deposits, lending is also funded from other sources.'
		},
		uz: {
			name: 'Banklardagi depozitlar',
			short: 'Depozitlar, trln soʻm',
			unit: 'trln soʻm',
			freqLabel: 'har oy, oy oxirida',
			definition: 'Tijorat banklaridagi mijozlar depozitlari qoldigʻi.',
			howToRead: 'Banklarning asosiy moliyalashtirish manbai; kreditlar depozitlardan koʻp boʻlsa, kreditlar boshqa manbalardan ham moliyalashtiriladi.'
		}
	},
	bank_capital: {
		en: {
			name: 'Bank capital',
			short: 'Bank capital, UZS trn',
			unit: 'UZS trn',
			freqLabel: 'monthly, end of month',
			definition: 'Balance-sheet equity of commercial banks.',
			howToRead: 'A buffer against losses; compared with assets and risks — see capital adequacy.'
		},
		uz: {
			name: 'Banklar kapitali',
			short: 'Banklar kapitali, trln soʻm',
			unit: 'trln soʻm',
			freqLabel: 'har oy, oy oxirida',
			definition: 'Tijorat banklarining balans boʻyicha oʻz kapitali.',
			howToRead: 'Zararlar uchun zaxira; aktivlar va xatarlar bilan solishtiriladi — kapital yetarliligiga qarang.'
		}
	},
	bank_npl: {
		en: {
			name: 'Non-performing loans (NPL)',
			short: 'NPL ratio, %',
			unit: '%',
			freqLabel: 'monthly, end of month',
			definition: 'Share of non-performing loans (NPL) in commercial banks’ loan portfolio.',
			howToRead: 'A rising NPL ratio signals worsening loan quality; read it with loan growth — fast portfolio growth temporarily dilutes the ratio.'
		},
		uz: {
			name: 'Muammoli kreditlar (NPL)',
			short: 'NPL ulushi, %',
			unit: '%',
			freqLabel: 'har oy, oy oxirida',
			definition: 'Tijorat banklari kredit portfelidagi muammoli kreditlar (NPL) ulushi.',
			howToRead: 'NPL ulushining oʻsishi kreditlar sifati yomonlashayotganini bildiradi; kreditlar oʻsishi bilan birga oʻqiladi — portfelning tez oʻsishi ulushni vaqtincha kamaytiradi.'
		}
	},
	bank_car: {
		en: {
			name: 'Bank capital adequacy',
			short: 'Capital adequacy, %',
			unit: '%',
			freqLabel: 'monthly, end of month',
			definition: 'Regulatory capital adequacy ratio of the banking sector: capital to risk-weighted assets.',
			howToRead: 'Shows the capital buffer against risky assets; a decline means assets grow faster than capital.'
		},
		uz: {
			name: 'Banklar kapitalining yetarliligi',
			short: 'Kapital yetarliligi, %',
			unit: '%',
			freqLabel: 'har oy, oy oxirida',
			definition: 'Bank sektorining regulyativ kapital yetarliligi koeffitsiyenti: kapitalning xatar boʻyicha tortilgan aktivlarga nisbati.',
			howToRead: 'Xatarli aktivlar uchun kapital zaxirasini koʻrsatadi; pasayish aktivlar kapitaldan tezroq oʻsayotganini bildiradi.'
		}
	},
	bank_roe: {
		en: {
			name: 'Bank return on equity (ROE)',
			short: 'Bank ROE, %',
			unit: '%',
			freqLabel: 'monthly, end of month',
			definition: 'Net profit to total balance-sheet capital of the banking sector, per the CBU.',
			howToRead: 'Compared with inflation and the policy rate; high ROE alongside rising NPLs may signal underpriced risk.'
		},
		uz: {
			name: 'Banklar kapitali rentabelligi (ROE)',
			short: 'Banklar ROE, %',
			unit: '%',
			freqLabel: 'har oy, oy oxirida',
			definition: 'MB maʼlumotlariga koʻra, sof foydaning bank sektori balans boʻyicha jami kapitaliga nisbati.',
			howToRead: 'Inflyatsiya va asosiy stavka bilan solishtiriladi; muammoli kreditlar oʻsayotganda yuqori ROE xatarlar kam baholanganini bildirishi mumkin.'
		}
	},
	rub_uzs: {
		en: {
			name: 'Russian ruble exchange rate',
			short: 'RUB/UZS rate, UZS',
			unit: 'UZS',
			freqLabel: 'daily',
			code: 'RUB/UZS',
			definition: 'The official exchange rate of the sum against the Russian ruble.',
			howToRead: 'Matters for remittances and trade with Russia, Uzbekistan’s main partner.'
		},
		uz: {
			name: 'Rossiya rubli kursi',
			short: 'RUB/UZS kursi, soʻm',
			unit: 'soʻm',
			freqLabel: 'har kuni',
			code: 'RUB/UZS',
			definition: 'Soʻmning Rossiya rubliga nisbatan rasmiy kursi.',
			howToRead: 'Pul oʻtkazmalari va Oʻzbekistonning asosiy hamkori — Rossiya bilan savdo uchun muhim.'
		}
	},
	reserves: {
		en: {
			name: 'International reserves',
			short: 'Reserves, $ bn',
			unit: '$ bn',
			freqLabel: 'monthly, end of month',
			code: 'RESERVES',
			definition: 'Official reserve assets (IMF template): monetary gold, foreign currency, SDRs and the IMF reserve position. Controlled by the central bank and available to support the exchange rate and the balance of payments.',
			howToRead: 'Adequacy is measured in months of imports: the threshold is at least 3 months. Gold makes up a large share of Uzbekistan’s reserves.'
		},
		uz: {
			name: 'Xalqaro zaxiralar',
			short: 'Zaxiralar, mlrd $',
			unit: 'mlrd $',
			freqLabel: 'har oy, oy oxirida',
			code: 'ZAXIRALAR',
			definition: 'Rasmiy zaxira aktivlari (XVJ shabloni): monetar oltin, xorijiy valyuta, SDR va XVJdagi zaxira pozitsiyasi. Markaziy bank ularni kursni hamda toʻlov balansini qoʻllab-quvvatlash uchun ishlata oladi.',
			howToRead: 'Yetarlilik import oylari bilan baholanadi: chegara — kamida 3 oy. Oʻzbekiston zaxiralarining katta qismi — oltin.'
		}
	},
	gold: {
		en: {
			name: 'Gold price (measured bars)',
			short: 'Gold, UZS thous./g',
			unit: 'UZS thous.',
			freqLabel: 'daily',
			code: 'GOLD',
			definition: 'CBU selling price of a measured gold bar per gram (based on the 10 g bar).',
			howToRead: 'Reflects the world gold price and the sum exchange rate; affects the value of reserves.'
		},
		uz: {
			name: 'Oltin narxi (oʻlchovli quymalar)',
			short: 'Oltin, ming soʻm/g',
			unit: 'ming soʻm',
			freqLabel: 'har kuni',
			code: 'OLTIN',
			definition: 'Markaziy bankning oʻlchovli oltin quymasini sotish narxi, bir grammga (10 g quyma asosida).',
			howToRead: 'Jahon oltin narxi va soʻm kursini aks ettiradi; zaxiralar qiymatiga taʼsir qiladi.'
		}
	},
	exports: {
		en: {
			name: 'Exports of goods',
			short: 'Exports, $ bn',
			unit: '$ bn',
			freqLabel: 'monthly',
			code: 'EXPORTS',
			definition: 'Value of goods exported during the month, FOB prices. The monthly value is the difference between the year-to-date totals published by the Statistics Agency.',
			howToRead: 'Gold accounts for a large share of exports, so the series is volatile. Compare year on year rather than month on month.'
		},
		uz: {
			name: 'Tovarlar eksporti',
			short: 'Eksport, mlrd $',
			unit: 'mlrd $',
			freqLabel: 'har oy',
			code: 'EKSPORT',
			definition: 'Bir oyda eksport qilingan tovarlar qiymati, FOB narxlarida. Oylik qiymat — Statistika agentligi eʼlon qiladigan yil boshidan jamlangan natijalar farqi.',
			howToRead: 'Eksportning katta qismi oltin, shuning uchun qator beqaror. Oyma-oy emas, yilma-yil solishtiriladi.'
		}
	},
	imports: {
		en: {
			name: 'Imports of goods',
			short: 'Imports, $ bn',
			unit: '$ bn',
			freqLabel: 'monthly',
			code: 'IMPORTS',
			definition: 'Value of goods imported during the month, CIF prices. The monthly value is the difference between the year-to-date totals published by the Statistics Agency.',
			howToRead: 'Rising investment-goods imports signal investment activity; consumer-goods imports signal demand.'
		},
		uz: {
			name: 'Tovarlar importi',
			short: 'Import, mlrd $',
			unit: 'mlrd $',
			freqLabel: 'har oy',
			code: 'IMPORT',
			definition: 'Bir oyda import qilingan tovarlar qiymati, CIF narxlarida. Oylik qiymat — Statistika agentligi eʼlon qiladigan yil boshidan jamlangan natijalar farqi.',
			howToRead: 'Investitsion tovarlar importining oʻsishi — investitsion faollik belgisi; isteʼmol tovarlari — talab belgisi.'
		}
	},
	trade_balance: {
		en: {
			name: 'Goods trade balance',
			short: 'Trade balance, $ bn',
			unit: '$ bn',
			freqLabel: 'monthly',
			code: 'TRADE BAL.',
			definition: 'Goods exports minus goods imports for the month.',
			howToRead: 'A persistent deficit is financed by remittances, investment and debt — read it together with reserves and external debt.',
			derived: 'exports − imports'
		},
		uz: {
			name: 'Tovarlar savdosi saldosi',
			short: 'Savdo saldosi, mlrd $',
			unit: 'mlrd $',
			freqLabel: 'har oy',
			code: 'SALDO',
			definition: 'Bir oydagi tovarlar eksporti va importi oʻrtasidagi farq.',
			howToRead: 'Barqaror kamomad pul oʻtkazmalari, investitsiyalar va qarz hisobiga moliyalashtiriladi — zaxiralar va tashqi qarz bilan birga qaraladi.',
			derived: 'eksport − import'
		}
	},
	external_debt: {
		en: {
			name: 'External debt',
			short: 'External debt, $ bn',
			unit: '$ bn',
			freqLabel: 'annual, end of year',
			code: 'EXT. DEBT',
			definition: 'Total external debt of the government and the private sector at the end of the quarter.',
			howToRead: 'Assessed relative to GDP and exports. The security benchmark is 40–60% of GDP.'
		},
		uz: {
			name: 'Tashqi qarz',
			short: 'Tashqi qarz, mlrd $',
			unit: 'mlrd $',
			freqLabel: 'har yili, yil oxirida',
			code: 'TASHQI QARZ',
			definition: 'Chorak oxiridagi davlat va xususiy sektorning umumiy tashqi qarzi.',
			howToRead: 'YaIM va eksportga nisbatan baholanadi. Xavfsizlik moʻljali — YaIMning 40–60%.'
		}
	},
	budget_balance: {
		en: {
			name: 'State budget balance',
			short: 'Budget balance, % of GDP',
			unit: '% of GDP',
			freqLabel: 'quarterly',
			code: 'BUDGET',
			definition: 'Consolidated budget revenue minus expenditure since the start of the year, as a percentage of GDP.',
			howToRead: 'A negative value is a deficit. Both its size and the way it is financed matter.'
		},
		uz: {
			name: 'Davlat budjeti saldosi',
			short: 'Budjet saldosi, YaIMga %',
			unit: 'YaIMga %',
			freqLabel: 'har chorakda',
			code: 'BUDJET',
			definition: 'Yil boshidan buyon konsolidatsiyalashgan budjet daromadlari minus xarajatlari, YaIMga nisbatan foizda.',
			howToRead: 'Manfiy qiymat — kamomad. Uning hajmi ham, moliyalashtirish manbai ham muhim.'
		}
	},
	retail: {
		en: {
			name: 'Retail trade turnover',
			short: 'Retail, UZS trn',
			unit: 'UZS trn',
			freqLabel: 'monthly',
			code: 'RETAIL',
			definition: 'Monthly retail trade turnover in current prices.',
			howToRead: 'Nominal growth is compared with inflation: the real dynamics show consumer demand.'
		},
		uz: {
			name: 'Chakana savdo aylanmasi',
			short: 'Chakana savdo, trln soʻm',
			unit: 'trln soʻm',
			freqLabel: 'har oy',
			code: 'CHAKANA',
			definition: 'Joriy narxlarda bir oylik chakana savdo aylanmasi.',
			howToRead: 'Nominal oʻsish inflyatsiya bilan solishtiriladi: real dinamika isteʼmol talabini koʻrsatadi.'
		}
	},
	uzse_index: {
		en: {
			name: '“Tashkent” stock exchange index (UPI)',
			short: 'UPI index, points',
			unit: 'pts',
			freqLabel: 'on trading days',
			code: 'UZSE',
			definition: 'Price index of shares traded on the Republican Stock Exchange “Tashkent”. Calculated since 13 July 2022, base 1,000 points.',
			howToRead: 'The market is thin, so the index is sensitive to trades in individual stocks.'
		},
		uz: {
			name: '“Toshkent” birjasi indeksi (UPI)',
			short: 'UPI indeksi, punkt',
			unit: 'p.',
			freqLabel: 'savdo kunlarida',
			code: 'UZSE',
			definition: '“Toshkent” respublika fond birjasida savdo qilinadigan aksiyalar narx indeksi. 2022-yil 13-iyuldan hisoblanadi, baza — 1000 punkt.',
			howToRead: 'Bozor tor, shuning uchun indeks alohida qimmatli qogʻozlar bilan bitimlarga sezgir.'
		}
	}
};

export const RU_CODES: Record<string, string> = {
	usd_uzs: 'USD/UZS', rub_uzs: 'RUB/UZS', eur_uzs: 'EUR/UZS', gbp_uzs: 'GBP/UZS', jpy_uzs: 'JPY/UZS', chf_uzs: 'CHF/UZS', cny_uzs: 'CNY/UZS', gold: 'ЗОЛОТО', uzse_index: 'UZSE', cpi_yoy: 'ИНФЛЯЦИЯ', policy_rate: 'СТАВКА ЦБ',
	reserves: 'РЕЗЕРВЫ', m2: 'M2', monetization: 'МОНЕТИЗАЦИЯ', exports: 'ЭКСПОРТ', imports: 'ИМПОРТ', trade_balance: 'САЛЬДО',
	external_debt: 'ВНЕШ. ДОЛГ', bank_assets: 'АКТИВЫ БАНКОВ', bank_loans: 'КРЕДИТЫ', bank_deposits: 'ДЕПОЗИТЫ', bank_capital: 'КАПИТАЛ БАНКОВ', bank_npl: 'NPL', bank_car: 'ДОСТ. КАПИТАЛА', bank_roe: 'ROE БАНКОВ', budget_balance: 'БЮДЖЕТ', retail: 'РОЗНИЦА'
};

export const SOURCE_TR: Record<string, IndTr> = {
	cbu: {
		en: { name: 'Central Bank of the Republic of Uzbekistan', short: 'CBU' },
		uz: { name: 'Oʻzbekiston Respublikasi Markaziy banki', short: 'MB' }
	},
	stat: {
		en: { name: 'Statistics Agency under the President of the Republic of Uzbekistan', short: 'Statistics Agency' },
		uz: { name: 'Oʻzbekiston Respublikasi Prezidenti huzuridagi Statistika agentligi', short: 'Statistika agentligi' }
	},
	mf: {
		en: { name: 'Ministry of Economy and Finance of the Republic of Uzbekistan', short: 'MoEF' },
		uz: { name: 'Oʻzbekiston Respublikasi Iqtisodiyot va moliya vazirligi', short: 'Iqtisodiyot va moliya vazirligi' }
	},
	wb: {
		en: { name: 'World Bank, World Development Indicators', short: 'World Bank' },
		uz: { name: 'Jahon banki, World Development Indicators', short: 'Jahon banki' }
	},
	uzse: {
		en: { name: 'Republican Stock Exchange “Tashkent”', short: 'UZSE' },
		uz: { name: '“Toshkent” respublika fond birjasi', short: 'UZSE' }
	}
};

export const THEME_TR: Record<string, IndTr> = {
	money: { en: { name: 'Money & prices' }, uz: { name: 'Pul va narxlar' } },
	fx: { en: { name: 'Currency & reserves' }, uz: { name: 'Valyuta va zaxiralar' } },
	external: { en: { name: 'External sector' }, uz: { name: 'Tashqi sektor' } },
	government: { en: { name: 'Government' }, uz: { name: 'Davlat' } },
	markets: { en: { name: 'Markets & consumption' }, uz: { name: 'Bozorlar va isteʼmol' } },
	banks: { en: { name: 'Banks' }, uz: { name: 'Banklar' } }
};

export const COUNTRY_TR: Record<string, IndTr> = {
	UZB: { en: { name: 'Uzbekistan' }, uz: { name: 'Oʻzbekiston' } },
	KAZ: { en: { name: 'Kazakhstan' }, uz: { name: 'Qozogʻiston' } },
	RUS: { en: { name: 'Russia' }, uz: { name: 'Rossiya' } },
	TJK: { en: { name: 'Tajikistan' }, uz: { name: 'Tojikiston' } },
	KGZ: { en: { name: 'Kyrgyzstan' }, uz: { name: 'Qirgʻiziston' } },
	TKM: { en: { name: 'Turkmenistan' }, uz: { name: 'Turkmaniston' } }
};

export const EVENT_TR: IndTr[] = [
	{
		en: { label: 'FX market liberalization', text: 'The CBU moved to market-based exchange rate setting; the official sum rate changed almost twofold.' },
		uz: { label: 'valyuta bozorini liberallashtirish', text: 'Markaziy bank bozor kursiga oʻtdi; soʻmning rasmiy kursi deyarli ikki baravar oʻzgardi.' }
	},
	{
		en: { label: 'COVID-19', text: 'First confirmed case in Uzbekistan and introduction of quarantine restrictions.' },
		uz: { label: 'COVID-19', text: 'Oʻzbekistonda birinchi tasdiqlangan holat, karantin cheklovlarining joriy etilishi.' }
	}
];

export const CALENDAR_TR: IndTr[] = [
	{ en: { what: 'Banking system review', who: 'CBU' }, uz: { what: 'Bank tizimi sharhi', who: 'MB' } },
	{ en: { what: 'Foreign trade, November', who: 'Statistics Agency' }, uz: { what: 'Tashqi savdo, noyabr', who: 'Statistika agentligi' } },
	{ en: { what: 'Policy rate meeting', who: 'CBU' }, uz: { what: 'Asosiy stavka boʻyicha yigʻilish', who: 'MB' } },
	{ en: { what: 'Money supply, November', who: 'CBU' }, uz: { what: 'Pul massasi, noyabr', who: 'MB' } },
	{ en: { what: 'CPI, December', who: 'Statistics Agency' }, uz: { what: 'INI, dekabr', who: 'Statistika agentligi' } }
];

export const RESERVES_TR: IndTr[] = [
	{ en: { name: 'Monetary gold' }, uz: { name: 'Monetar oltin' } },
	{ en: { name: 'Foreign currency' }, uz: { name: 'Xorijiy valyuta' } },
	{ en: { name: 'Other assets' }, uz: { name: 'Boshqa aktivlar' } }
];

export const EXPORT_TR: IndTr[] = [
	{ en: { name: 'Gold' }, uz: { name: 'Oltin' } },
	{ en: { name: 'Services' }, uz: { name: 'Xizmatlar' } },
	{ en: { name: 'Textiles' }, uz: { name: 'Toʻqimachilik' } },
	{ en: { name: 'Food' }, uz: { name: 'Oziq-ovqat' } },
	{ en: { name: 'Chemicals & metals' }, uz: { name: 'Kimyo va metallar' } },
	{ en: { name: 'Other' }, uz: { name: 'Boshqa' } }
];
