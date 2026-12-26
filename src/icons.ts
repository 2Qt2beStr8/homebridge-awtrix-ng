import type { Reading } from './format.js';

/** Colors of the drawings below. A dot is an LED that stays dark. */
const COLORS: Record<string, string> = {
  W: 'FFFFFF', S: '9AA3B2', D: '4A5160', R: 'FF3B30', O: 'FF9500', Y: 'FFD60A', B: '2F7BFF', C: '4DD2FF', G: '3DDC68', N: 'B06A2C',
};

/** Icons of 8 x 8 LEDs. They are sent with the page, so nothing has to be installed on the clock. */
const DRAWINGS = {
  thermometer: ['...SS...', '..S..S..', '..SR.S..', '..SR.S..', '..SRRS..', '.SRRRRS.', '.SRRRRS.', '..SSSS..'],
  drop: ['...C....', '...CC...', '..CCC...', '..CCCC..', '.CCCCCC.', '.CWCCCC.', '.CCWCCC.', '..CCCC..'],
  'door-closed': ['.NNNNNN.', '.NOOOON.', '.NOOOON.', '.NOOOON.', '.NOOYON.', '.NOOOON.', '.NOOOON.', '.NOOOON.'],
  'door-open': ['.NNNNNN.', '.NOO..N.', '.NOOO.N.', '.NOOO.N.', '.NOYO.N.', '.NOOO.N.', '.NOOO.N.', '..OOO.N.'],
  'lock-closed': ['..SSSS..', '.S....S.', '.S....S.', 'YYYYYYYY', 'YYYDDYYY', 'YYYDDYYY', 'YYYYYYYY', 'YYYYYYYY'],
  'lock-open': ['....SSSS', '...S....', '...S....', 'YYYYYY..', 'YYDDYY..', 'YYDDYY..', 'YYYYYY..', 'YYYYYY..'],
  'light-on': ['..YYYY..', '.YYYYYY.', '.YWYYYY.', '.YWYYYY.', '..YYYY..', '...YY...', '..SSSS..', '...SS...'],
  'light-off': ['..DDDD..', '.D....D.', '.D....D.', '.D....D.', '..D..D..', '...DD...', '..SSSS..', '...SS...'],
  sun: ['Y..YY..Y', '.Y....Y.', '..YYYY..', 'Y.YYYY.Y', 'Y.YYYY.Y', '..YYYY..', '.Y....Y.', 'Y..YY..Y'],
  power: ['...GG...', '.G.GG.G.', 'G..GG..G', 'G..GG..G', 'G......G', 'G......G', '.G....G.', '..GGGG..'],
  'power-off': ['...DD...', '.D.DD.D.', 'D..DD..D', 'D..DD..D', 'D......D', 'D......D', '.D....D.', '..DDDD..'],
  plug: ['..S..S..', '..S..S..', '.WWWWWW.', '.WWWWWW.', '.WWWWWW.', '..WWWW..', '...WW...', '...SS...'],
  energy: ['....YY..', '...YY...', '..YY....', '.YYYYYY.', '....YY..', '...YY...', '..YY....', '..Y.....'],
  'battery-full': ['..SSSS..', '.SSSSSS.', '.SGGGGS.', '.SGGGGS.', '.SGGGGS.', '.SGGGGS.', '.SGGGGS.', '.SSSSSS.'],
  'battery-half': ['..SSSS..', '.SSSSSS.', '.S....S.', '.S....S.', '.SYYYYS.', '.SYYYYS.', '.SYYYYS.', '.SSSSSS.'],
  'battery-low': ['..SSSS..', '.SSSSSS.', '.S....S.', '.S....S.', '.S....S.', '.S....S.', '.SRRRRS.', '.SSSSSS.'],
  person: ['...WW...', '..WWWW..', '...WW...', '.BBBBBB.', 'B.BBBB.B', '..BBBB..', '..B..B..', '..B..B..'],
  'person-away': ['...DD...', '..D..D..', '...DD...', '.DDDDDD.', 'D.D..D.D', '..D..D..', '..D..D..', '..D..D..'],
  flame: ['...R....', '...RR...', '.R.RRR..', '.RRROR..', 'RROOORR.', 'RROYORR.', 'RROYYOR.', '.RRYYR..'],
  snowflake: ['...CC...', '.C.CC.C.', '..CCCC..', 'CCCWWCCC', 'CCCWWCCC', '..CCCC..', '.C.CC.C.', '...CC...'],
  fan: ['.CC..C..', '.CCC.CC.', '..CC.CC.', '...WWC..', '..CWW...', '.CC.CC..', '.CC.CCC.', '..C..CC.'],
  blind: ['SSSSSSSS', 'WWWWWWWW', 'S......S', 'WWWWWWWW', 'S......S', 'WWWWWWWW', 'S......S', '...SS...'],
  air: ['........', '..WWW...', '.WWWWWW.', 'WWWWWWWW', '........', '.S.S.S..', '..S.S.S.', '.S.S.S..'],
  rain: ['..WWW...', '.WWWWWW.', 'WWWWWWWW', 'WWWWWWWW', '........', '.B..B..B', 'B..B..B.', '........'],
  gauge: ['..SSSS..', '.S....S.', 'S....R.S', 'S...R..S', 'S..WW..S', 'S..WW..S', '.S....S.', '........'],
  hourglass: ['SSSSSSSS', '.S.YY.S.', '..SYYS..', '...SS...', '...SS...', '..S.YS..', '.S.YY.S.', 'SSSSSSSS'],
  shield: ['BBBBBBBB', 'BWWWWWWB', 'BWBBBBWB', 'BWBWWBWB', 'BWBWWBWB', '.BWBBWB.', '..BWWB..', '...BB...'],
  warning: ['...YY...', '...YY...', '..YDDY..', '..YDDY..', '.YYDDYY.', '.YYYYYY.', 'YYYDDYYY', 'YYYYYYYY'],
  ok: ['........', '.......G', '......GG', 'G....GG.', 'GG..GG..', '.GGGG...', '..GG....', '........'],
  bell: ['...YY...', '..YYYY..', '.YYYYYY.', '.YWYYYY.', '.YWYYYY.', '.YYYYYY.', 'YYYYYYYY', '...OO...'],
  mail: ['........', 'WWWWWWWW', 'WSWWWWSW', 'WWSWWSWW', 'WWWSSWWW', 'WWWWWWWW', 'WWWWWWWW', '........'],
  washer: ['WWWWWWWW', 'WGWWWSSW', 'WWWWWWWW', 'WWBBBBWW', 'WBCCCCBW', 'WBCCCCBW', 'WWBBBBWW', 'WWWWWWWW'],
  heart: ['........', '.RR..RR.', 'RWRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..', '...RR...', '........'],
  home: ['...OO...', '..OOOO..', '.OOOOOO.', 'OOOOOOOO', '.WWWWWW.', '.WWNNWW.', '.WWNNWW.', '.WWNNWW.'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof DRAWINGS;

export const ICON_NAMES = Object.keys(DRAWINGS) as IconName[];

export function isIconName(name: string): name is IconName {
  return Object.hasOwn(DRAWINGS, name);
}

/** A GIF with a palette of 16 colors. Clear codes keep every code at 5 bits, so the pixels need no real compression. */
function toGif(rows: readonly string[]): Buffer {
  const letters = Object.keys(COLORS);
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const palette = Buffer.alloc(16 * 3);
  letters.forEach((letter, index) => palette.write(COLORS[letter] ?? '', (index + 1) * 3, 'hex'));

  const CLEAR = 16;
  const END = 17;
  const codes: number[] = [];
  [...rows.join('')].forEach((letter, index) => {
    // After 14 new entries of the table, the codes would grow to 6 bits.
    if (index % 14 === 0) {
      codes.push(CLEAR);
    }
    codes.push(letters.indexOf(letter) + 1);
  });
  codes.push(END);
  const data = Buffer.alloc(Math.ceil(codes.length * 5 / 8));
  codes.forEach((code, index) => {
    for (let bit = 0; bit < 5; bit += 1) {
      const position = index * 5 + bit;
      data[position >> 3] = (data[position >> 3] ?? 0) | (((code >> bit) & 1) << (position & 7));
    }
  });

  return Buffer.concat([
    Buffer.from('GIF89a'),
    Buffer.from([width, 0, height, 0, 0xB3, 0, 0]),
    palette,
    Buffer.from([0x2C, 0, 0, 0, 0, width, 0, height, 0, 0, 4, data.length]),
    data,
    Buffer.from([0, 0x3B]),
  ]);
}

const images = new Map<IconName, string>();

/** The icon in the form in which it is sent to the clock. */
export function iconImage(name: IconName): string {
  let image = images.get(name);
  if (!image) {
    image = `data:image/gif;base64,${toGif(DRAWINGS[name]).toString('base64')}`;
    images.set(name, image);
  }
  return image;
}

function battery(level: number): IconName {
  return level > 60 ? 'battery-full' : level > 20 ? 'battery-half' : 'battery-low';
}

/** Whether something is on depends on what it is: a lamp, an outlet or something else. */
function switched(service: string, on: boolean): IconName {
  switch (service) {
    case 'Lightbulb':
      return on ? 'light-on' : 'light-off';
    case 'Fan':
    case 'Fanv2':
    case 'AirPurifier':
      return 'fan';
    case 'Valve':
    case 'IrrigationSystem':
    case 'Faucet':
    case 'HumidifierDehumidifier':
      return 'drop';
    default:
      return on ? 'power' : 'power-off';
  }
}

/** The icon that fits a value. It changes with the value, for example for a door. */
export function iconFor({ type, service, value }: Reading): IconName {
  const number = Number(value);
  const on = number > 0;
  switch (type) {
    case 'On':
    case 'Active':
    case 'InUse':
      return switched(service, on);
    case 'Brightness':
      return on ? 'light-on' : 'light-off';
    case 'OutletInUse':
      return 'plug';
    case 'ContactSensorState':
      return on ? 'door-open' : 'door-closed';
    case 'CurrentDoorState':
    case 'TargetDoorState':
      return number === 1 ? 'door-closed' : 'door-open';
    case 'LockCurrentState':
    case 'LockTargetState':
      return number === 1 ? 'lock-closed' : 'lock-open';
    case 'MotionDetected':
    case 'OccupancyDetected':
      return on ? 'person' : 'person-away';
    case 'LeakDetected':
      return on ? 'warning' : 'drop';
    case 'SmokeDetected':
      return on ? 'flame' : 'ok';
    case 'CarbonMonoxideDetected':
    case 'CarbonDioxideDetected':
    case 'FilterChangeIndication':
      return on ? 'warning' : 'ok';
    case 'BatteryLevel':
      return battery(number);
    case 'StatusLowBattery':
      return on ? 'battery-low' : 'battery-full';
    case 'ChargingState':
      return 'energy';
    case 'CurrentHeatingCoolingState':
    case 'TargetHeatingCoolingState':
      return ['power-off', 'flame', 'snowflake', 'thermometer'][number] as IconName | undefined ?? 'thermometer';
    case 'CurrentHeaterCoolerState':
      return ['power-off', 'thermometer', 'flame', 'snowflake'][number] as IconName | undefined ?? 'thermometer';
    case 'CurrentAmbientLightLevel':
      return 'sun';
    case 'RotationSpeed':
      return 'fan';
    case 'CurrentPosition':
    case 'TargetPosition':
      return service === 'WindowCovering' ? 'blind' : on ? 'door-open' : 'door-closed';
    case 'RemainingDuration':
    case 'SetDuration':
      return 'hourglass';
    case 'SecuritySystemCurrentState':
    case 'SecuritySystemTargetState':
      return number === 4 ? 'warning' : 'shield';
    case 'AirPressure':
      return 'gauge';
    default:
      break;
  }
  if (/Temperature|DewPoint/.test(type)) {
    return 'thermometer';
  }
  if (/Humidity|Water/.test(type)) {
    return 'drop';
  }
  if (/Consumption|Voltage|ElectricCurrent/.test(type)) {
    return 'energy';
  }
  if (/Carbon|Density|AirQuality|Ozone|VOC/.test(type)) {
    return 'air';
  }
  if (/Rain|Snow|Condition|Clouds/.test(type)) {
    return 'rain';
  }
  return 'home';
}
