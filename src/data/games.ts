// Временные данные. Позже будут заменены на RAWG API / Supabase.

export type Genre =
  | "Экшен"
  | "RPG"
  | "Стратегия"
  | "Шутер"
  | "Приключения"
  | "Гонки"
  | "Инди"
  | "Симулятор";

export type Platform = "PC" | "PlayStation" | "Xbox" | "Switch";

export interface Game {
  slug: string;
  title: string;
  genres: Genre[];
  platforms: Platform[];
  rating: number; // 0–5
  year: number;
  developer: string;
  description: string;
  // Пара цветов для градиентной обложки-заглушки
  cover: [string, string];
  // Необязательная обложка: путь к файлу в public/, например
  // "/covers/the-witcher-3.jpg" (рекомендуется 16:9, ~1280×720).
  // Без поля или при ошибке загрузки показывается градиент.
  image?: string;
  // Необязательные скриншоты: пути к файлам в public/, например
  // ["/screenshots/the-witcher-3/01.jpg", "/screenshots/the-witcher-3/02.jpg"]
  // (рекомендуется 16:9, ~1920×1080). Если поля нет или массив пуст —
  // секция галереи на странице игры не отображается.
  screenshots?: string[];
}

export const GENRES: Genre[] = [
  "Экшен",
  "RPG",
  "Стратегия",
  "Шутер",
  "Приключения",
  "Гонки",
  "Инди",
  "Симулятор",
];

export const PLATFORMS: Platform[] = ["PC", "PlayStation", "Xbox", "Switch"];

export const games: Game[] = [
  {
    slug: "the-witcher-3",
    title: "Ведьмак 3: Дикая Охота",
    image: "/covers/the-witcher-3.jpg",
    screenshots: [
      "/screenshots/the-witcher-3/01.jpg",
      "/screenshots/the-witcher-3/02.jpg",
      "/screenshots/the-witcher-3/03.jpg",
      "/screenshots/the-witcher-3/04.jpg",
    ],
    genres: ["RPG", "Приключения"],
    platforms: ["PC", "PlayStation", "Xbox", "Switch"],
    rating: 4.9,
    year: 2015,
    developer: "CD Projekt RED",
    description:
      "Геральт из Ривии отправляется на поиски Цири — девушки из пророчества, за которой охотится призрачная Дикая Охота. Огромный открытый мир, сотни заданий и моральные выборы с последствиями.",
    cover: ["#7f1d1d", "#1e293b"],
  },
  {
    slug: "cyberpunk-2077",
    title: "Cyberpunk 2077",
    image: "/covers/cyberpunk-2077.jpg",
    screenshots: [
      "/screenshots/cyberpunk-2077/01.jpg",
      "/screenshots/cyberpunk-2077/02.jpg",
      "/screenshots/cyberpunk-2077/03.jpg",
      "/screenshots/cyberpunk-2077/04.jpg",
    ],
    genres: ["RPG", "Экшен", "Шутер"],
    platforms: ["PC", "PlayStation", "Xbox"],
    rating: 4.4,
    year: 2020,
    developer: "CD Projekt RED",
    description:
      "Найт-Сити — мегаполис, одержимый властью, гламуром и модификациями тела. Вы — Ви, наёмник, который ищет уникальный имплант, дарующий бессмертие.",
    cover: ["#facc15", "#be185d"],
  },
  {
    slug: "elden-ring",
    title: "Elden Ring",
    image: "/covers/elden-ring.jpg",
    screenshots: [
      "/screenshots/elden-ring/01.jpg",
      "/screenshots/elden-ring/02.jpg",
      "/screenshots/elden-ring/03.jpg",
      "/screenshots/elden-ring/04.jpg",
    ],
    genres: ["RPG", "Экшен"],
    platforms: ["PC", "PlayStation", "Xbox"],
    rating: 4.8,
    year: 2022,
    developer: "FromSoftware",
    description:
      "Станьте Погасшим и отправьтесь в Междуземье, чтобы стать повелителем Элдена. Сложные сражения, свобода исследования и мрачная мифология от Хидэтаки Миядзаки и Джорджа Мартина.",
    cover: ["#a16207", "#1c1917"],
  },
  {
    slug: "civilization-6",
    title: "Sid Meier's Civilization VI",
    image: "/covers/civilization-6.jpg",
    screenshots: [
      "/screenshots/civilization-6/01.jpg",
      "/screenshots/civilization-6/02.jpg",
      "/screenshots/civilization-6/03.jpg",
      "/screenshots/civilization-6/04.jpg",
    ],
    genres: ["Стратегия"],
    platforms: ["PC", "PlayStation", "Xbox", "Switch"],
    rating: 4.5,
    year: 2016,
    developer: "Firaxis Games",
    description:
      "Постройте империю, которая выдержит испытание временем. Развивайте науку и культуру, ведите дипломатию или войны — от каменного века до информационной эпохи.",
    cover: ["#0369a1", "#14532d"],
  },
  {
    slug: "doom-eternal",
    title: "DOOM Eternal",
    image: "/covers/doom-eternal.jpg",
    screenshots: [
      "/screenshots/doom-eternal/01.jpg",
      "/screenshots/doom-eternal/02.jpg",
      "/screenshots/doom-eternal/03.jpg",
      "/screenshots/doom-eternal/04.jpg",
    ],
    genres: ["Шутер", "Экшен"],
    platforms: ["PC", "PlayStation", "Xbox", "Switch"],
    rating: 4.6,
    year: 2020,
    developer: "id Software",
    description:
      "Армии ада вторглись на Землю. Палач Рока возвращается, чтобы разорвать и уничтожить их в стремительных и беспощадных сражениях.",
    cover: ["#dc2626", "#431407"],
  },
  {
    slug: "hollow-knight",
    title: "Hollow Knight",
    image: "/covers/hollow-knight.jpg",
    screenshots: [
      "/screenshots/hollow-knight/01.jpg",
      "/screenshots/hollow-knight/02.jpg",
      "/screenshots/hollow-knight/03.jpg",
      "/screenshots/hollow-knight/04.jpg",
    ],
    genres: ["Инди", "Приключения", "Экшен"],
    platforms: ["PC", "PlayStation", "Xbox", "Switch"],
    rating: 4.8,
    year: 2017,
    developer: "Team Cherry",
    description:
      "Исследуйте разрушенное королевство насекомых Халлоунест. Метроидвания с выверенной боевой системой, атмосферной рисованной графикой и множеством секретов.",
    cover: ["#334155", "#020617"],
  },
  {
    slug: "forza-horizon-5",
    title: "Forza Horizon 5",
    image: "/covers/forza-horizon-5.jpg",
    screenshots: [
      "/screenshots/forza-horizon-5/01.jpg",
      "/screenshots/forza-horizon-5/02.jpg",
      "/screenshots/forza-horizon-5/03.jpg",
      "/screenshots/forza-horizon-5/04.jpg",
    ],
    genres: ["Гонки", "Симулятор"],
    platforms: ["PC", "Xbox"],
    rating: 4.6,
    year: 2021,
    developer: "Playground Games",
    description:
      "Отправляйтесь в яркое путешествие по Мексике за рулём сотен лучших автомобилей мира. Пустыни, джунгли, вулканы и города — всё открыто для гонок.",
    cover: ["#ea580c", "#7c3aed"],
  },
  {
    slug: "stardew-valley",
    title: "Stardew Valley",
    image: "/covers/stardew-valley.jpg",
    screenshots: [
      "/screenshots/stardew-valley/01.jpg",
      "/screenshots/stardew-valley/02.jpg",
      "/screenshots/stardew-valley/03.jpg",
      "/screenshots/stardew-valley/04.jpg",
    ],
    genres: ["Инди", "Симулятор"],
    platforms: ["PC", "PlayStation", "Xbox", "Switch"],
    rating: 4.7,
    year: 2016,
    developer: "ConcernedApe",
    description:
      "Вы унаследовали старую ферму дедушки в долине Стардью. Выращивайте урожай, разводите животных, рыбачьте, исследуйте пещеры и заводите друзей среди жителей городка.",
    cover: ["#16a34a", "#0ea5e9"],
  },
  {
    slug: "zelda-totk",
    title: "The Legend of Zelda: Tears of the Kingdom",
    image: "/covers/zelda-totk.jpg",
    genres: ["Приключения", "Экшен"],
    platforms: ["Switch"],
    rating: 4.9,
    year: 2023,
    developer: "Nintendo",
    description:
      "Линк исследует просторы Хайрула и загадочные парящие острова в небе. Новые способности позволяют строить механизмы и решать задачи самыми неожиданными способами.",
    cover: ["#059669", "#1e3a8a"],
  },
  {
    slug: "counter-strike-2",
    title: "Counter-Strike 2",
    image: "/covers/counter-strike-2.jpg",
    screenshots: [
      "/screenshots/counter-strike-2/01.jpg",
      "/screenshots/counter-strike-2/02.jpg",
      "/screenshots/counter-strike-2/03.jpg",
      "/screenshots/counter-strike-2/04.jpg",
    ],
    genres: ["Шутер"],
    platforms: ["PC"],
    rating: 4.2,
    year: 2023,
    developer: "Valve",
    description:
      "Легендарный командный тактический шутер на движке Source 2. Террористы против спецназа — точность, тактика и командная работа решают всё.",
    cover: ["#d97706", "#1f2937"],
  },
  {
    slug: "baldurs-gate-3",
    title: "Baldur's Gate 3",
    image: "/covers/baldurs-gate-3.jpg",
    screenshots: [
      "/screenshots/baldurs-gate-3/01.jpg",
      "/screenshots/baldurs-gate-3/02.jpg",
      "/screenshots/baldurs-gate-3/03.jpg",
      "/screenshots/baldurs-gate-3/04.jpg",
    ],
    genres: ["RPG", "Стратегия", "Приключения"],
    platforms: ["PC", "PlayStation", "Xbox"],
    rating: 4.9,
    year: 2023,
    developer: "Larian Studios",
    description:
      "Соберите отряд и вернитесь в Забытые Королевства. Ролевая игра по правилам D&D с пошаговыми боями, глубокими диалогами и невероятной свободой выбора.",
    cover: ["#6d28d9", "#7f1d1d"],
  },
  {
    slug: "microsoft-flight-simulator",
    title: "Microsoft Flight Simulator",
    image: "/covers/microsoft-flight-simulator.jpg",
    screenshots: [
      "/screenshots/microsoft-flight-simulator/01.jpg",
      "/screenshots/microsoft-flight-simulator/02.jpg",
      "/screenshots/microsoft-flight-simulator/03.jpg",
      "/screenshots/microsoft-flight-simulator/04.jpg",
    ],
    genres: ["Симулятор"],
    platforms: ["PC", "Xbox"],
    rating: 4.3,
    year: 2020,
    developer: "Asobo Studio",
    description:
      "Пилотируйте самолёты над всей планетой, воссозданной по спутниковым данным. Реальная погода, живой трафик и детальные кабины.",
    cover: ["#38bdf8", "#1e40af"],
  },
];

// Единое соглашение о путях к скриншотам: /screenshots/<slug>/<NN>.jpg
// Каталог игры называется так же, как её slug.
export const SCREENSHOTS_DIR = "/screenshots";

// screenshotPath("the-witcher-3", 1) → "/screenshots/the-witcher-3/01.jpg"
export function screenshotPath(slug: string, number: number): string {
  return `${SCREENSHOTS_DIR}/${slug}/${String(number).padStart(2, "0")}.jpg`;
}

export function getGameBySlug(slug: string): Game | undefined {
  return games.find((g) => g.slug === slug);
}

export function getPopularGames(limit = 6): Game[] {
  return [...games].sort((a, b) => b.rating - a.rating).slice(0, limit);
}

export function getSimilarGames(game: Game, limit = 3): Game[] {
  return games
    .filter((g) => g.slug !== game.slug)
    .map((g) => ({
      g,
      score: g.genres.filter((genre) => game.genres.includes(genre)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.g.rating - a.g.rating)
    .slice(0, limit)
    .map((x) => x.g);
}

export function countByGenre(genre: Genre): number {
  return games.filter((g) => g.genres.includes(genre)).length;
}
