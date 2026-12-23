'use strict';
// Colline 74 — 1970s European Countryside Risograph Grand Prix.
const Riso = {
  id: 'riso',
  night: false,
  riso: true,
  title: 'Colline 74',
  eyebrow: 'COLLINE 74',
  series: 'GRAND PRIX',
  heroTitle: ['RISO', 'GRAND PRIX'],
  label: 'Riso',
  storageKey: 'sola.riso.pb',
  iconSuffix: '-riso.svg',
  laps: 3,
  halfWidth: 7.4,
  path: [
    [124,17,44], [124,17,0], [120,16,-38], [96,13,-75],
    [94,10,-112], [72,9,-139], [29,10,-143], [-14,16,-115],
    [-45,19,-110], [-100,24,-132], [-136,23,-110], [-148,19,-69],
    [-120,14,-30], [-96,12,-4], [-105,11,30], [-136,12,70],
    [-124,13,114], [-86,11,136], [-45,9,119], [-8,11,86],
    [28,14,92], [74,18,136], [109,18,127], [124,17,87]
  ],
  scenery: {
    bridges: [.084, .325, .615, .865],
    tents: [
      [.028, -1, '#E63B2E'], [.052, -1, '#1E4E79'], [.142, 1, '#F2A900'],
      [.248, -1, '#E63B2E'], [.365, -1, '#1E4E79'], [.488, 1, '#E63B2E'],
      [.575, -1, '#F2A900'], [.715, 1, '#1E4E79'], [.812, -1, '#E63B2E'],
      [.935, -1, '#1E4E79'], [.962, 1, '#E63B2E']
    ],
    boards: [
      [.062, 1, '74', '#E63B2E'], [.182, -1, '01', '#1E4E79'],
      [.302, 1, '02', '#F2A900'], [.445, -1, '74', '#E63B2E'],
      [.562, 1, '03', '#1E4E79'], [.688, -1, '74', '#F2A900'],
      [.835, 1, '01', '#E63B2E'], [.918, -1, '74', '#1E4E79']
    ],
    flags: [.004, .019, .042, .124, .275, .418, .545, .695, .822, .952, .978],
    groundY: 1,
    seed: 1974
  },
  pickups: [.037,.151,.277,.406,.543,.683,.81,.94],
  pads: [[.111,-3.9],[.231,3.8],[.369,-4.5],[.501,4],[.65,-4.2],[.76,3.2],[.89,-4]],
  cuts: [[.16,.192,-1],[.39,.428,-1],[.628,.663,-1],[.865,.898,-1]],
  items: [
    {id:'boost',name:'Overprint turbo',color:'#E63B2E'},
    {id:'shield',name:'Spring bumper',color:'#1E4E79'},
    {id:'barrier',name:'Ink splash',color:'#1C1B1A'},
    {id:'magnet',name:'Draft tow',color:'#F2A900'}
  ],
  drivers: [
    ['YOU','7','#E63B2E','#F6EFE0','#F6EFE0'],
    ['Marco','14','#4B8B6F','#F6EFE0','#F2A900'],
    ['Claire','22','#1E4E79','#F6EFE0','#F6EFE0'],
    ['Bruno','31','#F2A900','#1C1B1A','#E63B2E'],
    ['Hanna','45','#F6EFE0','#1E4E79','#E63B2E'],
    ['Tomas','58','#C85A32','#F6EFE0','#F2A900'],
    ['Aline','64','#2E797A','#F6EFE0','#F6EFE0'],
    ['Gino','79','#3C4043','#F2A900','#F6EFE0']
  ],
  colors: {
    paper:'#F6EFE0', ink:'#1C1B1A', vermilion:'#E63B2E',
    blue:'#1E4E79', ochre:'#F2A900', pine:'#4B8B6F',
    asphalt:'#6C6860', stone:'#D5C6A8', wall:'#C8B48E', shadow:'#1C1B1A',
    greens:['#4B8B6F','#3D785E','#639A74','#31644E'],
    wood:'#7D573A', stripe:'#E63B2E',
    sky:'#6B99B8', horizon:'#F6EFE0', sun:'#F6EFE0', mist:'#EAE2CE'
  },
  hud: {
    ink:'#1C1B1A', paper:'#F6EFE0', hot:'#E63B2E',
    gold:'#F2A900', mint:'#4B8B6F', blue:'#1E4E79'
  },
  light: {
    sun:[.72, 1, .48], power:2.25, ambient:2.05, fog:[92, 410],
    skyLight:'#FAF3E3', groundLight:'#708B73'
  },
  camera: {height:3.26, distance:6.55, fov:52, boostFov:6},
  effects: {smoke:'#F6EFE0', fire:'#E63B2E', spark:'#F2A900', saturation:1.02}
};
