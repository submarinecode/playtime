# Playtime

A third-person stroll through a city of glass. Five original sets, in the grey-blue modernist mood of Jacques Tati’s *Playtime* (1967): an Orly-style airport, a cubicle maze you can look down into, a trade salon of inventions, glass apartments at night, and the Royal Garden on an unfinished opening night.

This is an homage. It does not use film stills, footage, dialogue, or audio.

## Play

```bash
npm install
npm run dev
```

`npm run build` typechecks and writes a static Vite bundle to `dist/`. `npm run lint` runs ESLint. With the dev server running, `npm run playthrough` walks the quests in Chrome. Vercel detects the Vite app with no extra config.

Models, HDRIs, and fonts are listed in [CREDITS.md](CREDITS.md).

## Controls

| Key | Action |
| --- | --- |
| W A S D or arrows | Walk, relative to the camera |
| Mouse drag | Orbit |
| Wheel | Zoom |
| Shift | Hurry |
| E | Interact |
| M | Sound |
| Esc | Pause |
| Enter | Leave the title screen |

Doorways along the avenue move you from one place to the next.

## The evening

1. Ask for Mr. Giffard. You can see him. The glass does not count as a door.
2. Look at the three inventions in the salon. They are the collectibles: a door that slams without a sound, a broom with headlights, and a trash bin educated as a Doric column.
3. Finish the Royal Garden. Carpet, chairs, tables, chandeliers, sign.
4. Stay for the party.

A friend at number 14 is optional. He will wave. The window stays shut.

## Pictures

The palette is grey, blue-green, and black, with burgundy and gold reserved for the restaurant. Floors use a reflector. A few panes — the airport curtain wall, Mr. Giffard’s office, the apartment windows — use physical transmission. The cubicle grid is cheaper glass so the maze can stay large. Lighting is ACES tone-mapped, with soft shadows. The office gallery looks down into the cubicles.

Sound is synthesized in the browser: a room tone for each place, a small chime at the airport, and a quiet trio once the party starts. Nothing is sampled from the film.

## Credits

- [three.js](https://github.com/mrdoob/three.js) (MIT)
- [React Three Fiber](https://github.com/pmndrs/react-three-fiber) and [drei](https://github.com/pmndrs/drei) (MIT)
- [Syne](https://fonts.google.com/specimen/Syne) and [DM Sans](https://fonts.google.com/specimen/DM+Sans), via Fontsource (SIL Open Font License)

Geometry, signs, and music are original.
