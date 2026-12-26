# Ding Ding & the Deep

Join Eleanor and Ding Ding the fox to bring 10 friends home. Dig tunnels, collect gems to unlock the elevator, and build them a home on an empty hill. After the last rescue, keep exploring and decorating your world.

## Play locally

From this folder, run `python -m http.server 5500`, then visit http://localhost:5500. From the repository root you can use `.\.venv\Scripts\python.exe -m http.server 5500 --directory eleanor-craft` instead. Use an HTTP server; directly opening the HTML file does not support the game's JavaScript modules.

A printable one-page guide is in `manual.html` and `manual.pdf`.

## Controls

- A/D or left/right: walk. Space: jump. Steering into a wall automatically digs a body-sized passage, with sparkles and undo. This works with the movement pad too; automatic exploration still leaves blocks intact. Each new tunnel segment and its falling changes can be undone.
- Build: choose a material and tap to place or replace a block. Mouse users can click/drag; 1–9 select materials.
- Tap something you placed again, with the same toy selected, to remove it. Undo brings it back.
- The tool button cycles pickaxe, stamp brush and free hands. Free hands never break anything. The bicycle always uses free hands; getting off returns the pickaxe.
- Prices apply below Level 1.
- Water pipes (5 stars each) join up on their own. Water enters any wet mouth and pours from every mouth at the same height or lower. Springs, stored rain and the ocean feed them, an open top catches rain, and a mouth in a pool drains it. The starting map has working pipes beside the cottage and on Levels 4 and 7.
- Sea friends: still water attracts animals by size. Ducks need 6 connected tiles, turtles 10, seahorses 20, jellyfish 24, octopuses 36 and dolphins 60. Whales and narwhals need 250, in practice the ocean. Penguins only live in pools on Level 7 and below. Meeting one pays 10 stars, and meeting all ten pays 100 more. The Friends tab shows the collection; the rules are in `sealife.js`.
- Sea animals never glow. Daylight, lanterns and depth light them like everything else. There is only ever one whale, one narwhal and one dolphin.
- Light and life: blue light in the dark grows crystals and brings crystal beetles, green grows ferns and geckos, pink grows blossoms and snails, purple grows toadstools and wakes bats, yellow brings moths. Blocks matter too: birds perch on leaves, mice like gold, butterflies visit plants, frogs sit beside water and bunnies live on the top level. Ten wild friends are collected in the backpack under Friends. The rules are in `wild.js`.
- Level light: lanterns that came with the mine take their level's color. Lanterns you place keep their own.
- Water: every pool has one flat level, even part-way up a tile. Pools fill and drain at a visible speed, tint what is under them, mirror what is above and catch light shafts where there is light. Eleanor floats with her shoulders at the waterline, and scuba gear goes on only once her head is under.
- Water sound and play: falls are louder and pan as Eleanor comes near, everything hushes when her head is under, caves drip, and tapping open water plays a note that climbs from left to right. Petals and the ball float on currents, fish dart away from splashes, rain dots open pools and bright mist holds a rainbow. The sounds are in `watersound.js`.
- The glade: Blocks placed above the grass join up by themselves: walls, roofs (a taller neighbor makes a lean-to), chimneys, arches, windows, bridges with rails, canopies on posts, stilts over water, moss and ivy. Putting something on top of a wall makes a terrace instead of a roof. These shapes are only drawn, so every tile can still be edited and undone. Each spot has its own soft note, windows light up at night and birds sit on the roofs. New games start with nothing built above the grass; saves from before this change keep their cottage. In the rain, friends shelter in rooms Eleanor has built on the hill. The rules are in `glade.js`.
- Collecting: every block Eleanor digs up goes in her bag, and so does anything she takes back. Placing uses the bag first (the toy shows ×3), then stars. This is the same on every level. Toys arrive in steps: gold, stone, ladder and door at the start; bed, wind fan and glass with Level 2; lantern and water with Level 3; colored lanterns with Level 4; the rest from rescued friends.
- Homes: a floor with a roof over it, held up on at least one side and 2 to 14 blocks wide, is a home. Doors are optional. One home's roof is the next one's floor, so homes stack into towers. Mom, Dad, Grace, Penelope, Grama, Banjo and Piper each move into one and slowly add a rug, curtains, a picture and party flags. The rules are in `houses.js`.
- Towers: there are three building sites on the hill. The first friend there lives on the ground and the next ones live on top. Friends put up their own sides and ladder, and dotted squares show where Eleanor's roof goes. Then each asks for one special thing and two more for around the house. Every present pays at least 50 stars, and never less than it cost.
- Doors: a door stands on a block and swings up like a hatch when somebody comes near. Tap a wall to cut a doorway, or tap just above a block.
- Magic doorways: glass right above a door or opening and a lantern beside it. Two of the same color are linked, and Eleanor can walk from one to the other. Lanterns also shine beams through glass and light up whole ladders. The rules are in `magic.js`.
- Rope: ladders and bridges are one toy, 2 stars a piece, from the start. Swipe up or down for a ladder, across for a bridge. A tap at the rim of a hole with a far side makes a bridge, a tap anywhere else a ladder. They join where they cross, and an older save's bridges move into the ladder pile.
- Rope bridge: spans a hole up to 12 blocks wide. People walk on it, and rain, water and light pass through.
- Stuck friends: a friend who can't reach the elevator with Eleanor beside them pushes one block aside, or adds a bridge or ladder, every few seconds.
- Walls Eleanor builds on Level 1 stay where she puts them, even when the blocks below are taken away.
- Underground: blocks Eleanor places anywhere in the mine join up the same way, so caves can hold roofs, arches, rooms and lit windows. A thin stack from floor to ceiling becomes a carved pillar. Blocks still cost stars below Level 1.
- Glass: takes the color of the lantern that lights it, builds clear domes where a roof would be, makes a greenhouse (plants under it stay damp and grow about a third faster) and throws rippling light into the room beside a pool. It still carries light a long way.
- Ladders: bolted on beside a wall, a swaying rope ladder over a drop, stairs when two stand side by side, and a hatch through a floor. Tap one at the edge of a drop and it unrolls to the ground, each rung at the usual price.
- Beds: one tap places a full bed when there is room. Stand near it and tap Sleep, or tap the bed with free hands. A roof, a light and a plant turn it into a four-poster. Stars are paid only after a real rest, not for every nap.
- Rain: tap the cloud on Level 1 to call a shower, or to stop it and get a rainbow. Every roof gathers the rain above it and passes it off its open edges, along a rain chain that shows the way even when dry. A lower roof underneath adds its own water, so stepped roofs make one big stream. Streams fill closed holes up to the grass, enter pipes from above, wind up wheels (which shine until the next shower), and water flowers; wildflowers sprout where they land. Each edge has its own soft note. Four rain goals (Pond, Steps, Light, Garden) pay 50 stars each, and all four keep a rainbow in the sky.
- The top level has no trees. Older saves lose the original ones, but keep any Eleanor built.
- Wishes: once home, Aunt Sumi wishes for a stable (a roof of 3 blocks, a lantern and a plant), Ivey for a pool of 8 water blocks with a flower planted in it, and Dada for a tree with 3 lanterns. A thought bubble shows the parts as pictures. A finished wish pays 100 stars once and the friend moves in; if it is taken apart they go back to the cottage. The rules are in `wishes.js`.
- Sleep: evening comes when Eleanor starts to get tired, after about 5 minutes. A moon button then takes her to bed from anywhere: a bed on the same level first, then the coziest one. A tap wakes her early. Overnight, plants grow and friends add something to their homes, and the morning message says what changed. A roof, a light and something pretty nearby earn 15 stars each. Nobody has to sleep: the sun comes back by itself after 3 minutes.
- Sleepy digging: once Eleanor is fully sleepy, every block takes one more hit until she sleeps or the sun comes back.
- Night: fireflies come out on the hill, and catching a falling star pays 25 stars.
- Bag: all lantern colors share one tile (tap it again for the next color). Goals and collections show what is found plus the next one to look for.
- Cypresses: a plant on grass or dirt within 2 tiles of a pond, under open sky, grows into a cypress up to 10 tiles tall. It stays a cypress if the pond is drained, birds perch on it, and three lanterns beside one grant Dada's wish.
- Cedars: a plant on grass or dirt, under open sky, with a stone block you placed within 2 tiles, grows into a wide cedar. A pond nearby makes a cypress instead. Cedars count as trees everywhere cypresses do, and both keep their height at night.
- Climbing: at the top of a ladder Eleanor pulls herself onto the next brick, level with it or one higher. On a free-standing ladder she stands on the top rung and can jump. Two ladders side by side are a staircase, and she walks up each flight. She steps down single blocks without falling.
- Wind: a fan (10 stars, from Level 2) blows up from a floor (26 blocks) or sideways from a wall (10 blocks), and rock or water stops it. Hold jump in the wind and the umbrella lifts Eleanor to the top, or carries her across a gap. Wind also lifts the ball and petals, and carries seeds from flowers beside it to new soil. Each spot is seeded once per visit and seeded flowers pay no stars. Outside, a light breeze nudges gliders and petals.
- Wind and its neighbours: wheels in a stream of wind spin and shine, glass and lanterns beside it chime one after another (higher ones ring higher) and flowers sway.
- Water: pipe, spring and waterfall are one toy, 5 stars a piece. A swipe lays pipe, and so does a tap beside a pipe. A tap on a floor makes a spring, a tap under a ceiling or in the air a waterfall.
- The sky: three blue sky gems float above the hill, and only the wind reaches them. Together they build the elevator up to cloud islands (`sky.js`). Puffs are bouncy rain clouds that shower the garden below, a harp plays as Eleanor walks through it, and five fallen stars light the Ding Ding constellation. Sky rows are negative and never saved; only gems and stars are.
- Sky whale: he sleeps beside the sky garden and dreams of a harp song, rain from three clouds and all five stars. Awake, he carries Eleanor around the whole world and waters the hill. The ride is `whaleAt` in `sky.js`.
- Ding Ding's nose: near a gem or chest a bubble shows over the fox. A tap sends Ding Ding through one-block gaps and soft ground to fetch it (`sniffPath` in `companion.js`).
- Support: nothing just hangs in the air. Blocks and loose bridge ends that touch nothing grow timber legs or stone arches to a floor within 8 tiles, hang on ropes or chains from a ceiling within 10, or get balloons. A long shelf on a wall gets a bracket. It is only a picture, so nothing falls or blocks the way (`supports.js`).
- Bridges take after what they join, when both ends are Eleanor's own blocks: a stone arch between stone, a truss between wood, a heart garland between pink bricks, a rainbow between glass, and rope for anything else. A lantern within 2 tiles hangs lights along it in its color, and a plant at an end winds along the rail (`planBridges`).
- Joints: where two materials meet, stone interlocks, wood gets a pegged beam, and one laid on another gets a ledge.
- Rooms furnish themselves: a closed room becomes a bedroom (a bed), bath house (water), honey kitchen (a hive), garden room (two plants), playroom (a wheel, slide or fan) or parlour (a lantern), with its own wallpaper and small things on bare walls and floors (`rooms.js`). A friend who lives there brings their own things.
- Build world: `?build` (or the purple button on the title card) opens a flat world of dirt and sky with every toy free, no elevator, no friends and no story. Buttons switch day, rain and ready-made examples (`examples.js`). It saves under its own key, so the story is never touched.
- Flying view: the screen rises with Eleanor while she glides, and on the hill it goes on past the top of the world to show more sky. Ding Ding rides along under her. A ladder tapped under a bridge ties itself to the planks and unrolls to the floor, and a bridge can anchor to a ladder.
- Gliding: hold jump (or up, or the jump button) on a drop of more than two blocks and Eleanor floats down under a leaf umbrella, a little faster sideways. Letting go folds it. It does not dig, and small hops are unchanged.
- Home button: below Level 1, the house picture beside the score takes Eleanor back to the top. It asks first, and she keeps everything.
- Garden: every plant grows by light, water, soil and headroom, and leans toward the light. Daylight or gold light grows sunflowers, green fern palms, pink peony trees, purple moonbells, blue crystal lilies, and a plant under water becomes a water lily. Plants droop in the dark but never die. The first giant of each kind pays 25 stars. The rules are in `garden.js`.
- Animals: `models.js` holds small faceted 3D models that turn as they move.
- Village: rescued friends sleep at night, chat, and build two terraces beside the hill, up to three blocks per rescue. They never build over your work.
- The ladder is available from the start.
- Waterfall: a stone spout that pours forever into a pool two tiles deep. A spring fills a basin to the brim.
- Elevator: a door that cannot be used yet is dark, chained and padlocked. The current door has one lamp per gem in the fare, and a barred hatch closes the shaft below until the fare is paid.
- Gems: only gems pay for the elevator; rescues and tasks earn stars. A missing gem can be bought for 500 stars by tapping the gem at the top left. (The code and saves still call them hearts.) Levels 1 to 4 need two gems and the rest need three. Each level holds one spare, except Level 1, and leftovers vanish once the fare is in hand.
- Water surface: connected water always settles at one flat level, even part-way up a tile or under a ledge. Separate pools can sit at different heights, like steps.
- Look: `glitch.js` puts the whole scene on one pixel grid, with a brief slip on pipe rides and big waves. Without WebGL the game still plays, just without that effect.
- Pipe rides: walk, swim, press down or press up into an open pipe end to zoom to the nearest other end with room to stand. Pipes never lead past a locked level, or into the ocean without the scuba gear.
- Water pushes: streams tug, waterfalls press down, and a burst pool sweeps Eleanor along. Streams are always slower than she swims, and nothing hurts her.
- Water master: four goals in the Build tab (pour, spin, bloom, honey) pay 50 stars each. All four make pipes and springs free. A wheel in running water shines like a lantern. Three blooms near a beehive fill it with honey; tap a dripping hive for 25 stars.
- Eleanor floats until she finds the scuba gear across the Level 4 pool. The ocean level does not open without it, by elevator or by digging. Saves that already reached the ocean can dive.
- Glass carries light about nine times farther than open air, so a row of it lights distant rooms.
- Lanterns come in yellow, pink, blue, green and purple. Each costs 100 stars and lights its surroundings in its own color. Its shape comes from its place: chain, wall bracket, street lamp, floating lantern or sky lantern. Lanterns side by side join into a chandelier that shines further, two within 7 tiles share a string of lights, and colors mix where they meet.
- A bouncy brick costs 10 stars. A friend's first sample is free and says Gift.
- Bouncing on a pink or heart brick earns 10 stars, once per brick until Eleanor lands somewhere else.
- Music plays under the sounds and changes with depth. Rescued friends join the band, adding shaker, harmony, sparkles and claps. Riding the bike speeds it up. The note button in settings turns off only the music.
- The ? button (top right) shows the story and basic controls again.
- The top-right buttons start over (it asks first and keeps one backup), turn sound on and off, and show the story.
- Walking climbs single blocks that have open space above. Taller rock is dug.
- A spring fills its hole to the brim. Trees and open meadow do not hold water above the grass.
- Dig button or right-click/drag: remove blocks and furniture.
- Room: tap underground to create a furnished bedroom with doorways. Existing elevator rails are preserved.
- Look: drag to pan. Two fingers pan and pinch to zoom without placing blocks.
- S or down: dig straight down. W or up: jump, or hold it at the bottom of a narrow shaft to build a ladder and climb out. Rungs come from the bag, then cost 2 stars, and are free when Eleanor has neither. Existing elevator rails remain intact. Ladders save with the world and each new segment can be undone.
- Surface / Underground: travel to an available space near that level.
- Shift+drag or middle-button drag also pans. Move to follow Eleanor again.
- +/−: zoom. Ctrl/Cmd+Z or Undo: undo the last building stroke.
- Drag the movement pad left/right to walk and dig, or up/down to build a ladder and climb. Keyboard Space still jumps.
- The bottom-right picture opens the toy drawer. Choosing a material or a tool closes it. Travel, day/night, zoom, fullscreen, and backups are in the top-right menu.
- The footprints button toggles automatic exploration. The character walks, attempts small jumps, turns at walls, and rides connected elevators to available landings. Manual movement immediately turns it off; menus pause it. Exploration never places or removes blocks, and editing/panning keeps the camera where you left it.
- The play interface uses pictures only; controls retain screen-reader labels.
- The fullscreen button uses the browser Fullscreen API where supported. On iPad, use Safari's Share menu → Add to Home Screen and enable Open as Web App when offered. Safe-area padding and portrait/landscape layouts are included.

## A world that responds

Loose earth, beds, and plants fall into empty spaces after an edit. Timber, stone, glass, and brick stay fixed for forgiving construction. Falling blocks do not enter Eleanor's occupied space. Lantern light spreads through connected open spaces and stops at solid walls; digging a doorway lets the light through. Removing a lantern updates the light immediately after the edit. Undo restores both the original edit and all resulting falling changes as one action. Sparkles, drifting clouds, a rainbow, decorate the world; reduced-motion preferences disable decorative motion.

## Preview on an iPad over Wi-Fi

On the computer, serve only this game folder on the local network:

```powershell
.\.venv\Scripts\python.exe -m http.server 5501 --bind 0.0.0.0 --directory eleanor-craft
```

On an iPad connected to the same Wi-Fi, visit `http://<computer-local-IP>:5501`. Keep the computer and server running. Localhost on the iPad refers to the iPad itself. If the connection is blocked, check the computer's firewall and whether the Wi-Fi isolates devices. This preview server does not publish the game to the internet.

Progress saves to local storage for this browser and origin. Export/import JSON backups to move worlds between browsers or domains. Clearing browser data deletes the browser save. There are no accounts, multiplayer, or server saves.

## Put it on your website

Upload `index.html`, `style.css`, `game.js`, `world.js`, `simulation.js`, `wander.js`, `companion.js`, `music.js`, `watersound.js`, `sealife.js`, `wild.js`, `garden.js`, `glade.js`, `houses.js`, `ladders.js`, `lanterns.js`, `wind.js`, `sky.js`, `supports.js`, `rooms.js`, `examples.js`, `magic.js`, `rain.js`, `wishes.js`, `models.js`, `glitch.js`, `icon.png`, `manual.html`, `manual.png`, `manual.pdf`, and `favicon.ico` together to any static host or a subdirectory on your website. No build, API keys, or backend is required. Relative asset paths support hosting under a private-looking URL of your choice. The page requests search engines not to index it; a hidden URL is not access control. For actual restricted access, configure password protection or authentication with your hosting provider. 

The game has no external dependencies.

## Verify

Run `npm test` with Node.js installed. Tests cover starter-world connectivity, collisions, imports, save round trips, falling blocks, player protection, lighting through doorways, magic rooms, undo transactions, and exploration decisions. Tablet layouts and touch gestures can be checked with browser touch emulation; this does not replace testing on physical iPad Safari.

## Ding Ding

Ding Ding is a blushy fox who follows Eleanor along her recent path, including jumps and elevator rides. The fox keeps a small following distance, catches up after travel, and returns safely if building blocks its route. Eleanor has larger eyes with highlights, a gentle blink, and rosy cheeks. Decorative blinking and tail movement respect reduced-motion settings.
