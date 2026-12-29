import dayjs from 'dayjs';
import _ from 'lodash';
import { getItemKeyFromName } from 'utils';
import { TJsonSourceConfig } from '../type';

type TPoolType = '100' | '200' | '301' | '302' | '400';

type TWish = {
  gacha_type: TPoolType;
  time: string;
  name: string;
  item_type: string;
  rank_type: string;
  id: string;
  uigf_gacha_type: TPoolType;
};

type TUigf = { list: TWish[] } | { hk4e: Array<{ list: TWish[] }> };

export default <TJsonSourceConfig<TUigf>>{
  type: 'json',
  name: 'uigf',
  isCurrentSource(data: any) {
    if (Array.isArray(data?.hk4e)) {
      return /^v4\./.test(data.info?.version) && Array.isArray(data.hk4e[0]?.list);
    }
    if (_.get(data, 'info.uigf_version')) return true;
    if ('list' in data && Array.isArray(data.list)) {
      const item = data.list[0];
      if (item && 'name' in item && 'gacha_type' in item) {
        return true;
      }
    }
    return false;
  },
  parseData(data) {
    const rawlist = 'hk4e' in data ? data.hk4e[0].list : data.list;
    if ('hk4e' in data) {
      if (data.hk4e.length > 1) {
        throw new Error('文件中有多个原神账号，请单独导出要分析的账号');
      }
      if (!rawlist.length) throw new Error('文件中没有原神祈愿记录');
      if (rawlist.some((item) => !item?.name)) {
        throw new Error('祈愿记录缺少物品名称，请导出包含物品名称的文件');
      }
    }

    // const list = _.sortBy(rawlist, (item) => BigInt(item.id));
    const list = _.sortBy(rawlist, [
      (item) => +dayjs(item.time),
      (item) => ('id' in item ? item.id.length : 0),
      (item) => ('id' in item ? item.id : ''),
    ]);

    const formatItem = (item: TWish) => {
      const key = getItemKeyFromName(item.name);
      if (key) {
        return {
          key: key,
          name: item.name,
          time: item.time,
        };
      }
      if ('hk4e' in data) {
        throw new Error(`无法识别物品名称「${item.name}」，请检查导出文件`);
      }
      console.error('cannot find name', item.name);
      return false;
    };

    const filterByPoolType = (poolType: TPoolType[]) => {
      return list
        .filter((item) => poolType.includes(item.gacha_type))
        .map(formatItem)
        .filter((v) => !!v);
    };

    const parsed = {
      character: filterByPoolType(['301', '400']),
      weapon: filterByPoolType(['302']),
      novice: filterByPoolType(['100']),
      permanent: filterByPoolType(['200']),
    };
    if ('hk4e' in data && _.sumBy(Object.values(parsed), 'length') !== rawlist.length) {
      throw new Error('文件中有无法识别的祈愿类型，请检查导出文件');
    }
    return parsed;
  },
};
