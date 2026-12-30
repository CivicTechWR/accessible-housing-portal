# Accessible Housing Portal design system

Accessible Housing Portal and Home Hub share the house and ramp mark, Lexend and the same colour pairs in both themes. The site supplies the name beside the mark. Keep the operator's name separate from the credit for building the software.

## Open the gallery

With Node.js 26 or newer, run `npm ci` and `npm run storybook`, then open [Storybook](http://localhost:6006). The gallery runs without a database, a site build or sign-in.

Choose **Portal** or **Home Hub** above a story. Use the sun and moon controls to change themes. Storybook remembers both choices as you move between stories. Check the longer name at 320 px and let it wrap.

For a static copy, run `npm run build-storybook` or download the `storybook` artifact from the Build job in GitHub Actions. Serve the output over HTTP. For example, run `python3 -m http.server 6006 --bind 127.0.0.1` inside the extracted folder that contains `index.html`.

[Portal on desktop](design-system/portal.webp) · [Home Hub on a phone](design-system/home-hub.webp) · [Switching sites and themes](design-system/switching.webp)

## Try the examples

Open **Overview → Gallery**. Turn on Lowered counters, expand the feature count and open the listing. The example card, search results and listing sheet use the same components. Both photos are AI-generated illustrations of fictional housing.

Under **Patterns**, filter the results to Waterloo, then choose Step-free entrance to see how an empty search recovers. In **Form sections and validation**, submit an empty rent and follow keyboard focus to the missing value. The examples keep their state in the browser and never save data to the portal.

## Design choices

- Pair the house and ramp with the site name. The name gives the link its accessible label, so the mark is decorative.
- Use signage blue for actions. In dark mode, use `text-primary-text` for links. The darker blue behind white button text is hard to read as text on a dark background.
- Use tactile yellow for accessibility information. Pair the symbol with a specific feature such as "Step-free entrance". General amenities such as on-site parking get no accessibility marker. Use the separate warning colour for problems that need attention.
- Lexend's wide letters take more space than Geist. Allow text to wrap. Use 16 px for body text and form entries, 15 px for labels and 13 px only for short captions. Aim for 44 px touch targets on phones.
- Use the 4 px spacing scale. Keep the gap between a label and its field smaller than the gap between fields.

## Choosing a control

| Task                                | Use                                                                                         | Interaction                                                                                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Go to a destination                 | `TextLink` or a link in `PageNav`                                                           | Enter follows the link. Mark the current page with `aria-current`.                                                                                                    |
| Run a command                       | `ActionButton`                                                                              | Space or Enter activates it. Set `type="submit"` for a form submission. Use `IconButton` with a label for a compact photo or map control.                             |
| Offer several commands for one item | `ActionMenu`                                                                                | Name the trigger for the item. Arrow keys move through commands. Escape returns focus to the trigger. Keep navigation links outside the menu.                         |
| Pick one of a few choices           | [Radios](https://design-system.service.gov.uk/components/radios/) with `RadioField`         | Show all choices. Arrow keys change the selection. For long lists, use a [native select](https://design-system.service.gov.uk/components/select/) with `SelectField`. |
| Choose several items                | [Checkboxes](https://design-system.service.gov.uk/components/checkboxes/) with `CheckField` | Group related choices under a legend. Space toggles one choice. Use `SwitchField` for a setting that takes effect immediately.                                        |
| Edit related values                 | `FormSection` and `TextField`                                                               | Keep fields visible together. Use [tabs](https://design-system.service.gov.uk/components/tabs/) for alternative views when people only need one panel at a time.      |
| Confirm an action or edit an item   | `ConfirmDialog` or `SidePanel`                                                              | Use a dialog for a single decision and a sheet for a longer task. Keep the trigger mounted so Escape and completion can return focus.                                 |

## Composing a page

Start with [PageHeader, PageNav and Surface](../components/design-system/Layout.tsx). Use one primary action, an outline for alternatives, a tint for lower priority row actions and inverse on blue. Keep a visible focus outline, including over photos.

[StatusBadge](../components/design-system/Feedback.tsx) names a persistent state. Use `Notice` for an update, `LoadingState` while data arrives and `PageMessage` for an empty, missing or failed result with a recovery action. Give `TextField` or `SelectField` a specific error message. The control refers to that message with `aria-describedby`.

[ListingSummaryCard, SearchControls and ListingTable](../components/design-system/Listings.tsx) take display values and actions from the caller. Use `FilterButton` with the number of selected options. An accessibility filter turns yellow only after someone selects a feature. Pass only classified accessibility features into [AccessibilityChips](../components/design-system/Accessibility.tsx). Its native disclosure reveals the remaining names without leaving the card. An empty list means the provider supplied no information.

## Where changes belong

- [Tokens](../styles/tokens.css) define colours, type, spacing, radii and shadows. [Control styles](../styles/controls.css) apply common sizes and focus treatments to the shadcn controls. Only the [Storybook preview](../.storybook/preview.css) loads these styles.
- Put reusable components in [components/design-system](../components/design-system/). Keep sample data, filtering and simulated saves in the examples. Add stories alongside the components in `*.stories.tsx` files.
- Use the existing shadcn components in `components/ui/`. The generated table and dropdown menu import `cn` from `@/lib/utils` and use the project's `radix-ui` package. Keep portal-specific variants outside generated files.
- Check each new story at phone and desktop widths, in both themes. Open menus and sheets with the keyboard and check focus after closing them.
