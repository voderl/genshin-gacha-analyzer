import '../../public/pools-v2.js';
import { getPoolName } from 'utils';
import { decode, encode } from 'utils/v1';
import * as XLSX from 'xlsx';
import { parseExcel, parseJson } from './index';
import { formatParsedData } from './parse';

function wish(gacha_type: string, second: number, name = '冷刃') {
  return { gacha_type, name, time: `2024-03-15 12:00:0${second}` };
}

test('集录祈愿单独计保底，分享后保留池子和抽卡顺序', () => {
  const list = [
    wish('301', 1),
    wish('500', 2),
    wish('400', 3, '迪卢克'),
    wish('500', 4, '迪卢克'),
    wish('500', 5),
  ];
  const data = parseJson({ list });
  expect(data.all).toHaveLength(5);
  expect(data.character.map((item) => item.pity)).toEqual([1, 2]);
  expect(data.chronicled.map((item) => item.pity)).toEqual([1, 2, 1]);
  expect(getPoolName('chronicled')).toBe('集录祈愿');
  expect(formatParsedData(decode(encode(data))).all).toMatchObject(
    data.all.map(({ key, poolType, date, pity }) => ({ key, poolType, date, pity })),
  );
});

test.each([
  ['角色活动祈愿', '集录祈愿'],
  ['Character Event', 'Chronicled Wish'],
  ['301', '500'],
])('读取 %s 和 %s 两个工作表时不重复计数', async (character, chronicled) => {
  const book = XLSX.utils.book_new();
  const rows =
    character === 'Character Event'
      ? [
          ['Name', 'Time', '⭐'],
          ['冷刃', '2024-03-15 12:00:00', '3'],
        ]
      : [
          ['时间', '名称'],
          ['2024-03-15 12:00:00', '冷刃'],
        ];
  for (const name of [character, chronicled]) {
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), name);
  }
  const data = await parseExcel(XLSX.write(book, { type: 'array', bookType: 'xlsx' }));
  expect(data.all).toHaveLength(2);
  expect(data.character).toHaveLength(1);
  expect(data.chronicled).toHaveLength(1);
});

test('旧版分享链接保留原有四个池子，集录祈愿为空', () => {
  const hash = 'wAF9AkgCEI:P2b2Z2XY:1';
  const data = formatParsedData(decode(hash));
  expect(data.all.map((item) => item.poolType)).toEqual([
    'character',
    'weapon',
    'novice',
    'permanent',
  ]);
  expect(data.chronicled).toEqual([]);
  expect(encode(data)).toBe(hash);
});
