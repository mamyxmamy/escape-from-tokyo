import { buildKabukichoMap, type KabukichoMapData } from './KabukichoMap';
import {
  buildGinzaMap,
  buildShibuyaMap,
  buildTokyoStationMap,
} from './maps/centralTokyoMaps';
import {
  buildChofuMap,
  buildHachiojiMap,
  buildKichijojiMap,
} from './maps/westTokyoMaps';

export {
  buildChofuMap,
  buildGinzaMap,
  buildHachiojiMap,
  buildKichijojiMap,
  buildShibuyaMap,
  buildTokyoStationMap,
};

export function buildMapForArea(areaId: string): KabukichoMapData {
  switch (areaId) {
    case 'shibuya':
      return buildShibuyaMap();
    case 'tokyo':
      return buildTokyoStationMap();
    case 'ginza':
      return buildGinzaMap();
    case 'kichijoji':
      return buildKichijojiMap();
    case 'chofu':
      return buildChofuMap();
    case 'hachioji':
      return buildHachiojiMap();
    case 'shinjuku':
    default:
      return buildKabukichoMap();
  }
}
