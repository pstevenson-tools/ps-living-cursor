# ps-living-cursor

**Something alive that follows the mouse.** A glass blob, a flame, glowing water, dust in a sunbeam or a ball of wind, in any box on your page.

**▶ [Use it live in your browser](https://app.p-stevenson.com/dev-tools/living-cursor-maker/)** on app.p-stevenson.com. No sign-up, and nothing to install.

[Download](https://app.p-stevenson.com/dev-tools/living-cursor-maker/#download) · [Examples](examples) · [Functions](#functions)

![A glass blob over the words HELLO THERE, bending the letters behind it](screenshots/glass.jpg)

- **Five effects**, each with its own settings
- **Works with a finger**, and people can still scroll past it. It wanders by itself when nobody's touching it
- **Stops when it's off screen**, so it isn't using the battery while somebody reads
- **One still picture for people who asked for less movement**
- One file, 21 KB (9.2 KB gzipped), with nothing else to install and types for TypeScript

## Contents
[Quick start](#quick-start) · [Examples](#examples) · [Functions](#functions) · [Options](#options) · [Questions](#questions) · [Browsers and testing](#browsers-and-testing) · [More like this](#more-like-this) · [License](#license)

## Quick start

```html
<div id="box" style="height:360px"></div>
<script src="https://cdn.jsdelivr.net/gh/pstevenson-tools/ps-living-cursor@1.0.0/dist/ps-living-cursor.min.js" integrity="sha384-1pQNDPYw4UfZ9q3dZXmCCV7LTOwPsYoBBPYop4IQWOmKx8dIeay/eaCLKfFiYxd9" crossorigin="anonymous"></script>
<script>
PSLivingCursor.livingCursor(document.querySelector('#box'), { effect: 'liquid', words: 'HELLO THERE' });
</script>
```

**The box needs a height.** Everything else is optional.

**Rather keep the file on your own site?** Take `ps-living-cursor.min.js` from [`dist`](dist) and point the script tag at it.

| File in `dist` | For |
|---|---|
| `ps-living-cursor.min.js` | A normal script tag. Adds one global, `PSLivingCursor` |
| `ps-living-cursor.js` | The same thing, readable. Works with `require`, too |
| `ps-living-cursor.mjs` | `import { livingCursor } from './ps-living-cursor.mjs'` |
| `ps-living-cursor.d.ts` | Types for TypeScript |

To see the examples run, use `npx serve` in this folder and open `/examples/`.

## Examples

### Fire

```html
<div id="box" style="height:360px"></div>
<script>
PSLivingCursor.livingCursor(document.querySelector('#box'), { effect: 'fire', size: 70, sparks: 60 });
</script>
```

![A flame that follows the mouse on a dark box](screenshots/fire.jpg)

### Glowing water

```html
<div id="box" style="height:360px"></div>
<script>
PSLivingCursor.livingCursor(document.querySelector('#box'), { effect: 'plankton', amount: 4000, afterglow: 95, reach: 70 });
</script>
```

![Blue lights glowing in dark water, with a clear spot where the mouse pushed through](screenshots/water.jpg)

### Dust in a sunbeam

```html
<div id="box" style="height:360px"></div>
<script>
PSLivingCursor.livingCursor(document.querySelector('#box'), { effect: 'dust', angle: 38 });
</script>
```

![Warm specks of dust drifting through a beam of light](screenshots/dust.jpg)

### Wind

```html
<div id="box" style="height:360px"></div>
<script>
PSLivingCursor.livingCursor(document.querySelector('#box'), { effect: 'wind', spin: 100 });
</script>
```

![Blue streaks of wind spinning around the mouse](screenshots/wind.jpg)

### Change it while it runs

```js
const blob = PSLivingCursor.livingCursor(box, { effect: 'liquid' });
blob.set({ size: 140, words: 'BIGGER' });
blob.stop(); // takes it off the page
```

## Functions
| Function | What it does |
|---|---|
| `livingCursor(box, options)` | Fills an element with an effect. Gives back `set(options)` and `stop()` |
| `effectSettings(effect)` | The settings an effect starts with |

## Options
`effect` is `liquid`, `plankton`, `fire`, `dust` or `wind`. `color` and `page` (the background) work with all five, as six-digit hex.

| Effect | Option | Starts at | What it does |
|---|---|---|---|
| `liquid` | `size` | `95` | How big the blob is |
| | `blur` | `10` | How frosty the glass is |
| | `bend` | `38` | How much it bends what's behind it |
| | `wobble` | `60` | How loose it is |
| | `accent` | `#ff5b36` | The second color behind the glass |
| | `words` | `LIQUID GLASS` | The words behind it |
| | `picture` | none | A photo behind it, from your own site |
| `plankton` | `amount` | `1800` | How many lights |
| | `afterglow` | `60` | How long they stay lit |
| | `reach` | `95` | How far from the mouse they wake up |
| | `current` | `35` | How much the water moves by itself |
| | `twinkle` | `30` | How many light up on their own |
| `fire` | `size` | `60` | How big the flame is |
| | `heat` | `12` | How hot it burns |
| | `rise` | `50` | How fast it climbs |
| | `flicker` | `50` | How restless it is |
| | `sparks` | `40` | How many sparks |
| | `glow` | `#ffe082` | The color at its heart |
| `dust` | `amount` | `3000` | How many specks |
| | `glow` | `60` | How bright the beam is |
| | `angle` | `38` | The slant of the light |
| | `stir` | `60` | How much the mouse stirs it up |
| | `drift` | `25` | How much it drifts by itself |
| `wind` | `size` | `62` | How big the ball is |
| | `spin` | `100` | How fast it turns |
| | `amount` | `150` | How many streaks |
| | `pull` | `60` | How hard it pulls things in |
| | `trail` | `50` | How long the streaks are |

## Questions

### Does the glass bend my real page?
No. Browsers don't let a script see the page as a picture, so it bends its own background. Give it the words, color or photo to show through.

### Will it slow down my page?
The file is small, but the drawing takes some work. Use it once on a page, try it on an older phone, and lower `amount` if it stutters.

### Can screen readers see it?
They skip it, `words` included. If the words matter, put them on the page as a real heading, too.

## Browsers and testing
Made for current versions of Chrome, Edge, Firefox and Safari.

- **Tested in:** Chrome on Windows. Every example here ran in a real browser before it was written down.
- **Not tested on:** a real iPhone or Mac. If something's off, [open an issue](https://github.com/pstevenson-tools/ps-living-cursor/issues).

## Help and changes
Found a mistake? [Open an issue](https://github.com/pstevenson-tools/ps-living-cursor/issues), with an example that shows it if you can. I answer when I'm able to.

These files are built from the source of my website, so I carry fixes over by hand instead of merging them here.

## More like this
- [Living cursor maker](https://app.p-stevenson.com/dev-tools/living-cursor-maker/): use it on a page, with no code
- [Shadow and glass maker](https://app.p-stevenson.com/dev-tools/shadow-maker/)
- [Shape maker](https://app.p-stevenson.com/dev-tools/shape-maker/)
- [All the free developer tools](https://app.p-stevenson.com/dev-tools/) and [free courses](https://app.p-stevenson.com/courses/)

## License
[MIT](LICENSE). **Free for any project, paid client work included.** Keep the comment at the top of the file. That's my credit, and you don't have to show it on your page.

Made by [Peter Stevenson](https://app.p-stevenson.com/).
