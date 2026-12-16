import type { LevelDefinition, LevelId } from '../types/game';

export const levels: LevelDefinition[] = [
  {
    id: 'level-1', index: 1, name: 'Thành phố chuyển mình', subtitle: 'Từ mái nhà truyền thống đến đô thị hiện đại',
    backgroundKey: 'level-1-bg', accent: 0xfbbf24, accentCss: '#fbbf24', worldWidth: 2600,
    spawn: { x: 130, y: 690 }, terminal: { x: 390, y: 695 }, checkpoint: { x: 1390, y: 724 }, portal: { x: 2460, y: 690 },
    platforms: [
      { x: 0, y: 780, width: 2600 }, { x: 690, y: 665, width: 250 }, { x: 1050, y: 625, width: 260 },
      { x: 1510, y: 665, width: 290 }, { x: 1940, y: 610, width: 280 },
    ],
    capsuleSpawns: [{ x: 620, y: 725 }, { x: 1110, y: 565 }, { x: 1630, y: 605 }],
    questionIds: ['l1-q1', 'l1-q2', 'l1-q3'],
    summary: 'Gia đình Việt Nam chuyển từ mô hình truyền thống sang gia đình hạt nhân quy mô nhỏ. Biến đổi này tăng bình đẳng và riêng tư, đồng thời đặt ra yêu cầu gìn giữ kết nối và giá trị tốt đẹp.',
    musicNotes: [130.81, 164.81, 196, 220, 196, 164.81],
  },
  {
    id: 'level-2', index: 2, name: 'Phòng thí nghiệm sự sống', subtitle: 'Bốn chức năng trong một hệ sinh thái gia đình',
    backgroundKey: 'station-bg', accent: 0x22d3ee, accentCss: '#22d3ee', worldWidth: 2700,
    spawn: { x: 120, y: 690 }, terminal: { x: 420, y: 695 }, checkpoint: { x: 1480, y: 724 }, portal: { x: 2550, y: 690 },
    platforms: [
      { x: 0, y: 780, width: 2700 }, { x: 703, y: 660, width: 272 }, { x: 1090, y: 598, width: 300 },
      { x: 1670, y: 663, width: 395 }, { x: 2130, y: 585, width: 260 },
    ],
    movingPlatforms: [
      { x: 980, y: 700, width: 170, axis: 'y', distance: 75, duration: 2300 },
      { x: 1980, y: 690, width: 170, axis: 'x', distance: 100, duration: 2800 },
    ],
    barriers: [{ x: 660, y: 716 }, { x: 1580, y: 716 }],
    capsuleSpawns: [{ x: 820, y: 590 }, { x: 1240, y: 530 }, { x: 2210, y: 515 }],
    questionIds: ['l2-q1', 'l2-q2', 'l2-q3', 'l2-q4'],
    summary: 'Bốn chức năng gia đình cùng biến đổi: sinh con chủ động; kinh tế hướng ra thị trường; giáo dục kết hợp đạo đức với tri thức hiện đại; tình cảm và hạnh phúc cá nhân được coi trọng.',
    musicNotes: [110, 138.59, 164.81, 220, 185, 138.59],
  },
  {
    id: 'level-3', index: 3, name: 'Khu phố kết nối', subtitle: 'Xây cầu giữa những mối quan hệ',
    backgroundKey: 'level-3-bg', accent: 0xc084fc, accentCss: '#c084fc', worldWidth: 2700,
    spawn: { x: 120, y: 690 }, terminal: { x: 430, y: 695 }, checkpoint: { x: 1630, y: 724 }, portal: { x: 2550, y: 690 },
    platforms: [
      { x: 0, y: 780, width: 1300 }, { x: 1430, y: 780, width: 1270 },
      { x: 650, y: 670, width: 230 }, { x: 980, y: 585, width: 250 },
      { x: 1320, y: 525, width: 240 }, { x: 1690, y: 585, width: 260 }, { x: 2070, y: 665, width: 260 },
      { x: 2320, y: 555, width: 220 },
    ],
    movingPlatforms: [{ x: 1570, y: 690, width: 160, axis: 'y', distance: 85, duration: 2600 }],
    capsuleSpawns: [{ x: 760, y: 610 }, { x: 1440, y: 465 }, { x: 2180, y: 605 }],
    questionIds: ['l3-q1', 'l3-q2', 'l3-q3'],
    summary: 'Quan hệ gia đình hiện đại đa dạng hơn về vai trò lãnh đạo và quyền quyết định. Bình đẳng, chia sẻ và hài hòa lợi ích giữa các thế hệ là nền tảng kết nối.',
    musicNotes: [123.47, 155.56, 185, 233.08, 207.65, 155.56],
  },
  {
    id: 'level-4', index: 4, name: 'Thành phố tương lai', subtitle: 'Khôi phục Lò phản ứng Tri thức',
    backgroundKey: 'level-4-bg', accent: 0x34d399, accentCss: '#34d399', worldWidth: 2800,
    spawn: { x: 120, y: 690 }, terminal: { x: 480, y: 695 }, checkpoint: { x: 1550, y: 724 }, portal: { x: 2640, y: 690 },
    platforms: [
      { x: 0, y: 780, width: 2800 }, { x: 675, y: 668, width: 350 }, { x: 1110, y: 570, width: 270 },
      { x: 1500, y: 668, width: 340 }, { x: 1940, y: 565, width: 280 }, { x: 2300, y: 668, width: 240 },
    ],
    movingPlatforms: [{ x: 1390, y: 700, width: 150, axis: 'x', distance: 95, duration: 2400 }],
    capsuleSpawns: [{ x: 830, y: 608 }, { x: 1240, y: 510 }, { x: 2070, y: 505 }],
    questionIds: ['l4-q1', 'l4-q2', 'l4-q3', 'l4-q4'],
    summary: 'Phát triển gia đình cần sự lãnh đạo và nhận thức xã hội, nền tảng kinh tế vững, kết hợp truyền thống với tiến bộ, và phong trào gia đình văn hóa thực chất.',
    musicNotes: [146.83, 185, 220, 293.66, 246.94, 185],
  },
];

export const levelsById = new Map<LevelId, LevelDefinition>(levels.map((level) => [level.id, level]));

export function nextLevelId(id: LevelId): LevelId | null {
  const level = levelsById.get(id);
  return level && level.index < levels.length ? levels[level.index].id : null;
}
