// Everything the site says lives here, so updating the portfolio means editing this file.
// Public information only.

export const person = {
  name: 'Rajeet Ash',
  headline: 'Robotics & AI Engineer · Full-Stack & Android',
  intro:
    'I study Robotics and AI at UEM Kolkata and work as a software engineer intern at Tautomatic.ai. I build AI backends, native Android apps and the cloud plumbing that keeps them running.',
  location: 'Kolkata and Hooghly, West Bengal',
  email: 'rajeetash@hotmail.com',
  // Drop a square photo at public/photo.jpg and set this to '/photo.jpg'.
  photo: null as string | null,
}

export const links = {
  github: 'https://github.com/rajeet-04',
  linkedin: 'https://www.linkedin.com/in/rajeet',
  x: 'https://x.com/RajeetAsh',
  medium: 'https://medium.com/@rajeetash',
  orcid: 'https://orcid.org/0009-0005-8109-1868',
}

export type Featured = {
  name: string
  kind: string
  summary: string
  facts?: string[]
  /** Results worth showing large, as "value of total". */
  stats?: { value: number; of: number; label: string }[]
  stack: string[]
  links: { label: string; href: string }[]
}

export const featured: Featured[] = [
  {
    name: 'JUKE',
    kind: 'Open-source music player for Android and desktop',
    summary:
      'A native music app that pairs Spotify search with YouTube Music recommendations, so the queue never runs dry. It plays offline, shows synced lyrics and keeps your library in sync across devices.',
    facts: [
      'Latest release v3.3.1, December 2026',
      'Licensed AGPL-3.0, with builds on GitHub releases',
      'Smart queues, cross-device control and a year-in-review called Spun',
    ],
    stack: ['Kotlin', 'Jetpack Compose', 'Media3', 'Room', 'Ktor'],
    links: [{ label: 'Code and releases', href: 'https://github.com/rajeet-04/JUKES' }],
  },
  {
    name: 'THERMIS',
    kind: 'Industrial heat source vs fire classifier, Smart India Hackathon 2026',
    summary:
      'An explainable GeoAI tool built for problem SIH26162. It takes satellite fire detections and tells real fires apart from industrial sites that give off heat all the time.',
    facts: [
      'Uses NASA FIRMS detections and OpenStreetMap context',
      'CatBoost models whose calls can be explained',
      'Map dashboard that keeps working offline',
    ],
    stack: ['TypeScript', 'CatBoost', 'NASA FIRMS', 'OpenStreetMap', 'MapLibre'],
    links: [{ label: 'Code', href: 'https://github.com/rajeet-04/SIH162' }],
  },
  {
    name: 'IntentFence',
    kind: 'Security gateway for AI agent tool calls',
    summary:
      'Sits between an AI agent and its tools and checks every tool call the agent tries to make, before it runs.',
    stats: [
      { value: 16, of: 16, label: 'attacks blocked in its benchmark' },
      { value: 8, of: 8, label: 'safe tasks completed, with no false positives' },
    ],
    stack: ['Python'],
    links: [
      { label: 'Code', href: 'https://github.com/rajeet-04/INTENTFENCE' },
      { label: 'Live demo', href: 'https://intentfence.vercel.app' },
    ],
  },
]

export type Project = { name: string; what: string; stack: string; href: string }

export const moreProjects: Project[] = [
  {
    name: 'GRAG AI',
    what: 'Hybrid graph and vector RAG backend with a six-agent graph, multi-hop retrieval and an OpenAI-compatible API.',
    stack: 'FastAPI, LangGraph, Neo4j, ChromaDB, Ollama',
    href: 'https://github.com/rajeet-04/GRAG-AI',
  },
  {
    name: 'Hopper',
    what: 'Offline-first navigation for festivals around Kolkata, with live crowd information and safety routing.',
    stack: 'Kotlin, MapLibre, Cloudflare Workers, Supabase, PostGIS',
    href: 'https://github.com/rajeet-04/Hopper',
  },
  {
    name: 'Tide prediction',
    what: 'Tide forecasts for Haldia and Diamond Harbour that pair least squares with an LSTM, cutting test error by 67 to 73 percent.',
    stack: 'Python, LSTM',
    href: 'https://github.com/rajeet-04/TIDE_BACKEND',
  },
  {
    name: 'RingQuad',
    what: 'Experimental drone whose rings fold down into wheels, so it can fly or drive. Runs in simulation.',
    stack: 'ROS 2, Gazebo, Python',
    href: 'https://github.com/rajeet-04/ringquad',
  },
  {
    name: 'YouTube Music for Alexa',
    what: 'Self-hosted Alexa skill for voice playback, radio from recommendations, playlists and a web remote.',
    stack: 'Self-hosted, audio streaming proxy',
    href: 'https://github.com/rajeet-04/youtube-music-alexa-skill',
  },
  {
    name: 'Leet Progress',
    what: 'Company-wise LeetCode practice lists with progress kept on your own device.',
    stack: 'Next.js, browser extension',
    href: 'https://leet.rajeet.in',
  },
  {
    name: 'OmniRom',
    what: 'One API that romanizes Cyrillic, Greek, Arabic, Hebrew, Indic, CJK and Hangul text.',
    stack: 'FastAPI, Redis, Docker',
    href: 'https://github.com/rajeet-04/OmniRom',
  },
  {
    name: 'Vexa (contribution)',
    what: 'Merged GPU transcription support into this open-source meeting transcription API: CUDA, GPU Docker services and Nginx load balancing.',
    stack: 'CUDA, Docker Compose, Nginx',
    href: 'https://github.com/rajeet-04/vexa',
  },
]

export type Role = { title: string; org: string; when: string; where?: string; points: string[] }

export const experience: Role[] = [
  {
    title: 'Software Engineer Intern, Full-Stack and AI',
    org: 'Tautomatic.ai',
    when: 'May 2026 to now',
    where: 'Remote',
    points: [
      'Ship product work across the UI, backend services and databases with the team.',
      'Built the AI parser service and the AWS infrastructure it runs on.',
      'Migrated the parser infrastructure from a third-party host to AWS.',
      'Work on CI/CD, containers and service reliability.',
    ],
  },
  {
    title: 'Front-End Developer Intern',
    org: 'Smile2Steps',
    when: 'May to June 2025',
    points: ['Built front-end features, and some back-end work, for an early childhood development app.'],
  },
  {
    title: 'Freelance Developer',
    org: 'Self-employed',
    when: '2024 to now',
    points: ['Built more than ten web and Android apps for clients with React, Next.js, TypeScript and Kotlin.'],
  },
]

export const research = {
  title: 'Entropy-guided BE-PS sorting for real-time power system monitoring',
  venue: 'IEEE AICARE 2025, published November 2025 on IEEE Xplore',
  authors: 'With Kuheli Goswami and Arindam Kumar Sil',
  note: 'Reported 2 to 3 times faster than standard comparison sorts on clustered data. More papers are in progress.',
  href: 'https://ieeexplore.ieee.org/document/11402801',
}

export const recognition: string[] = [
  "Dean's List, with the Vice Chancellor's Award for Best Scientific Mind, 2025",
  'Track prize winner at Metamorph 2 and at Revengers Hack, both on Devfolio',
  'Co-lead organiser of Citadel Hackathon Season 1 (UEM and IEM, July 2026) and Technology 1.0 Hackathon',
  'Finished the GeeksforGeeks 160-day DSA challenge, 2025',
]

export const education = {
  degree: 'B.Tech in Robotics and Artificial Intelligence',
  school: 'University of Engineering and Management, Kolkata',
  campus: 'IEM Newtown campus',
  when: '2024 to 2028, expected',
  languages: 'Bengali, English and Hindi',
}

export const skills: { area: string; items: string }[] = [
  { area: 'Languages', items: 'Python, TypeScript, JavaScript, Kotlin, SQL' },
  { area: 'Backend and web', items: 'FastAPI, Node.js, React, Next.js, Ktor, LangGraph' },
  { area: 'Android', items: 'Jetpack Compose, Media3, Room' },
  { area: 'AI and data', items: 'RAG, AI agents, Ollama, vLLM, CatBoost, Neo4j, ChromaDB, PostgreSQL, Supabase' },
  { area: 'Cloud', items: 'AWS, Docker, GitHub Actions, Cloudflare Workers, Nginx, Redis, Linux' },
  { area: 'Robotics', items: 'ROS 2, Gazebo, MapLibre, PostGIS' },
]
