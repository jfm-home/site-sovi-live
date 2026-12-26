// The words that the scripts show, in the language of the page.
'use strict';

const WORDS = {
  en: {
    year: n => n < 0 ? `${-n} BCE` : `${n} CE`,
    none: 'Type a name.',
    foreign: 'This page knows only the Latin letters A to Z.',
    perhaps: 'perhaps',
    from: letter => `from ${letter}`,
    pictures: {
      A: 'ox', B: 'house', C: 'throwing stick', D: 'door', E: 'someone calling out', F: 'hook', H: 'fence',
      I: 'arm and hand', K: 'palm of the hand', L: 'ox goad', M: 'water', N: 'snake', O: 'eye', P: 'mouth',
      Q: 'cord on a stick', R: 'head', S: 'bow, or teeth', T: 'mark', X: 'a Greek addition, no picture known', Z: 'weapon',
    },
  },
  fr: {
    year: n => n < 0 ? `${-n}\u00a0av.\u00a0J.-C.` : `${n}`,
    none: 'Écrivez un nom.',
    foreign: 'Cette page ne connaît que les lettres latines, de A à Z.',
    perhaps: 'peut-être',
    from: letter => `issu du ${letter}`,
    pictures: {
      A: 'bœuf', B: 'maison', C: 'bâton de jet', D: 'porte', E: 'quelqu’un qui appelle', F: 'crochet', H: 'clôture',
      I: 'bras et main', K: 'paume de la main', L: 'aiguillon à bœufs', M: 'eau', N: 'serpent', O: 'œil', P: 'bouche',
      Q: 'corde sur un bâton', R: 'tête', S: 'arc, ou dents', T: 'marque', X: 'ajout grec, sans image connue', Z: 'arme',
    },
  },
}[document.documentElement.lang];
