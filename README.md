# Moonwake Bay: Prathamesh Kanase's 3D portfolio

**Live site:** https://kanaseprathamesh568-a11y.github.io/my-portfolio-/

The built site is in `docs/` (GitHub Pages serves it from the `main` branch, `/docs` folder). After changing the source, rebuild it with `npx vite build --outDir docs --emptyOutDir`.

A boat simulator portfolio. You drive a small boat around Moonwake Bay, an original moonlit bay where the water glows with plankton in your wake. Four landmarks hold the portfolio:

1. **Harbor House**: about me
2. **Cargo Barge**: projects (each glowing shipping container is one project)
3. **Reef Arch**: skills (jellyfish lanterns you can click to light up matching containers)
4. **Wind Turbine**: journey, open-source work, ideas and contact

Built with Vite, React, TypeScript, three.js, @react-three/fiber, drei and postprocessing. All geometry and shaders are procedural, with no downloaded models or textures.

## Run it

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # tsc --noEmit
npm run build      # production build in dist/
npm run preview    # serve the built site
```

The build uses relative paths, so `dist/` works on GitHub Pages or any static host.

## Edit your details

Everything the site says lives in `src/data/portfolio.ts`. To show an email button, fill in `owner.email`.

## Controls

- **Drive:** W, A, S, D or the arrow keys. On a phone, use the stick in the bottom-left corner.
- **Autopilot:** click a stop in "Sail to", a number on the map, a name tag over a landmark, or press 1 to 4.
- **Camera:** drag to look around and scroll to zoom. The camera frames the landmark once you stop at it.
- Click a container or a jellyfish. Press Escape to close a project.
- **Hide panel** clears the view; **Panels** changes how see-through the glass panels are.
- With reduced motion turned on in the system settings, ambient animation, spray and camera shake are switched off.

## Where things live

- `src/scene/sim.ts`: boat physics, collisions, autopilot and the wake trail
- `src/scene/layout.ts`: palette, landmark positions, stops and colliders
- `src/scene/*.tsx`: sky, water, boat, camera and landmarks
- `src/components/*.tsx`: panels, map, joystick and project drawer
