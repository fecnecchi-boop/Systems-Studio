import type { Dict } from "./dict.pt";

export const en: Dict = {
  meta: {
    title: "Systems Studio — Custom software for local businesses",
    description:
      "A development studio building custom websites and systems for local businesses. Every project is quoted and designed from scratch. No template, no generic subscription.",
    ogAlt: "Systems Studio — one client, one system.",
  },

  nav: {
    home: "Home",
    items: [
      { id: "problema", label: "The problem" },
      { id: "o-que-fazemos", label: "What we do" },
      { id: "sistemas", label: "Systems" },
      { id: "conceito", label: "Concept" },
      { id: "diferencial", label: "Difference" },
      { id: "time", label: "Team" },
      { id: "contato", label: "Contact" },
    ],
    cta: "Book a meeting",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    langLabel: "Language",
    skip: "Skip to content",
  },

  hero: {
    eyebrow: "Custom software studio",
    headline: ["One client,", "one system."],
    lead: "No off-the-shelf template, no generic subscription. Custom code, from zero to running.",
    cta: "Book a meeting on WhatsApp",
    ctaNote: "You talk straight to the people writing the code.",
    scroll: "Scroll",
    facts: [
      { k: "Delivery", v: "1 to 4 weeks" },
      { k: "Billing", v: "Per project delivered" },
      { k: "Hosting", v: "In your name, no markup" },
    ],
  },

  marquee: "An off-the-shelf template is the most expensive way to look cheap.",

  problem: {
    index: "01",
    label: "The problem",
    title: "Your business already has a storefront online. It just isn't yours.",
    lead: "People searching your name on a phone decide in seconds. Right now that decision happens on pages you don't control.",
    items: [
      {
        n: "01",
        title: "The menu is a PDF from 2019",
        body: "The customer opens it on a phone, pinches, drags, gives up. A price is out of date and nobody noticed — because fixing it means finding the file and sending it to someone.",
      },
      {
        n: "02",
        title: "Google answers on your behalf",
        body: "Wrong hours, an old phone number, a photo some customer took three years ago. The first impression of your business is being written by other people.",
      },
      {
        n: "03",
        title: "The site exists — and gets in the way",
        body: "Built in a website builder: slow to load, broken on mobile, visually identical to the competitor down the street. A bad site isn't neutral. It costs you customers.",
      },
    ],
  },

  whatWeDo: {
    index: "02",
    label: "What we do",
    title: "A digital business card that looks like nobody else's.",
    lead: "Today we deliver one thing, and we deliver it well: the website for your business. Designed and coded from scratch for your case — not configured from a theme.",
    items: [
      {
        n: "01",
        title: "Menu",
        body: "Structured as real content, not as an image. Readable on a phone, fast to load and findable on Google — everything a PDF will never be.",
      },
      {
        n: "02",
        title: "The space",
        body: "Your photos, edited and laid out for your room. Not dropped into a stock carousel that fits anything.",
      },
      {
        n: "03",
        title: "Locations",
        body: "Address, hours and directions for each location, without the customer having to guess which one is open right now.",
      },
      {
        n: "04",
        title: "Contact",
        body: "A short, obvious path to you: WhatsApp, phone, map. No contact form nobody reads.",
      },
      {
        n: "05",
        title: "Technical baseline",
        body: "Performance, on-page SEO and accessibility are not line items in the quote. They're the minimum for the page to exist.",
      },
    ],
    honesty: {
      title: "What we don't do yet",
      lead: "We'd rather lose the project than sell what we don't deliver today.",
      items: [
        "Online ordering",
        "Table reservations",
        "Admin dashboard",
        "Ongoing maintenance and support",
      ],
      note: "If your case needs any of these right now, we say so in the first meeting — and point you somewhere else.",
    },
  },

  systems: {
    index: "03",
    label: "Systems we've built",
    title: "Before selling websites, we already had systems running in production.",
    lead: "Two custom software products, built for companies owned by the founders' families and in real use. They're here as proof of technical capability — not as a restaurant case study, and with no number we can't back up.",
    sectorLabel: "Sector",
    statusLabel: "Status",
    disclaimer:
      "Company names withheld. No metrics and no testimonials: what exists is the system running.",
  },

  concept: {
    index: "04",
    label: "Concept project",
    badge: "Concept · Demo",
    title: "A restaurant that doesn't exist, built to show how we think.",
    lead: "No client, no contract, no results. It's a layout exercise we use internally to test menu, photo and navigation decisions before proposing anything to anyone.",
    warning: "Concept project · Not a real client",
    mock: {
      name: "Casa Sete",
      fictionTag: "Fictional restaurant",
      nav: ["Menu", "The space", "Locations"],
      heroLine: "Neighbourhood kitchen,\nseven tables.",
      menuTitle: "Menu",
      menuNote: "Excerpt — fictional content",
      menu: [
        "Cappelletti in brodo",
        "Polpetta al sugo",
        "Mushroom risotto",
        "House tiramisù",
      ],
      spaceTitle: "The space",
      photoTag: "Client photo",
      unitsTitle: "Locations",
      units: [
        { name: "Downtown", hours: "Tue–Sun · 6pm–11pm" },
        { name: "Uptown", hours: "Wed–Sun · 12pm–3pm" },
      ],
    },
    caption:
      "The photo areas are deliberately marked: in a real project they hold the client's own photos, never stock imagery.",
  },

  difference: {
    index: "05",
    label: "The difference",
    title: "Why it costs what it costs.",
    lead: "We have no plans, no packages, no price table. Every project is quoted and designed from scratch, because every business has a different problem — and charging the same for different work only makes sense if you deliver the same thing every time.",
    pillars: [
      {
        n: "01",
        title: "Quoted per project",
        body: "You pay for the project delivered. Not a subscription, not an hourly rate. The price comes out of the real scope: how many locations, how much menu, how many photos, how much new design.",
      },
      {
        n: "02",
        title: "Hosting in your name",
        body: "Hosting is contracted and paid by you, straight with the provider. It doesn't go through us and carries no hidden markup. If you ever want to switch vendors, the site is yours and it leaves with you.",
      },
      {
        n: "03",
        title: "1 to 4 weeks",
        body: "The deadline is fixed in the quote, according to scope. A small project ships in a week; one with several locations and new content takes up to four.",
      },
      {
        n: "04",
        title: "No pattern between clients",
        body: "Two of our clients never get the same page with a different logo on it. If you recognise the layout from somewhere else, we got it wrong.",
      },
    ],
    table: {
      caption: "How the three options compare for a business that needs a site today",
      cols: ["Systems Studio", "Solo freelancer", "Builder like Wix"],
      rows: [
        {
          k: "Layout",
          v: [
            "Designed from scratch for your case",
            "Depends on the person — sometimes original, sometimes a bought theme",
            "A template shared with thousands of sites",
          ],
        },
        {
          k: "Price",
          v: [
            "Quoted per project, according to scope",
            "Per project or per hour, as agreed",
            "A fixed monthly fee, forever",
          ],
        },
        {
          k: "Who writes the code",
          v: [
            "The founders themselves",
            "One person — and the project leaves with them",
            "Nobody: you assemble it in the editor",
          ],
        },
        {
          k: "Timeline",
          v: [
            "1 to 4 weeks, fixed in the quote",
            "Varies",
            "One afternoon — and it looks like it",
          ],
        },
        {
          k: "Ongoing support",
          v: [
            "We don't offer it yet",
            "Depends on the agreement",
            "Platform support, not support for your site",
          ],
        },
        {
          k: "Where they beat us",
          v: [
            "—",
            "On a very small job, it can come out cheaper",
            "Lower upfront cost and you edit it yourself",
          ],
          honest: true,
        },
      ],
    },
    tableNote:
      "That last row is here because we aren't always the right call. If that's your case, we'll say so.",
  },

  team: {
    index: "06",
    label: "Team",
    title: "Four founders. Two write the code, two sit with the client.",
    lead: "No account layer, no project manager in the middle. Whoever hears you in the meeting talks directly to whoever builds it.",
    disciplines: { tech: "Engineering", business: "Business" },
    placeholderNote: "Name to fill in",
  },

  contact: {
    index: "07",
    label: "Contact",
    title: "Bring the problem. We answer with scope, timeline and price.",
    lead: "The first conversation is a short meeting to understand the business, what already exists and what gets in the way today. You leave it with a specific quote — or with our recommendation not to do the project right now.",
    cta: "Book a meeting on WhatsApp",
    ctaNote: "Opens WhatsApp with the message already written.",
    bringTitle: "What helps to have at hand",
    bring: [
      "How many locations the business has",
      "Whether there's already a site, a profile, or just WhatsApp",
      "Whether the menu is a file, printed, or in someone's head",
    ],
  },

  footer: {
    navLabel: "Footer",
    tagline: "Built from scratch. Like every project we ship.",
    note: "This site uses no theme, no template and no visual builder.",
    rights: "All rights reserved.",
    backToTop: "Back to top",
    instagram: "Instagram",
    email: "Email",
  },
};
