import _ from 'lodash';
import { TSourceConfig } from '../type';
import { getItemKeyFromName } from 'parser/utils';
import dayjs from 'dayjs';

const characterPoolNames = [
  '301',
  '角色活动祈愿',
  '角色活動祈願',
  'Character Event Wish',
  'イベント祈願・キャラクター',
];
const weaponPoolNames = [
  '302',
  '武器活动祈愿',
  '武器活動祈願',
  'Weapon Event Wish',
  'イベント祈願・武器',
];
const permanentPoolNames = ['200', '常驻祈愿', '常駐祈願', 'Permanent Wish', '通常祈願'];
const novicePoolNames = ['100', '新手祈愿', '新手祈願', 'Novice Wishes', '初心者向け祈願'];
const chronicledPoolNames = ['500', '集录祈愿', '集錄祈願', 'Chronicled Wish', '集録祈願'];

export default <TSourceConfig>{
  type: 'xlsx',
  name: 'fallback',
  isCurrentSource(sheets) {
    return !!sheets.find((currentSheet) => {
      const timeKey = currentSheet.headers[0];
      const nameKey = currentSheet.headers[1];
      return !!currentSheet.data.find((item) => {
        const time = item[timeKey];
        const name = item[nameKey];
        return dayjs(time).isValid() && !!getItemKeyFromName(name);
      });
    });
  },
  parseSheet(sheetNames) {
    // 已识别的表不能再按位置分配给其他池子，例如只导出了集录祈愿时。
    const knownNames = [
      ...characterPoolNames,
      ...weaponPoolNames,
      ...permanentPoolNames,
      ...novicePoolNames,
      ...chronicledPoolNames,
    ];
    const fallback = sheetNames.map((name) => (knownNames.includes(name) ? [] : name));
    return {
      character: sheetNames.find((v) => characterPoolNames.includes(v)) || fallback[0],
      weapon: sheetNames.find((v) => weaponPoolNames.includes(v)) || fallback[1],
      permanent: sheetNames.find((v) => permanentPoolNames.includes(v)) || fallback[2],
      novice: sheetNames.find((v) => novicePoolNames.includes(v)) || fallback[3],
      chronicled: sheetNames.filter((v) => chronicledPoolNames.includes(v)),
    };
  },
  parseItem(item, currentSheet) {
    const timeKey = currentSheet.headers[0];
    const nameKey = currentSheet.headers[1];
    const name = item[nameKey];
    const key = getItemKeyFromName(name);
    if (key)
      return {
        key,
        time: item[timeKey],
        name,
      };

    console.error('cannot find name', name);

    return false;
  },
};
