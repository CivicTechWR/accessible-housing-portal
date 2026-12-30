# Accessible Housing Portal design system

Accessible Housing Portal and Home Hub share the house and ramp mark, Lexend and the same colour pairs in both themes. The site supplies the name beside the mark. Keep the operator's name separate from the credit for building the software.

## Open the gallery

With Node.js 26 or newer, run `npm ci` and `npm run storybook`, then open [Storybook](http://localhost:6006). The gallery runs without a database, a site build or sign-in.

Choose **Portal** or **Home Hub** above a story. Use the sun and moon controls to change themes. Storybook remembers both choices as you move between stories. Check the longer name at 320 px and let it wrap.

For a static copy, run `npm run build-storybook` or download the `storybook` artifact from the Build job in GitHub Actions. Serve the output over HTTP. For example, run `python3 -m http.server 6006 --bind 127.0.0.1` inside the extracted folder that contains `index.html`.

[Portal on desktop](design-system/portal.webp) · [Home Hub on a phone](design-system/home-hub.webp) · [Switching sites and themes](design-system/switching.webp)

## Design choices

- Pair the house and ramp with the site name. The name gives the link its accessible label, so the mark is decorative.
- Use signage blue for actions. In dark mode, use `text-primary-text` for links. The darker blue behind white button text is hard to read as text on a dark background.
- Use tactile yellow for accessibility information. Pair the symbol with a specific feature such as "Step-free entrance". General amenities such as on-site parking get no accessibility marker. Use the separate warning colour for problems that need attention.
- Lexend's wide letters take more space than Geist. Allow text to wrap. Use 16 px for body text and form entries, 15 px for labels and 13 px only for short captions. Aim for 44 px touch targets on phones.
- Use the 4 px spacing scale. Keep the gap between a label and its field smaller than the gap between fields.

## Where changes belong

[The tokens](../styles/tokens.css) define the palette, type scale, spacing and corner radii. [The foundation stories](../components/brand/Foundations.stories.tsx) show them in use. Add examples next to the components they exercise in `*.stories.tsx` files.

Only [the Storybook preview](../.storybook/preview.css) imports the new tokens. The portal keeps its existing styles until each change is adopted.
