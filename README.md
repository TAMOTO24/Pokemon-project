# Pokédex Field Guide

An adaptive React Pokémon catalog with evolution guides, battle information, a game atlas and collectible artwork views.

## Getting started

Install Node.js and npm. The project has been tested with Node.js 24.

```bash
npm ci
npm start
```

Open [http://localhost:3000](http://localhost:3000). Create React App may offer another port if this one is in use. On macOS and Linux, you can choose a port directly.

```bash
PORT=3001 npm start
```

## Features

- Search by name or number and filter by type or generation.
- Browse base forms by default. Enable **Include evolved forms** to show later stages.
- Explore illustrated evolution steps, required items, known locations and conditions.
- View abilities, base stats, EV yields, type matchups and battle summaries directly in the guide.
- Expand encounter locations by game and inspect individual moves for power, accuracy, PP and effects.
- Switch between artwork, pixel sprites, 3D renders, animations and interactive ReactDrops enamel pins.
- Save favorites in browser storage and use the mobile layout.
- Open the **Map** atlas to select a game and explore locations and encounters.
- Browse the **Pixel berry bag** for berry sprites, flavors and growth data.
- Press `/` to focus search and `Esc` to close a detail sheet.

## Performance and motion

Use **Performance** in the header to choose Auto, Low power or Full effects. Auto uses available device memory, processor count and data-saving preferences. Your choice is saved in browser storage. System reduced-motion preferences are respected in every mode.

Low power mode limits the catalog to 16 cards per page, replaces animated sprites and pin previews with static images, and removes costly blur and decorative animations. Artwork is decoded asynchronously and offscreen cards can skip rendering. Details, the map and the interactive pin renderer load when opened.

The detail sheet uses [Motion for React](https://motion.dev/docs/react-lazy-motion) with lazily loaded animation features. CSS provides the card entrances, hover effects and hero orbit. Low power and reduced-motion modes disable decorative motion.

## Commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the development server |
| `npm test -- --watchAll=false --runInBand` | Run tests once |
| `npm run build` | Create a production build in `build/` |
| `npm run deploy` | Publish using the configured `gh-pages` script |

Before deploying, check the `homepage` field in `package.json` and your GitHub Pages repository access.

## Project structure

- `src/components/main.jsx` — catalog, search, filters and favorites.
- `src/components/pokemon-details.jsx` — detail sheets and evolution guides.
- `src/components/battle-snapshot.jsx` — card stats, abilities and battle summaries.
- `src/components/performance-mode.jsx` — device preferences and performance settings.
- `src/components/extra-details.jsx` — on-demand encounters and move details.
- `src/components/world-map.jsx` — game atlas and location markers.
- `src/components/berry-bag.jsx` — searchable berry reference.
- `src/components/enamel-pin.jsx` and `enamel-badge/` — Enamel Badge integration.
- `src/components/assets/` — responsive styles.
- `src/*.json` — local catalog and reference data.
- `public/artwork/`, `public/berries/` and `public/atlas/` — local visual assets.

## Data and limitations

The local snapshot contains 1,000 Pokémon records from [PokéAPI](https://pokeapi.co/). Some artwork, sprites and on-demand game data require an internet connection. The 3D render view displays a Pokémon HOME image. Interactive rotation is available in the enamel pin view.

Evolution conditions are general PokéAPI records and can vary by game. Learnsets reflect the latest available version group for each Pokémon. Encounter information is loaded on demand. The pixel atlas is schematic and its marker positions do not represent exact in-game coordinates. Berry locations are not mapped.

[Enamel Badge](https://reactdrops.dev/components/logo/enamel-badge) is used under the [ReactDrops license](https://reactdrops.dev/license.txt). License notices are retained in its source files. Pokémon and related artwork belong to their respective rights holders. Additional sprites come from [PokéAPI Sprites](https://github.com/PokeAPI/sprites).

## Author

[TAMOTO · GitHub](https://github.com/TAMOTO24)
