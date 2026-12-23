import type { QuestionOption, QuestionTag, QuestionType, TemplateContent } from '@anamio/shared';
import type { ConditionOperator, Specialty } from '../generated/prisma/client';

/**
 * Типовые анкеты для демо. Вопросы только собирают жалобы и анамнез: без диагнозов и советов.
 * Медицинское содержание и казахский перевод до пилота проверяет клиника.
 */

type Text = [ru: string, kk: string];
type Choice = [value: string, ru: string, kk: string];

interface Extra {
  required?: boolean;
  /** Показать, если на вопрос выше ответили так */
  when?: [key: string, operator: ConditionOperator, value: string | number];
}

type Question = TemplateContent['questions'][number];

const question =
  (type: QuestionType) =>
  (
    id: string,
    tag: QuestionTag,
    [textRu, textKk]: Text,
    { required = false, when }: Extra = {},
    options: QuestionOption[] = [],
  ): Question => ({
    id,
    type,
    tag,
    required,
    textRu,
    textKk,
    options,
    scaleMin: type === 'SCALE' ? 0 : null,
    scaleMax: type === 'SCALE' ? 10 : null,
    conditions: when ? [{ sourceQuestionId: when[0], operator: when[1], value: when[2] }] : [],
  });

const text = question('TEXT');
const date = question('DATE');
const scale = question('SCALE');

const toOptions = (choices: Choice[]): QuestionOption[] =>
  choices.map(([value, ru, kk]) => ({
    value,
    ru,
    kk,
    ...(value === 'no' || value === 'none' ? { negative: true } : {}),
  }));

const single = (id: string, tag: QuestionTag, label: Text, choices: Choice[], extra?: Extra) =>
  question('SINGLE_CHOICE')(id, tag, label, extra, toOptions(choices));
const multiple = (id: string, tag: QuestionTag, label: Text, choices: Choice[], extra?: Extra) =>
  question('MULTIPLE_CHOICE')(id, tag, label, extra, toOptions(choices));

const YES_NO: Choice[] = [
  ['yes', 'Да', 'Иә'],
  ['no', 'Нет', 'Жоқ'],
];
const UNKNOWN: Choice = ['unknown', 'Не знаю', 'Білмеймін'];
const OTHER: Choice = ['other', 'Другое', 'Басқа'];
const NONE: Choice = ['none', 'Нет', 'Жоқ'];

const SINCE: Choice[] = [
  ['days', 'Несколько дней назад', 'Бірнеше күн бұрын'],
  ['weeks', 'Несколько недель назад', 'Бірнеше апта бұрын'],
  ['months', 'Больше месяца назад', 'Бір айдан астам уақыт бұрын'],
];

const complaint = (label: Text = ['Что вас беспокоит?', 'Сізді не мазалайды?']) =>
  text('complaint', 'COMPLAINT', label, { required: true });

const since = single(
  'since',
  'COMPLAINT',
  ['Как давно это началось?', 'Бұл қашан басталды?'],
  SINCE,
);

const ALLERGENS: Choice[] = [
  ['drugs', 'Лекарства', 'Дәрі-дәрмек'],
  ['food', 'Продукты', 'Тағам'],
  ['pollen', 'Пыльца', 'Тозаң'],
  ['animals', 'Животные', 'Жануарлар'],
  OTHER,
];

const allergy = (
  ask: Text = ['Есть ли у вас аллергия?', 'Аллергияңыз бар ма?'],
  details: Text = [
    'На что аллергия и как она проявляется?',
    'Неге аллергияңыз бар және ол қалай білінеді?',
  ],
) => [
  single('allergy', 'ALLERGY', ask, [...YES_NO, UNKNOWN], { required: true }),
  text('allergyDetails', 'ALLERGY', details, {
    required: true,
    when: ['allergy', 'EQUALS', 'yes'],
  }),
];

const medication = (
  ask: Text = ['Принимаете ли вы сейчас лекарства?', 'Қазір дәрі қабылдап жүрсіз бе?'],
) => [
  single('medication', 'MEDICATION', ask, [...YES_NO, UNKNOWN], { required: true }),
  text(
    'medicationDetails',
    'MEDICATION',
    ['Какие лекарства и в какой дозе?', 'Қандай дәрілер және қандай мөлшерде?'],
    { required: true, when: ['medication', 'EQUALS', 'yes'] },
  ),
];

const comment = text('comment', 'OTHER', [
  'Что ещё важно знать врачу?',
  'Дәрігерге тағы нені білу маңызды?',
]);

const THERAPIST: TemplateContent = {
  titleRu: 'Анкета перед приёмом терапевта',
  titleKk: 'Терапевт қабылдауы алдындағы сауалнама',
  questions: [
    complaint(),
    since,
    scale(
      'severity',
      'COMPLAINT',
      [
        'Насколько сильно это беспокоит? 0 — не беспокоит, 10 — невыносимо',
        'Бұл қаншалықты қатты мазалайды? 0 — мазаламайды, 10 — төзгісіз',
      ],
      { required: true },
    ),
    single(
      'dynamics',
      'COMPLAINT',
      ['Как меняется самочувствие?', 'Жағдайыңыз қалай өзгеріп жатыр?'],
      [
        ['better', 'Становится лучше', 'Жақсарып келеді'],
        ['same', 'Не меняется', 'Өзгермейді'],
        ['worse', 'Становится хуже', 'Нашарлап барады'],
      ],
    ),
    multiple(
      'symptoms',
      'COMPLAINT',
      ['Что из этого у вас есть?', 'Сізде осылардың қайсысы бар?'],
      [
        ['fever', 'Температура', 'Дене қызуы'],
        ['cough', 'Кашель', 'Жөтел'],
        ['pain', 'Боль', 'Ауырсыну'],
        ['breath', 'Одышка', 'Ентігу'],
        ['stomach', 'Проблемы с животом или пищеварением', 'Іш немесе ас қорыту мәселелері'],
        ['none', 'Ничего из этого', 'Ешқайсысы жоқ'],
      ],
    ),
    single(
      'feverMax',
      'COMPLAINT',
      ['Какой была самая высокая температура?', 'Дене қызуының ең жоғары көрсеткіші қандай болды?'],
      [
        ['low', 'До 37,5', '37,5-ке дейін'],
        ['middle', 'От 37,5 до 38,5', '37,5-тен 38,5-ке дейін'],
        ['high', 'Выше 38,5', '38,5-тен жоғары'],
        ['unmeasured', 'Не измеряли', 'Өлшемедім'],
      ],
      { when: ['symptoms', 'INCLUDES', 'fever'] },
    ),
    date(
      'feverSince',
      'COMPLAINT',
      ['Когда поднялась температура?', 'Дене қызуы қашан көтерілді?'],
      { when: ['symptoms', 'INCLUDES', 'fever'] },
    ),
    single(
      'cough',
      'COMPLAINT',
      ['Какой у вас кашель?', 'Жөтеліңіз қандай?'],
      [
        ['dry', 'Сухой', 'Құрғақ'],
        ['wet', 'С мокротой', 'Қақырықпен'],
      ],
      { when: ['symptoms', 'INCLUDES', 'cough'] },
    ),
    single(
      'sputum',
      'COMPLAINT',
      ['Какая мокрота?', 'Қақырық қандай?'],
      [
        ['clear', 'Прозрачная или белая', 'Мөлдір немесе ақ'],
        ['coloured', 'Жёлтая или зелёная', 'Сары немесе жасыл'],
        ['blood', 'С кровью', 'Қан аралас'],
      ],
      { when: ['cough', 'EQUALS', 'wet'] },
    ),
    text('painPlace', 'COMPLAINT', ['Где болит?', 'Қай жеріңіз ауырады?'], {
      when: ['symptoms', 'INCLUDES', 'pain'],
    }),
    multiple(
      'painWhen',
      'COMPLAINT',
      ['Когда боль усиливается?', 'Ауырсыну қашан күшейеді?'],
      [
        ['movement', 'При движении', 'Қозғалғанда'],
        ['rest', 'В покое', 'Тыныш күйде'],
        ['food', 'После еды', 'Тамақтан кейін'],
        ['night', 'Ночью', 'Түнде'],
        OTHER,
      ],
      { when: ['symptoms', 'INCLUDES', 'pain'] },
    ),
    single(
      'breathWhen',
      'COMPLAINT',
      ['Когда появляется одышка?', 'Ентігу қашан пайда болады?'],
      [
        ['load', 'При большой нагрузке', 'Ауыр күш түскенде'],
        ['walk', 'При обычной ходьбе', 'Қалыпты жүргенде'],
        ['rest', 'В покое', 'Тыныш күйде'],
      ],
      { when: ['symptoms', 'INCLUDES', 'breath'] },
    ),
    multiple(
      'stomach',
      'COMPLAINT',
      ['Что именно беспокоит в пищеварении?', 'Ас қорытуда нақты не мазалайды?'],
      [
        ['nausea', 'Тошнота', 'Жүрек айну'],
        ['vomiting', 'Рвота', 'Құсу'],
        ['diarrhea', 'Жидкий стул', 'Іш өту'],
        ['constipation', 'Запор', 'Іш қату'],
        ['heartburn', 'Изжога', 'Қыжыл'],
        OTHER,
      ],
      { when: ['symptoms', 'INCLUDES', 'stomach'] },
    ),
    single(
      'visited',
      'COMPLAINT',
      ['Обращались ли вы с этим к врачу?', 'Осы мәселемен дәрігерге қаралдыңыз ба?'],
      YES_NO,
    ),
    text(
      'visitedDetails',
      'COMPLAINT',
      ['Что сказал или назначил врач?', 'Дәрігер не айтты немесе не тағайындады?'],
      { when: ['visited', 'EQUALS', 'yes'] },
    ),
    multiple(
      'chronic',
      'HISTORY',
      ['Есть ли хронические заболевания?', 'Созылмалы ауруларыңыз бар ма?'],
      [
        ['hypertension', 'Повышенное давление', 'Жоғары қан қысымы'],
        ['diabetes', 'Сахарный диабет', 'Қант диабеті'],
        ['asthma', 'Астма', 'Демікпе'],
        OTHER,
        NONE,
      ],
    ),
    text('chronicOther', 'HISTORY', ['Какие ещё заболевания?', 'Тағы қандай аурулар?'], {
      required: true,
      when: ['chronic', 'INCLUDES', 'other'],
    }),
    text(
      'pressure',
      'HISTORY',
      ['Какое давление у вас обычно?', 'Әдетте қан қысымыңыз қандай?'],
      { when: ['chronic', 'INCLUDES', 'hypertension'] },
    ),
    single(
      'surgery',
      'HISTORY',
      ['Были ли у вас операции?', 'Сізге ота жасалған ба?'],
      YES_NO,
    ),
    text('surgeryDetails', 'HISTORY', ['Какие операции и когда?', 'Қандай оталар және қашан?'], {
      when: ['surgery', 'EQUALS', 'yes'],
    }),
    multiple(
      'family',
      'HISTORY',
      ['Чем болели близкие родственники?', 'Жақын туыстарыңыз немен ауырған?'],
      [
        ['heart', 'Болезни сердца, инсульт', 'Жүрек аурулары, инсульт'],
        ['diabetes', 'Сахарный диабет', 'Қант диабеті'],
        ['cancer', 'Онкологические заболевания', 'Онкологиялық аурулар'],
        OTHER,
        ['none', 'Ничем из этого', 'Ешқайсысымен'],
      ],
    ),
    ...allergy(),
    multiple(
      'allergyKind',
      'ALLERGY',
      ['К чему относится аллергия?', 'Аллергия неге қатысты?'],
      ALLERGENS,
      { when: ['allergy', 'EQUALS', 'yes'] },
    ),
    ...medication(),
    single(
      'smoking',
      'HISTORY',
      ['Курите ли вы?', 'Темекі шегесіз бе?'],
      [
        ['yes', 'Да', 'Иә'],
        ['quit', 'Бросил(а)', 'Тастадым'],
        ['no', 'Нет', 'Жоқ'],
      ],
    ),
    single(
      'cigarettes',
      'HISTORY',
      ['Сколько сигарет в день?', 'Күніне неше темекі шегесіз?'],
      [
        ['few', 'До 10', '10-ға дейін'],
        ['pack', 'От 10 до 20', '10-нан 20-ға дейін'],
        ['many', 'Больше 20', '20-дан көп'],
      ],
      { when: ['smoking', 'EQUALS', 'yes'] },
    ),
    date('lastVisit', 'HISTORY', [
      'Когда вы в последний раз были у врача?',
      'Дәрігерге соңғы рет қашан қаралдыңыз?',
    ]),
    comment,
  ],
};

const PEDIATRICIAN: TemplateContent = {
  titleRu: 'Анкета перед приёмом педиатра',
  titleKk: 'Педиатр қабылдауы алдындағы сауалнама',
  questions: [
    complaint(['Что беспокоит ребёнка?', 'Баланы не мазалайды?']),
    since,
    single(
      'fever',
      'COMPLAINT',
      ['Поднималась ли температура?', 'Дене қызуы көтерілді ме?'],
      YES_NO,
      { required: true },
    ),
    single(
      'feverMax',
      'COMPLAINT',
      ['Какой была самая высокая температура?', 'Дене қызуының ең жоғары көрсеткіші қандай болды?'],
      [
        ['low', 'До 38', '38-ге дейін'],
        ['middle', 'От 38 до 39', '38-ден 39-ға дейін'],
        ['high', 'Выше 39', '39-дан жоғары'],
        ['unmeasured', 'Не измеряли', 'Өлшемедік'],
      ],
      { when: ['fever', 'EQUALS', 'yes'] },
    ),
    single(
      'appetite',
      'COMPLAINT',
      ['Как ребёнок ест и пьёт?', 'Бала қалай тамақтанып, су ішіп жүр?'],
      [
        ['usual', 'Как обычно', 'Әдеттегідей'],
        ['less', 'Меньше обычного', 'Әдеттегіден аз'],
        ['refuses', 'Отказывается', 'Бас тартады'],
      ],
    ),
    single(
      'birth',
      'HISTORY',
      ['Ребёнок родился в срок?', 'Бала мерзімінде туды ма?'],
      [['term', 'Да', 'Иә'], ['early', 'Раньше срока', 'Мерзімінен бұрын'], UNKNOWN],
    ),
    single(
      'vaccines',
      'HISTORY',
      ['Сделаны ли прививки по возрасту?', 'Жасына сай екпелер салынған ба?'],
      [
        ['all', 'Да, все', 'Иә, барлығы'],
        ['part', 'Не все', 'Барлығы емес'],
        ['nothing', 'Не делали', 'Салынбаған'],
        UNKNOWN,
      ],
    ),
    text(
      'vaccinesMissed',
      'HISTORY',
      ['Каких прививок нет и почему?', 'Қандай екпелер салынбаған және неге?'],
      { when: ['vaccines', 'EQUALS', 'part'] },
    ),
    text('chronic', 'HISTORY', [
      'Какие болезни и операции были у ребёнка?',
      'Бала қандай аурулармен ауырды, ота жасалды ма?',
    ]),
    ...allergy(
      ['Есть ли у ребёнка аллергия?', 'Баланың аллергиясы бар ма?'],
      [
        'На что аллергия и как она проявляется?',
        'Баланың неге аллергиясы бар және ол қалай білінеді?',
      ],
    ),
    ...medication(['Принимает ли ребёнок сейчас лекарства?', 'Бала қазір дәрі қабылдап жүр ме?']),
    comment,
  ],
};

const DENTIST: TemplateContent = {
  titleRu: 'Анкета перед приёмом стоматолога',
  titleKk: 'Стоматолог қабылдауы алдындағы сауалнама',
  questions: [
    complaint(),
    single(
      'pain',
      'COMPLAINT',
      ['Есть ли боль сейчас?', 'Қазір ауырсыну бар ма?'],
      YES_NO,
      { required: true },
    ),
    scale(
      'painLevel',
      'COMPLAINT',
      [
        'Насколько сильная боль? 0 — нет боли, 10 — невыносимая',
        'Ауырсыну қаншалықты күшті? 0 — ауырмайды, 10 — төзгісіз',
      ],
      { required: true, when: ['pain', 'EQUALS', 'yes'] },
    ),
    multiple(
      'painCause',
      'COMPLAINT',
      ['От чего возникает боль?', 'Ауырсыну неден пайда болады?'],
      [
        ['cold', 'От холодного', 'Суықтан'],
        ['hot', 'От горячего', 'Ыстықтан'],
        ['sweet', 'От сладкого', 'Тәттіден'],
        ['bite', 'При накусывании', 'Тістегенде'],
        ['itself', 'Сама по себе', 'Өздігінен'],
      ],
      { when: ['pain', 'EQUALS', 'yes'] },
    ),
    single(
      'gums',
      'COMPLAINT',
      ['Кровоточат ли дёсны?', 'Қызыл иегіңіз қанай ма?'],
      [
        ['often', 'Часто', 'Жиі'],
        ['sometimes', 'Иногда', 'Кейде'],
        ['no', 'Нет', 'Жоқ'],
      ],
    ),
    date('lastVisit', 'HISTORY', [
      'Когда вы в последний раз были у стоматолога?',
      'Стоматологқа соңғы рет қашан қаралдыңыз?',
    ]),
    single(
      'anesthesia',
      'ALLERGY',
      [
        'Была ли у вас плохая реакция на обезболивание?',
        'Жансыздандыруға жағымсыз реакция болды ма?',
      ],
      [...YES_NO, UNKNOWN],
      { required: true },
    ),
    text('anesthesiaDetails', 'ALLERGY', ['Что произошло?', 'Не болды?'], {
      required: true,
      when: ['anesthesia', 'EQUALS', 'yes'],
    }),
    ...allergy(),
    ...medication(),
    single(
      'bloodThinners',
      'MEDICATION',
      ['Принимаете ли вы препараты, разжижающие кровь?', 'Қан сұйылтатын дәрі қабылдайсыз ба?'],
      [...YES_NO, UNKNOWN],
      { required: true },
    ),
    multiple(
      'chronic',
      'HISTORY',
      ['Есть ли у вас что-то из этого?', 'Сізде осылардың бірі бар ма?'],
      [
        ['heart', 'Болезни сердца', 'Жүрек аурулары'],
        ['diabetes', 'Сахарный диабет', 'Қант диабеті'],
        ['bleeding', 'Плохая свёртываемость крови', 'Қанның нашар ұюы'],
        ['pregnancy', 'Беременность', 'Жүктілік'],
        NONE,
      ],
    ),
    comment,
  ],
};

const CARDIOLOGIST: TemplateContent = {
  titleRu: 'Анкета перед приёмом кардиолога',
  titleKk: 'Кардиолог қабылдауы алдындағы сауалнама',
  questions: [
    complaint(),
    since,
    multiple(
      'symptoms',
      'COMPLAINT',
      ['Что из этого у вас бывает?', 'Сізде осылардың қайсысы болады?'],
      [
        ['chest', 'Боль или давление в груди', 'Кеудедегі ауырсыну немесе қысу'],
        ['breath', 'Одышка', 'Ентігу'],
        ['rhythm', 'Перебои или частое сердцебиение', 'Жүректің шалыс немесе жиі соғуы'],
        ['swelling', 'Отёки ног', 'Аяқтың ісінуі'],
        ['faint', 'Обмороки', 'Есінен тану'],
        ['none', 'Ничего из этого', 'Ешқайсысы жоқ'],
      ],
      { required: true },
    ),
    single(
      'chestWhen',
      'COMPLAINT',
      ['Когда появляется боль в груди?', 'Кеудедегі ауырсыну қашан пайда болады?'],
      [
        ['load', 'При нагрузке', 'Күш түскенде'],
        ['rest', 'В покое', 'Тыныш күйде'],
        ['both', 'И так, и так', 'Екі жағдайда да'],
      ],
      { required: true, when: ['symptoms', 'INCLUDES', 'chest'] },
    ),
    single(
      'chestDuration',
      'COMPLAINT',
      ['Сколько она длится?', 'Ол қанша уақытқа созылады?'],
      [
        ['short', 'Меньше 5 минут', '5 минуттан аз'],
        ['middle', 'От 5 до 20 минут', '5-тен 20 минутқа дейін'],
        ['long', 'Больше 20 минут', '20 минуттан көп'],
      ],
      { when: ['symptoms', 'INCLUDES', 'chest'] },
    ),
    single(
      'pressure',
      'HISTORY',
      ['Бывает ли у вас повышенное давление?', 'Қан қысымыңыз көтеріле ме?'],
      [...YES_NO, UNKNOWN],
    ),
    text(
      'pressureLevel',
      'HISTORY',
      ['Какое давление обычно и какое самое высокое?', 'Қан қысымы әдетте қандай, ең жоғарысы қандай?'],
      { when: ['pressure', 'EQUALS', 'yes'] },
    ),
    multiple(
      'history',
      'HISTORY',
      ['Что из этого у вас было?', 'Сізде осылардың қайсысы болған?'],
      [
        ['infarction', 'Инфаркт', 'Инфаркт'],
        ['stroke', 'Инсульт', 'Инсульт'],
        ['surgery', 'Операция на сердце или сосудах', 'Жүрекке немесе тамырларға ота'],
        ['diabetes', 'Сахарный диабет', 'Қант диабеті'],
        ['none', 'Ничего из этого', 'Ешқайсысы жоқ'],
      ],
    ),
    single(
      'family',
      'HISTORY',
      [
        'Были ли инфаркты или инсульты у близких родственников?',
        'Жақын туыстарыңызда инфаркт немесе инсульт болған ба?',
      ],
      [...YES_NO, UNKNOWN],
    ),
    single('smoking', 'HISTORY', ['Курите ли вы?', 'Темекі шегесіз бе?'], [
      ['yes', 'Да', 'Иә'],
      ['quit', 'Бросил(а)', 'Тастадым'],
      ['no', 'Нет', 'Жоқ'],
    ]),
    ...allergy(),
    ...medication(),
    comment,
  ],
};

const GYNECOLOGIST: TemplateContent = {
  titleRu: 'Анкета перед приёмом гинеколога',
  titleKk: 'Гинеколог қабылдауы алдындағы сауалнама',
  questions: [
    single(
      'reason',
      'COMPLAINT',
      ['Почему вы записались?', 'Не себепті жазылдыңыз?'],
      [
        ['checkup', 'Плановый осмотр', 'Жоспарлы тексеру'],
        ['complaint', 'Есть жалобы', 'Шағымдарым бар'],
        ['pregnancy', 'Беременность или её планирование', 'Жүктілік немесе оны жоспарлау'],
      ],
      { required: true },
    ),
    text('complaint', 'COMPLAINT', ['Что вас беспокоит?', 'Сізді не мазалайды?'], {
      required: true,
      when: ['reason', 'EQUALS', 'complaint'],
    }),
    date('lastPeriod', 'HISTORY', [
      'Первый день последней менструации',
      'Соңғы етеккірдің бірінші күні',
    ]),
    single(
      'cycle',
      'HISTORY',
      ['Регулярный ли у вас цикл?', 'Етеккір циклы тұрақты ма?'],
      [
        ['regular', 'Да', 'Иә'],
        ['irregular', 'Нет', 'Жоқ'],
        ['absent', 'Менструаций нет', 'Етеккір келмейді'],
      ],
    ),
    single(
      'pregnant',
      'HISTORY',
      ['Беременны ли вы сейчас?', 'Қазір жүктісіз бе?'],
      [['yes', 'Да', 'Иә'], ['no', 'Нет', 'Жоқ'], ['maybe', 'Возможно', 'Мүмкін']],
      { required: true },
    ),
    text('pregnancyWeek', 'HISTORY', ['Какой срок?', 'Мерзімі қандай?'], {
      when: ['pregnant', 'EQUALS', 'yes'],
    }),
    single(
      'pregnancies',
      'HISTORY',
      ['Были ли беременности раньше?', 'Бұрын жүкті болдыңыз ба?'],
      YES_NO,
    ),
    text(
      'pregnanciesDetails',
      'HISTORY',
      ['Сколько было беременностей и родов?', 'Неше рет жүкті болып, неше рет босандыңыз?'],
      { when: ['pregnancies', 'EQUALS', 'yes'] },
    ),
    text('history', 'HISTORY', [
      'Какие были гинекологические заболевания и операции?',
      'Қандай гинекологиялық аурулар мен оталар болды?',
    ]),
    date('lastVisit', 'HISTORY', [
      'Когда вы в последний раз были у гинеколога?',
      'Гинекологқа соңғы рет қашан қаралдыңыз?',
    ]),
    ...allergy(),
    ...medication([
      'Принимаете ли вы сейчас лекарства, включая контрацептивы?',
      'Қазір дәрі, соның ішінде контрацептив қабылдап жүрсіз бе?',
    ]),
    comment,
  ],
};

export const SEED_TEMPLATES: Record<Specialty, TemplateContent> = {
  THERAPIST,
  PEDIATRICIAN,
  DENTIST,
  CARDIOLOGIST,
  GYNECOLOGIST,
};
