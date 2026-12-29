/*
 * ALL INVITATION CONTENT LIVES HERE.
 * Anything marked  // PLACEHOLDER  is sample data, to be replaced with the client's real details.
 * Dates use YYYY-MM-DD, times use 24-hour HH:MM (shown to guests as 9:42 AM).
 */
window.INVITE = {
  showSampleBadge: false,
  launch: "diary",          // the opening: "diary" (the 3D leather diary) or "seal" (the wax seal over the Vizag coast, as before)
                            // to roll back to the seal, change "diary" to "seal". Either way, add ?seal or ?diary to the link to see the other one
  countdownTo: "wedding",   // the event the countdown counts to (an event id) // set to true to show a "Preview · sample details" label
  city: "Kadapa",
  siteDomain: null, // e.g. "yaswanthwedsrakshitha.com" once a custom domain is connected

  // The landing page's words, the same for every guest (the link is shared in WhatsApp groups):
  // the groom's parents invite you to the wedding of their son
  greeting: "Mrs. Sanagapalli Girija & Mr. Srinivas",
  invite: "invite you to the wedding of our son",

  couple: {
    groom: "Yaswanth",            // confirm spelling (form says "Yeshwanth")
    bride: "Rakshitha",
    monogram: ["Y", "R"],
    tagline: "are getting married",
    story: "Two families, one beautiful beginning. What started with a promise at our engagement now becomes a lifetime together, and we would love for you to be there as we take our vows.", // PLACEHOLDER
    // The two families, each photo in a painted frame (any landscape photo; it is shown at 3:2).
    // Leave "photo" empty (null) to show "Photo coming soon" until the photo arrives.
    families: [
      { name: "The Sanagapalli family", photo: "assets/photos/groom-family.jpg", alt: "Yaswanth with his parents" },
      { name: "The Munaga family",      photo: "assets/photos/bride-family.jpg", alt: "Rakshitha with her family" }
    ]
  },

  families: {
    invocation: "Sri Venkateswara Swamy Prasanna",                  // PLACEHOLDER: client to confirm deity and line
    blessing: "With the blessings of their elders",
    groomParents: "Mrs. Sanagapalli Girija & Mr. Srinivas",
    brideParents: "Mrs. Munaga Madhulatha & Mr. Satish Kumar",
    invite: "request the pleasure of your company at the wedding of their children", // PLACEHOLDER wording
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
      start: "10:15", end: "11:15",
      muhurtham: "10:15", muhurthamEnd: "11:15",          // the muhurtham, 10:15 to 11:15 AM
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
      title: "Satya Narayana Swamy Vratham",                     // the full name, on its own painting and in the RSVP form
      subtitle: "A morning of prayer",
      date: "2027-02-24",
      start: "08:30", end: null, timeText: "8:30 AM",
      // At the family's residence: no Directions button (mapUrl is empty)
      venue: "Residence",
      address: "Visakhapatnam",
      place: "At residence in Visakhapatnam",             // the caption shown for the place
      mapUrl: null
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

  // The invitation scrolls itself, section by section, so no guest thinks the landing is all there is.
  // Any touch hands control back to the guest; after a few quiet seconds it carries on from where they are.
  // "seconds" is how long each section stays on screen once it has appeared, set by how much there is to read
  // (a section taller than the screen spends the first half of its time at its top, then glides down to its end).
  autoScroll: {
    enabled: true,
    landing: 7,          // the landing, counted from when the names have settled
    resumeAfter: 8,      // seconds without a touch before it carries on
    seconds: {
      blessing: 11,              // the doorway draws itself; the blessing and both sets of parents (about 37 words)
      families: 8,               // two family photos, each developing from sepia
      celebrations: 8,           // the four dates, and the gopuram drawing itself
      "reception-kadapa": 6,     // date, time and venue
      wedding: 7,                // the light floods in; date, muhurtham and venue
      vratham: 7,                // date, time, place, and the pooja drawing itself
      receptions: 7,             // the reception in Vizag, and the Radisson drawing itself
      rsvp: 7,                   // the invitation to reply
      info: 15,                  // Things to know: four notes and two phone numbers (about 72 words)
      countdown: 6               // the countdown; the farewell after it is where the tour ends
    }
  },

  rsvp: {
    enabled: true,
    // Replies go to a Google Sheet through a Google Apps Script web app (see README.md).
    // Paste its URL (ending in /exec) here. Until then the form shows its thank-you screen but saves nothing.
    sheetUrl: "https://script.google.com/macros/s/AKfycbyrxut5HEXR1BMIW6fOXpnWVsqexX_7SqeA8MCk-LDworm9JGCZtYEv1K8hlDuag4o/exec",
    deadline: "2027-01-10",                                     // the last day to reply; the form closes after it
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
    music: "assets/music/seetha-kalyana-vaibhogame.m4a", // Seetha Kalyana Vaibhogame, cut and levelled; starts when the guest taps the seal
    landingSky: { landscape: "assets/gate-vizag.webp", portrait: "assets/gate-vizag.webp" }, // behind the seal: a watercolour of the Vizag coast
    waxSeal:  "assets/wax-seal.webp",
    monogram: "assets/monogram.svg",
    petals:   "assets/petals-sheet.webp"  // 3 x 2 grid of petals
  }
};
