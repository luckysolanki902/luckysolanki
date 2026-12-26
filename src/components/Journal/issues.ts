export const notes = [
  {
    slug: "journey", href: "/stories/journey", number: "01", date: "2025-12", kind: "Background",
    title: "How I got into software",
    cover: ["How I got", "into", "software"],
  },
  {
    slug: "blitzit", href: "/work/blitzit", number: "02", date: "2026-07-08", kind: "Engineering",
    title: "Building the backend at Blitzit",
    cover: ["Building the", "backend at", "Blitzit"],
  },
  {
    slug: "ai", href: "/stories/ai", number: "03", date: "2026-03-03", kind: "Perspective",
    title: "Working with AI",
    cover: ["Working", "with", "AI"],
  },
] as const;

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const issueDate = (date: string) => (date.length === 7 ? monthFormat : dateFormat).format(new Date(date));

export type Issue = (typeof notes)[number]["slug"];

// Short cuts can be interleaved with a story's six wide scenes.
// The index of each cut is its position on the corresponding printed sheet.
export const inserts = [
  "night", "key", "drafts", "calendar",
  "phone", "cables", "mic", "coffee",
  "pad", "game", "vinyl", "parcel",
  "lunch", "mail", "receipts", "inspect",
] as const;
export const reactions = [
  "eyes", "surprise", "pencil",
  "talk", "stuck", "dawn",
  "draw", "doubt", "smile",
] as const;

export type Cut = typeof inserts[number] | typeof reactions[number];
export type Shot = {
  art: Cut | 0 | 1 | 2 | 3 | 4 | 5;
  alt?: string;
  caption?: string;
  say?: string;
  think?: string;
  fx?: string;
  end?: string;
};

type Page = [Shot, Shot, Shot];
export const stories: Record<Issue, Page[]> = {
  blitzit: [
    [
      { art: "night", caption: "Blitzit 3.0. Day one." },
      { art: "key", fx: "Clack!" },
      { art: 0, alt: "Lucky stares at an empty repository.", think: "How hard can it be to move one deadline?", end: "I had a blank repo and a backend to build." },
    ],
    [
      { art: 1, alt: "Lucky sketches the path from the task service to the apps it connects.", caption: "Say I move a task to Friday.", end: "Blitzit tells Asana. Asana sends a webhook back." },
      { art: "mail", fx: "Ping!" },
      { art: "surprise", say: "Wait. Didn’t I just send that?" },
    ],
    [
      { art: "cables", caption: "If I send it back again…" },
      { art: "eyes", fx: "Ping! Ping!" },
      { art: 2, alt: "The same change bounces between connected devices.", caption: "One edit could loop forever.", end: "The fix? Every task event says who made the change." },
    ],
    [
      { art: 3, alt: "Two connectors snap together.", caption: "If it came from the integration, skip the trip back.", fx: "Click!" },
      { art: "draw", end: "I wrote a plugin for each provider." },
      { art: "calendar", end: "All twelve share the retry logic." },
    ],
    [
      { art: "mic", caption: "Then came voice." },
      { art: "doubt", say: "Another way to edit a task?" },
      { art: 4, alt: "Lucky speaks into a microphone.", say: "Hey Blitzy, move that deadline to Monday." },
    ],
    [
      { art: "phone", fx: "Ding!" },
      { art: "coffee", end: "Voice and chat share 70+ tools and the same permission checks." },
      { art: 5, alt: "In the morning light, Lucky ticks off a task.", caption: "One deadline moved.", end: "And this time, the room stayed quiet." },
    ],
  ],
  journey: [
    [
      { art: "pad", caption: "2014–18. After school." },
      { art: "game", fx: "Whoosh!" },
      { art: 0, alt: "Lucky plays a platform game.", think: "What if the next platform was just a little higher?", end: "I’d finish a game and keep redesigning it in my head." },
    ],
    [
      { art: 1, alt: "A hand-drawn level takes shape on Lucky’s desk.", caption: "2021. Mechanical engineering, year one.", end: "I drew my own levels and taught myself Unity and C#." },
      { art: "key", fx: "Tap!" },
      { art: "smile", say: "I shipped a game!" },
    ],
    [
      { art: "vinyl", caption: "2022. A friend had an idea." },
      { art: "talk", say: "Bike wraps? Let’s try it." },
      { art: 2, alt: "Two friends fit a custom graphic to a motorcycle.", caption: "We started MaddyCustom.", end: "Making mockups took ages. I wrote a script to do it." },
    ],
    [
      { art: 3, alt: "Boxes pile up around Lucky’s computer in the shop.", caption: "I learned web development to build our store.", end: "Soon ten people needed to know what to print, pack and ship." },
      { art: "receipts", end: "So I built the admin tools, too." },
      { art: "parcel", fx: "Rrrip!" },
    ],
    [
      { art: "lunch", caption: "July 2025." },
      { art: "pencil", end: "My degree got me a billing job at Voltas." },
      { art: 4, alt: "Lucky codes over lunch, surrounded by engineering drawings.", think: "How much can I build before lunch ends?", end: "At night I ran the shop and applied for software jobs." },
    ],
    [
      { art: "mail", caption: "November 2025.", fx: "Ping!" },
      { art: "dawn", end: "A take-home task. An interview. A job at Blitzit." },
      { art: 5, alt: "Lucky sits at his desk watching the sun rise.", caption: "Backend developer.", end: "The thing I squeezed into my lunch break was now my day job." },
    ],
  ],
  ai: [
    [
      { art: "coffee", caption: "Imagine a checkout." },
      { art: "eyes", fx: "Hmm…" },
      { art: 0, alt: "Lucky looks up at a maze of connected files.", think: "Where does this payment go after checkout?", end: "I used to spend an afternoon chasing a question like that." },
    ],
    [
      { art: 1, alt: "A finger traces a blue path across the files.", caption: "Now I ask my AI assistant for a map.", end: "Show me the files from checkout to the first database write." },
      { art: "inspect", end: "Then I follow the trail myself." },
      { art: "pencil", say: "There’s the callback." },
    ],
    [
      { art: "drafts", caption: "Two ways to handle it." },
      { art: "talk", say: "Let’s try both." },
      { art: 2, alt: "Lucky sketches two ways to handle a payment.", caption: "One route creates the order right away.", end: "The other checks for an existing order first." },
    ],
    [
      { art: 3, alt: "Two implementations are open side by side.", caption: "I ask for a test that runs against both.", end: "One successful payment. One order. Both pass." },
      { art: "doubt", say: "Now send it again." },
      { art: "key", fx: "Clack!" },
    ],
    [
      { art: "receipts", fx: "Bzzzt!" },
      { art: "stuck", say: "Two orders?!" },
      { art: 4, alt: "Lucky compares two receipts for the same payment.", caption: "The gateway retried the same callback.", end: "One version treated it as a second purchase." },
    ],
    [
      { art: "parcel", end: "One payment should ship one parcel." },
      { art: "smile", say: "Keep that test." },
      { art: 5, alt: "Lucky reviews the code that checks for a duplicate payment.", caption: "AI helped me try both versions.", end: "I had to ask, “What if it runs twice?”" },
    ],
  ],
};
