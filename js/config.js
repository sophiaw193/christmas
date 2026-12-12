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
  //   stripeWidth: (optional) approximate stripe width in px (adjusted so stripes sit evenly around the frame)
  //   label      : (optional) colour of a box behind the text (handy on stripes)
  //   pattern    : (optional) 'dots', 'stars' or 'sparkles' over the background, in patternColor
  //   lights     : (optional) true = strings of coloured Christmas lights over the background
  //   plaid      : (optional) tartan pattern: one repeat of [colour, width in px, optional opacity]
  //   stickers   : (optional) character art for the corners: [{ src, corner: 'top-right' etc., width, base? }]
  //   ribbon     : (optional) colour of a flat ribbon + bow tied across the top of the frame
  //   ribbonShade: (optional) darker colour for the bow's folds and knot
  //   ribbonLight: (optional) lighter streak colour for the painted bow
  //   bowStyle   : (optional) 'painted' for a hand-painted bow; otherwise a flat one
  //   bowImage   : (optional) bow artwork (a shape, coloured with `ribbon`) with draped ribbon to the edges
  //   bowWidth   : (optional) bow width in px; bowKnot: where the knot is in the artwork, as [x, y] fractions
  //   headline   : (optional) a different headline just for this design; use " / " to split it onto two lines
  designs: [
    { name: 'Ivory',                 background: '#f6efe1', border: '#111111', borderWidth: 6, text: '#6e1020', headline: 'Merry / Christmas' },
    { name: 'Polka Dot',             background: '#6a0508', pattern: 'dots', patternColor: '#f6efe1', border: '#111111', borderWidth: 6, text: '#f4ead8', headline: 'Merry / Christmas' },
    { name: 'Pink Stripes', background: '#9e6670', stripe: '#5c1a26', stripeWidth: 32, border: '#111111', borderWidth: 6, text: '#ffffff', headline: 'Merry / Christmas' },
    { name: 'White with Bow',        background: '#ffffff', border: '#111111', borderWidth: 6, text: '#a1262a', headline: 'Merry / Christmas',
      ribbon: '#a1262a', bowImage: 'assets/bow.png', bowWidth: 230, bowKnot: [0.49, 0.19] },
    { name: 'Christmas Lights',      background: '#165233', lights: true, border: '#111111', borderWidth: 6, text: '#f4ead8', headline: 'Merry / Christmas' },
    { name: 'Plaid',                 background: '#243128', border: '#111111', borderWidth: 6, text: '#f4ead8', headline: 'Merry / Christmas',
      plaid: [['#243128', 34], ['#d8ccaa', 3, 0.8], ['#243128', 34], ['#6e1013', 16], ['#141414', 4], ['#7a1215', 28], ['#141414', 4],
              ['#6e1013', 16], ['#243128', 30], ['#15283a', 10], ['#243128', 30]] },
    { name: 'Miffy',                 background: '#fbf6ec', pattern: 'flakes', patternColor: '#a9bedb', patternTones: ['#a9bedb', '#9db3d3', '#bccbe2'],
      border: '#111111', borderWidth: 6, text: '#3b4d8c', headline: 'Merry / Christmas',
      stickers: [{ src: 'assets/miffy.png', corner: 'top-right', width: 200, dx: 10, dy: 24 }, { src: 'assets/boris.png', corner: 'bottom-left', width: 176, base: 1588 }] },
  ],

  // Square (ornament frame) photo size, in inches. Two copies print on one 4x6 sheet.
  squareSizeInches: 2,

  countdownSeconds: 5,        // countdown before the first photo (and the square photo)
  nextCountdownSeconds: 3,    // countdown before photos 2 and 3 of a strip
  idleSeconds: 60,            // go back to the home screen after this much inactivity

  // How much the printer trims off the left and right edges of a borderless 4x6 print, in px at
  // 300 dpi (measured from a test print). Each strip is centred on its cut piece of paper using
  // these. If strips print off-centre, adjust: more trim on a side moves that strip inward.
  printTrim: { left: 14, right: 40 },

  // Shown in the printing instructions on the "Ready to print" screen.
  printerName: 'HP OfficeJet 5200 series',
  paperSize: '4 x 6 in',

  mirrorPhotos: true,         // true = prints look like the mirrored preview guests saw
};
