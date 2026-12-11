const JASHN = {
  rules: {
    minNoticeDays: 3,
    maxAheadDays: 365,
    advancePercent: 25,
    taxPercent: 5,
    holdHours: 48,
  },

  events: [
    {
      slug: "mehndi",
      name: "Mehndi",
      img: "assets/img/events/mehndi.jpg",
      blurb: "Marigolds, dholak and swings",
    },
    {
      slug: "barat",
      name: "Barat",
      img: "assets/img/events/barat.jpg",
      blurb: "The grand arrival and rukhsati",
    },
    {
      slug: "walima",
      name: "Walima",
      img: "assets/img/events/walima.jpg",
      blurb: "An elegant reception",
    },
    {
      slug: "nikah",
      name: "Nikah",
      img: "assets/img/events/nikah.jpg",
      blurb: "Under a canopy of flowers",
    },
    {
      slug: "dholki",
      name: "Dholki",
      img: "assets/img/events/dholki.jpg",
      blurb: "Songs, rasm and laughter",
    },
    {
      slug: "engagement",
      name: "Engagement",
      img: "assets/img/events/engagement.jpg",
      blurb: "Candlelight and rings",
    },
    {
      slug: "birthday",
      name: "Birthday",
      img: "assets/img/events/birthday.jpg",
      blurb: "Balloons, cake and wishes",
    },
    {
      slug: "baby-shower",
      name: "Baby shower",
      img: "assets/img/events/baby-shower.jpg",
      blurb: "Soft colours and sweet games",
    },
    {
      slug: "kids-party",
      name: "Kids party",
      img: "assets/img/events/kids-party.jpg",
      blurb: "Themes they will remember",
    },
  ],

  venues: [
    {
      id: 1,
      slug: "noor-mahal",
      name: "Noor Mahal Banquet",
      kind: "Banquet hall",
      area: "Saddar, Rawalpindi",
      capacity: 600,
      minGuests: 150,
      basePrice: 150000,
      weekendPercent: 20,
      rating: 4.9,
      reviewCount: 128,
      tagline: "Crystal chandeliers, a golden stage and an aisle of roses",
      description:
        "Noor Mahal is our grandest hall: fully air-conditioned, with crystal chandeliers, a raised stage for the couple and a separate family hall that closes off with partitions. It is made for barat and walima nights.",
      features: [
        "Air-conditioned",
        "Bridal suite",
        "Separate family hall",
        "Parking for 200 cars",
        "Backup generator",
        "Wheelchair access",
      ],
      events: ["barat", "walima", "nikah", "engagement", "mehndi"],
      setups: [
        {
          id: 11,
          name: "Crystal Ivory",
          price: 0,
          img: "assets/img/venues/noor-mahal-1.jpg",
          desc: "White drapes, chandeliers and soft ivory florals",
        },
        {
          id: 12,
          name: "Royal Gold Stage",
          price: 35000,
          img: "assets/img/venues/noor-mahal-2.jpg",
          desc: "A carved gold stage wrapped in roses",
        },
        {
          id: 13,
          name: "Red Rose Aisle",
          price: 28000,
          img: "assets/img/venues/noor-mahal-3.jpg",
          desc: "Petal carpet, hanging roses and lanterns",
        },
        {
          id: 14,
          name: "Floral Corridor",
          price: 22000,
          img: "assets/img/venues/noor-mahal-4.jpg",
          desc: "Pillars of white flowers for the entrance",
        },
      ],
    },
    {
      id: 2,
      slug: "gulmohar-lawn",
      name: "Gulmohar Lawn",
      kind: "Open lawn",
      area: "Bahria Town Phase 7, Rawalpindi",
      capacity: 800,
      minGuests: 100,
      basePrice: 120000,
      weekendPercent: 20,
      rating: 4.8,
      reviewCount: 96,
      tagline: "Green lawns, tall trees and long tables under the sky",
      description:
        "A landscaped lawn surrounded by old trees, with space for a ceremony aisle, long dinner tables and a dance floor. A rain cover is set up whenever the forecast needs it.",
      features: [
        "Open air",
        "Rain cover",
        "Dance floor",
        "Parking for 300 cars",
        "Backup generator",
        "Bridal room",
      ],
      events: ["mehndi", "nikah", "barat", "walima", "dholki", "engagement"],
      setups: [
        {
          id: 21,
          name: "Garden Ceremony",
          price: 0,
          img: "assets/img/venues/gulmohar-1.jpg",
          desc: "Rows of chairs facing a floral stage",
        },
        {
          id: 22,
          name: "Long-table Feast",
          price: 20000,
          img: "assets/img/venues/gulmohar-2.jpg",
          desc: "Family-style tables in white linen",
        },
        {
          id: 23,
          name: "Villa Lawn",
          price: 15000,
          img: "assets/img/venues/gulmohar-3.jpg",
          desc: "Tables lined along the old villa",
        },
        {
          id: 24,
          name: "Petal Aisle",
          price: 18000,
          img: "assets/img/venues/gulmohar-4.jpg",
          desc: "A flower-lined aisle to the nikah arch",
        },
      ],
    },
    {
      id: 3,
      slug: "the-glasshouse",
      name: "The Glasshouse",
      kind: "Garden hall",
      area: "Park Road, Islamabad",
      capacity: 350,
      minGuests: 60,
      basePrice: 110000,
      weekendPercent: 15,
      rating: 4.9,
      reviewCount: 74,
      tagline: "A hall of hanging greenery, glass walls and candlelight",
      description:
        "Under a timber roof hung with greenery, The Glasshouse feels like a garden indoors. Glass walls fill it with light by day and candles take over at night.",
      features: [
        "Air-conditioned",
        "Natural light",
        "Bridal room",
        "Valet parking",
        "Sound system",
      ],
      events: ["walima", "nikah", "engagement", "baby-shower", "birthday"],
      setups: [
        {
          id: 31,
          name: "Hanging Gardens",
          price: 0,
          img: "assets/img/venues/glasshouse-1.jpg",
          desc: "Greenery overhead and round tables below",
        },
        {
          id: 32,
          name: "Candlelit Banquet",
          price: 25000,
          img: "assets/img/venues/glasshouse-2.jpg",
          desc: "Long tables, tall candles and cream roses",
        },
        {
          id: 33,
          name: "Balloon Fairytale",
          price: 18000,
          img: "assets/img/venues/glasshouse-3.jpg",
          desc: "A ceiling of pastel balloons",
        },
      ],
    },
    {
      id: 4,
      slug: "shamiana-marquee",
      name: "Shamiana Marquee",
      kind: "Marquee",
      area: "GT Road, Islamabad",
      capacity: 450,
      minGuests: 80,
      basePrice: 80000,
      weekendPercent: 15,
      rating: 4.6,
      reviewCount: 61,
      tagline: "Draped fabric, fairy lights and a starlit open side",
      description:
        "A modern marquee with fabric draping, chandeliers and a wooden floor. Heaters in winter and coolers in summer keep guests comfortable. Good value for medium weddings.",
      features: [
        "Heaters and coolers",
        "Wooden floor",
        "Bridal room",
        "Parking for 150 cars",
        "Backup generator",
      ],
      events: ["mehndi", "barat", "walima", "nikah", "engagement", "dholki"],
      setups: [
        {
          id: 41,
          name: "Starlit Marquee",
          price: 0,
          img: "assets/img/venues/shamiana-1.jpg",
          desc: "Open sides, string lights and gold chairs",
        },
        {
          id: 42,
          name: "Draped Classic",
          price: 15000,
          img: "assets/img/venues/shamiana-2.jpg",
          desc: "White draping, chandeliers and florals",
        },
      ],
    },
    {
      id: 5,
      slug: "chandni-terrace",
      name: "Chandni Terrace",
      kind: "Rooftop",
      area: "F-7 Markaz, Islamabad",
      capacity: 150,
      minGuests: 20,
      basePrice: 45000,
      weekendPercent: 25,
      rating: 4.7,
      reviewCount: 52,
      tagline: "A rooftop of marigolds and pergola lights for smaller evenings",
      description:
        "An open rooftop with a white pergola, floor seating with gao takiye and a view over the city. Ideal for mehndi, dholki and intimate engagements.",
      features: [
        "City view",
        "Floor seating",
        "Fairy lights",
        "Sound system",
        "Lift access",
      ],
      events: ["mehndi", "dholki", "engagement", "birthday", "baby-shower"],
      setups: [
        {
          id: 51,
          name: "Pergola Lights",
          price: 0,
          img: "assets/img/venues/chandni-1.jpg",
          desc: "White pergola, chandeliers and greenery",
        },
        {
          id: 52,
          name: "Marigold Mehndi",
          price: 15000,
          img: "assets/img/venues/chandni-2.jpg",
          desc: "Orange and yellow drapes with floor cushions",
        },
        {
          id: 53,
          name: "Garden Party",
          price: 10000,
          img: "assets/img/venues/chandni-3.jpg",
          desc: "Picnic tables, balloons and bunting",
        },
      ],
    },
    {
      id: 6,
      slug: "little-lanterns",
      name: "Little Lanterns",
      kind: "Party room",
      area: "Gulberg Greens, Islamabad",
      capacity: 80,
      minGuests: 10,
      basePrice: 20000,
      weekendPercent: 15,
      rating: 4.8,
      reviewCount: 88,
      tagline: "Balloons, bunting and a cake table for every age",
      description:
        "A bright indoor space with a cake table, play corner and photo wall. Our team builds balloon arches and themes for birthdays, baby showers and aqiqah gatherings.",
      features: [
        "Air-conditioned",
        "Kids play corner",
        "Photo wall",
        "Cake table",
        "Sound system",
      ],
      events: ["birthday", "kids-party", "baby-shower"],
      setups: [
        {
          id: 61,
          name: "Hearts and Stars",
          price: 0,
          img: "assets/img/venues/lanterns-1.jpg",
          desc: "Foil balloons, fairy lights and bunting",
        },
        {
          id: 62,
          name: "Pastel Arch",
          price: 8000,
          img: "assets/img/venues/lanterns-2.jpg",
          desc: "A walk-through arch of pastel balloons",
        },
        {
          id: 63,
          name: "Happy Day Garden",
          price: 6000,
          img: "assets/img/venues/lanterns-3.jpg",
          desc: "Letter balloons and floor cushions",
        },
        {
          id: 64,
          name: "Grown-up Dinner",
          price: 9000,
          img: "assets/img/venues/lanterns-4.jpg",
          desc: "A long table and number balloons",
        },
        {
          id: 65,
          name: "Unicorn Dreams",
          price: 12000,
          img: "assets/img/venues/lanterns-5.jpg",
          desc: "Rainbow balloons and a unicorn backdrop",
        },
      ],
    },
  ],

  menus: [
    { id: 1, name: "No catering", perHead: 0, items: "Bring your own caterer" },
    {
      id: 2,
      name: "Classic",
      perHead: 1600,
      items: "Chicken biryani, chicken qorma, naan, raita, salad, kheer",
    },
    {
      id: 3,
      name: "Premium",
      perHead: 2300,
      items: "Mutton qorma, biryani, BBQ platter, two desserts, green tea",
    },
    {
      id: 4,
      name: "Royal",
      perHead: 3200,
      items:
        "Live BBQ and karahi stations, mutton pulao, fish, three desserts, kulfi",
    },
  ],

  services: [
    {
      id: 1,
      name: "Photography",
      price: 35000,
      desc: "Two photographers and an edited album",
    },
    {
      id: 2,
      name: "Videography with drone",
      price: 50000,
      desc: "Full film, highlights reel and drone shots",
    },
    {
      id: 3,
      name: "Dhol and DJ",
      price: 20000,
      desc: "Live dhol players and a DJ for four hours",
    },
    {
      id: 4,
      name: "Mehndi stage and swings",
      price: 25000,
      desc: "Decorated stage, jhoola and marigold strings",
    },
    {
      id: 5,
      name: "Fireworks entry",
      price: 25000,
      desc: "Cold sparklers for the couple's entrance",
    },
    {
      id: 6,
      name: "Floral entrance",
      price: 15000,
      desc: "Fresh flower walkway and arch",
    },
    {
      id: 7,
      name: "Valet parking",
      price: 8000,
      desc: "Valet team for the whole event",
    },
    {
      id: 8,
      name: "Kids corner",
      price: 10000,
      desc: "Supervised play area with games",
    },
  ],

  checklist: {
    all: [
      ["Finalise the guest list", "two_months"],
      ["Send invitations and RSVP links", "one_month"],
      ["Confirm guest numbers with the venue", "one_week"],
      ["Pay the remaining balance", "one_week"],
      ["Reach the venue an hour early", "on_the_day"],
    ],
    mehndi: [
      ["Book the mehndi artist", "two_months"],
      ["Plan matching yellow and green outfits", "one_month"],
      ["Prepare the dholak songs list", "one_month"],
      ["Buy mehndi cones and thaals", "one_week"],
      ["Arrange the ubtan and rasm items", "on_the_day"],
    ],
    barat: [
      ["Book the nikah khawan", "two_months"],
      ["Order the sehra and car decoration", "one_month"],
      ["Prepare nikah nama documents and witnesses", "one_week"],
      ["Keep the doodh pilai envelopes ready", "on_the_day"],
    ],
    walima: [
      ["Choose the walima outfits", "two_months"],
      ["Plan seating for both families", "one_week"],
    ],
    nikah: [
      ["Book the nikah khawan", "two_months"],
      ["Prepare nikah nama documents and witnesses", "one_week"],
    ],
    dholki: [
      ["Make a playlist of shaadi songs", "one_month"],
      ["Arrange the dholak and spoons", "one_week"],
    ],
    engagement: [
      ["Buy the rings", "one_month"],
      ["Arrange sweets for the other family", "one_week"],
    ],
    birthday: [
      ["Pick a theme and balloons", "one_month"],
      ["Order the cake", "one_week"],
      ["Buy return gifts", "one_week"],
    ],
    "baby-shower": [
      ["Plan the games", "one_month"],
      ["Prepare small gifts for guests", "one_week"],
    ],
    "kids-party": [
      ["Pick a theme", "one_month"],
      ["Order the cake", "one_week"],
      ["Prepare goody bags", "one_week"],
    ],
  },

  phases: {
    two_months: "Two months before",
    one_month: "One month before",
    one_week: "The week before",
    on_the_day: "On the day",
  },

  testimonials: [
    {
      name: "Mahnoor and Ahmed",
      event: "Barat at Noor Mahal",
      text: "The gold stage looked even better than the pictures. Being able to see each setup before booking made the choice easy.",
    },
    {
      name: "Sana Tariq",
      event: "Mehndi at Chandni Terrace",
      text: "Our marigold mehndi on the rooftop was magical. The checklist kept my mother calm for two whole months.",
    },
    {
      name: "Hira Baig",
      event: "Daughter's 6th birthday",
      text: "Booked Little Lanterns in five minutes, and the RSVP links meant I finally knew how many kids were coming.",
    },
    {
      name: "Usman and Zoya",
      event: "Walima at The Glasshouse",
      text: "Candlelit tables under all that greenery. Guests are still talking about it.",
    },
  ],

  gallery: [
    "assets/img/hero/fireworks.jpg",
    "assets/img/venues/noor-mahal-3.jpg",
    "assets/img/venues/shamiana-1.jpg",
    "assets/img/events/dholki.jpg",
    "assets/img/venues/chandni-1.jpg",
    "assets/img/venues/glasshouse-2.jpg",
    "assets/img/events/mehndi.jpg",
    "assets/img/events/birthday.jpg",
    "assets/img/venues/glasshouse-1.jpg",
    "assets/img/gallery/pink-stage.jpg",
    "assets/img/venues/lanterns-2.jpg",
    "assets/img/events/nikah.jpg",
  ],
};

/* --- Helpers that work on the data --- */

function money(amount) {
  return "Rs " + Math.round(amount).toLocaleString("en-US");
}

function shortPrice(amount) {
  return amount >= 100000
    ? Math.round(amount / 10000) / 10 + "L"
    : Math.round(amount / 1000) + "k";
}

function venueById(id) {
  return JASHN.venues.find((v) => v.id === Number(id));
}

function eventBySlug(slug) {
  return JASHN.events.find((e) => e.slug === slug);
}

function isoDate(date) {
  const d = new Date(date);
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

function niceDate(
  iso,
  opts = { weekday: "short", day: "numeric", month: "short", year: "numeric" },
) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", opts);
}

function isWeekend(iso) {
  const day = new Date(iso + "T00:00:00").getDay();
  return day === 0 || day === 5 || day === 6;
}

function venuePriceOn(venue, iso) {
  return (
    venue.basePrice +
    (isWeekend(iso)
      ? Math.round((venue.basePrice * venue.weekendPercent) / 100)
      : 0)
  );
}

function sampleTaken(venueId, iso, slot) {
  const [y, m, d] = iso.split("-").map(Number);
  let h =
    (venueId * 7919 + y * 31 + m * 131 + d * 17 + (slot === "lunch" ? 3 : 11)) %
    1000;
  h = (h * 2654435761) % 1000;
  const weekendBoost = isWeekend(iso) ? 260 : 0;
  return h < (slot === "dinner" ? 230 : 140) + weekendBoost;
}

function sampleClosed(venueId, iso) {
  const d = Number(iso.slice(8, 10));
  return (venueId + d) % 29 === 0;
}

function slotFree(venueId, iso, slot, ignoreBookingId = null) {
  if (sampleClosed(venueId, iso)) return false;
  if (sampleTaken(venueId, iso, slot)) return false;
  const mine = Store.bookings().some(
    (b) =>
      b.venueId === venueId &&
      b.date === iso &&
      b.slot === slot &&
      b.id !== ignoreBookingId &&
      !["cancelled", "expired"].includes(b.status),
  );
  return !mine;
}

function calculatePrice(venue, iso, setupId, menuId, guests, serviceIds) {
  const setup =
    venue.setups.find((s) => s.id === Number(setupId)) || venue.setups[0];
  const menu =
    JASHN.menus.find((m) => m.id === Number(menuId)) || JASHN.menus[0];
  const services = JASHN.services.filter((s) => serviceIds.includes(s.id));
  const venuePrice = iso ? venuePriceOn(venue, iso) : venue.basePrice;
  const catering = menu.perHead * guests;
  const servicesTotal = services.reduce((sum, s) => sum + s.price, 0);
  const subtotal = venuePrice + setup.price + catering + servicesTotal;
  const tax = Math.round((subtotal * JASHN.rules.taxPercent) / 100);
  const total = subtotal + tax;
  return {
    venuePrice,
    setup,
    menu,
    services,
    catering,
    servicesTotal,
    tax,
    total,
    advance: Math.round((total * JASHN.rules.advancePercent) / 100),
  };
}

const Store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem("jashn_" + key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem("jashn_" + key, JSON.stringify(value));
    } catch {
      /* storage full or blocked */
    }
  },
  user() {
    return this.get("user", null);
  },
  bookings() {
    return this.get("bookings", []);
  },
  saveBookings(list) {
    this.set("bookings", list);
  },
  booking(id) {
    return this.bookings().find((b) => b.id === id);
  },
  updateBooking(id, changes, logNote) {
    const list = this.bookings();
    const b = list.find((x) => x.id === id);
    if (!b) return null;
    const oldStatus = b.status;
    Object.assign(b, changes);
    if (logNote)
      b.log.push({
        at: new Date().toISOString(),
        note: logNote,
        from: oldStatus,
        to: b.status,
        by: changes.by || "You",
      });
    delete b.by;
    this.saveBookings(list);
    return b;
  },
};

/* ---------- Accounts ---------- */
function demoHash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++)
    h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return "h" + h.toString(16);
}

Object.assign(Store, {
  accounts() {
    return this.get("accounts", []);
  },
  findAccount(email) {
    return this.accounts().find(
      (a) => a.email.toLowerCase() === email.toLowerCase(),
    );
  },
  saveAccount(account) {
    const list = this.accounts().filter(
      (a) => a.email.toLowerCase() !== account.email.toLowerCase(),
    );
    list.push(account);
    this.set("accounts", list);
  },
  login(account) {
    const { passwordHash, ...profile } = account;
    this.set("user", profile);
  },
  myBookings() {
    const u = this.user();
    return u ? this.bookings().filter((b) => b.userEmail === u.email) : [];
  },
});

function ensureDemoAccount() {
  if (Store.findAccount("ayesha@example.com")) return;
  Store.saveAccount({
    name: "Ayesha Khan",
    email: "ayesha@example.com",
    phone: "03001234567",
    city: "Rawalpindi",
    passwordHash: demoHash("password123"),
    cards: [
      {
        id: 1,
        brand: "VISA",
        last4: "4821",
        holder: "Ayesha Khan",
        expiry: "09/29",
        tone: "maroon",
        verified: true,
        isDefault: true,
      },
      {
        id: 2,
        brand: "MASTERCARD",
        last4: "1104",
        holder: "Ayesha Khan",
        expiry: "03/28",
        tone: "rani",
        verified: true,
        isDefault: false,
      },
    ],
  });
  const date = new Date();
  date.setDate(date.getDate() + 20);
  const iso = isoDate(date);
  const venue = venueById(2);
  const p = calculatePrice(venue, iso, 21, 2, 250, [1, 4]);
  const made = new Date(Date.now() - 6 * 86400000).toISOString();
  const tasks = [...JASHN.checklist.all, ...JASHN.checklist.mehndi].map(
    ([title, phase], i) => ({
      id: i + 1,
      title,
      phase,
      done: i === 0 || i === 5 || i === 6,
    }),
  );
  const groups = [
    ["Nani and Nana", "Family", 2, "going"],
    ["Khala Rubina", "Family", 4, "going"],
    ["Mamu Tariq", "Family", 5, "maybe"],
    ["Hira and Mahnoor", "College friends", 2, "going"],
    ["Sana", "College friends", 1, "pending"],
    ["Office team", "Office", 8, "pending"],
    ["Aunty Shabana", "Neighbours", 3, "declined"],
    ["The Malik family", "Neighbours", 4, "going"],
  ];
  const list = Store.bookings();
  list.push({
    id: "JSN-2026-0042",
    userEmail: "ayesha@example.com",
    venueId: 2,
    title: "Ayesha and Hamza's Mehndi",
    event: "mehndi",
    date: iso,
    slot: "dinner",
    guests: 250,
    setupId: 21,
    menuId: 2,
    serviceIds: [1, 4],
    notes: "",
    total: p.total,
    paid: p.advance,
    refund: 0,
    status: "confirmed",
    createdAt: made,
    log: [
      {
        at: made,
        note: "Booked dinner on " + niceDate(iso) + " for 250 guests",
        from: null,
        to: "pending",
        by: "You",
      },
      {
        at: made,
        note: "Advance of " + money(p.advance) + " paid with VISA ending 4821",
        from: "pending",
        to: "advance_paid",
        by: "You",
      },
      {
        at: new Date(Date.now() - 5 * 86400000).toISOString(),
        note: "Approved by the venue",
        from: "advance_paid",
        to: "confirmed",
        by: "Venue team",
      },
    ],
    tasks,
    guestList: groups.map(([name, group, size, rsvp], i) => ({
      id: i + 1,
      name,
      group,
      size,
      rsvp,
    })),
  });
  Store.saveBookings(list);
}

/* ---------- Saved cards ---------- */
Object.assign(Store, {
  cards() {
    return (this.user() && this.user().cards) || [];
  },
  defaultCard() {
    const c = this.cards().filter((x) => x.verified);
    return c.find((x) => x.isDefault) || c[0] || null;
  },
  saveCards(cards) {
    const user = this.user();
    const account = { ...this.findAccount(user.email), cards };
    this.saveAccount(account);
    this.login(account);
  },
});

(function checkDataVersion() {
  const VERSION = 3;
  if (Store.get("version", 0) !== VERSION) {
    ["user", "accounts", "bookings", "visits"].forEach((k) =>
      localStorage.removeItem("jashn_" + k),
    );
    Store.set("version", VERSION);
  }
})();
