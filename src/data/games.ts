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
  // Необязательная оригинальная иллюстрация обложки: путь в public/, например
  // "/game-art/the-witcher-3/cover.svg" (оригинальная абстрактная иллюстрация).
  // Без поля или при ошибке загрузки показывается градиент.
  image?: string;
  // Необязательные оригинальные иллюстрации галереи: пути к файлам в public/, например
  // ["/game-art/the-witcher-3/scene-01.svg", "/game-art/the-witcher-3/scene-02.svg"]
  // (рекомендуется 16:9). Если поля нет или массив пуст —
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
    image: "/game-art/the-witcher-3/cover.svg",
    screenshots: [
      "/game-art/the-witcher-3/scene-01.svg",
      "/game-art/the-witcher-3/scene-02.svg",
      "/game-art/the-witcher-3/scene-03.svg",
      "/game-art/the-witcher-3/scene-04.svg",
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
    image: "/game-art/cyberpunk-2077/cover.svg",
    screenshots: [
      "/game-art/cyberpunk-2077/scene-01.svg",
      "/game-art/cyberpunk-2077/scene-02.svg",
      "/game-art/cyberpunk-2077/scene-03.svg",
      "/game-art/cyberpunk-2077/scene-04.svg",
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
    image: "/game-art/elden-ring/cover.svg",
    screenshots: [
      "/game-art/elden-ring/scene-01.svg",
      "/game-art/elden-ring/scene-02.svg",
      "/game-art/elden-ring/scene-03.svg",
      "/game-art/elden-ring/scene-04.svg",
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
    image: "/game-art/civilization-6/cover.svg",
    screenshots: [
      "/game-art/civilization-6/scene-01.svg",
      "/game-art/civilization-6/scene-02.svg",
      "/game-art/civilization-6/scene-03.svg",
      "/game-art/civilization-6/scene-04.svg",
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
    image: "/game-art/doom-eternal/cover.svg",
    screenshots: [
      "/game-art/doom-eternal/scene-01.svg",
      "/game-art/doom-eternal/scene-02.svg",
      "/game-art/doom-eternal/scene-03.svg",
      "/game-art/doom-eternal/scene-04.svg",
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
    image: "/game-art/hollow-knight/cover.svg",
    screenshots: [
      "/game-art/hollow-knight/scene-01.svg",
      "/game-art/hollow-knight/scene-02.svg",
      "/game-art/hollow-knight/scene-03.svg",
      "/game-art/hollow-knight/scene-04.svg",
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
    image: "/game-art/forza-horizon-5/cover.svg",
    screenshots: [
      "/game-art/forza-horizon-5/scene-01.svg",
      "/game-art/forza-horizon-5/scene-02.svg",
      "/game-art/forza-horizon-5/scene-03.svg",
      "/game-art/forza-horizon-5/scene-04.svg",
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
    image: "/game-art/stardew-valley/cover.svg",
    screenshots: [
      "/game-art/stardew-valley/scene-01.svg",
      "/game-art/stardew-valley/scene-02.svg",
      "/game-art/stardew-valley/scene-03.svg",
      "/game-art/stardew-valley/scene-04.svg",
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
    image: "/game-art/zelda-totk/cover.svg",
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
    image: "/game-art/counter-strike-2/cover.svg",
    screenshots: [
      "/game-art/counter-strike-2/scene-01.svg",
      "/game-art/counter-strike-2/scene-02.svg",
      "/game-art/counter-strike-2/scene-03.svg",
      "/game-art/counter-strike-2/scene-04.svg",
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
    image: "/game-art/baldurs-gate-3/cover.svg",
    screenshots: [
      "/game-art/baldurs-gate-3/scene-01.svg",
      "/game-art/baldurs-gate-3/scene-02.svg",
      "/game-art/baldurs-gate-3/scene-03.svg",
      "/game-art/baldurs-gate-3/scene-04.svg",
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
    image: "/game-art/microsoft-flight-simulator/cover.svg",
    screenshots: [
      "/game-art/microsoft-flight-simulator/scene-01.svg",
      "/game-art/microsoft-flight-simulator/scene-02.svg",
      "/game-art/microsoft-flight-simulator/scene-03.svg",
      "/game-art/microsoft-flight-simulator/scene-04.svg",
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

// Оригинальные иллюстрации: /game-art/<slug>/scene-<NN>.svg
// Каталог игры называется так же, как её slug.
export const GAME_ART_DIR = "/game-art";

// illustrationPath("the-witcher-3", 1) → "/game-art/the-witcher-3/scene-01.svg"
export function illustrationPath(slug: string, number: number): string {
  return `${GAME_ART_DIR}/${slug}/scene-${String(number).padStart(2, "0")}.svg`;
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
