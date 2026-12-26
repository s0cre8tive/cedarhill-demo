import * as migration_20261029_000713_initial from './20261029_000713_initial';
import * as migration_20261105_143347_crm from './20261105_143347_crm';
import * as migration_20261105_150051_connect_popup from './20261105_150051_connect_popup';
import * as migration_20261113_025151_sundays from './20261113_025151_sundays';
import * as migration_20261116_174259_team_communication from './20261116_174259_team_communication';
import * as migration_20261206_222849_design_looks from './20261206_222849_design_looks';
import * as migration_20261207_100052_growth_social from './20261207_100052_growth_social';
import * as migration_20261224_074233_storage_key from './20261224_074233_storage_key';
import * as migration_20261224_085245_ministry_interest from './20261224_085245_ministry_interest';
import * as migration_20261225_150000_hearth_look from './20261225_150000_hearth_look';
import * as migration_20261225_160000_renew_look from './20261225_160000_renew_look';
import * as migration_20261225_170000_mosaic_look from './20261225_170000_mosaic_look';
import * as migration_20261226_101108_spanish_wording from './20261226_101108_spanish_wording';

export const migrations = [
  {
    up: migration_20261029_000713_initial.up,
    down: migration_20261029_000713_initial.down,
    name: '20261029_000713_initial',
  },
  {
    up: migration_20261105_143347_crm.up,
    down: migration_20261105_143347_crm.down,
    name: '20261105_143347_crm',
  },
  {
    up: migration_20261105_150051_connect_popup.up,
    down: migration_20261105_150051_connect_popup.down,
    name: '20261105_150051_connect_popup',
  },
  {
    up: migration_20261113_025151_sundays.up,
    down: migration_20261113_025151_sundays.down,
    name: '20261113_025151_sundays',
  },
  {
    up: migration_20261116_174259_team_communication.up,
    down: migration_20261116_174259_team_communication.down,
    name: '20261116_174259_team_communication',
  },
  {
    up: migration_20261206_222849_design_looks.up,
    down: migration_20261206_222849_design_looks.down,
    name: '20261206_222849_design_looks',
  },
  {
    up: migration_20261207_100052_growth_social.up,
    down: migration_20261207_100052_growth_social.down,
    name: '20261207_100052_growth_social',
  },
  {
    up: migration_20261224_074233_storage_key.up,
    down: migration_20261224_074233_storage_key.down,
    name: '20261224_074233_storage_key',
  },
  {
    up: migration_20261224_085245_ministry_interest.up,
    down: migration_20261224_085245_ministry_interest.down,
    name: '20261224_085245_ministry_interest',
  },
  {
    up: migration_20261225_150000_hearth_look.up,
    down: migration_20261225_150000_hearth_look.down,
    name: '20261225_150000_hearth_look',
  },
  {
    up: migration_20261225_160000_renew_look.up,
    down: migration_20261225_160000_renew_look.down,
    name: '20261225_160000_renew_look',
  },
  {
    up: migration_20261225_170000_mosaic_look.up,
    down: migration_20261225_170000_mosaic_look.down,
    name: '20261225_170000_mosaic_look',
  },
  {
    up: migration_20261226_101108_spanish_wording.up,
    down: migration_20261226_101108_spanish_wording.down,
    name: '20261226_101108_spanish_wording'
  },
];
