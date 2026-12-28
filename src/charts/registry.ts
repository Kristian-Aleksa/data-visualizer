// Every chart in the app, in gallery order. To add one, write src/charts/<family>/<ID>.ts with
// defineChart() and list it here.

import type { ChartDef } from '../core/chart';
import S01 from './story/S01';
import S02 from './story/S02';
import S03 from './story/S03';
import S04 from './story/S04';
import S05 from './story/S05';
import S06 from './story/S06';
import S07 from './story/S07';
import S08 from './story/S08';
import S09 from './story/S09';
import S10 from './story/S10';
import S11 from './story/S11';
import S12 from './story/S12';
import S13 from './story/S13';
import S14 from './story/S14';
import S15 from './story/S15';
import S16 from './story/S16';
import S17 from './story/S17';
import S18 from './story/S18';
import S19 from './story/S19';
import S20 from './story/S20';
import H01 from './headline/H01';
import H02 from './headline/H02';
import H03 from './headline/H03';
import H04 from './headline/H04';
import H05 from './headline/H05';
import H06 from './headline/H06';
import H07 from './headline/H07';
import H08 from './headline/H08';
import H09 from './headline/H09';
import H10 from './headline/H10';
import H11 from './headline/H11';
import H12 from './headline/H12';
import H13 from './headline/H13';
import H14 from './headline/H14';
import H15 from './headline/H15';
import H16 from './headline/H16';
import H17 from './headline/H17';
import H18 from './headline/H18';
import H19 from './headline/H19';
import H20 from './headline/H20';
import H21 from './headline/H21';
import H22 from './headline/H22';
import E01 from './essentials/E01';
import E02 from './essentials/E02';
import E03 from './essentials/E03';
import E04 from './essentials/E04';
import E05 from './essentials/E05';
import E06 from './essentials/E06';
import E07 from './essentials/E07';
import E08 from './essentials/E08';
import E09 from './essentials/E09';
import E10 from './essentials/E10';
import E11 from './essentials/E11';
import E12 from './essentials/E12';
import E13 from './essentials/E13';
import E14 from './essentials/E14';
import E15 from './essentials/E15';
import E16 from './essentials/E16';
import E17 from './essentials/E17';
import E18 from './essentials/E18';
import E19 from './essentials/E19';
import E20 from './essentials/E20';
import E21 from './essentials/E21';
import E22 from './essentials/E22';
import M01 from './maps/M01';
import M02 from './maps/M02';
import N01 from './networks/N01';
import N02 from './networks/N02';
import N03 from './networks/N03';
import X01 from './extras/X01';
import X02 from './extras/X02';
import X03 from './extras/X03';
import X04 from './extras/X04';

export const CHARTS: ChartDef[] = [
  S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20,
  H01, H02, H03, H04, H05, H06, H07, H08, H09, H10, H11, H12, H13, H14, H15, H16, H17, H18, H19, H20, H21, H22,
  E01, E02, E03, E04, E05, E06, E07, E08, E09, E10, E11, E12, E13, E14, E15, E16, E17, E18, E19, E20, E21, E22,
  M01, M02,
  N01, N02, N03,
  X01, X02, X03, X04,
];

const index = new Map(CHARTS.map((c) => [c.id, c]));

/** The chart with this ID (any case), if there is one. */
export const getChart = (id: string | undefined): ChartDef | undefined => index.get((id ?? '').toUpperCase());
