import assert from 'node:assert/strict';
import { test } from 'node:test';
import blocks from '../data/china-admin-blocks-190-280.json' with { type: 'json' };
import timeline from '../data/china-block-control-timeline-190-280.json' with { type: 'json' };
import { reviewedMapFactionTimeline } from '../src/reader/provinces.ts';
import {
  yellowTurbanAccounts, yellowTurbanActivities, yellowTurbanGroups, yellowTurbanSources,
  yellowTurbanPeriodActivities, yellowTurbanUndatedAccounts,
} from '../src/reader/yellowTurbans.ts';

function account(year, featureId, groupId) {
  const entries = yellowTurbanActivities(year, featureId).filter(entry => entry.groupId === groupId);
  assert.equal(entries.length, 1, `${year} / ${featureId} / ${groupId}`);
  return entries[0];
}

test('the map picker and dated block lookup expose the same unique, sourced accounts', () => {
  const groups = new Map(yellowTurbanGroups.map(group => [group.id, group]));
  const sources = new Map(yellowTurbanSources.map(source => [source.id, source]));
  const blockIds = new Set(blocks.blocks.map(block => block.id));
  assert.equal(groups.size, yellowTurbanGroups.length);
  assert.equal(sources.size, yellowTurbanSources.length);
  const accounts = [...yellowTurbanAccounts, ...yellowTurbanUndatedAccounts];
  assert.equal(new Set(accounts.map(entry => entry.key)).size, accounts.length);
  for (const entry of accounts) {
    assert.ok(entry.key && entry.place.trim() && entry.kind.trim());
    assert.ok(blockIds.has(entry.featureId), entry.featureId);
    assert.equal(entry.group, groups.get(entry.groupId));
    assert.ok(entry.group?.label.trim() && entry.group.description.trim());
    assert.match(entry.group.color, /^#[a-f\d]{6}$/i);
    assert.ok(entry.phases.length > 0);
    for (const phase of entry.phases) {
      assert.ok(phase.summary.trim() && phase.when.trim() && phase.sourceIds.length > 0, entry.key);
      for (const id of phase.sourceIds) {
        const source = sources.get(id);
        assert.ok(source?.title.trim(), `${entry.key} / ${id}`);
        assert.equal(new URL(source.url).protocol, 'https:');
      }
    }
  }
  for (const entry of yellowTurbanAccounts) {
    assert.ok(Number.isInteger(entry.year));
    assert.ok(yellowTurbanActivities(entry.year, entry.featureId).some(row => row.key === entry.key));
  }
  for (const year of new Set(yellowTurbanAccounts.map(entry => entry.year))) {
    assert.deepEqual(yellowTurbanActivities(year), yellowTurbanAccounts.filter(entry => entry.year === year));
  }
  assert.deepEqual(yellowTurbanActivities(184, '不存在的地块'), []);
});

test('the siege of Duchang is shown only as an undated account within the attested period', () => {
  const siege = yellowTurbanUndatedAccounts.find(row => row.groupId === 'guan-hai');
  assert.ok(siege);
  assert.equal(siege.featureId, '北海国');
  assert.equal(siege.place, '都昌县');
  assert.equal(siege.year, undefined);
  assert.match(siege.periodLabel, /确年未详/);
  for (const year of [191, 192, 193, 194]) {
    assert.ok(yellowTurbanPeriodActivities(year, '北海国').some(row => row.key === siege.key));
    assert.ok(!yellowTurbanActivities(year).some(row => row.groupId === 'guan-hai'));
  }
  for (const year of [190, 195]) {
    assert.ok(!yellowTurbanPeriodActivities(year, '北海国').some(row => row.key === siege.key));
  }
  assert.ok(!yellowTurbanPeriodActivities(192, '济北国').some(row => row.key === siege.key));
});

test('the first uprising distinguishes city occupation, siege, battle and planned assembly', () => {
  assert.equal(account(184, '魏郡', 'yt184-mayuanyi').kind, '筹划');
  assert.equal(account(184, '河南尹', 'yt184-mayuanyi').place, '洛阳');
  assert.equal(account(184, '颍川郡', 'yt184-yingchuan').kind, '围城');
  assert.equal(account(184, '汝南郡', 'yt184-runan').place, '西华');
  assert.equal(account(184, '巨鹿郡', 'yt184-jizhou').place, '下曲阳');
  assert.match(account(184, '东平国', 'yt184-buyi').place, /仓亭/);
  const wan = account(184, '南阳郡', 'yt184-nanyang');
  assert.equal(wan.kind, '据城');
  const history = wan.phases.map(phase => phase.summary).join(' ');
  assert.match(history, /张曼成.*赵弘.*韩忠.*孙夏.*收复宛城/);
  for (const year of [183, 185]) assert.deepEqual(yellowTurbanActivities(year, '南阳郡'), []);
});

test('later groups follow their own years, routes and outcomes', () => {
  assert.equal(account(188, '广汉郡', 'ma-xiang').kind, '攻城');
  assert.equal(account(188, '汝南郡', 'gebei').place, '葛陂');
  account(189, '河东郡', 'baibo');
  account(190, '东郡', 'baibo');
  assert.equal(account(195, '弘农郡', 'baibo').kind, '护驾');
  assert.equal(account(191, '渤海郡', 'qing-xu').place, '东光县南');
  account(192, '任城郡', 'qingzhou');
  account(192, '东平国', 'qingzhou');
  const surrendered = account(192, '济北国', 'qingzhou');
  assert.equal(surrendered.kind, '归降');
  assert.match(surrendered.phases.map(phase => phase.summary).join(' '), /青州兵/);
  assert.deepEqual(yellowTurbanActivities(193, '济北国'), []);
});

test('the two accounts of Liu Pi remain independently dated and their disagreement is readable', () => {
  for (const id of ['汝南郡', '颍川郡']) {
    const earlier = account(196, id, 'ru-ying');
    const later = account(200, id, 'liu-pi');
    assert.notEqual(earlier.groupId, later.groupId);
    assert.notEqual(earlier.key, later.key);
    assert.match(later.phases.map(phase => phase.summary).join(' '), /袁绍/);
  }
  const disputed = account(196, '汝南郡', 'ru-ying').phases.find(phase =>
    phase.sourceIds.includes('yt-later-wudi') && phase.sourceIds.includes('yt-later-xianzhu'));
  assert.match(disputed?.summary ?? '', /是否同一人存疑/);
  assert.deepEqual(yellowTurbanActivities(199, '汝南郡'), []);
});

test('activity markers do not create commandery-wide faction periods', () => {
  const periods = reviewedMapFactionTimeline(timeline.records, blocks.blocks);
  for (const entry of [
    account(184, '南阳郡', 'yt184-nanyang'),
    account(188, '广汉郡', 'ma-xiang'),
    account(192, '济北国', 'qingzhou'),
    account(196, '汝南郡', 'ru-ying'),
    account(200, '汝南郡', 'liu-pi'),
  ]) {
    const active = periods.filter(row => row.blockId === entry.featureId &&
      row.startYear <= entry.year && row.endYear >= entry.year);
    for (const row of active) {
      assert.notEqual(row.controller, entry.groupId);
      assert.notEqual(row.controller, entry.group.label);
      assert.doesNotMatch(row.controller, /黄巾|张曼成|马相|何仪|刘辟/);
    }
  }
});
