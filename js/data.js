/**
 * Portfolio Data
 * All content for the site lives here; the JS modules only render it.
 */

export default {
  // Contact icons. `email` is deliberately written as "[at]" (anti-spam) and used as-is.
  contactLinks: [
    { label: "Email", icon: "mail", email: "alicehli999 [at] gmail.com" },
    {
      label: "LinkedIn",
      icon: "linkedin",
      href: "https://www.linkedin.com/in/alicehli/",
    },
    { label: "GitHub", icon: "github", href: "https://github.com/alicehli" },
    {
      label: "Goodreads",
      icon: "goodreads",
      href: "https://www.goodreads.com/alicehl",
    },
  ],

  // Hero Section
  hero: {
    subtitle: "Welcome to my little corner of the internet C:",
    title: {
      text: "My little",
      accents: [
        { text: "gallery", color: "green" },
        { text: "notebook", color: "pink" },
      ],
    },
    // Under the contact icons
    verse: {
      text: "We love because he first loved us.",
      reference: "1 John 4:19",
    },
    // Intro line: the word rotates through `words` on its own, and on click.
    // Where the line has to break, it breaks after the greeting
    intro: {
      greeting: "Hello, I'm Alice!",
      prefix: "I'm a ",
      suffix: " in NYC.",
      words: [
        "software engineer",
        "Canadian",
        "Christian",
        "fitness enthusiast",
      ],
    },
    // Stretchtext: each {key} shows its `label`, and clicking it swaps in the whole of
    // `more`. If `more` doesn't start with the label, its words before " at " take the colour.
    description: {
      text: "I love {arts}. I studied {politics} and {cs}.",
      expand: {
        arts: {
          label: "the arts",
          more: "the arts: reading, writing, {words}, dabbling in photography, and {playbills}",
          color: "green",
        },
        politics: {
          label: "Politics and Government",
          more: "Politics and Government at Sciences Po Paris, in France,",
          color: "pink",
        },
        cs: {
          label: "CS and International Business",
          more: "Computer Science and International Business at the University of British Columbia",
          color: "green",
        },
      },
    },
    // Phrases that open a sheet on the photo pile (js/sheets.js), written as {key} in
    // the description's `more` and the travel intro
    sheets: {
      passport: "30+ countries",
      playbills: "watching Broadway shows",
      words: "collecting words",
    },
    // Heads the word slip: on the day's word, then on any after it
    wordLabel: {
      today: "word of the day",
      more: "another from my collection",
    },
    // Travel list: each `link` opens a polaroid of `photo` on hover
    travel: {
      intro:
        "I'm always thinking about where I can explore next. I've been to {passport}, and <i>recently</i> I've:",
      items: [
        {
          before: "taken a ",
          link: "weekend trip to Dresden",
          after: " from Berlin",
          photo: "images/2_dresden.jpg",
          place: "Dresden, Germany",
          caption: "Dresden, 2025",
        },
        {
          before: "watched sunrise from a ",
          link: "hot air balloon over Cappadocia",
          after: "",
          photo: "images/2025_turkey/DSC06397.JPG",
          place: "Cappadocia, Turkey",
          caption: "Cappadocia, 2025",
        },
        {
          before: "walked to ",
          link: "Tokyo Tower under the cherry blossoms",
          after: "",
          photo: "images/tokyo-tower.jpg",
          place: "Tokyo, Japan",
          caption: "Tokyo, 2026",
        },
        {
          before: "",
          link: "gotten engaged on the west coast of Mexico",
          after: "",
          photo: "images/puerto-vallarta.jpg",
          place: "Puerto Vallarta, Mexico",
          caption: "Puerto Vallarta, 2026",
        },
      ],
      home: {
        before: "And I always make sure to go ",
        link: "home to Vancouver",
        after: ".",
        photo: "images/4_vancouver.jpg",
        place: "Vancouver, BC",
        caption: "Home, 2026",
      },
    },
    // Type 2 fun list: items with a `video` or `photo` go on the polaroid pile too
    type2Fun: {
      intro: "I'm also a sucker for type 2 (2.5?) fun. <i>Lately</i>, I've:",
      items: [
        {
          text: "been perfecting my backflip",
          video: "images/backflip.mp4",
          caption: "Getting there eventually, I hope",
        },
        { text: "started running in 2026 and recently finished my third half of the year!" },
        {
          text: "climbed Half Dome",
          photo: "images/halfdome.png",
          caption: "The cables were horrifying!",
        },
        {
          text: "completed the Salkantay Trek in Peru",
          photo: "images/salkantay.jpg",
          caption: "4,600 metres of elevation!",
        },
        {
          text: "bungee jumped in Montreal",
          video: "images/bungee-montreal.mp4",
          caption: "This is my fourth year of annual bungee jumping!",
        },
      ],
    },
  },

  // Passport stamps, in order. `trip` links the stamp to that gallery (a photoTrips
  // slug); `lived` adds a house
  countries: [
    { name: "Canada", trip: "canada", lived: true },
    { name: "US", trip: "dc", lived: true },
    { name: "UK" },
    { name: "Germany" },
    { name: "France", lived: true },
    { name: "Switzerland" },
    { name: "Belgium" },
    { name: "Hungary" },
    { name: "Italy" },
    { name: "Netherlands" },
    { name: "Poland" },
    { name: "Austria" },
    { name: "Czech Republic" },
    { name: "Sweden" },
    { name: "Denmark" },
    { name: "Spain" },
    { name: "Portugal" },
    { name: "Liechtenstein" },
    { name: "Japan", trip: "japan" },
    { name: "Norway" },
    { name: "Ireland" },
    { name: "Iceland" },
    { name: "Hong Kong" },
    { name: "Thailand" },
    { name: "Singapore" },
    { name: "Australia" },
    { name: "Turkey", trip: "turkey" },
    { name: "Finland" },
    { name: "China", trip: "china" },
    { name: "South Korea", trip: "south_korea" },
    { name: "Brazil" },
    { name: "Peru" },
    { name: "Mexico" },
  ],

  // Playbills. `cover` is a file in images/playbills; without one the title is drawn
  shows: [
    { title: "Les Misérables", seen: 3, kind: "musical", cover: "les-miserables.jpg" },
    { title: "Wicked", seen: 3, kind: "musical", cover: "wicked.jpg" },
    { title: "Phantom of the Opera", seen: 2, kind: "musical", cover: "phantom-of-the-opera.jpg" },
    { title: "Hamilton", seen: 1, kind: "musical", cover: "hamilton.jpg" },
    { title: "Aladdin", seen: 1, kind: "musical", cover: "aladdin.jpg" },
    { title: "Come From Away", seen: 1, kind: "musical", cover: "come-from-away.jpg" },
    { title: "Kinky Boots", seen: 1, kind: "musical", cover: "kinky-boots.jpg" },
    { title: "Beetlejuice", seen: 1, kind: "musical", cover: "beetlejuice.jpg" },
    { title: "Dear Evan Hansen", seen: 2, kind: "musical", cover: "dear-evan-hansen.jpg" },
    { title: "Moulin Rouge!", seen: 2, kind: "musical", cover: "moulin-rouge.jpg" },
    { title: "& Juliet", seen: 2, kind: "musical", cover: "juliet.jpg" },
    { title: "Frozen", seen: 1, kind: "musical", cover: "frozen.jpg" },
    { title: "The Book of Mormon", seen: 1, kind: "musical", cover: "the-book-of-mormon.jpg" },
    { title: "Chicago", seen: 1, kind: "musical", cover: "chicago.jpg" },
    { title: "Shucked", seen: 1, kind: "musical", cover: "shucked.jpg" },
    { title: "The Great Gatsby", seen: 3, kind: "musical", cover: "the-great-gatsby.jpg" },
    { title: "Hadestown", seen: 3, kind: "musical", cover: "hadestown.jpg" },
    { title: "Sweeney Todd", seen: 2, kind: "musical", cover: "sweeney-todd.jpg" },
    { title: "Kimberly Akimbo", seen: 1, kind: "musical", cover: "kimberly-akimbo.jpg" },
    { title: "Gutenberg!", seen: 1, kind: "musical", cover: "gutenberg.jpg" },
    { title: "Merrily We Roll Along", seen: 1, kind: "musical", cover: "merrily-we-roll-along.jpg" },
    { title: "Days of Wine and Roses", seen: 1, kind: "musical", cover: "days-of-wine-and-roses.jpg" },
    { title: "The Notebook", seen: 1, kind: "musical", cover: "the-notebook.jpg" },
    { title: "Gun & Powder", seen: 1, kind: "musical" },
    { title: "Water for Elephants", seen: 1, kind: "musical", cover: "water-for-elephants.jpg" },
    { title: "Lempicka", seen: 2, kind: "musical", cover: "lempicka.jpg" },
    { title: "Mean Girls", seen: 1, kind: "musical", cover: "mean-girls.jpg" },
    { title: "Illinoise", seen: 1, kind: "musical", cover: "illinoise.jpg" },
    { title: "Suffs", seen: 1, kind: "musical", cover: "suffs.jpg" },
    { title: "Once Upon a Mattress", seen: 1, kind: "musical", cover: "once-upon-a-mattress.jpg" },
    { title: "Six", seen: 1, kind: "musical", cover: "six.jpg" },
    { title: "Swept Away", seen: 1, kind: "musical", cover: "swept-away.jpg" },
    { title: "Sunset Boulevard", seen: 2, kind: "musical", cover: "sunset-boulevard.jpg" },
    { title: "Maybe Happy Ending", seen: 2, kind: "musical", cover: "maybe-happy-ending.jpg" },
    { title: "Redwood", seen: 1, kind: "musical", cover: "redwood.jpg" },
    { title: "The Last Five Years", seen: 1, kind: "musical", cover: "the-last-five-years.jpg" },
    { title: "Cabaret", seen: 1, kind: "musical", cover: "cabaret.jpg" },
    { title: "Dead Outlaw", seen: 1, kind: "musical", cover: "dead-outlaw.jpg" },
    { title: "Old Friends", seen: 1, kind: "musical", cover: "old-friends.jpg" },
    { title: "Floyd Collins", seen: 1, kind: "musical", cover: "floyd-collins.jpg" },
    { title: "Boop!", seen: 1, kind: "musical", cover: "boop.jpg" },
    { title: "Hell's Kitchen", seen: 1, kind: "musical", cover: "hells-kitchen.jpg" },
    { title: "Death Becomes Her", seen: 1, kind: "musical", cover: "death-becomes-her.jpg" },
    { title: "Masquerade", seen: 1, kind: "musical" },
    { title: "The Queen of Versailles", seen: 1, kind: "musical", cover: "the-queen-of-versailles.jpg" },
    { title: "Chess", seen: 1, kind: "musical", cover: "chess.jpg" },
    { title: "Cats: The Jellicle Ball", seen: 1, kind: "musical", cover: "cats.jpg" },
    { title: "Two Strangers (Carry a Cake Across New York)", seen: 1, kind: "musical", cover: "two-strangers.jpg" },
    { title: "The 25th Annual Putnam County Spelling Bee", seen: 1, kind: "musical", cover: "spelling-bee.jpg" },
    { title: "The Lost Boys", seen: 1, kind: "musical", cover: "the-lost-boys.jpg" },
    { title: "The Outsiders", seen: 1, kind: "musical", cover: "the-outsiders.jpg" },
    { title: "It's a Wonderful Life", seen: 1, kind: "musical" },
    { title: "The Ferryman", seen: 1, kind: "play", cover: "the-ferryman.jpg" },
    { title: "The Mousetrap", seen: 1, kind: "play" },
    { title: "I Need That", seen: 1, kind: "play" },
    { title: "Mary Jane", seen: 2, kind: "play", cover: "mary-jane.jpg" },
    { title: "Stereophonic", seen: 1, kind: "play", cover: "stereophonic.jpg" },
    { title: "Job", seen: 1, kind: "play", cover: "job.jpg" },
    { title: "McNeal", seen: 1, kind: "play", cover: "mcneal.jpg" },
    { title: "All Nighter", seen: 1, kind: "play", cover: "all-nighter.jpg" },
    { title: "Eugene Onegin", seen: 1, kind: "opera" },
    { title: "Madama Butterfly", seen: 1, kind: "opera", cover: "madama-butterfly.jpg" },
  ],

  // Words from my English and French word-a-day logs
  words: [
    { word: "valse", gloss: "waltz", lang: "fr" },
    { word: "potpourri", gloss: "a mixture of assorted things", lang: "en" },
    { word: "caoutchouc", gloss: "rubber", lang: "fr" },
    { word: "addlepated", gloss: "mixed-up, confused, eccentric", lang: "en" },
    { word: "charogne", gloss: "carrion", lang: "fr" },
    { word: "fulminate", gloss: "to complain loudly or angrily", lang: "en" },
    { word: "fresque", gloss: "fresco", lang: "fr" },
    { word: "cerulean", gloss: "the blue of a clear sky", lang: "en" },
    { word: "méconnaissable", gloss: "unrecognizable", lang: "fr" },
    { word: "veuf", gloss: "widower", lang: "fr" },
    { word: "beleaguer", gloss: "to besiege; to trouble constantly", lang: "en" },
    { word: "dispense", gloss: "an exemption", lang: "fr" },
    { word: "gelid", gloss: "extremely cold, icy", lang: "en" },
    { word: "atout", gloss: "a trump card; an asset", lang: "fr" },
    { word: "accablant", gloss: "overwhelming, damning", lang: "fr" },
    { word: "épave", gloss: "a wreck; flotsam", lang: "fr" },
    { word: "cozen", gloss: "to win over by coaxing or trickery", lang: "en" },
    { word: "crapule", gloss: "a scoundrel", lang: "fr" },
    { word: "leitmotif", gloss: "a recurring theme in a book, story or opera", lang: "en" },
    { word: "ordure", gloss: "garbage", lang: "fr" },
    { word: "chaleureusement", gloss: "warmly", lang: "fr" },
    { word: "deus ex machina", gloss: "a sudden arrival that solves an impossible problem", lang: "en" },
    { word: "paratonnerre", gloss: "lightning rod", lang: "fr" },
    { word: "hackneyed", gloss: "dull from being used too often", lang: "en" },
    { word: "démolir", gloss: "to demolish", lang: "fr" },
    { word: "parlay", gloss: "to turn something into something of greater value", lang: "en" },
    { word: "redressement", gloss: "a recovery, a righting", lang: "fr" },
    { word: "charpente", gloss: "framework; a person's build", lang: "fr" },
    { word: "déplacé", gloss: "uncalled-for", lang: "fr" },
    { word: "raie", gloss: "a line, a stripe", lang: "fr" },
    { word: "cohue", gloss: "a crowd, a crush", lang: "fr" },
    { word: "moue", gloss: "a pout", lang: "fr" },
    { word: "piteusement", gloss: "piteously", lang: "fr" },
    { word: "déménagement", gloss: "moving house", lang: "fr" },
    { word: "edify", gloss: "to teach in a way that improves the mind", lang: "en" },
    { word: "raser", gloss: "to shave; to raze", lang: "fr" },
    { word: "tondre", gloss: "to mow, to shear", lang: "fr" },
    { word: "folâtre", gloss: "playful, frolicsome", lang: "fr" },
    { word: "divers", gloss: "more than one; various", lang: "en" },
    { word: "affermir", gloss: "to firm up, to strengthen", lang: "fr" },
    { word: "sward", gloss: "an area of land covered with grass", lang: "en" },
    { word: "étain", gloss: "tin", lang: "fr" },
    { word: "facetious", gloss: "meant to be funny, often at the wrong moment", lang: "en" },
    { word: "engendrer", gloss: "to generate, to beget", lang: "fr" },
    { word: "bagarre", gloss: "a brawl", lang: "fr" },
    { word: "commodément", gloss: "comfortably", lang: "fr" },
    { word: "disputatious", gloss: "fond of arguing", lang: "en" },
    { word: "comté", gloss: "county", lang: "fr" },
    { word: "presage", gloss: "to be a sign of what's to come", lang: "en" },
    { word: "déchirure", gloss: "a tear, a rip", lang: "fr" },
    { word: "goguenard", gloss: "mocking", lang: "fr" },
    { word: "zaftig", gloss: "pleasingly plump", lang: "en" },
    { word: "palmarès", gloss: "a list of prize winners", lang: "fr" },
    { word: "canard", gloss: "a false report or rumour", lang: "en" },
    { word: "païen", gloss: "pagan", lang: "fr" },
    { word: "ad-lib", gloss: "to improvise", lang: "en" },
    { word: "aigreur", gloss: "sourness, bitterness", lang: "fr" },
    { word: "malapropism", gloss: "a similar-sounding wrong word, used by mistake", lang: "en" },
    { word: "verdâtre", gloss: "greenish", lang: "fr" },
    { word: "rondeur", gloss: "roundness", lang: "fr" },
    { word: "étalage", gloss: "a window display", lang: "fr" },
    { word: "issue", gloss: "an exit, a way out", lang: "fr" },
    { word: "réconfort", gloss: "comfort", lang: "fr" },
    { word: "allumette", gloss: "a match", lang: "fr" },
  ],

  // Lines from my Goodreads reviews, by book id, handwritten above a book when it
  // turns on the shelf; the full review is in the book's dialog
  reviewNotes: {
    "27220736": "I never thought that a business book in an industry I harbor no particular interest or feeling towards would move me to tears.",
    "59149035": "a beautiful, heartfelt exploration of grief, healing, and the strength that lies within each of us.",
    "6493208": "Very compelling love/kind-of-dislike read.",
    "31409135": "The writing and style are a solid 2, maybe a 2.5 in my opinion",
    "62919394": "a page-turning, artistically-crafted read about corporate greed and workplace depression.",
    "50196744": "this was a stunning, stunning read",
    "43889703": "i was pretty hopeful for this one...",
    "80571": "it is vv long but v worth it",
    "13650513": "too much for my small brain to handle",
    "35133922": "it left a lasting 'aha!' type impression",
    "60654349": "i guess i found my first 1-star read...",
    "18386": "the concise story cuts to the core of the human experience",
    "91274427": "the narrative is well-crafted and cute, albeit repetitive (intentionally so)",
    "39860114": "the message comes across better in the ted talk format.",
    "25135194": "like reading a bunch of independent articles",
    "59900070": "lyrical reflections on reality, memory, and the nature of friendship",
    "54785515": "a compelling call to reconsider how we spend our fleeting time and embrace life’s imperfect beauty.",
    "58784468": "this isn't your typical business or success narrative",
    "40745": "the core idea —having a growth mindset versus fixed mindset— may seem almost too simple",
    "127305853": "the struggle for women to reclaim their identity in a society eager to forget their contributions.",
    "39873868": "it leaves you feeling intellectually enriched and maybe just a little inadequate at the same time.",
    "17290807": "A few parts had me grinning, like his take on metro systems, especially the Paris Metro.",
    "58733693": "a curmudgeonly yet endearing octopus whose sharp observations bring warmth and wit to the story.",
    "54503521": "But then the second half of the book happens.",
    "51152447": "Harrowing yet profoundly impactful read.",
    "4373": "so many moments gave me such intense chills or made me cry.",
    "1858013": "I've had it on my shelf since elementary school, but never finished it cover to cover.",
    "41160292": "Exhalation is a collection that lingers long after reading.",
    "52701044": "her storytelling was candid and vulnerable",
    "25899336": "unable to put it down despite final projects (lol rip compilers)",
    "213870084": "Binged this in one day, one of my favourites of 2025 for sure.",
    "242376245": "This book made me think, and it made me feel (and, unsurprisingly, cry).",
    "70720": "I hope he found his planet again, and that somewhere, his rose was waiting.",
    "46199": "One year of German is not going to cut it, sadly.",
    "18416714": "I really gotta think about this one even if it's magical realism because wat.",
  },

  // Photo Trips
  // Photos loaded at runtime from {folder}/photos.json (generated by build-photos.sh)
  photoTrips: [
    // 2026
    {
      slug: "south_korea",
      title: "South Korea",
      year: "2026",
      folder: "images/2026_skorea",
      cover: "DSC01006.JPG",
    },
    {
      slug: "china",
      title: "China",
      year: "2026",
      folder: "images/2026_china",
      cover: "DSC08391.JPG",
    },
    {
      slug: "japan",
      title: "Japan",
      year: "2026",
      folder: "images/2026_japan",
      cover: "DSC08808.JPG",
    },

    // 2025
    {
      slug: "turkey",
      title: "Turkey",
      year: "2025",
      folder: "images/2025_turkey",
      cover: "DSC06397.JPG",
    },
    {
      slug: "canada",
      title: "Canada",
      year: "2025",
      folder: "images/2025_canada",
      cover: "DSC03704.JPG",
    },
    {
      slug: "dc",
      title: "Washington, DC",
      year: "2025",
      folder: "images/2025_dc",
      cover: "DSC03411.JPG",
    },

    // Peeps
    {
      slug: "peeps",
      title: "Peeps",
      year: "202X",
      folder: "images/202X_peeps",
      cover: "DSC03195.JPG",
    },
  ],

  // Projects page, in the order shown. `thing` picks how it's drawn (js/projects.js).
  projects: [
    {
      title: "Bookshelf Wrapped",
      blurb: "Your year in books, bound into a little book you can flip through and share.",
      href: "https://bookshelfwrapped.com",
      thing: "wrappedBook",
    },
    {
      title: "Otterdo",
      blurb: "A bingo card maker for goals you really otter (or wanter) do.",
      href: "https://otterdo.bingo",
      thing: "bingoCard",
    },
    {
      title: "Read Roulette",
      blurb: "Can't pick what to read next? Point it at your Goodreads want-to-read shelf and let it rip.",
      href: "https://readroulette.alicehli.com",
      thing: "coverWheel",
      // Goodreads ids of a few five-star reads
      covers: ["46199", "70720", "39927096", "217163697", "50887097", "33413128", "28921", "17899948", "34066798", "18521"],
    },
    {
      title: "Book Constellation",
      blurb: "Every book I've read, represented in a galaxy. A star is a book, and books are thematically joined together.",
      href: "https://aliceinstories.com",
      thing: "galaxyPolaroid",
      caption: "my reading, from afar",
    },
    {
      title: "Wat-do Jar",
      blurb: "Bored? Pull a slip from the jar and do what it says!",
      href: "/wat-do",
      thing: "jar",
    },
    {
      title: "Blind Date with a Book",
      blurb: "Unwrap one of my favourite books without knowing what it is!",
      href: "/book-date",
      thing: "parcel",
    },
  ],

  // Wat-do Jar: each key is categoryId() of a heading in my note (scripts/sync-jar.mjs)
  jar: {
    categories: {
      "crafty": { label: "Crafty", color: "#ffe28a" },
      "globally-minded": { label: "Globally minded", color: "#a8dcf0" },
      "arts-culture": { label: "Arts & culture", color: "#f4b6c8" },
      "languages": { label: "Languages", color: "#c9bdf5" },
      "music": { label: "Music", color: "#ffc59a" },
      "reading": { label: "Reading", color: "#d9c3a0" },
      "kindness": { label: "Kindness", color: "#ffb3a7" },
      "exercise": { label: "Exercise", color: "#b7e4a8" },
      "mobile-only": { label: "On my phone", color: "#d6e4ee" },
      "home-stuff-organization": { label: "Home stuff", color: "#e8dccb" },
    },
  },

  // Visitor passport: earned by poking around the home page (js/stamps.js); `hint` shows on a missing stamp
  visitorStamps: [
    { id: "wanderer", label: "Wanderer", hint: "Visit a few of the places I've been lately." },
    { id: "type2", label: "Type 2", hint: "Watch me be brave (or stupid)." },
    { id: "globetrotter", label: "Globetrotter", hint: "Count my countries." },
    { id: "curtain", label: "Curtain call", hint: "What shows have I seen?" },
    { id: "wordsmith", label: "Wordsmith", hint: "Learn a new word today!" },
    { id: "bookworm", label: "Bookworm", hint: "Have you read any of the same books as me?" },
  ],
  // Words the passport panel shows; {label} is the stamp just earned
  passportCopy: {
    title: "Your passport",
    pickHint: "Hover or tap a dotted outline for a hint.",
    earned: "+ {label}",
    allFound: "You found them all.",
  },
  // Opens over the page once every stamp is earned: picture side first, then the note
  // with the contact icons under it
  postcard: {
    photo: "images/1_balloon.jpg",
    place: "Hot air balloons over Cappadocia at sunrise",
    greeting: "Greetings from my little corner of the internet C:",
    turnOver: "turn me over",
    turnBack: "back to the picture",
    text: "If you've made it this far, please share your dankest meme, your favourite book or one thing you're looking forward to this year!",
  },

  // Navigation. A link is active on its own path and anything below it, plus any `activeOn` paths.
  // Links starting with http(s) open in a new tab. `shortLabel` shows on phones, where the nav is one line.
  navLinks: [
    { href: "/", label: "Home", icon: "home" },
    { href: "/writing", label: "Writing", icon: "fileText" },
    {
      href: "/photography",
      label: "Photography",
      shortLabel: "Photos",
      icon: "camera",
      activeOn: ["/gallery"],
    },
    { href: "/projects", label: "Projects", icon: "shapes", activeOn: ["/wat-do", "/book-date"] },
  ],
};
