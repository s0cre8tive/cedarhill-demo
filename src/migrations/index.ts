import * as migration_20261029_000713_initial from './20261029_000713_initial';
import * as migration_20261105_143347_crm from './20261105_143347_crm';
import * as migration_20261105_150051_connect_popup from './20261105_150051_connect_popup';
import * as migration_20261113_025151_sundays from './20261113_025151_sundays';
import * as migration_20261116_174259_team_communication from './20261116_174259_team_communication';
import * as migration_20261206_222849_design_looks from './20261206_222849_design_looks';
import * as migration_20261207_100052_growth_social from './20261207_100052_growth_social';
import * as migration_20261224_053508_brand_setup from './20261224_053508_brand_setup';
import * as migration_20261224_074233_storage_key from './20261224_074233_storage_key';
import * as migration_20261224_085245_ministry_interest from './20261224_085245_ministry_interest';
import * as migration_20261224_140812_setup_notify from './20261224_140812_setup_notify';
import * as migration_20261225_002721_wording_versions from './20261225_002721_wording_versions';
import * as migration_20261225_071920_page_sections from './20261225_071920_page_sections';
import * as migration_20261225_080150_brand_fonts from './20261225_080150_brand_fonts';
import * as migration_20261225_082614_brand_more from './20261225_082614_brand_more';
import * as migration_20261225_094440_sample_blocks from './20261225_094440_sample_blocks';
import * as migration_20261225_100809_site_pages from './20261225_100809_site_pages';
import * as migration_20261225_104624_ai_usage from './20261225_104624_ai_usage';
import * as migration_20261225_120836_header_video from './20261225_120836_header_video';
import * as migration_20261225_123518_own_defaults from './20261225_123518_own_defaults';
import * as migration_20261225_132342_moving_band from './20261225_132342_moving_band';
import * as migration_20261225_150000_hearth_look from './20261225_150000_hearth_look';
import * as migration_20261225_160000_renew_look from './20261225_160000_renew_look';
import * as migration_20261225_170000_mosaic_look from './20261225_170000_mosaic_look';
import * as migration_20261226_092309_published from './20261226_092309_published';
import * as migration_20261226_100000_check_before from './20261226_100000_check_before';
import * as migration_20261226_102457_spanish_wording from './20261226_102457_spanish_wording';
import * as migration_20261226_112919_beliefs_and_stories from './20261226_112919_beliefs_and_stories';
import * as migration_20261226_123500_look_versions from './20261226_123500_look_versions';
import * as migration_20261227_000312_welcome_emails from './20261227_000312_welcome_emails';
import * as migration_20261227_122822_review_link from './20261227_122822_review_link';
import * as migration_20261230_203000_tradition from './20261230_203000_tradition';
import * as migration_20261230_213000_tradition_calvary from './20261230_213000_tradition_calvary';
import * as migration_20261231_012254_social_posts from './20261231_012254_social_posts';
import * as migration_20261231_020000_social_posts_auto from './20261231_020000_social_posts_auto';
import * as migration_20261231_033000_social_connection from './20261231_033000_social_connection';
import * as migration_20261231_042612_social_post_kinds from './20261231_042612_social_post_kinds';
import * as migration_20261231_043500_media_spot_social from './20261231_043500_media_spot_social';
import * as migration_20261231_093000_visit_confirmation from './20261231_093000_visit_confirmation';
import * as migration_20261231_100000_giving_on_site from './20261231_100000_giving_on_site';
import * as migration_20261231_120000_site_domain from './20261231_120000_site_domain';
import * as migration_20270101_200000_prayer_board_heard_ministry from './20270101_200000_prayer_board_heard_ministry';
import * as migration_20270101_210000_prayer_board_off from './20270101_210000_prayer_board_off';
import * as migration_20270102_160000_arrived_at from './20270102_160000_arrived_at';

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
    up: migration_20261224_053508_brand_setup.up,
    down: migration_20261224_053508_brand_setup.down,
    name: '20261224_053508_brand_setup',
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
    up: migration_20261224_140812_setup_notify.up,
    down: migration_20261224_140812_setup_notify.down,
    name: '20261224_140812_setup_notify',
  },
  {
    up: migration_20261225_002721_wording_versions.up,
    down: migration_20261225_002721_wording_versions.down,
    name: '20261225_002721_wording_versions',
  },
  {
    up: migration_20261225_071920_page_sections.up,
    down: migration_20261225_071920_page_sections.down,
    name: '20261225_071920_page_sections',
  },
  {
    up: migration_20261225_080150_brand_fonts.up,
    down: migration_20261225_080150_brand_fonts.down,
    name: '20261225_080150_brand_fonts',
  },
  {
    up: migration_20261225_082614_brand_more.up,
    down: migration_20261225_082614_brand_more.down,
    name: '20261225_082614_brand_more',
  },
  {
    up: migration_20261225_094440_sample_blocks.up,
    down: migration_20261225_094440_sample_blocks.down,
    name: '20261225_094440_sample_blocks',
  },
  {
    up: migration_20261225_100809_site_pages.up,
    down: migration_20261225_100809_site_pages.down,
    name: '20261225_100809_site_pages',
  },
  {
    up: migration_20261225_104624_ai_usage.up,
    down: migration_20261225_104624_ai_usage.down,
    name: '20261225_104624_ai_usage',
  },
  {
    up: migration_20261225_120836_header_video.up,
    down: migration_20261225_120836_header_video.down,
    name: '20261225_120836_header_video',
  },
  {
    up: migration_20261225_123518_own_defaults.up,
    down: migration_20261225_123518_own_defaults.down,
    name: '20261225_123518_own_defaults',
  },
  {
    up: migration_20261225_132342_moving_band.up,
    down: migration_20261225_132342_moving_band.down,
    name: '20261225_132342_moving_band',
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
    up: migration_20261226_092309_published.up,
    down: migration_20261226_092309_published.down,
    name: '20261226_092309_published',
  },
  {
    up: migration_20261226_100000_check_before.up,
    down: migration_20261226_100000_check_before.down,
    name: '20261226_100000_check_before',
  },
  {
    up: migration_20261226_102457_spanish_wording.up,
    down: migration_20261226_102457_spanish_wording.down,
    name: '20261226_102457_spanish_wording',
  },
  {
    up: migration_20261226_112919_beliefs_and_stories.up,
    down: migration_20261226_112919_beliefs_and_stories.down,
    name: '20261226_112919_beliefs_and_stories',
  },
  {
    up: migration_20261226_123500_look_versions.up,
    down: migration_20261226_123500_look_versions.down,
    name: '20261226_123500_look_versions',
  },
  {
    up: migration_20261227_000312_welcome_emails.up,
    down: migration_20261227_000312_welcome_emails.down,
    name: '20261227_000312_welcome_emails',
  },
  {
    up: migration_20261227_122822_review_link.up,
    down: migration_20261227_122822_review_link.down,
    name: '20261227_122822_review_link',
  },
  {
    up: migration_20261230_203000_tradition.up,
    down: migration_20261230_203000_tradition.down,
    name: '20261230_203000_tradition',
  },
  {
    up: migration_20261230_213000_tradition_calvary.up,
    down: migration_20261230_213000_tradition_calvary.down,
    name: '20261230_213000_tradition_calvary',
  },
  {
    up: migration_20261231_012254_social_posts.up,
    down: migration_20261231_012254_social_posts.down,
    name: '20261231_012254_social_posts',
  },
  {
    up: migration_20261231_020000_social_posts_auto.up,
    down: migration_20261231_020000_social_posts_auto.down,
    name: '20261231_020000_social_posts_auto',
  },
  {
    up: migration_20261231_033000_social_connection.up,
    down: migration_20261231_033000_social_connection.down,
    name: '20261231_033000_social_connection',
  },
  {
    up: migration_20261231_042612_social_post_kinds.up,
    down: migration_20261231_042612_social_post_kinds.down,
    name: '20261231_042612_social_post_kinds'
  },
  {
    up: migration_20261231_043500_media_spot_social.up,
    down: migration_20261231_043500_media_spot_social.down,
    name: '20261231_043500_media_spot_social',
  },
  {
    up: migration_20261231_093000_visit_confirmation.up,
    down: migration_20261231_093000_visit_confirmation.down,
    name: '20261231_093000_visit_confirmation',
  },
  {
    up: migration_20261231_100000_giving_on_site.up,
    down: migration_20261231_100000_giving_on_site.down,
    name: '20261231_100000_giving_on_site',
  },
  {
    up: migration_20261231_120000_site_domain.up,
    down: migration_20261231_120000_site_domain.down,
    name: '20261231_120000_site_domain',
  },
  {
    up: migration_20270101_200000_prayer_board_heard_ministry.up,
    down: migration_20270101_200000_prayer_board_heard_ministry.down,
    name: '20270101_200000_prayer_board_heard_ministry',
  },
  {
    up: migration_20270101_210000_prayer_board_off.up,
    down: migration_20270101_210000_prayer_board_off.down,
    name: '20270101_210000_prayer_board_off',
  },
  {
    up: migration_20270102_160000_arrived_at.up,
    down: migration_20270102_160000_arrived_at.down,
    name: '20270102_160000_arrived_at',
  },
];
