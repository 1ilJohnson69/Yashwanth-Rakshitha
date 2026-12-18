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
    photos: [ // PLACEHOLDER: replace with the couple's photos (portrait, about 900×1125)
      "assets/photos/groom-family.jpg",   // the groom's family (left frame)
      "assets/photos/photo-2.jpg",
      "assets/photos/photo-3.jpg"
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
      id: "wedding", page: "wedding",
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
      id: "reception_kadapa", page: "reception",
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
      id: "vratham", page: "vratham",
      name: "Vratham", city: "Visakhapatnam",
      subtitle: "A morning of prayer",
      date: "2027-02-24",
      start: null, end: null, timeText: "Morning",        // PLACEHOLDER: exact time to confirm
      venue: "Varsha Marina",
      address: "Sagar Nagar, Visakhapatnam",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Varsha+Marina,+Sagar+Nagar,+Visakhapatnam,+Andhra+Pradesh"
    },
    {
      id: "reception_vizag", page: "reception",
      name: "Reception", city: "Visakhapatnam",
      subtitle: "By the sea",
      date: "2027-02-24",
      start: "19:00", end: null,
      venue: "Radisson Blu Resort",
      address: "Visakhapatnam",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Radisson+Blu+Resort+Visakhapatnam,+Rushikonda,+Visakhapatnam"
    }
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

  /* Media: every background has a landscape (desktop/laptop, 16:9) and a portrait (phone, 9:16) version.
     The site picks the right one automatically. To swap art, keep the same file name or change the path here. */
  media: {
    music: null, // e.g. "assets/music.mp3" (starts after the guest taps the seal)

    // Opening (the seal sits on this sky)
    landingSky:    { landscape: "assets/landing-sky-landscape.jpg",  portrait: "assets/landing-sky-portrait.jpg" },

    // One background per page.
    blessingBg:    { landscape: "assets/arch-landscape.jpg",   portrait: "assets/arch-portrait.jpg" },
    storyBg:       { landscape: "assets/frames-landscape.jpg", portrait: "assets/frames-portrait.jpg" },
    weddingBg:     { landscape: "assets/mandap-landscape.jpg", portrait: "assets/mandap-portrait.jpg" },
    weddingFallback: { landscape: "assets/palace-sunrise-closeup.jpg", portrait: "assets/lake-sunrise-portrait.jpg" },
    countdownVideo: null, // stills keep the palace pin-sharp; mist and light are animated in code
    countdownBg:   { landscape: "assets/countdown-landscape.jpg",     portrait: "assets/countdown-portrait.jpg" },
    receptionVideo: null,
    receptionBg:   { landscape: "assets/reception-landscape.jpg",     portrait: "assets/reception-portrait.jpg" },
    // PLACEHOLDER: swap for the generated Vratham frame (see VRATHAM-PROMPT.md)
    vrathamBg:     { landscape: "assets/palace-sunrise-closeup.jpg",  portrait: "assets/lake-sunrise-portrait.jpg" },
    finaleBg:      { landscape: "assets/finale-landscape.jpg",        portrait: "assets/finale-portrait.jpg" },

    // Decorative pieces
    paper:        "assets/paper.jpg",
    floral:       "assets/floral-soft.jpg",
    waxSeal:      "assets/wax-seal.webp",
    monogram:     "assets/monogram.svg",
    flowers:      "assets/champa-spray.webp",
    paisley:      "assets/paisley-border.webp",
    petals:       "assets/petals-sheet.webp", // 3 x 2 grid of petals

    // Where text and photos sit inside the scenes, in % of the 16:9 / 9:16 image (only change if the art changes)
    archOpening: { landscape: [38.8, 19.5, 61.9, 94], portrait: [14, 19.5, 88.4, 94] },          // [left, top, right, bottom]
    frameOvals:  { landscape: [[52.69, 43.93, 17.17, 47.65], [84.52, 44.68, 17.59, 48.4]],     // [centreX, centreY, width, height]
                   portrait:  [[23.61, 70.57, 28.47, 25.0], [76.39, 70.96, 29.17, 25.39]] }
  }
};
