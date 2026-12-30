import { buildKabukichoMap, type KabukichoMapData } from './KabukichoMap';
import {
  buildGinzaMap,
  buildShibuyaMap,
  buildTokyoStationMap,
} from './maps/centralTokyoMaps';
import { translateCoreMapToOpenWorld } from './maps/mapUtils';
import {
  expandGinzaOpenWorld,
  expandShibuyaOpenWorld,
  expandShinjukuOpenWorld,
  expandTokyoOpenWorld,
} from './maps/openWorldCentralExpansions';
import {
  expandChofuOpenWorld,
  expandHachiojiOpenWorld,
  expandKichijojiOpenWorld,
} from './maps/openWorldWestExpansions';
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
      return expandShibuyaOpenWorld(translateCoreMapToOpenWorld(buildShibuyaMap()));
    case 'tokyo':
      return expandTokyoOpenWorld(translateCoreMapToOpenWorld(buildTokyoStationMap()));
    case 'ginza':
      return expandGinzaOpenWorld(translateCoreMapToOpenWorld(buildGinzaMap()));
    case 'kichijoji':
      return expandKichijojiOpenWorld(translateCoreMapToOpenWorld(buildKichijojiMap()));
    case 'chofu':
      return expandChofuOpenWorld(translateCoreMapToOpenWorld(buildChofuMap()));
    case 'hachioji':
      return expandHachiojiOpenWorld(translateCoreMapToOpenWorld(buildHachiojiMap()));
    case 'shinjuku':
    default:
      return expandShinjukuOpenWorld(translateCoreMapToOpenWorld(buildKabukichoMap()));
  }
}
