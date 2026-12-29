# UI art direction: Field Equipment / 86

Written by Corin, Dec 25, 2026. The world itself still follows `ART.md`.

**It adds to what was here, it doesn't replace it.** His words: "the new UI outline is supposed to complement the one you were already working on, not replace it." So these stay, and take on the equipment look: tapping the part on the rig, the paper map that fills in, the paper drawing, big tactile choices in a row, the curtain between places, the lake and the fire, every button having a sound. The feel is still *Alto's* and *Mini Motorways*: calm, tactile, satisfying. The equipment gives it structure, instruments and type.

## Concept

Create a modern, minimalistic game interface inspired by 1980s automotive electronics, Japanese automotive instrument clusters, industrial equipment, rally navigation systems, and outdoor exploration products.

The interface should feel like a modern indie game designed using the visual language of 1980s equipment.

It must NOT look like an old computer, an arcade game, a synthwave website, or a generic retro-themed interface.

## Design principles

1. Functionality before decoration.
2. Clear information hierarchy.
3. Restrained retro influences.
4. Geometric, structured layouts.
5. Natural, muted color palette.
6. Consistent component design.
7. Modern readability and responsiveness.

## Visual language

Use: rectangular and stepped panel geometry, subtle inset surfaces, thin technical borders, small indicator lights, segmented display elements, analog-inspired gauges, geometric map symbols, condensed technical typography, monospaced numerical readouts.

Avoid: excessive decorative stripes, neon colors, pixel fonts, CRT distortion, unnecessary textures, excessive gradients, elaborate futuristic HUD elements.

## Color palette

| Name | Hex |
|---|---|
| Background | #252B2D |
| Secondary surface | #394246 |
| Primary text | #E5D8BD |
| Secondary text | #A49A88 |
| Display green | #A5B18A |
| Muted teal | #668B91 |
| Dusty blue | #718A9B |
| Amber | #D89A4E |
| Orange | #C96E42 |
| Olive | #747F5C |
| Dark forest | #3D5149 |
| Warning red | #A85C50 |

Use dark neutral colors for most interface surfaces. Use warm ivory for typography and amber for active selections and important indicators.

## Typography

- Headings: condensed sans-serif.
- Body: clean modern sans-serif.
- Instrument readouts: monospaced or tabular numerals.
- Uppercase section labels, modest letter spacing, clear typographic hierarchy.

## Component system

Reusable components for: navigation buttons, information panels, instrument gauges, digital readouts, progress bars, status indicators, notifications, map markers, vehicle statistics, selection lists, tooltips, sliders and toggles. Consistent spacing, borders, radii, typography and interaction states.

## Screens

- **Main menu:** large environmental vehicle scene, understated game title, vertically arranged navigation, restrained selection highlighting.
- **Driving HUD:** speedometer, tachometer, fuel, coolant temperature, drivetrain status, compass, and navigation indicators.
- **On foot:** nothing but one big button for whatever’s in front of you, one line over it, and a small way back in. With the saw: two sliders at most, a few small buttons, and everything else drawn in the world (a plumb string on the trunk, a line on the ground).
- **Map:** topographic map styling, simplified roads, contour lines, waypoint markers, elevation, distance, and coordinates.
- **Garage:** large vehicle preview, vehicle specifications, component categories, upgrade selection, and modification controls.
- **Missions:** mission illustration, description, location, distance, elevation, and objectives.
- **Settings:** simple categorized settings with sliders, toggles, selection controls, and readable labels.

## Interaction

Use quick, understated transitions. Make controls feel tactile without imitating physical hardware excessively. Use subtle illumination for selected elements. Keep important gameplay information readable at all times.

## Implementation

First inspect the existing UI framework and project architecture. Build the design system as reusable components rather than creating independent styling for every screen. Establish a working HUD and main menu prototype before applying the design across the entire game. Maintain performance and readability at different resolutions.

The final result should feel like a beautifully designed 1986 automotive navigation and instrumentation system reimagined as a modern indie off-road game's interface.
