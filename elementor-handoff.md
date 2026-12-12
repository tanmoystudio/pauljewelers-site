# Elementor handoff: Paul Jewelers

How to rebuild `index.html` in WordPress with **free Elementor** (Flexbox Containers on) through Novamira.

Not tested inside your WordPress site yet. `elementor.css` is written against Elementor's standard markup, so check the first two sections before building the rest.

## 1. Set up once

1. **Elementor > Settings > Features:** Flexbox Container = Active.
2. **Site Settings > Layout:** Content width 100%, Widgets space 0, Container padding 0, breakpoints Mobile 767 and Tablet 1024.
3. **Page settings:** layout = Elementor Canvas (the header and footer are part of the page).
4. **Import the 15 photos** listed in `image-list.md` into the Media Library. Don't leave them linked to Unsplash on the live site.
5. **Load the files** from a child theme (or ask Novamira to add a small plugin), in this order:

```php
add_action( 'wp_enqueue_scripts', function () {
  $u = get_stylesheet_directory_uri() . '/pj/';
  wp_enqueue_style( 'pj-fonts', 'https://fonts.googleapis.com/css2?family=Italiana&family=Libre+Caslon+Display&family=Manrope:wght@300;400;500;600&display=swap', [], null );
  wp_enqueue_style( 'pj-style', $u . 'style.css', [], '1.0' );
  wp_enqueue_style( 'pj-elementor', $u . 'elementor.css', [ 'pj-style' ], '1.0' );
  wp_enqueue_script( 'gsap', 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js', [], null, true );
  wp_enqueue_script( 'gsap-st', 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js', [ 'gsap' ], null, true );
  wp_enqueue_script( 'pj-ring', $u . 'ring.js', [], '1.0', true );
  wp_enqueue_script( 'pj-story', $u . 'story.js', [ 'pj-ring' ], '1.0', true );
  wp_enqueue_script( 'pj-vibe', $u . 'vibe.js', [], '1.0', true );
  wp_enqueue_script( 'pj-scenes', $u . 'scenes.js', [], '1.0', true );
  wp_enqueue_script( 'pj-turn', $u . 'turn.js', [], '1.0', true );
  wp_enqueue_script( 'pj-motion', $u . 'motion.js', [ 'gsap-st' ], '1.0', true );
}, 99 );
```

Priority 99 matters: these styles must load after Elementor's.

### Global Colors

The site runs in a dark tone: a deep plum night with pale pearl type. Set the page background (Site Settings > Background) to `#100810`.

| Elementor name | Value | CSS variable | Use |
|---|---|---|---|
| Primary | `#F3EAF2` | `--pj-aubergine` | Headings, buttons, accents |
| Secondary | `#090408` | `--pj-plum` | Deepest scenes, footer |
| Text | `#B9A9BF` | `--pj-ink` | Body text |
| Accent | `#100810` | `--pj-pearl` | Page background |
| Pearl light (custom) | `#FAF5F9` | `--pj-pearl-light` | Text on panels |
| Lilac (custom) | `#BBA9C4` | `--pj-lilac` | Secondary text, rules, button hover |
| Panel (custom) | `#211020` | `--pj-panel` | Raised panels: sets carousel, reviews, visit |
| Card (custom) | `#2C1629` | `--pj-panel-2` | Cards on panels, map card |
| On light (custom) | `#1B0C18` | `--pj-on-light` | Text on pale buttons |

The variable names are kept from the first version so nothing else has to change; only their values are new.

No gold here on purpose. The jewellery supplies it.

### Global Fonts

A high-contrast serif for headings, product names and prices, with a clean sans for everything else, the pairing premium jewellers use. Libre Caslon Display comes in one weight only, so keep every heading at 400 and never set it bold.

| Elementor name | Font | Desktop / tablet / mobile |
|---|---|---|
| Primary (H2) | Libre Caslon Display 400, line height 1.04, spacing -0.01em | 68 / 36 / 35 px |
| Secondary (H3) | Libre Caslon Display 400, line height 1.25 | 22 / 19 / 19 px |
| Text | Manrope 400, line height 1.6 | 17 / 16 / 16 px |
| Accent (buttons) | Manrope 500 | 16 px |
| Numbers (prices) | Libre Caslon Display 400 (has the ₹ sign) | Hero cards 39 px, total 66 px |

Leave widget typography on Default wherever a `pj-` class is listed; the class sets a size that scales smoothly between these.

### Spacing

`--pj-gutter` (side padding) 79 / 42 / 21 px. `--pj-space` (section top and bottom) 173 / 92 / 88 px. The classes apply both.

### Classes used everywhere

Put classes in **Advanced > CSS Classes**. Put section `id`s in **Advanced > CSS ID**.

| Class | Goes on | What it does |
|---|---|---|
| `pj-lines` | Heading widget | Lines rise from behind a mask |
| `pj-fade` | Text or button widget | Fades up 24px |
| `pj-uncover` | Image widget | Uncovers with a clip |
| `pj-iris` | Category container | Window opens like an eye |
| `pj-drift` | Image widget | Slight drift while scrolling |
| `pj-h2`, `pj-h2s`, `pj-h3`, `pj-display` | Heading widget | Type sizes |
| `pj-btn`, `pj-btn--pearl`, `pj-link` | Button widget | Solid, pale and underlined buttons |
| `pj-fill` | Inline `<mark>` in text | Highlights a placeholder. Delete it as you fill each one |

`motion.js` stops at once inside the editor, so nothing is hidden while you work.

## 2. Section by section

Every section is one top-level container: **HTML tag `section`, Content width Full, Overflow Default** (never Hidden on the carousels or on sections 7, 9 and 10). "Row" and "Column" are the container's Direction.

### Header and mobile menu (header.js)
- Build the header in Elementor's Theme Builder (Pro) or as an HTML widget at the top: copy `<header class="pj-header">` and the `<div class="pj-menu">` that follows it from index.html.
- Desktop: a floating glass bar with the logo, three links and Book a visit. A soft pearl glow slides under the link you point at and rests on the section you're in; a light sweeps along the bar's edge once on load; the bar tucks away when scrolling down and returns when scrolling up.
- Phones: a round button whose two lines turn into a cross; the plum menu opens as a circle from the button, the links rise one by one in Italiana, with address, hours, WhatsApp and call below. Closes on a link, Escape or the button; focus stays inside while open.

### 1. Header
- **Container** `pj-header`, tag `header`, Row, Align centre
  - Image widget with `logo/paul-jewelers-logo.svg`, linked to `#top`, width 190 px (150 px on phones). WordPress blocks SVG uploads by default: use the Safe SVG plugin, or export a PNG at 3× size.
  - HTML widget: copy the `<nav class="pj-header__nav">` and `<details class="pj-header__menu">` lines. The Nav Menu widget needs Pro.
  - Button `pj-btn pj-btn--small`, link `#visit`
- **Tablet, mobile:** CSS swaps the links for Menu.
- **Motion:** `motion.js` adds `pj-is-scrolled` to the page after 40px; CSS turns the bar solid.

### 2. The story (live 3D solitaire)
- **Container** `pj-story`, ID `top`, full width, **no padding, and no container above it with Overflow Hidden** (it pins with CSS sticky).
  - One **HTML widget**: copy everything inside `<section class="pj-story">` from index.html. It holds the canvas, the seven chapters, the spec card with the metal switch, the data list and the chapter list.
- **How it works:** `ring.js` draws a round brilliant solitaire live with WebGL (no image or video files). `story.js` pins the stage for the height of the section (760vh desktop, 640vh phones) and, as you scroll, cuts the stone, raises the claws, draws the band on, turns the ring, dives into the stone with the ideal-cut numbers, splits the light into colour, then cross-fades to the photo `wear`.
- **Chapters and where they start (share of the scroll):** Reveal 0, Cut 0.12, Set 0.26, Every angle 0.40, Precision 0.58, Fire 0.74, Wear 0.88. Change `CH` and the camera keyframes `K` in story.js together.
- **Metal switch:** the Yellow, White and Rose gold buttons recolour the ring live.
- **Sample product:** "The Paul solitaire", 18K gold 3.10 g, 1.00 ct lab-grown, ₹57,626 worked out like the carousel prices. Replace with a real piece before launch.
- **Fallbacks:** in the Elementor editor, and on devices without WebGL, the stage shows `ring` (a photo) and the chapters still change. Slow devices drop the drawing resolution automatically.
- **Your own footage later:** if you film your own ring on a turntable, the canvas can be swapped for a scroll-scrubbed image sequence; the chapters stay the same.

### Site-wide mood (vibe.js)
- Give each section Container a `data-tone` **attribute** in Advanced > Attributes (Elementor Pro) or, on free Elementor, inside the HTML widget's section markup: the page colour while that section is in view, e.g. `#0e1217`. Without it the section keeps the default colour.
- vibe.js also adds the pointer light on the dark panels, the twinkling glints on product photos and the progress line at the top. All of it stops in the editor and calms down with reduced motion.
- Headings: H1 is Italiana in capitals with a Libre Caslon line under it; every H2 and H3 is Libre Caslon Display 400 on one scale (`--pj-size-h2`). The footer name uses the H1 style (Italiana).

### 3a. Collection entrance
- **Container** `pj-drop`, ID `collection`, one **HTML widget** with the `<section class="pj-drop">` markup from index.html. No container above it with Overflow Hidden.
- As it pins, the four product tiles drop in from the top one by one, left to right, then the text card under the first tile rises from below (the same entrance as the reference video). scenes.js drives it with `--d0`…`--d3` and `--c`.
- To change a piece, swap the photo, name and price in its `pj-drop__tile`.

### 3b. The scenes (everything between the collection and the footer)
- A wrapper **Container** `pj-scenes`, with one **HTML widget per scene** (copy each `<section class="pj-scene ...">` from index.html), or one HTML widget holding them all. **No container above them may have Overflow Hidden** (each scene pins with CSS sticky).
- **Scene types:**
  - `pj-scene--piece`: a product. Big photo on one side (`pj-scene--right` / `pj-scene--left` swaps sides), name, gold and weight, stones, price, Enquire on WhatsApp.
  - `pj-scene--moment`: a full-screen photo with a caption in Italiana capitals. Use a landscape photo of at least 1600 px.
  - `pj-scene--words`: a statement with a small photo (the intro, the sample review, the gift box).
  - `pj-scene--visit` (ID `visit`): address, hours, Book a visit, call and Google Maps.
- **How it moves:** scenes.js gives each scene 175% of the screen height. As a scene comes up, its photo grows from a small rounded tile into place, then its words come in, and it holds briefly before the next scene arrives. It sets two values on each scene, `--g` (photo growth) and `--t` (words), which the CSS reads.
- **Without motion** (Elementor editor, reduced motion), every scene is one screen tall and shows its finished state.
- To add a piece, copy a `pj-scene--piece` section and change the photo, name, details and price.

### 3c. Closing section ("Make it yours today")
- **Container** `pj-bento`, ID `visit`, one **HTML widget** with the `<section class="pj-bento">` markup from index.html. It sits straight on the page background (no frame) and takes its natural height, so the photos keep their shape.
- Layout: a text card top left, a wide photo with "Make it yours today." below it, a tall product photo on the right, and a bar along the bottom (name, address and hours, Book a visit, Google Maps).
- As each piece comes into view, the card and the wide photo slide in from the left and the tall photo from the right. scenes.js drives it with `--l0`, `--l1` and `--r0`.
- This replaced the later scenes (the studs moment, emerald drop, review, bridal, pearl set, gift and visit card) at your request.

### 3d. Built to be handed down (last section before the footer)
- **Container** `pj-turn`, one **HTML widget** with the `<section class="pj-turn">` markup from index.html. No container above it with Overflow Hidden.
- Deep plum background. On the left, a deck of three jewellery photos (emerald collar set, leaf wreath earrings, pearl bridal set). As you scroll, the photo on top zooms slowly, then lifts and turns away and the next one comes forward. On the right, the white panel ("Built to be / handed down", body text, Book a visit, address and hours) slides in and stays. On phones the deck is on top and the panel below.
- To change a photo, swap the image and caption in a `pj-deck__card`; add or remove cards freely, turn.js adapts.
- In the editor and with reduced motion the deck simply shows the first photo.

### 3e. A note from the founder (last section before the footer)
- **Container** `pj-note`, one **HTML widget** with the `<section class="pj-note">` markup from index.html.
- Layout: Nabamita Paul's full portrait on the left (images/founder.webp, 2:3); on the right her words and name in Italiana, with the ring picture below. On phones it stacks: words, portrait, ring.
- It pins for a moment (240vh tall): first the words, then the photo slide down from the top, and once they have landed the wide photo rises from the bottom. scenes.js eases each piece toward the scroll position (`--s`), so the motion stays smooth. No container above it may have Overflow Hidden.
- **Replace before launch:** the quote is sample wording, `[Founder name]` is a placeholder, and the photo spot is an empty frame; put the founder's real words, name and photo there, and delete the "Sample words" line.

### 15. Footer
- **Container** `pj-footer`, tag `footer`
  - Container `pj-footer__silk` > Image `pj-layer-back`
  - Container `pj-footer__row`, Row, Wrap > five Text widgets
  - Heading (tag `p`) `pj-footer__name`, with the logo mark (`logo/paul-jewelers-mark.svg`, white) above it in an Image widget
- **Motion:** Parallax block, 7% of the footer height.

## 3. Check before you publish

- On a large screen, each carousel stays still while its cards slide sideways. If not, look for Overflow Hidden above it.
- No sideways scroll on a phone.
- Search the page for `[` and `XXXXXXXXXX`; both mean something still needs filling in.

- **Jewel pile:** at the very bottom, an HTML widget with `<div class="pj-pile">` holds a pile of realistic diamonds and small solitaire rings (images rendered with ring.js, built into pile.js). They fall in when the footer comes into view, and visitors can pick one up with the mouse or a finger, drag it and throw it. pile.js is a small physics script of its own, no library. In the editor the stones appear already settled.
