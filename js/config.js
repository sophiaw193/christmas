/* ============================================================
   EASY SETTINGS — edit this file to change the photobooth.
   ============================================================ */
const CONFIG = {
  // Text printed under the photos on every strip (each design can override it).
  headline: 'Merry Christmas',
  year: '2026',

  // Photo strip designs, in the order they appear on the "Choose a design" screen.
  //   background : strip paper colour
  //   stripe     : (optional) second colour for vertical stripes on the background
  //   border     : colour of the frame around and between the photos
  //   borderWidth: (optional) frame thickness in px at 300 dpi (default 18)
  //   text       : colour of the headline and year
  //   label      : (optional) plaque colour behind the text (handy on stripes)
  //   headline   : (optional) a different headline just for this design; use " / " to split it onto two lines
  designs: [
    { name: 'Ivory',                 background: '#f6efe1', border: '#111111', borderWidth: 6, text: '#6e1020', headline: 'Merry / Christmas' },
    { name: 'Burgundy',              background: '#6e1020', border: '#f4ead8', borderWidth: 6, text: '#f4ead8', headline: 'Merry / Christmas' },
    { name: 'Burgundy & Pink Stripes', background: '#f2c4cc', stripe: '#7a1426', border: '#7a1426', text: '#7a1426', label: '#fbf3ef' },
    { name: 'Forest Green',          background: '#1f3b2c', border: '#efe6d2', text: '#efe6d2' },
  ],

  // Square (ornament frame) photo size, in inches. Two copies print on one 4x6 sheet.
  squareSizeInches: 2,

  countdownSeconds: 5,        // 5… 4… 3… 2… 1… before every photo
  idleSeconds: 60,            // go back to the home screen after this much inactivity
  printingScreenSeconds: 20,  // how long "Your photo is printing" stays up after the print dialog closes

  mirrorPhotos: true,         // true = prints look like the mirrored preview guests saw
};
