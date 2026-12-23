'use strict';
// Porto Sole. Horizontal coordinates are metres, middle coordinate is altitude.
const Solar = {
  id: 'solar', night: false, eyebrow: 'PORTO SOLE', series: 'GRAND PRIX',
  heroTitle: ['SOLA', 'SPRINT'], label: 'Solar',
  title: 'Porto Sole', storageKey:'sola.porto.pb', iconSuffix:'-solar.svg', laps: 3, halfWidth: 7.4,
  path: [
    [124,17,44], [124,17,0], [120,16,-38], [96,13,-75],
    [94,10,-112], [72,9,-139], [29,10,-143], [-14,16,-115],
    [-45,19,-110], [-100,24,-132], [-136,23,-110], [-148,19,-69],
    [-120,14,-30], [-96,12,-4], [-105,11,30], [-136,12,70],
    [-124,13,114], [-86,11,136], [-45,9,119], [-8,11,86],
    [28,14,92], [74,18,136], [109,18,127], [124,17,87]
  ],
  scenery: {
    arcades: [0.063,0.082,0.184,0.31,0.323,0.336,0.558,0.722,0.834,0.91],
    village: [[.946,1],[0,.126],[.182,.235],[.293,.384],[.45,.49],[.595,.665],[.73,.795],[.873,.928]],
    beachfront: [[.238,.28],[.625,.659],[.923,.961]],
    lighthouse: [[.124,44],[.498,45],[.8,65]],
    bauhaus: [[.071,1,'square','#ef5734'],[.206,-1,'circle','#ffc326'],
      [.347,1,'triangle','#208f9a'],[.514,-1,'square','#ef5734'],
      [.692,1,'circle','#ffc326'],[.846,-1,'triangle','#208f9a']],
    flags: [.002,.015,.029,.045,.147,.31,.38,.55,.72,.87,.934,.95,.965,.98,.994],
    sea: -1, seed: 479
  },
  pickups: [.037,.151,.277,.406,.543,.683,.81,.94],
  pads: [[.111,-3.9],[.231,3.8],[.369,-4.5],[.501,4],[.65,-4.2],[.76,3.2],[.89,-4]],
  cuts: [[.16,.192,-1],[.39,.428,-1],[.628,.663,-1],[.865,.898,-1]],
  items: [
    {id:'boost',name:'Prism boost',color:'#ff6a30'},
    {id:'shield',name:'Glaze shield',color:'#31d9d4'},
    {id:'barrier',name:'Sand trap',color:'#ffbc27'},
    {id:'magnet',name:'Mag pull',color:'#53cfff'}
  ],
  drivers: [
    ['YOU','07','#ff531c','#fff7db','#ffbc13'],
    ['Mira','18','#00b9a2','#11474c','#ffead3'],
    ['Pip','42','#ffc215','#fff3c6','#0c7379'],
    ['Luca','63','#2573f3','#ffda49','#e5f5ff'],
    ['Indie','24','#9951d6','#fbeaff','#ff8ac2'],
    ['Nico','35','#83c819','#294444','#ffffda'],
    ['Kit','52','#ff508a','#fbffef','#803745'],
    ['Bo','81','#1a455a','#68f3ec','#fb6d30']
  ],
  colors: {
    asphalt:'#928c87', stone:'#ffefd2', wall:'#fff5e3', shadow:'#284c59',
    roofs:['#ed5731','#e39442','#079caa','#fc784a'],
    greens:['#328b6e','#13847b','#71ad60','#72a333'],
    wood:'#914834', water:'#058b9d', shoal:'#37c8c0', stripe:'#ef5434',
    summit:'#b3bb77', cliff:['#deb78c','#e3c9a7','#c7a781','#d6ae88'],
    sky:'#5fc9df', horizon:'#ffdfb5', sun:'#fff3da', mist:'#f6dcc1'
  },
  hud: {ink:'#103644',paper:'#fff7e6',hot:'#fa5326',gold:'#ffbf25',mint:'#41daca'},
  light: {sun:[.84,1,.54], power:2.55, ambient:1.88, fog:[78,380]},
  camera:{height:3.26, distance:6.55, fov:52, boostFov:6},
  effects:{smoke:'#fff5db',fire:'#ff8a15',spark:'#ffdc35',saturation:1.04}
};
