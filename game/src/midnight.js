'use strict';
// Sector 09 — Midnight Telemetry elevated night test circuit.
const Midnight = {
  id: 'midnight',
  night: true,
  title: 'Sector 09',
  eyebrow: 'SECTOR 09',
  series: 'TELEMETRY',
  heroTitle: ['MIDNIGHT', 'TELEMETRY'],
  label: 'Midnight',
  storageKey: 'sola.midnight.pb',
  iconSuffix: '-midnight.svg',
  laps: 3,
  halfWidth: 7.4,
  path: [
    [124,23,44], [124,23,0], [120,22,-38], [96,19,-75],
    [94,16,-112], [72,15,-139], [29,16,-143], [-14,22,-115],
    [-45,25,-110], [-100,30,-132], [-136,29,-110], [-148,25,-69],
    [-120,20,-30], [-96,18,-4], [-105,17,30], [-136,18,70],
    [-124,19,114], [-86,17,136], [-45,15,119], [-8,17,86],
    [28,20,92], [74,24,136], [109,24,127], [124,23,87]
  ],
  scenery: {
    gantries: [
      .032, .084, .138, .195, .252, .310, .368, .426, .484,
      .542, .600, .658, .716, .774, .832, .890, .942, .974
    ],
    pylons: [
      [.062, -1], [.165, 1], [.285, -1], [.402, 1],
      [.518, -1], [.635, 1], [.748, -1], [.862, 1]
    ],
    gridY: -2,
    seed: 907
  },
  pickups: [.037,.151,.277,.406,.543,.683,.81,.94],
  pads: [[.111,-3.9],[.231,3.8],[.369,-4.5],[.501,4],[.65,-4.2],[.76,3.2],[.89,-4]],
  cuts: [[.16,.192,-1],[.39,.428,-1],[.628,.663,-1],[.865,.898,-1]],
  items: [
    {id:'boost',name:'Overclock',color:'#CCFF00'},
    {id:'shield',name:'Phase shield',color:'#00F0FF'},
    {id:'barrier',name:'EMP pylon',color:'#FF2A6D'},
    {id:'magnet',name:'Signal lock',color:'#00F0FF'}
  ],
  drivers: [
    ['YOU','07','#182336','#0E1624','#CCFF00'],
    ['Vex','18','#1B1F32','#0E1624','#FF2A6D'],
    ['Kira','42','#172336','#0E1624','#00F0FF'],
    ['Juno','63','#1F1D36','#0E1624','#A855F7'],
    ['Sora','24','#1C2433','#0E1624','#FF9F1C'],
    ['Nyx','35','#162636','#0E1624','#38BDF8'],
    ['Ryu','52','#231C30','#0E1624','#FB7185'],
    ['Zed','81','#172834','#0E1624','#2DD4BF']
  ],
  colors: {
    asphalt:'#152036', lane:'#111A2D', deck:'#0D1525', rail:'#1D2E4B',
    stone:'#101A2C', wall:'#18263F', shadow:'#090D16',
    cyan:'#00F0FF', cyanDim:'#0B6980', lime:'#CCFF00',
    magenta:'#FF2A6D', frost:'#E6F1FF',
    sky:'#090D16', horizon:'#12233F', sun:'#96C2FF', mist:'#090D16'
  },
  hud: {
    ink:'#090D16', paper:'#0E1729', hot:'#00F0FF',
    gold:'#CCFF00', mint:'#00F0FF', warn:'#FF2A6D', frost:'#E6F1FF'
  },
  light: {
    sun:[.48, 1, -.36], power:1.45, ambient:1.15, fog:[76, 360],
    skyLight:'#385D90', groundLight:'#090D16'
  },
  camera: {height:3.26, distance:6.55, fov:52, boostFov:6},
  effects: {smoke:'#1E3A54', fire:'#CCFF00', spark:'#00F0FF', saturation:1.06}
};
