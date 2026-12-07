// Curated day-out plans: a chain of places with how long to spend at each and
// a local tip. Travel between stops is worked out from the metro network (or a
// walk when they're close), so it stays in step with the planner.

export interface ItinStep {
  place: string; // place key (src/lib/places.ts)
  spend: string; // "1 hr"
  tip: string;
}

export interface Itinerary {
  key: string;
  title: string;
  duration: string;
  mood: string;
  bestTime: string;
  steps: ItinStep[];
}

export const ITINERARIES: Itinerary[] = [
  {
    key: "old-delhi",
    title: "Old Delhi in 4 hours",
    duration: "4 hrs",
    mood: "Mughal monuments, bazaar lanes and the city's most famous street food.",
    bestTime: "Start ~9:30 am (Red Fort is closed on Mondays)",
    steps: [
      { place: "red-fort", spend: "1 hr", tip: "Buy the ticket online to skip the queue; don't miss the Diwan-i-Khas." },
      { place: "chandni-chowk", spend: "1.5 hrs", tip: "Walk Paranthe Wali Gali and Dariba Kalan; take a cycle-rickshaw down the main road." },
      { place: "jama-masjid", spend: "45 min", tip: "Cover shoulders and legs; the south minaret climb has the best view of the old city." },
      { place: "raj-ghat", spend: "30 min", tip: "Quiet lawns to end on — shoes off at the memorial." },
    ],
  },
  {
    key: "lutyens",
    title: "Lutyens' Delhi & museums",
    duration: "5 hrs",
    mood: "Wide boulevards, India's best museum, and an evening at India Gate.",
    bestTime: "Start ~10 am (National Museum is closed on Mondays)",
    steps: [
      { place: "national-museum", spend: "1.5 hrs", tip: "The Harappan gallery and the Buddhist relics are the highlights." },
      { place: "india-gate", spend: "45 min", tip: "Walk Kartavya Path toward Rashtrapati Bhavan for the full axis view." },
      { place: "purana-qila", spend: "1 hr", tip: "Boating on the moat in the afternoon; the sound-and-light show runs after dark." },
      { place: "khan-market", spend: "1.5 hrs", tip: "Bookshops by day, dinner after — reserve on weekends." },
    ],
  },
  {
    key: "sufi-gardens",
    title: "Sufi shrines & Mughal gardens",
    duration: "4 hrs",
    mood: "Tombs, restored gardens and qawwali at sunset.",
    bestTime: "Afternoon — reach Nizamuddin by ~5:30 pm (qawwali is best on Thursdays)",
    steps: [
      { place: "humayun-tomb", spend: "1 hr", tip: "Go round the back for the quiet Barber's Tomb and the river-side gardens." },
      { place: "sunder-nursery", spend: "1.5 hrs", tip: "Next door — picnic lawns, a lake and restored Mughal pavilions." },
      { place: "nizamuddin-dargah", spend: "1 hr", tip: "Cover your head; try the kebabs at Ghalib Kabab Corner after." },
    ],
  },
  {
    key: "south-delhi",
    title: "Qutub to Hauz Khas",
    duration: "5 hrs",
    mood: "A 12th-century tower, a lake-side village and a craft bazaar.",
    bestTime: "Start ~2 pm, finish at Dilli Haat after dark",
    steps: [
      { place: "qutub-minar", spend: "1 hr", tip: "The Iron Pillar and Alai Darwaza are inside the same complex." },
      { place: "hauz-khas", spend: "2 hrs", tip: "Walk the deer park and lake, then the ruins at sunset; cafés line the village." },
      { place: "dilli-haat", spend: "1.5 hrs", tip: "Food stalls from every state — try the Naga and Bengali counters." },
    ],
  },
  {
    key: "temples",
    title: "Temples & the evening fountain show",
    duration: "5 hrs",
    mood: "Three very different temples, ending with Akshardham lit up.",
    bestTime: "Start ~1 pm (Akshardham is closed on Mondays; phones are not allowed inside)",
    steps: [
      { place: "lotus-temple", spend: "45 min", tip: "Silent meditation hall inside; best photos from the lawns." },
      { place: "iskcon-temple", spend: "1 hr", tip: "Evening aarti and the Govinda's restaurant on site." },
      { place: "akshardham", spend: "2.5 hrs", tip: "Stay for the water show after sunset — buy tickets at the counter." },
    ],
  },
];
