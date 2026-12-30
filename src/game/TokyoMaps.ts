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
import { buildKichijojiOpenWorldMap } from './maps/kichijojiMap';
import {
  expandChofuOpenWorld,
  expandHachiojiOpenWorld,
} from './maps/openWorldWestExpansions';
import {
  buildChofuMap,
  buildHachiojiMap,
} from './maps/westTokyoMaps';

export {
  buildChofuMap,
  buildGinzaMap,
  buildHachiojiMap,
  buildKichijojiOpenWorldMap as buildKichijojiMap,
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
      return buildKichijojiOpenWorldMap();
    case 'chofu':
      return expandChofuOpenWorld(translateCoreMapToOpenWorld(buildChofuMap()));
    case 'hachioji':
      return expandHachiojiOpenWorld(translateCoreMapToOpenWorld(buildHachiojiMap()));
    case 'shinjuku':
    default:
      return expandShinjukuOpenWorld(translateCoreMapToOpenWorld(buildKabukichoMap()));
  }
}
