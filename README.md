# Zimride

A browser racer. Take the Glacier GT, an ice-white wedge coupe, against nine rivals through three laps of an aurora-lit ice highway. Collect shards to refuel the thruster, then optionally post your fastest lap to a public lap board on Arc Testnet (network fee paid in USDC).

Built with [Arc Studio](https://studio.arc.io)

## Features

- A game-style title screen: the car cruises a live course behind the menu, you pick the course, and records, controls and the onchain lap board open as panels
- Racing HUD with speed gauge, segmented thruster bar, position, lap timing and a course minimap

- A different city for every race: Seaport, Alpine Circuit, Tokyo, Red Canyon, Tropic Isle, Reykjavik, Autumn Valley, Paris, Dubai and New York, each with its own skyline, landmark, colors and roadside scenery
- Three-lap race against 9 computer drivers (10 cars on the grid) with live position, lap timer, best-lap delta, speed and thruster fuel
- Solid obstacles: ice blocks, trees and other cars stop you, so you switch to Reverse and drive out
- The car drives itself; you steer, and on a computer the Down arrow reverses (a Reverse button shows on touch screens). The game opens full screen in landscape when a race starts. Keyboard and on-screen touch controls
- Fastest lap saved on your device
- Optional onchain lap board: connect a wallet and post your best lap. Times are self-reported and not verified.

- Nitro: a boost button appears 20 seconds into a race, and again 40 seconds after each use
- Phones always play in landscape, even if the device is held upright
- Installable as a home-screen app on phones (no app store): opens full screen, with an offline-ready shell
- Roadside scenery is only decoration; ice blocks and other cars are the solid obstacles

- A different course in every city: tight bends in Tokyo, huge crests in Dubai, flowing boulevards in Paris, long avenues with sharp corners in New York, rolling ice roads in Reykjavik
- Speed pads on the road, guardrails, highway signs, wet-road sheen, tyre smoke, ground spray, sparks, snow and rain
- Advanced car: braking lights and airbrake wing, turn signals, suspension that squats and dives, spinning rims, nitro flames
- Course minimap showing all ten cars
- Best laps are saved per city

- Seaport, a bright daytime coastal highway with a sea on one side, port cranes and container stacks, clouds, sun glare and four lanes
- Everyday traffic (cars, vans and trucks) shares the road and is solid, so pick a clear lane
- A glossy lime supercar with round LED tail lamps, quad exhausts, a mesh engine vent and speed blur

- Ten different race settings that rotate every race, from a mountain circuit with a chain-link fence to a red desert canyon, an autumn valley with falling leaves and a tropical island coast
- Each setting has its own sky, hills or mountains, road colours, scenery and course layout

## Tech stack

React, TypeScript, Vite, Tailwind CSS, canvas rendering, wagmi, viem, ConnectKit, Solidity (Foundry).

## Development

Prerequisites: [Bun](https://bun.sh) and [Foundry](https://getfoundry.sh).

```bash
bun install
bun run dev       # start the app on port 5173
bun run check     # lint and typecheck
forge build       # compile the lap board contract
```

### Environment variables

- `VITE_LAPBOARD_ADDRESS` (optional): address of the deployed lap board contract on Arc Testnet. Without it the game works and the lap board is switched off.
- `RPC_PROXY_BASE_URL`, `RPC_PROXY_TOKEN`, `RPC_PROXY_CHAINS` (optional outside Arc Studio): provisioned by Arc Studio for backend RPC access. The app itself does not read them.

## Controls

Left / Right (or A / D): steer. Up or Space: thruster. Down (or S, hold): reverse. On a phone, tilt the device like a steering wheel to steer, hold the screen for the thruster, tap the Nitro button when it appears, and use the Reverse button on the right. On a computer, N or Shift fires nitro.
