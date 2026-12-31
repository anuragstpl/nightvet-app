'use strict';
/* The chai town: six places on a 3 x 2 grid with the main road across the middle and two lanes between the columns.
   The stall starts in Neem Tree Lane (the nearest corner) and moves out across town. The page opens with the town
   drawing itself and hands over to explore; the game's town screen frames it in a small window and labels the
   places itself. */
const SCENE = {
  title: 'Chai town',
  autoplay: 'build',
  ink: 0.85, grade: { chroma: 1.25, deep: 0.15 },
  strictProps: true, slotChain: true, poseAtlas: true, lightRes: 0.5, maxCanvas: 2400,
  frames: 720, hold: 718, fade: [695, 24],
  wide: { z: 1.07, cx: 960, cy: 548 },
  shots: [
    { a: 0, z: 1.07, cx: 960, cy: 548, name: 'build' },
    { a: 150, z: 3.4, cx: 1106, cy: 815, name: 'lane' },
    { a: 240, z: 8.5, cx: 1124, cy: 805, name: 'cart' },
    { a: 320, z: 3.4, cx: 814, cy: 660, name: 'college' },
    { a: 400, z: 3.4, cx: 1398, cy: 660, name: 'station' },
    { a: 480, z: 3.4, cx: 1106, cy: 500, name: 'market' },
    { a: 560, z: 3.4, cx: 522, cy: 505, name: 'ghats' },
    { a: 630, z: 3.0, cx: 814, cy: 330, name: 'office' },
    { a: 680, z: 1.07, cx: 960, cy: 548, name: 'wide' },
  ],
  boil: [0, 2, 5, 1, 4, 3, 0, 2, 5],
  visit: ['lane', 'college', 'station', 'market', 'ghats', 'office'],
  dive: { lane: 'cart' },
  bounds: { z: [1.0, 10], cx: [300, 1620], cy: [200, 960] },
};
