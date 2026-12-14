// -------------------------------------------------------------
//  SITE CONFIG — swap any video or photo here.
//  Use a web URL, or drop a file into the "media" folder and
//  write its path, e.g. "media/thor.mp4" or "media/thor.jpg".
//  Only use clips and photos you have the rights to use.
// -------------------------------------------------------------
(() => {
  // Stand-in footage (royalty-free, CC BY 3.0, Blender Foundation, via Wikimedia Commons)
  const TOS =
    "https://upload.wikimedia.org/wikipedia/commons/transcoded/1/10/" +
    "Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm/" +
    "Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm";
  const SINTEL =
    "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f1/" +
    "Sintel_movie_4K.webm/Sintel_movie_4K.webm";

  window.SITE_CONFIG = {
    // Background loop behind the hero title (muted, autoplay).
    heroVideo: TOS + ".720p.vp9.webm",
    heroVideoFallback: TOS + ".480p.vp9.webm", // used if the HD stream is slow
    heroVideoStart: 95, // seconds: skip intro titles

    // Video that plays in the "Play trailer" modal (with sound).
    trailerVideo: "media/montage.webm", // original roll-call montage (made for this site)

    // Small muted preview inside the trailer frame.
    trailerPreview: "media/montage.webm",
    trailerPreviewStart: 1.2,

    // Background loop for the quote section.
    quoteVideo: SINTEL + ".480p.vp9.webm",
    quoteVideoStart: 610,

    // Video shown through the giant "ASSEMBLE" letters.
    maskVideo: "media/montage.webm",
    maskVideoStart: 1,

    // ═══ DOOMSDAY SECTION ═════════════════════════════════════
    //   release: countdown target (your local time)
    //   trailer: a video you have the rights to use, e.g. "media/doomsday.mp4"
    //   poster:  an image, e.g. "media/doomsday.jpg" (used if no trailer)
    doomsday: { release: "2026-12-18T00:00:00", trailer: "", poster: "" },

    // ═══ POSTER GALLERY ═══════════════════════════════════════
    // Put images in media/gallery/ and list them here. They appear first in
    // the gallery (with a lightbox on click), before the built-in poster art.
    //   { src: "media/gallery/poster1.jpg", title: "My poster", tall: true },
    gallery: [],

    // ═══ CHARACTER MEDIA SLOTS ═══════════════════════════════
    // One entry per hero, in roster order.
    //   video: cinematic clip playing behind the character panel + dossier
    //   start: second to start the clip at
    //   photo: character photo / render (PNG with transparent background
    //          looks best). Leave "" to show the glowing emblem instead.
    characters: {
      "A-01": { video: TOS + ".480p.vp9.webm",    start: 250, photo: "" }, // Captain America
      "A-02": { video: TOS + ".480p.vp9.webm",    start: 470, photo: "" }, // Iron Man
      "A-03": { video: SINTEL + ".480p.vp9.webm", start: 600, photo: "" }, // Thor
      "A-04": { video: TOS + ".480p.vp9.webm",    start: 140, photo: "" }, // Black Widow
      "A-05": { video: SINTEL + ".480p.vp9.webm", start: 255, photo: "" }, // Hulk
      "A-06": { video: SINTEL + ".480p.vp9.webm", start: 70,  photo: "" }, // Hawkeye
    },
  };
})();
