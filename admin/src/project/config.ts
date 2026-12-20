/**
 * EVERYTHING THAT IS DIFFERENT IN A NEW PROJECT IS HERE AND IN data.ts:
 * the name and the accent colour, what a record looks like, what is counted, the sections and their pages, the translations.
 * The components never need a change. `npm test` says in words what is wrong in this file.
 */
import { AlarmClock, Award, BadgeCheck, CalendarCheck, CalendarClock, CalendarDays, ChartNoAxesColumn, ClipboardList, Clock, Coins, Eye, Filter, Handshake, HeartHandshake, Hourglass, Layers, Loader, Megaphone, MousePointerClick, Receipt, Repeat, Ruler, Sparkles, Target, Timer, TrendingUp, UserCog, Users, UserX, Wallet } from 'lucide-react';
import { HUE } from '../lib/hue.ts';
import type { Option, Project, Row } from '../lib/types.ts';

/** The funnel in its own order. Stage names are written as they are in the source system. */
export const STAGES: Option[] = [
  { value: 'new', label: 'Yangi lid', color: HUE.sky },
  { value: 'noanswer', label: 'Javob bermadi', color: HUE.mint },
  { value: 'recall', label: 'Qayta aloqa', color: HUE.orange },
  { value: 'thinking', label: "O'ylab ko'radi", color: HUE.yellow },
  { value: 'meeting', label: 'Uchrashuv belgilandi', color: HUE.indigo },
  { value: 'won', label: "Sotuv bo'ldi", color: HUE.green, sem: 'won' },
  { value: 'lost', label: "Yo'qotildi", color: HUE.red, sem: 'lost' },
];
/** A field with two answers, as the source system has it. */
export const YES_NO: Option[] = [{ value: 'ha', label: 'Ha' }, { value: 'yoq', label: "Yo'q" }];
const open = (r: Row) => r.stage !== 'won' && r.stage !== 'lost';
const fromAds = (r: Row) => !!r.campaign;

export const project: Project = {
  brand: { name: 'Demo kompaniya', accent: '#3361e0', logo: null, lang: 'uz', currency: "so'm", timeZone: 'Asia/Tashkent', source: 'CRM' },

  // ── what a record looks like: these columns are the list behind a number, its filters and the Excel file ──
  entities: {
    lead: {
      unit: 'lid', date: 'created',
      columns: [
        { key: 'phone', label: 'Telefon', type: 'text' },
        { key: 'stage', label: 'Bosqich', type: 'stage', options: STAGES },
        { key: 'source', label: 'Manba', type: 'choice' },
        { key: 'owner', label: "Mas'ul xodim", type: 'person' },
        { key: 'created', label: 'Sana', type: 'date' },
        { key: 'cycle', label: 'Sotuvgacha', type: 'hours' },
        { key: 'reason', label: 'Sabab', type: 'choice' },
        { key: 'campaign', label: 'Kampaniya', type: 'choice' },
        { key: 'platform', label: 'Platforma', type: 'choice' },
        { key: 'returning', label: 'Qayta murojaat', type: 'choice', options: YES_NO },
        { key: 'came', label: 'Uchrashuvga keldi', type: 'choice', options: YES_NO },
        { key: 'forWhom', label: 'Kim uchun', type: 'choice' },
        { key: 'name', label: 'Lid nomi', type: 'text', excelOnly: true },
      ],
    },
    // one record per campaign per day, as the ads account reports it
    ad: {
      unit: 'kun', date: 'day',
      columns: [
        { key: 'campaign', label: 'Kampaniya', type: 'text' },
        { key: 'platform', label: 'Platforma', type: 'choice' },
        { key: 'day', label: 'Sana', type: 'date' },
        { key: 'spend', label: 'Sarf', type: 'money' },
        { key: 'impressions', label: "Ko'rishlar", type: 'number' },
        { key: 'clicks', label: 'Kliklar', type: 'number' },
      ],
    },
    // one record for each stage a lead has been in
    stay: {
      unit: 'lid', date: 'entered',
      columns: [
        { key: 'phone', label: 'Telefon', type: 'text' },
        { key: 'stage', label: 'Bosqich', type: 'stage', options: STAGES },
        { key: 'hours', label: 'Davomiyligi', type: 'hours' },
        { key: 'source', label: 'Manba', type: 'choice' },
        { key: 'owner', label: "Mas'ul xodim", type: 'person' },
        { key: 'entered', label: 'Bosqichga kirgan', type: 'date' },
      ],
    },
    task: {
      unit: 'vazifa',
      columns: [
        { key: 'title', label: 'Vazifa', type: 'text' },
        { key: 'deadline', label: 'Muddat', type: 'date' },
        { key: 'owner', label: "Mas'ul xodim", type: 'person' },
        { key: 'phone', label: 'Telefon', type: 'text' },
        { key: 'source', label: 'Manba', type: 'choice' },
      ],
    },
  },

  // ── what is counted: a card, a table cell and a list with the same name read the same line ──
  measures: {
    leads: { label: 'Barcha lidlar', entity: 'lead', color: HUE.blue, icon: Users },
    working: { label: 'Ishdagi lidlar', entity: 'lead', color: HUE.orange, icon: Loader, test: open },
    good: { label: 'Sifatli lidlar', entity: 'lead', color: HUE.indigo, icon: BadgeCheck, test: r => r.good === true },
    won: { label: "Sotuv bo'ldi", entity: 'lead', color: HUE.green, icon: Handshake, test: r => r.stage === 'won' },
    conversion: { label: 'Konversiya', entity: 'lead', color: HUE.teal, icon: TrendingUp, test: r => r.stage === 'won', of: 'leads' },
    lost: { label: "Yo'qotildi", entity: 'lead', color: HUE.red, icon: UserX, test: r => r.stage === 'lost' },
    meetingSet: { label: 'Uchrashuv belgilangan', entity: 'lead', color: HUE.green, icon: CalendarCheck, test: r => r.came != null },
    fresh: { label: 'Yangi lidlar', entity: 'lead', color: HUE.sky, icon: Sparkles, test: r => r.stage === 'new' },
    cycle: { label: 'Sotuvgacha', entity: 'lead', color: HUE.purple, icon: Clock, avg: 'cycle' },
    passed: { label: "Bosqichdan o'tish", entity: 'stay', color: HUE.orange, icon: Hourglass, test: r => r.now === false, avg: 'hours' },
    standing: { label: 'Hozir bosqichda', entity: 'stay', color: HUE.sky, icon: Layers, test: r => r.now === true },
    stale: { label: 'Bir haftadan uzoq', entity: 'stay', color: HUE.red, icon: AlarmClock, test: r => r.now === true && Number(r.hours) > 168, of: 'standing' },
    today: { label: 'Bugungi vazifalar', entity: 'task', color: HUE.green, icon: CalendarClock, test: r => r.late === false },
    late: { label: "Muddati o'tgan", entity: 'task', color: HUE.red, icon: AlarmClock, test: r => r.late === true },
    // ads: spend from the ads account, leads and sales from the CRM, put side by side by campaign and by day
    spend: { label: 'Sarf', entity: 'ad', color: HUE.orange, icon: Wallet, sum: 'spend' },
    impressions: { label: "Ko'rishlar", entity: 'ad', color: HUE.sky, icon: Eye, sum: 'impressions' },
    clicks: { label: 'Kliklar', entity: 'ad', color: HUE.indigo, icon: MousePointerClick, sum: 'clicks' },
    adLeads: { label: 'Reklama lidlari', entity: 'lead', color: HUE.blue, icon: Users, test: fromAds },
    adGood: { label: 'Sifatli lidlar', entity: 'lead', color: HUE.indigo, icon: BadgeCheck, test: r => fromAds(r) && r.good === true },
    adWon: { label: "Sotuv bo'ldi", entity: 'lead', color: HUE.green, icon: Handshake, test: r => fromAds(r) && r.stage === 'won' },
    cpl: { label: 'Lid narxi', entity: 'lead', color: HUE.purple, icon: Coins, per: { sum: 'spend', count: 'adLeads' } },
    cps: { label: 'Sotuv narxi', entity: 'lead', color: HUE.pink, icon: Receipt, per: { sum: 'spend', count: 'adWon' } },
  },

  // ── the menu: a section is a line of the side menu, its tabs are the pages inside it ──
  sections: [
    {
      path: 'lidlar', label: 'Lidlar', icon: ChartNoAxesColumn,
      tabs: [
        {
          path: '', label: 'Lidlar', filters: ['owner', 'source', 'stage'],
          cards: ['leads', 'working', 'good', 'won', 'conversion', 'lost'],
          blocks: [
            { kind: 'matrix', title: "Bosqichlar bo'yicha lidlar", icon: Layers, entity: 'lead', rows: 'owner', rowsLabel: "Mas'ul xodim", cols: 'stage' },
            {
              kind: 'breakdown', title: 'Xodim / Sana / Manba', icon: Users, color: HUE.indigo, measures: ['leads', 'working', 'good', 'won', 'lost', 'conversion'], bars: ['leads', 'won'],
              tabs: [{ by: 'owner', label: "Xodim bo'yicha" }, { by: 'created', label: "Sana bo'yicha" }, { by: 'source', label: "Manba bo'yicha" }],
            },
            { kind: 'timebar', title: 'Sikl', icon: Timer, color: HUE.orange, measure: 'cycle' },
            // two-answer cards side by side, so their heights match; never beside a taller block
            { kind: 'split', title: 'Qayta murojaat', icon: Repeat, color: HUE.teal, by: 'returning', measure: 'leads', yes: 'ha', no: 'yoq', half: true },
            { kind: 'split', title: 'Uchrashuvga keldi', icon: CalendarCheck, color: HUE.green, by: 'came', measure: 'meetingSet', yes: 'ha', no: 'yoq', half: true },
            { kind: 'bars', title: "Yo'qotish sabablari", icon: Filter, color: HUE.pink, by: 'reason', measure: 'lost', half: true },
            { kind: 'bars', title: 'Manbalar', icon: Megaphone, color: HUE.teal, by: 'source', measure: 'leads', half: true },
            { kind: 'bars', title: 'Kim uchun', icon: HeartHandshake, color: HUE.indigo, by: 'forWhom', measure: 'leads' },
          ],
        },
        {
          path: 'sikl', label: 'Sikl', filters: ['owner', 'source', 'stage'], median: true, cardFoot: 'count',
          cards: ['cycle', 'passed', 'standing', 'stale'],
          blocks: [
            { kind: 'stages', title: 'Bosqichlardagi vaqt', icon: Layers, by: 'stage', label: 'Bosqich', time: 'passed', now: 'standing' },
            { kind: 'longest', title: 'Eng uzoq turganlar', icon: Ruler, color: HUE.orange, by: 'stage', time: 'passed', half: true },
            { kind: 'trend', title: 'Yangi lidlar kelishi', icon: Award, color: HUE.indigo, measure: 'leads', half: true },
          ],
        },
      ],
    },
    {
      path: 'marketing', label: 'Marketing', icon: Megaphone,
      tabs: [
        {
          path: '', label: 'Kampaniyalar', filters: ['platform', 'campaign'],
          cards: ['spend', 'adLeads', 'cpl', 'adGood', 'adWon', 'cps'],
          blocks: [
            {
              kind: 'breakdown', title: 'Kampaniyalar', icon: Target, color: HUE.orange, measures: ['spend', 'impressions', 'clicks', 'adLeads', 'cpl', 'adGood', 'adWon', 'cps'], bars: ['spend', 'adWon'],
              tabs: [{ by: 'campaign', label: "Kampaniya bo'yicha" }, { by: 'platform', label: "Platforma bo'yicha" }],
            },
          ],
        },
        {
          path: 'kunlik', label: 'Kunlik hisobot', filters: ['platform', 'campaign'],
          blocks: [
            { kind: 'breakdown', title: 'Kunlik hisobot', icon: CalendarDays, color: HUE.blue, measures: ['spend', 'adLeads', 'cpl', 'adGood', 'adWon', 'cps'], bars: ['spend', 'adWon'], tabs: [{ by: '@day', label: "Kun bo'yicha" }] },
          ],
        },
      ],
    },
    {
      path: 'xodimlar', label: 'Xodimlar', icon: UserCog,
      tabs: [
        {
          path: '', label: 'Vazifalar', period: false, filters: ['owner', 'source'],
          blocks: [{ kind: 'people', title: 'Vazifalar', icon: ClipboardList, color: HUE.green, by: 'owner', label: "Mas'ul xodim", measures: ['working', 'fresh', 'today', 'late'] }],
        },
      ],
    },
  ],

  // ── Uzbek text → [Russian, English]. People, sources and titles are data and stay as they are. ──
  words: {
    'Lidlar': ['Лиды', 'Leads'],
    'Sikl': ['Цикл', 'Cycle'],
    'Xodimlar': ['Сотрудники', 'Team'],
    'Vazifalar': ['Задачи', 'Tasks'],
    'Vazifa': ['Задача', 'Task'],
    'lid': ['лидов', 'leads'],
    'vazifa': ['задач', 'tasks'],
    'Yangi lid': ['Новый лид', 'New lead'],
    'Javob bermadi': ['Не ответил', 'No answer'],
    'Qayta aloqa': ['Повторный контакт', 'Call back'],
    "O'ylab ko'radi": ['Думает', 'Thinking'],
    'Uchrashuv belgilandi': ['Встреча назначена', 'Meeting set'],
    "Sotuv bo'ldi": ['Продажа', 'Won'],
    "Yo'qotildi": ['Потерян', 'Lost'],
    'Telefon': ['Телефон', 'Phone'],
    'Bosqich': ['Стадия', 'Stage'],
    'Manba': ['Источник', 'Source'],
    "Mas'ul xodim": ['Ответственный', 'Owner'],
    'Sabab': ['Причина', 'Reason'],
    'Lid nomi': ['Название лида', 'Lead name'],
    'Davomiyligi': ['Длительность', 'Duration'],
    'Bosqichga kirgan': ['Вошёл в стадию', 'Entered stage'],
    'Muddat': ['Срок', 'Deadline'],
    'Barcha lidlar': ['Все лиды', 'All leads'],
    'Ishdagi lidlar': ['Лиды в работе', 'In progress'],
    'Sifatli lidlar': ['Качественные лиды', 'Qualified leads'],
    'Konversiya': ['Конверсия', 'Conversion'],
    'Yangi lidlar': ['Новые лиды', 'New leads'],
    'Sotuvgacha': ['До продажи', 'Time to sale'],
    "Bosqichdan o'tish": ['Прохождение стадии', 'Time in a stage'],
    'Hozir bosqichda': ['Сейчас в стадии', 'In a stage now'],
    'Bir haftadan uzoq': ['Дольше недели', 'Over a week'],
    'Bugungi vazifalar': ['Задачи на сегодня', 'Due today'],
    "Muddati o'tgan": ['Просрочено', 'Overdue'],
    "Bosqichlar bo'yicha lidlar": ['Лиды по стадиям', 'Leads by stage'],
    'Xodim / Sana / Manba': ['Сотрудник / Дата / Источник', 'Person / Date / Source'],
    "Xodim bo'yicha": ['По сотрудникам', 'By person'],
    "Sana bo'yicha": ['По датам', 'By date'],
    "Manba bo'yicha": ['По источникам', 'By source'],
    "Yo'qotish sabablari": ['Причины потери', 'Why leads are lost'],
    'Manbalar': ['Источники', 'Sources'],
    'Bosqichlardagi vaqt': ['Время по стадиям', 'Time in each stage'],
    'Eng uzoq turganlar': ['Дольше всего стоят', 'Longest stays'],
    'Yangi lidlar kelishi': ['Поступление лидов', 'Incoming leads'],
    'Ha': ['Да', 'Yes'],
    "Yo'q": ['Нет', 'No'],
    'Qayta murojaat': ['Повторное обращение', 'Returning client'],
    'Kim uchun': ['Для кого', 'For whom'],
    'Uchrashuvga keldi': ['Пришёл на встречу', 'Came to the meeting'],
    'Uchrashuv belgilangan': ['Встреча назначена', 'Meeting booked'],
    'Kampaniya': ['Кампания', 'Campaign'],
    'Platforma': ['Платформа', 'Platform'],
    'Marketing': ['Маркетинг', 'Marketing'],
    'Kampaniyalar': ['Кампании', 'Campaigns'],
    'Kunlik hisobot': ['Ежедневный отчёт', 'Daily report'],
    "Kampaniya bo'yicha": ['По кампаниям', 'By campaign'],
    "Platforma bo'yicha": ['По платформам', 'By platform'],
    "Kun bo'yicha": ['По дням', 'By day'],
    'Sarf': ['Расход', 'Spend'],
    "Ko'rishlar": ['Показы', 'Impressions'],
    'Kliklar': ['Клики', 'Clicks'],
    'Reklama lidlari': ['Лиды с рекламы', 'Ad leads'],
    'Lid narxi': ['Цена лида', 'Cost per lead'],
    'Sotuv narxi': ['Цена продажи', 'Cost per sale'],
    'kun': ['дней', 'days'],
  },
};
