// Original SVG artwork for Kids Mode. All files live in frontend/public/kids,
// so nothing is hotlinked from a third-party site.
export const KIDS_IMAGES = {
  tiles: {
    stories: "/kids/tiles/stories.svg",
    quiz: "/kids/tiles/quiz.svg",
    games: "/kids/tiles/games.svg",
    drawing: "/kids/tiles/drawing.svg",
    rewards: "/kids/tiles/rewards.svg",
    leaderboard: "/kids/tiles/leaderboard.svg"
  },
  games: {
    animal: "/kids/games/animal.svg",
    "true-false": "/kids/games/true-false.svg",
    "word-scramble": "/kids/games/word-scramble.svg",
    "quick-math": "/kids/games/quick-math.svg",
    "odd-one-out": "/kids/games/odd-one-out.svg",
    "pattern-finder": "/kids/games/pattern-finder.svg",
    "memory-match": "/kids/games/memory-match.svg"
  },
  gameBanners: {
    animal: "/kids/games/banners/animal.svg",
    "true-false": "/kids/games/banners/true-false.svg",
    "word-scramble": "/kids/games/banners/word-scramble.svg",
    "quick-math": "/kids/games/banners/quick-math.svg",
    "odd-one-out": "/kids/games/banners/odd-one-out.svg",
    "pattern-finder": "/kids/games/banners/pattern-finder.svg",
    "memory-match": "/kids/games/banners/memory-match.svg"
  },
  quiz: {
    generalKnowledge: "/kids/quiz/generalKnowledge.svg",
    science: "/kids/quiz/science.svg",
    math: "/kids/quiz/math.svg",
    moral: "/kids/quiz/moral.svg",
    nature: "/kids/quiz/nature.svg",
    history: "/kids/quiz/history.svg"
  },
  badges: {
    newcomer: "/kids/badges/newcomer.svg",
    story_lover: "/kids/badges/story_lover.svg",
    quiz_whiz: "/kids/badges/quiz_whiz.svg",
    game_rookie: "/kids/badges/game_rookie.svg",
    artist: "/kids/badges/artist.svg",
    game_master: "/kids/badges/game_master.svg",
    champion: "/kids/badges/champion.svg",
    puzzle_pro: "/kids/badges/puzzle_pro.svg",
    superstar: "/kids/badges/superstar.svg"
  },
  avatars: [
    "/kids/avatars/avatar-01.svg",
    "/kids/avatars/avatar-02.svg",
    "/kids/avatars/avatar-03.svg",
    "/kids/avatars/avatar-04.svg",
    "/kids/avatars/avatar-05.svg",
    "/kids/avatars/avatar-06.svg",
    "/kids/avatars/avatar-07.svg",
    "/kids/avatars/avatar-08.svg"
  ],
  misc: {
    homeHero: "/kids/misc/home-hero.svg",
    leaderboardHero: "/kids/misc/leaderboard-hero.svg",
    empty: "/kids/misc/empty.svg"
  }
}

const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#f1f5f9"/><circle cx="200" cy="128" r="58" fill="#e2e8f0"/><path d="M150 190c8-44 34-66 50-66s42 22 50 66z" fill="#cbd5e1"/><circle cx="200" cy="118" r="24" fill="#cbd5e1"/><text x="200" y="250" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#94a3b8" text-anchor="middle">Kids Mode</text></svg>`

export const KIDS_IMAGE_FALLBACK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FALLBACK_SVG)}`

// Cloudinary can resize and serve modern formats automatically. Local SVG files
// are already tiny, so their URL is returned unchanged.
export function optimizeImageUrl(url, width = 640) {
  if (!url || typeof url !== "string") return ""
  const marker = "/upload/"
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url
  const [head, tail] = url.split(marker)
  const firstSegment = tail.split("/")[0] || ""
  const alreadyTransformed = firstSegment.includes("_") && !/^v\d+$/.test(firstSegment)
  if (alreadyTransformed) return url
  return `${head}${marker}f_auto,q_auto,w_${Math.round(width)}/${tail}`
}

export function badgeImage(badgeId) {
  return KIDS_IMAGES.badges[badgeId] || KIDS_IMAGES.badges.newcomer
}

export function gameImage(gameKey) {
  return KIDS_IMAGES.games[gameKey] || KIDS_IMAGES.tiles.games
}

export function avatarFor(name = "") {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return KIDS_IMAGES.avatars[hash % KIDS_IMAGES.avatars.length]
}
