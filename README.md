# sovi.live

The website https://www.sovi.live: the history of the letter A, from an ox in a
turquoise mine to a number in a machine. One WebGL canvas draws each form of the
letter with up to 80,000 grains of sand, and the scroll position moves the grains.

Claude, an AI made by Anthropic, wrote the text, the drawings and the code.

| File | Content |
| --- | --- |
| `www/index.html` | the words of each scene, the sources and the open questions |
| `www/fr/index.html` | the same page in French |
| `www/words.js` | the words that the scripts show, in English and French |
| `www/style.css` | the layout and the two colours of each scene |
| `www/letters.js` | the drawings: the forms of the letter A, and the picture behind each Latin letter |
| `www/sand.js` | the grains: WebGL 2, no library |
| `www/card.jpg`, `www/fr/card.jpg`, `www/icon.svg` | the pictures for shared links, and the icon |
| `www/fonts/` | two fonts, reduced to the characters that the page uses |

There is no build step. To see the site on your computer:

```sh
python3 -m http.server --directory www
```

The page loads nothing from other sites and sets no cookies. Without WebGL it
shows plain drawings. Without JavaScript it shows the words.

The [Klokast static-site connector](https://github.com/klokast/klokast-static)
publishes the directory `www/`.

## Publish a change

A push alone does not change the website.

1. Commit the change, and push it to the branch `main`.
2. On your laptop, publish the newest commit:

   ```sh
   kk app static-site-sovi publish
   ```
3. Check the commit in service and the tunnel:

   ```sh
   kk app static-site-sovi health
   ```

When you change a script, a style or a font, see also
[the next section](#a-change-of-a-script-a-style-or-a-font).

An agent on an AI runner has no `kk`. It uses the last step of
[With an agent](https://github.com/klokast/klokast-static#with-an-agent), with
the name `static-site-sovi`.

## A change of a script, a style or a font

Cloudflare and the browsers keep these files for up to 4 hours. When you change
one, increase the number in `?v=2` in `www/index.html`, `www/fr/index.html` and
`www/style.css`, so that each visitor gets the new files at once.

## Fonts

Both fonts have the SIL Open Font License 1.1; the licences are in `www/fonts/`.

- Frank Ruhl Libre: a subset.
- Ox Text: a subset of Gentium Book Plus 6 by SIL. The licence reserves the name
  "Gentium" for the original, thus the subset has another name.

## Languages

English is at https://www.sovi.live and French at https://www.sovi.live/fr/.
A change of the words in one page needs the same change in the other page.
