export const SEED_BOOKS = [
  {
    title: 'The Quiet Architecture of Small Rooms',
    subtitle: 'How Light, Proportion, and Constraint Shape Better Living',
    author: 'Elena M. Solis',
    category: 'Design',
    isbn: '978-1-948210-14-2',
    publisher: 'Alder & Frame Press',
    year: 2025,
    pages: 284,
    language: 'English',
    condition: 'New',
    featured: 1,
    rating: 4.8,
    cover_palette: JSON.stringify({
      bg: '#2D4338',
      accent: '#E2B47A',
      text: '#F7F2E8',
      muted: '#B8C8BE',
      motif: 'arch',
    }),
    cover_url: '',
    description:
      'An intimate exploration of compact homes, quiet studios, and reading nooks across Kyoto, Lisbon, and Copenhagen. Filled with measured reflections on daylight, timber, and the freedom that comes from editing out excess.',
    physical_available: 1,
    physical_stock: 7,
    physical_buy_price: 449,
    physical_rent_7d: 79,
    physical_rent_14d: 129,
    physical_rent_30d: 199,
    digital_available: 1,
    digital_buy_price: 229,
    digital_rent_7d: 49,
    digital_rent_14d: 89,
    digital_rent_30d: 139,
    chapters: [
      {
        title: 'Chapter 1: The Measure of Daylight',
        is_preview: 1,
        content: `Every room keeps a secret ledger of the sun. Before you hang a shelf, before you decide where the desk belongs, sit on the floor at nine in the morning and watch what the window offers.

In a small space, light is the cheapest square footage you will ever acquire. A narrow room with a deep morning shaft feels larger than a cavernous hall painted flat grey. Architects have known this for centuries, yet modern apartments often treat windows as mere openings rather than instruments.

When I visited a watchmaker's loft in Basel, the entire apartment measured barely thirty-two square meters. Still, it never once felt cramped. Every surface that met the east window was matte lime plaster, softening glare into a warm glow that carried all the way to the hallway.

Try one exercise this week: clear the sill of your largest window completely. Notice how much deeper the afternoon feels when nothing interrupts the horizon.`,
      },
      {
        title: 'Chapter 2: Thresholds and Pauses',
        is_preview: 0,
        content: `Grand houses rely on corridors to announce transitions. Small rooms must invent subtler cues: a change in floor texture, a lowered ceiling beam, the warmth of a single brass pendant switched on only after dusk.

In Kyoto machiya townhouses, a tiny strip of river stones separates the street from the tatami mat. You do not merely walk in; you arrive. Even a one-meter doormat paired with a low oak bench teaches the shoulders to drop.

Good design is rarely about buying a clever piece of folding furniture. More often, it is about giving the eye a deliberate resting place between tasks—so that cooking feels distinct from reading, and reading feels distinct from sleep.`,
      },
      {
        title: 'Chapter 3: The Honest Shelf',
        is_preview: 0,
        content: `A bookcase reveals whether a room is inhabited or staged. Keep the volumes you return to at eye level, leave twenty percent of every shelf empty for breathing room, and let odd-sized paperbacks lean slightly against ceramics or notebooks you actually use.

When storage honors the real rhythm of your hands, tidying stops feeling like a chore. The kettle lives near the tap; the pencil lives beside the lamp; the worn novel waits by the chair.`,
      },
    ],
  },
  {
    title: 'Crafting Resilient Systems',
    subtitle: 'Practical Patterns for Software That Lasts a Decade',
    author: 'Marcus Halvorsen',
    category: 'Technology',
    isbn: '978-0-991428-77-9',
    publisher: 'Foundry Technical Books',
    year: 2024,
    pages: 412,
    language: 'English',
    condition: 'New',
    featured: 1,
    rating: 4.9,
    cover_palette: JSON.stringify({
      bg: '#1E2D3B',
      accent: '#E07A5F',
      text: '#F4F1EC',
      muted: '#9FB1C0',
      motif: 'grid',
    }),
    cover_url: '',
    description:
      'Skip the hype cycle. This field guide walks through queues, backpressure, idempotency, schema evolution, and calm incident response with concrete stories from teams keeping critical services upright.',
    physical_available: 1,
    physical_stock: 4,
    physical_buy_price: 699,
    physical_rent_7d: 119,
    physical_rent_14d: 189,
    physical_rent_30d: 299,
    digital_available: 1,
    digital_buy_price: 349,
    digital_rent_7d: 69,
    digital_rent_14d: 119,
    digital_rent_30d: 189,
    chapters: [
      {
        title: 'Chapter 1: Why Simple Systems Survive',
        is_preview: 1,
        content: `Every distributed system eventually experiences a Tuesday afternoon where half the network moves slower than a postcard and a routine retry storm turns a minor blip into a full outage.

Resilience is rarely added at the end with an extra dashboard or a bigger cluster. It starts on day one when you ask three uncomfortable questions: What happens when this dependency hangs for thirty seconds? What happens when this message arrives twice? And how do we undo a mistake safely?

Over the last fifteen years of operating payment ledgers and search pipelines, the most dependable architectures I have seen share one trait: you can draw their critical path on a single index card and explain every failure mode before the coffee cools.`,
      },
      {
        title: 'Chapter 2: Idempotency as Peace of Mind',
        is_preview: 0,
        content: `Networks drop acknowledgements constantly. Your server finishes charging a card or reserving a book copy, sends back HTTP 200, and the client's tunnel resets halfway through.

If your write endpoints accept an explicit idempotency key and store the resulting receipt inside the same database transaction as the state change, retries become harmless. The second request simply replays the original outcome instead of creating a duplicate order.

That single invariant eliminates an entire class of 3 a.m. reconciliation scripts.`,
      },
      {
        title: 'Chapter 3: Designing Calm Backpressure',
        is_preview: 0,
        content: `Unbounded queues are polite lies. They make dashboards look green right until the moment memory runs out and every worker crashes together.

Prefer bounded buffers with explicit rejection, jittered retries, and graceful degradation. Serving a cached catalog page or disabling a non-essential recommendation shelf beats taking down checkout for everyone.`,
      },
    ],
  },
  {
    title: 'Letters from the Salt Coast',
    subtitle: 'A Novel',
    author: 'Nadia Benali',
    category: 'Fiction',
    isbn: '978-1-642190-51-4',
    publisher: 'Mercer Literary',
    year: 2025,
    pages: 336,
    language: 'English',
    condition: 'New',
    featured: 1,
    rating: 4.7,
    cover_palette: JSON.stringify({
      bg: '#8C3F32',
      accent: '#F0D5A8',
      text: '#FBF6EE',
      muted: '#E4BDB3',
      motif: 'wave',
    }),
    cover_url: '',
    description:
      'When an archivist inherits her grandfather’s coastal bookshop in Essaouira, she discovers a bundle of unsent letters tucked inside rare maritime atlases—each pointing to a vanished lighthouse keeper.',
    physical_available: 1,
    physical_stock: 9,
    physical_buy_price: 399,
    physical_rent_7d: 69,
    physical_rent_14d: 119,
    physical_rent_30d: 179,
    digital_available: 1,
    digital_buy_price: 199,
    digital_rent_7d: 39,
    digital_rent_14d: 69,
    digital_rent_30d: 109,
    chapters: [
      {
        title: 'Chapter 1: Tide-Stained Maps',
        is_preview: 1,
        content: `The key to the shop smelled of brass, cedar oil, and forty winters of Atlantic mist. When Salma turned it in the lock, a chime above the lintel spoke with a slightly rusted note—as though clearing its throat after a long silence.

Inside, books stood three deep on cedar planks warped by salt air. Her grandfather had never believed in alphabetical order. He grouped novels by the season he thought best suited them: crisp detective stories near the windward window, sea voyages beside the kettle, and slim volumes of poetry tucked closest to the street door for anyone escaping a sudden squall.

Beneath the third atlas of the Barbary Coast lay an envelope tied with faded blue twine. The ink had browned along the fold, yet the date was unmistakably October 1978.`,
      },
      {
        title: 'Chapter 2: The Harbor Tea Seller',
        is_preview: 0,
        content: `By noon the wind had risen enough to rattle the shutters. Salma carried the envelope down to the harbor wall, where Youssef poured mint tea in a long shimmering arc from a tin pot.

"Your grandfather kept two ledgers," Youssef said without looking up from the glasses. "One for the tourists who bought postcards, and one for the sailors who left their stories behind."`,
      },
      {
        title: 'Chapter 3: Lantern Glass',
        is_preview: 0,
        content: `The fourth letter described a prism lens ground in Marseille and shipped south under false cargo papers. Nobody in the town council had ever recorded a fourth beacon beyond the reef—yet Salma had seen the stone foundation from the cliff path at low tide.`,
      },
    ],
  },
  {
    title: 'Notes on Slow Attention',
    subtitle: 'Reclaiming Deep Thinking in a Noisy Century',
    author: 'Julian K. Okafor',
    category: 'Philosophy',
    isbn: '978-1-739201-08-1',
    publisher: 'Northbridge Essays',
    year: 2024,
    pages: 224,
    language: 'English',
    condition: 'Like New',
    featured: 1,
    rating: 4.6,
    cover_palette: JSON.stringify({
      bg: '#4B3D32',
      accent: '#DFC38C',
      text: '#F8F4EC',
      muted: '#C8B9A6',
      motif: 'circle',
    }),
    cover_url: '',
    description:
      'A crisp, humane manifesto for reading long books, walking without headphones, and building a daily practice of undivided attention without retreating to a cabin in the woods.',
    physical_available: 1,
    physical_stock: 1,
    physical_buy_price: 349,
    physical_rent_7d: 59,
    physical_rent_14d: 99,
    physical_rent_30d: 149,
    digital_available: 1,
    digital_buy_price: 179,
    digital_rent_7d: 29,
    digital_rent_14d: 59,
    digital_rent_30d: 99,
    chapters: [
      {
        title: 'Chapter 1: Borrowed Urgency',
        is_preview: 1,
        content: `Most notifications do not inform you of an emergency; they invite you to adopt someone else's impatience.

When we examine a typical afternoon, very few interruptions require an answer within sixty seconds. Yet we train ourselves to live in a posture of readiness, flinching at every badge as though a courier were pounding at the gate.

Slow attention begins with a simple boundary: decide when you are reachable, and guard the rest of the morning for work that cannot be hurried—writing, listening, thinking through a hard problem, or reading a chapter without skipping to the highlight.`,
      },
      {
        title: 'Chapter 2: The Walk Without Maps',
        is_preview: 0,
        content: `Give yourself twenty minutes on foot without a destination or a podcast. At first the mind will itch for distraction, rehearsing old emails and imaginary arguments. Around minute twelve, something quieter arrives: your eyes notice brick patterns, bakeries opening their shutters, and thoughts you had no room to finish indoors.`,
      },
    ],
  },
  {
    title: 'Paper, Ink & Empire',
    subtitle: 'How Print Shops Built the Modern World',
    author: 'Dr. Clara Lindholm',
    category: 'History',
    isbn: '978-0-812944-63-5',
    publisher: 'Meridian Historical',
    year: 2023,
    pages: 488,
    language: 'English',
    condition: 'New',
    featured: 0,
    rating: 4.8,
    cover_palette: JSON.stringify({
      bg: '#3B2F4A',
      accent: '#E8C07D',
      text: '#F7F3F9',
      muted: '#C3B5D4',
      motif: 'diamond',
    }),
    cover_url: '',
    description:
      'From Samarkand rag-paper mills to Venetian pocket editions and clandestine pamphleteers, a sweeping history of how portable knowledge toppled monopolies and invented public life.',
    physical_available: 1,
    physical_stock: 5,
    physical_buy_price: 549,
    physical_rent_7d: 89,
    physical_rent_14d: 149,
    physical_rent_30d: 229,
    digital_available: 1,
    digital_buy_price: 279,
    digital_rent_7d: 49,
    digital_rent_14d: 89,
    digital_rent_30d: 149,
    chapters: [
      {
        title: 'Chapter 1: Rags into Gold',
        is_preview: 1,
        content: `Before ink could travel cheaply, paper had to stop requiring sheep. A single illuminated Bible demanded the hides of more than two hundred calves, keeping books locked inside cathedral vaults and royal treasuries.

Linen rag paper changed the arithmetic overnight. Old shirts, frayed sails, and discarded sheets were soaked, beaten into pulp, lifted on brass wire screens, and pressed dry in coastal mills from Valencia to Bruges. Suddenly, ideas had wings—and affordable margins.`,
      },
      {
        title: 'Chapter 2: The Venetian Pocket Edition',
        is_preview: 0,
        content: `Aldus Manutius realized that scholars did not merely want grand lectern volumes; they wanted books that fit inside a traveling cloak. In 1501, he introduced italic type and compact octavo editions, turning reading from a stationary ceremony into a private, mobile companion.`,
      },
    ],
  },
  {
    title: 'Field Manual for Solo Makers',
    subtitle: 'Shipping Useful Products Without Burning Out',
    author: 'Devon Patel',
    category: 'Productivity',
    isbn: '978-1-953087-22-8',
    publisher: 'Workshop Press',
    year: 2025,
    pages: 256,
    language: 'English',
    condition: 'New',
    featured: 0,
    rating: 4.5,
    cover_palette: JSON.stringify({
      bg: '#B85D3B',
      accent: '#F6E7CB',
      text: '#FFF9F0',
      muted: '#F0CAB8',
      motif: 'steps',
    }),
    cover_url: '',
    description:
      'A grounded handbook for independent builders, designers, and writers—covering scope slicing, honest pricing, calm marketing, and sustainable weekly cadences.',
    physical_available: 1,
    physical_stock: 0,
    physical_buy_price: 429,
    physical_rent_7d: 79,
    physical_rent_14d: 129,
    physical_rent_30d: 189,
    digital_available: 1,
    digital_buy_price: 219,
    digital_rent_7d: 39,
    digital_rent_14d: 79,
    digital_rent_30d: 119,
    chapters: [
      {
        title: 'Chapter 1: Ship the Smallest Honest Version',
        is_preview: 1,
        content: `Independent creators rarely fail because they lacked a twenty-feature roadmap. They stall because version one quietly grows into a monument that takes nine months to polish before a single customer touches it.

Write down the single promise your product makes to a stranger. Build the cleanest, sturdiest path to fulfill that promise, then put it in someone's hands while you still remember why you cared.`,
      },
      {
        title: 'Chapter 2: Two Hours of Real Momentum',
        is_preview: 0,
        content: `Protect two uninterrupted hours early in the day for the craft itself. Answer messages, tune spreadsheets, and plan launches only after the creative deposit is already in the bank.`,
      },
    ],
  },
  {
    title: 'Typography in Living Motion',
    subtitle: 'Hierarchy, Rhythm, and Readability on Screen',
    author: 'Hannah Sato',
    category: 'Design',
    isbn: '978-1-948210-89-0',
    publisher: 'Alder & Frame Press',
    year: 2024,
    pages: 304,
    language: 'English',
    condition: 'New',
    featured: 0,
    rating: 4.9,
    cover_palette: JSON.stringify({
      bg: '#1F2421',
      accent: '#C9A25E',
      text: '#F5F2EB',
      muted: '#A8B0A9',
      motif: 'type',
    }),
    cover_url: '',
    description:
      'From optical sizing to fluid scales and line measure, learn how to make interfaces, essays, and digital books feel effortless to read on every screen size.',
    physical_available: 1,
    physical_stock: 6,
    physical_buy_price: 599,
    physical_rent_7d: 99,
    physical_rent_14d: 159,
    physical_rent_30d: 249,
    digital_available: 1,
    digital_buy_price: 299,
    digital_rent_7d: 59,
    digital_rent_14d: 99,
    digital_rent_30d: 159,
    chapters: [
      {
        title: 'Chapter 1: Measure Is Comfort',
        is_preview: 1,
        content: `When a line of body text stretches across an entire widescreen monitor, your reader's eyes spend more energy hunting back to the left margin than understanding your sentence.

Keep long-form prose between fifty-five and seventy-two characters per line, give it generous leading around 1.55 to 1.7, and watch how instantly a screen begins to feel like good paper.`,
      },
      {
        title: 'Chapter 2: Contrast Without Shouting',
        is_preview: 0,
        content: `Strong hierarchy does not require giant bold headlines stacked above shouting banners. Pairing a calm editorial serif with a disciplined sans-serif and shifting weight, scale, and negative space yields quiet clarity.`,
      },
    ],
  },
  {
    title: 'The Botanist’s Winter Ledger',
    subtitle: 'Essays on Patience, Seeds, and Forgotten Orchards',
    author: 'Thomas Greer',
    category: 'Fiction',
    isbn: '978-1-642190-92-7',
    publisher: 'Mercer Literary',
    year: 2023,
    pages: 272,
    language: 'English',
    condition: 'Good',
    featured: 0,
    rating: 4.7,
    cover_palette: JSON.stringify({
      bg: '#4A5D4E',
      accent: '#E9DFC5',
      text: '#FAF8F2',
      muted: '#C3CFC5',
      motif: 'leaf',
    }),
    cover_url: '',
    description:
      'Set across twelve quiet months in a hillside conservatory, this gentle collection traces rare heirloom apples, frost-hardy herbs, and the friendships formed around shared notebooks.',
    physical_available: 1,
    physical_stock: 3,
    physical_buy_price: 299,
    physical_rent_7d: 49,
    physical_rent_14d: 89,
    physical_rent_30d: 139,
    digital_available: 0,
    digital_buy_price: 0,
    digital_rent_7d: 0,
    digital_rent_14d: 0,
    digital_rent_30d: 0,
    chapters: [],
  },
];
