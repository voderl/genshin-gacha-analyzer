import '../../../public/pools-v2.js';
import { baseParseJson } from 'parser/parse';
import { jsonSourceList } from 'parser/source';
import { decode, encode } from './index';

function wishes(gacha_type: string, count: number, second = 0) {
  return Array.from({ length: count }, () => ({
    gacha_type,
    time: `2024-03-15 12:00:0${second}`,
    name: '冷刃',
  }));
}

function share(list: ReturnType<typeof wishes>) {
  const data = baseParseJson({ list }, jsonSourceList);
  if (typeof data === 'string') throw new Error(data);
  return decode(encode(data));
}

test.each([2, 9, 10, 11, 12, 19])('同一秒有 %i 条记录时保留后续记录的时间', (count) => {
  const result = share([...wishes('301', count), ...wishes('301', 1, 1)]);
  expect(result.character).toHaveLength(count + 1);
  expect(result.character[count].date - result.character[0].date).toBe(1000);
});

test('同一秒的十条记录分属不同池子时保留各自的池子', () => {
  const result = share([...wishes('301', 6), ...wishes('302', 4)]);
  expect(result.character).toHaveLength(6);
  expect(result.weapon).toHaveLength(4);
});

test('只有两条同秒记录时，分享不会补出多余的记录', () => {
  const result = share(wishes('301', 2));
  expect(result.character).toHaveLength(2);
});
