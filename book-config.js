/* ============================================================
   КНИГА СИМВОЛОВ — редактируйте только этот файл.
   Здесь описан КАЖДЫЙ камень каждого дня: даже если камней 30,
   книга просто прокручивается — ничего не скрывается и не сливается.

   Формат строки: { file: 'картинка.png', name: 'Название', text: 'Описание' }
   • file — имя картинки из папки дня (менять не нужно).
   • name — название над описанием.
   • text — короткое описание. У верных камней оно тёплое, с мягким
     намёком (как у Лампады покоя); у остальных — нейтральное,
     без прямых указаний «лишний / обманка / появится позже».

   Порядок строк = порядок в книге. После правки сохранёте файл
   и обновите страницу — книга покажет новый текст сразу.
   ============================================================ */
(function () {
  'use strict';

  const BOOK = {
    1: [
      { file: 'glif1.png', name: 'Бездна',      text: 'Первозданная пучина, где ещё не было света.' },
      { file: 'glif2.png', name: 'Слово Бога',  text: 'Живой глас Творца, от которого всё началось.' },
      { file: 'stone3.png', name: 'Тьма',       text: 'Мгла, что лежала над бездною в начале творения.' },
      { file: 'stone4.png', name: 'Луч света',  text: 'Свет, отделивший день от ночи.' }
    ],
    2: [
      { file: 'glif2.png', name: 'Небо (Твердь)', text: 'Свод, поднявшийся между водами.' },
      { file: 'glif1.png', name: 'Ветер',         text: 'Дыхание, что гонит волны по морю.' },
      { file: 'stone2.png', name: 'Вода',         text: 'Стихия, отступившая от небес.' },
      { file: 'stone1.png', name: 'Волна',        text: 'Гребень, рождённый ветром на просторе вод.' },
      { file: 'stone3.png', name: 'Ворон',        text: 'Тёмная птица в вышине, чья стихия — полёт.' }
    ],
    3: [
      { file: 'stone1.png', name: 'Вода и берега',    text: 'Воды собрались, и показалась суша.' },
      { file: 'stone2.png', name: 'Зелёная суша',     text: 'Первая зелень на обнажённой земле.' },
      { file: 'stone3.png', name: 'Дерево с плодами', text: 'Дерево, приносящее плод по роду своему.' },
      { file: 'stone5.png', name: 'Луна и звёзды',    text: 'Тихие огни далёкой ночи.' },
      { file: 'stone4.png', name: 'Голубь',           text: 'Белая птица с мягким воркованием.' }
    ],
    4: [
      { file: 'stone1.png', name: 'Луна и звёзды', text: 'Ночное светило, стерегущее небо.' },
      { file: 'stone2.png', name: 'Звёзды',         text: 'Мелкие огоньки, рассыпанные по небу.' },
      { file: 'stone4.png', name: 'Солнце',         text: 'Великий свет, разделивший день и ночь.' },
      { file: 'stone3.png', name: 'Песочные часы',  text: 'Знамение времён, дней и годов.' },
      { file: 'stone5_bad.png', name: 'Сноп пшеницы', text: 'Золотистый сноп, собранный на поле.' }
    ],
    5: [
      { file: 'st8.png', name: 'Ангел',        text: 'Светлый вестник с трубой в руках.' },
      { file: 'st4.png', name: 'Стайка рыб',   text: 'Живые стаи в толще вод.' },
      { file: 'st3.png', name: 'Ветка',        text: 'Тонкая ветка, потянувшаяся к свету.' },
      { file: 'st2.png', name: 'Краб',         text: 'Маленький житель морского дна.' },
      { file: 'st7.png', name: 'Кит',          text: 'Великан, скрывающийся в глубокой пучине.' },
      { file: 'st6.png', name: 'Черепаха',     text: 'Медлительный путник у прибрежного камня.' },
      { file: 'st5.png', name: 'Орёл',         text: 'Крылатый странник под небесным сводом.' },
      { file: 'st1.png', name: 'Якорь',        text: 'Тяжёлый якорь, удерживающий судно.' }
    ],
    6: [
      { file: 'st5.png',     name: 'Овечка',     text: 'Кроткое руно на зелёном лугу.' },
      { file: 'st3_2.png',   name: 'Лев',        text: 'Царственная грива в лесной чаще.' },
      { file: 'st8.png',     name: 'Олень',      text: 'Стройный рог у чистых вод.' },
      { file: 'st7.png',     name: 'Плод',       text: 'Спелый плод на райской ветви.' },
      { file: 'st2_2.png',   name: 'Ева',        text: 'Верная спутница первого человека.' },
      { file: 'st6.png',     name: 'Кролик',     text: 'Прыткий зверёк в высокой траве.' },
      { file: 'st4.png',     name: 'Слон',       text: 'Могучий зверь с добродушным нравом.' },
      { file: 'st1_2.png',   name: 'Корона',     text: 'Золотая корона, украшенная самоцветами.' },
      { file: 'st_random.png',   name: 'Бегемот', text: 'Тяжёлый зверь, скрывающийся у воды.' },
      { file: 'st_random2.png',  name: 'Письмо',  text: 'Свиток с печатью и тонким письмом.' },
      { file: 'st_random3.png',  name: 'Волна',   text: 'Пенистый гребень морской волны.' },
      { file: 'st_random4.png',  name: 'Голубь',  text: 'Белый голубь с мягким воркованием.' },
      { file: 'st_random5.png',  name: 'Кувшин',  text: 'Глиняный кувшин с узким горлышком.' },
      { file: 'st_random6.png',  name: 'Ворон',   text: 'Чёрная птица с блестящим оперением.' },
      { file: 'st_random7.png',  name: 'Рыба',    text: 'Проворная рыба в прозрачной воде.' },
      { file: 'st_random8.png',  name: 'Волк',    text: 'Серый волк, притаившийся в тени.' }
    ],
    7: [
      { file: 'st_glif1.png', name: 'Сотворённый мир', text: 'Земля в красе под руками Творца.' },
      { file: 'st_glif2.png', name: 'Адам и Ева',      text: 'Первые двое, согретые любовью.' },
      { file: 'st_glif3.png', name: 'Ягнёнок',         text: 'Кроткий агнец рядом со львом.' },
      { file: 'st_glif4.png', name: 'Голубь',          text: 'Белое крыло в лазури света.' },
      { file: 'st_glif5.png', name: 'Лампада покоя',   text: 'Тихий огонёк, освещающий благословенный день покоя.' },
      { file: 'st1.png',  name: 'Ангел',          text: 'Трубящий вестник в сиянии.' },
      { file: 'st2.png',  name: 'Звёзды',         text: 'Россыпь огней в ночной вышине.' },
      { file: 'st3.png',  name: 'Песочные часы',  text: 'Песок, отсчитывающий часы.' },
      { file: 'st4.png',  name: 'Солнце',         text: 'Яркое светило в полуденном небе.' },
      { file: 'st5.png',  name: 'Сноп пшеницы',   text: 'Золотистый сноп спелой пшеницы.' },
      { file: 'st6.png',  name: 'Река',           text: 'Спокойная река, несущая воды.' },
      { file: 'st7.png',  name: 'Якорь',          text: 'Железный якорь на цепи.' },
      { file: 'st8.png',  name: 'Дерево',         text: 'Раскидистое дерево в зелени.' },
      { file: 'st9.png',  name: 'Кролик',         text: 'Маленький кролик с пушистыми ушками.' },
      { file: 'st10.png', name: 'Луна',           text: 'Бледный диск в ночном небе.' },
      { file: 'st11.png', name: 'Кувшин',         text: 'Кувшин с водой, прикрытый крышкой.' },
      { file: 'st12.png', name: 'Ворон',          text: 'Хитрый ворон с чёрным пером.' },
      { file: 'st13.png', name: 'Волна',          text: 'Шумящая волна, бегущая к берегу.' },
      { file: 'st14.png', name: 'Корона',         text: 'Корона, украшенная самоцветами.' },
      { file: 'st15.png', name: 'Слон',           text: 'Большой слон с длинным хоботом.' },
      { file: 'st16.png', name: 'Ветка',          text: 'Зелёная ветка с молодыми листьями.' },
      { file: 'st17.png', name: 'Рыбы',           text: 'Стайка рыб, скользящих в воде.' }
    ]
  };

  // Скролл книги задаётся здесь же, чтобы править нужно было только этот файл.
  function ensureScrollStyle() {
    if (document.getElementById('book-scroll-style')) return;
    const st = document.createElement('style');
    st.id = 'book-scroll-style';
    st.textContent = '#modal-book .book-grid { max-height:1180px; overflow-y:auto; -webkit-overflow-scrolling:touch; overscroll-behavior:contain; }' +
      '#modal-book .book-grid::-webkit-scrollbar { width:12px; }' +
      '#modal-book .book-grid::-webkit-scrollbar-track { background:rgba(255,255,255,.06); border-radius:8px; }' +
      '#modal-book .book-grid::-webkit-scrollbar-thumb { background:rgba(212,166,90,.7); border-radius:8px; }' +
      '#modal-book .book-grid::-webkit-scrollbar-thumb:hover { background:rgba(236,192,116,.9); }';
    document.head.appendChild(st);
  }

  function render() {
    ensureScrollStyle();
    const grid = document.querySelector('#modal-book .book-grid');
    if (!grid) return;
    const day = Number(location.pathname.match(/\/(\d)day\//)?.[1]);
    const list = BOOK[day];
    if (!list) return;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    grid.innerHTML = list.map(e =>
      '<div class="book-row"><img src="' + esc(e.file) + '" alt=""><div><h3>' + esc(e.name) + '</h3><p>' + esc(e.text) + '</p></div></div>'
    ).join('');
    grid.scrollTop = 0;
  }

  function load() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render, { once: true });
    else render();
  }

  load();
  window.BibleBook = { data: BOOK, render: render };
})();
