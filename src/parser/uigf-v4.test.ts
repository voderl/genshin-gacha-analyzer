import '../../public/pools-v2.js';
import { parseJson } from './index';

const list = [
  { gacha_type: '400', id: '1000000000000000002', time: '2024-03-15 12:00:00', name: '迪卢克' },
  { gacha_type: '301', id: '1000000000000000001', time: '2024-03-15 12:00:00', name: '冷刃' },
];
const info = { version: 'v4.2' };

test('读取 UIGF v4 的原神记录，保留同秒记录的 ID 顺序，不混入其他游戏', () => {
  const data = { info, hk4e: [{ uid: '123', list }], hkrpg: [{ uid: '123', list }] };
  const parsed = parseJson(data);
  expect(parsed.all.map((item) => item.name)).toEqual(['冷刃', '迪卢克']);
  expect(parsed).toEqual(parseJson({ info: { uigf_version: 'v2.3' }, list }));
});

test('多个原神账号不能混在一起统计', () => {
  const data = { info, hk4e: [{ uid: '123', list }, { uid: '456', list }] };
  expect(() => parseJson(data)).toThrow(/多个原神账号/);
});

test('不把其他游戏的记录当作原神', () => {
  const data = { info, hk4e: [], hkrpg: [{ uid: '123', list }] };
  expect(() => parseJson(data)).toThrow(/没有在该文件中发现可以解析的内容/);
});

test('只带物品 ID 的记录应提示重新导出，不能丢掉部分记录', () => {
  const missingName = { ...list[0], item_id: '10000016', name: undefined };
  const data = { info, hk4e: [{ uid: '123', list: [list[1], missingName] }] };
  expect(() => parseJson(data)).toThrow(/物品名称/);
});

test('空的原神记录不应进入统计页', () => {
  const data = { info, hk4e: [{ uid: '123', list: [] }] };
  expect(() => parseJson(data)).toThrow(/没有.*祈愿记录/);
});

function checkUnsupported(item: typeof list[number], error: RegExp) {
  const records = [list[1], item];
  const data = { info, hk4e: [{ uid: '123', list: records }] };
  expect(() => parseJson(data)).toThrow(error);
  const legacy = parseJson({ info: { uigf_version: 'v2.3' }, list: records });
  expect(legacy.all.map((wish) => wish.name)).toEqual(['冷刃']);
}

test('遇到未知物品时提示物品名称，旧版仍可读取已知记录', () => {
  checkUnsupported({ ...list[0], name: '未收录的测试物品' }, /无法识别.*物品名称/);
});

test('遇到未知池子时提示祈愿类型，旧版仍可读取已知记录', () => {
  checkUnsupported({ ...list[0], gacha_type: '999' }, /无法识别.*祈愿类型/);
});
