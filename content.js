/*
 * ALL INVITATION CONTENT LIVES HERE.
 * Anything marked  // PLACEHOLDER  is sample data, to be replaced with the client's real details.
 * Dates use YYYY-MM-DD, times use 24-hour HH:MM (shown to guests as 9:42 AM).
 */
window.INVITE = {
  showSampleBadge: false,
  countdownTo: "wedding",   // the event the countdown counts to (an event id) // set to true to show a "Preview · sample details" label
  city: "Kadapa",
  siteDomain: null, // e.g. "yaswanthwedsrakshitha.com" once a custom domain is connected

  // The landing page's words, the same for every guest (the link is shared in WhatsApp groups)
  greeting: "Dear family & friends,",
  invite: "invite you to celebrate their wedding",

  couple: {
    groom: "Yaswanth",            // confirm spelling (form says "Yeshwanth")
    bride: "Rakshitha",
    monogram: ["Y", "R"],
    tagline: "are getting married",
    story: "Two families, one beautiful beginning. What started with a promise at our engagement now becomes a lifetime together, and we would love for you to be there as we take our vows.", // PLACEHOLDER
    // The two families, each in a temple niche. Leave "photo" empty (null) to show a painted lotus until the photo arrives.
    families: [
      { name: "The Sanagapalli family", photo: "assets/photos/groom-family-niche.jpg", alt: "Yaswanth with his parents" },
      { name: "The Munaga family",      photo: null, alt: "Rakshitha with her parents" } // PLACEHOLDER: the bride's family photo
    ]
  },

  families: {
    invocation: "Sri Venkateswara Swamy Prasanna",                  // PLACEHOLDER: client to confirm deity and line
    blessing: "With the blessings of our elders",                    // PLACEHOLDER
    groomParents: "Mrs. Sanagapalli Girija & Mr. Srinivas",
    brideParents: "Mrs. Munaga Madhulatha & Mr. Satish Kumar",
    invite: "request the pleasure of your company at the wedding of their son", // PLACEHOLDER wording
    signoff: "With love, the Sanagapalli & Munaga families"          // PLACEHOLDER
  },

  /* "page" says which event page shows the event (a page can list several).
     Times left out (null) are shown as "onwards" or by "timeText"; calendar entries then default sensibly. */
  events: [
    {
      id: "wedding", page: "wedding", image: "assets/art/E2-wedding.webp",
      name: "Wedding", city: "Kadapa",
      subtitle: "Vivaham",
      date: "2027-02-21",
      start: "10:50", end: null,
      muhurtham: "10:50",
      venue: "Madhavi Convention",
      address: "Kadapa, Andhra Pradesh",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Madhavi+Convention,+Kadapa,+Andhra+Pradesh",
      dress: "Traditional · ivory, gold and pastels",    // PLACEHOLDER
      food: { meal: "Lunch", time: "12:30", type: "Vegetarian", cuisine: "Traditional Andhra banana-leaf meal" }, // PLACEHOLDER
      highlights: ["Jeelakarra Bellam", "Mangalya Dharana", "Talambralu"], // PLACEHOLDER
    },
    {
      id: "reception_kadapa", page: "reception", image: "assets/art/E1-reception-kadapa.webp",
      name: "Reception", city: "Kadapa",
      subtitle: "An evening of celebration",
      date: "2027-02-20",
      start: "19:00", end: null,
      venue: "Meda Convention",
      address: "Kadapa, Andhra Pradesh",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Meda+Convention,+Kadapa,+Andhra+Pradesh",
      dress: "Evening formal · jewel tones",             // PLACEHOLDER
      food: { meal: "Dinner", time: "20:00", type: "Veg & non-veg", cuisine: "Buffet with live counters" }, // PLACEHOLDER
      highlights: ["Couple's grand entry", "Cake cutting", "Music & dance"], // PLACEHOLDER
    },
    {
      id: "vratham", page: "vratham", image: "assets/art/E3-vratham.webp",
      name: "Vratham", city: "Visakhapatnam",
      subtitle: "A morning of prayer",
      date: "2027-02-24",
      start: null, end: null, timeText: "Morning",        // PLACEHOLDER: exact time to confirm
      venue: "Varsha Marina",
      address: "Sagar Nagar, Visakhapatnam",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Varsha+Marina,+Sagar+Nagar,+Visakhapatnam,+Andhra+Pradesh"
    },
    {
      id: "reception_vizag", page: "reception", image: "assets/art/E4-reception-vizag.webp",
      name: "Reception", city: "Visakhapatnam",
      subtitle: "By the sea",
      date: "2027-02-24",
      start: "19:00", end: null,
      venue: "Radisson Blu Resort",
      address: "Visakhapatnam",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Radisson+Blu+Resort+Visakhapatnam,+Rushikonda,+Visakhapatnam"
    }
  ],

  // The sacred moments of a Telugu wedding
  rituals: [
    { image: "assets/art/R1-jeelakarra-bellam.webp",  name: "Jeelakarra Bellam",    text: "At the muhurtham, the bride and groom place a paste of cumin and jaggery on each other's heads: a promise to stay together through the bitter and the sweet." },
    { image: "assets/art/R2-mangalya-dharana.webp", name: "Mangalya Dharana",     text: "The groom ties the mangalsutra, a turmeric thread with two gold discs, one from each family, in three knots." },
    { image: "assets/art/R3-talambralu.webp",  name: "Talambralu",           text: "The couple shower each other with turmeric rice, a joyful wish for plenty, and a playful contest the families love to cheer." },
    { image: "assets/art/R4-saptapadi.webp",   name: "Saptapadi",            text: "Seven steps together around the sacred fire, and with each step, a vow." },
    { image: "assets/art/R5-arundhati.webp",   name: "Arundhati Nakshatram", text: "At night the couple are shown the star Arundhati, who never leaves Vasishta's side: a picture of a faithful marriage." }
  ],

  rsvp: {
    enabled: true,
    // Replies go to a Google Sheet through a Google Apps Script web app (see README.md).
    // Paste its URL (ending in /exec) here. Until then the form shows its thank-you screen but saves nothing.
    sheetUrl: "https://script.google.com/macros/s/AKfycbyrxut5HEXR1BMIW6fOXpnWVsqexX_7SqeA8MCk-LDworm9JGCZtYEv1K8hlDuag4o/exec",
    deadline: "2027-01-31",                                     // PLACEHOLDER
    phones: ["+91 82229 55108", "+91 98484 56545"]
  },

  info: [ // PLACEHOLDER: all of these come from the client form
    { icon: "stay",    title: "Stay",      text: "Rooms are reserved for outstation guests at a nearby hotel. Call us to book." },
    { icon: "travel",  title: "Travel",    text: "Kadapa Airport is about 15 minutes away, and Kadapa Railway Station about 10 minutes away." },
    { icon: "weather", title: "Weather",   text: "February in Kadapa is pleasant: around 30°C by day and cooler in the evening." },
    { icon: "parking", title: "Parking",   text: "Free parking at both venues, with valet at the reception." },
    { icon: "gift",    title: "Gifts",     text: "Your blessings are our greatest gift." },
    { icon: "tag",     title: "Hashtag",   text: "#YaswanthWedsRakshitha" }
  ],

  media: {
    music: null, // e.g. "assets/music.mp3" (starts after the guest taps the seal)
    landingSky: { landscape: "assets/landing-sky-landscape.jpg", portrait: "assets/landing-sky-portrait.jpg" }, // behind the seal
    waxSeal:  "assets/wax-seal.webp",
    monogram: "assets/monogram.svg",
    petals:   "assets/petals-sheet.webp", // 3 x 2 grid of petals

    // The Kalamkari artwork (prepared with tools/prepare-art.py)
    art: {
      gopuram:     "assets/art/L1-gopuram.webp",
      gopuramOpen: "assets/art/L1b-gopuram-open.webp",
      sun:         "assets/art/L2-sun.webp",
      lamp:        "assets/art/L3-lamp.webp",
      toranam:     "assets/art/L4-toranam.webp",
      emblem:      "assets/art/B1-emblem.webp",
      nicheFrame:  "assets/art/F1-niche-frame.webp",
      kalasam:     "assets/art/C1-kalasam.webp",
      stambham:    "assets/art/S1-deepa-stambham.webp"
    }
  }
};
