import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChinaMapLocation, chinaMapUrl, readChinaPlaceLocation, chinaPlaceUrl, changeReading, needsMapHistoryEntry, normalizeMapView, DEFAULT_MAP_VIEW, RELEASE_ID, publishedPlaceForBlock } from '../src/reader/navigation.ts';
import { reviewedFactionTimeline } from '../src/reader/provinces.ts';
const release=JSON.parse(fs.readFileSync(new URL(`../data/reader-releases/${RELEASE_ID}.json`,import.meta.url),'utf8'));

test('main map restores year, selected block, viewport and faction through reading and refresh',()=>{
 let state={year:209,block:'南郡',view:'12 8 64 51.2',faction:'曹操',colorMode:'faction',province:'',trail:[{kind:'place',id:'nanjun'}]};
 const original=structuredClone(state);
 for(const panel of [{kind:'person',id:'zhou-yu'},{kind:'event',id:'china-208-red-cliffs'},{kind:'source',id:'sgz54'}]) state={...state,trail:changeReading(state.trail,panel)};
 state=readChinaMapLocation(chinaMapUrl(state));
 assert.equal(state.year,209); assert.equal(state.block,'南郡'); assert.equal(state.view,original.view); assert.equal(state.faction,'曹操');
 state.trail=state.trail.slice(0,-3); assert.deepEqual(state,original);
});
test('revisiting Yufu from Yongan keeps a history stop even when both readings have an empty trail', () => {
 const yongan = readChinaMapLocation('?page=china&year=263&block=巴东郡&mapView=17,28,44,35.2');
 const yufu = { ...yongan, year: 222 };
 assert.equal(needsMapHistoryEntry(yongan, yufu, true), true);
 assert.equal(needsMapHistoryEntry(yongan, yufu, false), false);
 assert.equal(needsMapHistoryEntry(yufu, { ...yufu, view: DEFAULT_MAP_VIEW }, false), false);
});
test('other blocks and years remain navigable, not redirected to the content pilot',()=>{
 const state=readChinaMapLocation('?page=china&year=220&block=江夏郡');
 assert.equal(state.block,'江夏郡'); assert.equal(state.year,220); assert.equal(publishedPlaceForBlock(release,state.block,state.year),null);
 assert.equal(readChinaMapLocation('?page=china&year=208').block,null);
 assert.equal(readChinaMapLocation('?page=people'),null);
});
test('reading a 209 passage keeps the 208 map and the selected passage on refresh', () => {
 const map = readChinaMapLocation('?page=china&year=208&block=南郡&mapView=12,8,64,51.2');
 const passage = release.controls.find(c => c.year === 209).sourceRefs.find(r => r.sourceId === 'sgz47');
 const trail = [{kind:'place',id:'nanjun'}, {kind:'person',id:'cao-ren'}, {kind:'source',id:passage.sourceId,locator:passage.locator}];
 assert.deepEqual(readChinaMapLocation(chinaMapUrl({...map, trail})), {...map, trail});
});
test('reloading a different place and year retains the exact return map', () => {
 const map = readChinaMapLocation('?page=china&year=316&block=jin-280-317:扶风郡&mapView=12,8,64,51.2&faction=西晋&colorBy=province&province=雍州&mapMode=commandery');
 map.trail = [{ kind: 'source', id: 'jinshu' }];
 const detail = { year: 317, block: 'jin-280-317:京兆郡', fromMap: map };
 const url = chinaPlaceUrl(detail);
 assert.deepEqual(readChinaPlaceLocation(url), detail);
 assert.equal(readChinaMapLocation(url), null);
 assert.equal(chinaMapUrl(readChinaPlaceLocation(url).fromMap), chinaMapUrl(map));
});
test('place links opened outside the map stay independent of a previous map', () => {
 const place = { year: 184, block: '南郡', fromMap: null };
 assert.deepEqual(readChinaPlaceLocation(chinaPlaceUrl(place)), place);
 assert.deepEqual(readChinaPlaceLocation('?page=place-detail&year=x&fromMap=unknown'), { year: 220, block: null, fromMap: null });
 assert.equal(readChinaPlaceLocation('?page=china&block=南郡'), null);
});
test('old standalone bookmarks resolve into main map and discard incompatible coordinates',()=>{
 const state=readChinaMapLocation('?reading=red-cliffs-208-209.v1&year=208&place=jiangling&view=-165,65.6,1400');
 assert.equal(state.block,'南郡'); assert.equal(state.view,DEFAULT_MAP_VIEW);
 assert.ok(chinaMapUrl(state).startsWith('?page=china&')); assert.ok(!chinaMapUrl(state).includes('reading='));
});
test('malformed viewport and trail cannot break main map restoration',()=>{
 const state=readChinaMapLocation('?page=china&year=NaN&mapView=NaN,4,1,2&read=%7Bbad');
 assert.equal(state.year,220); assert.equal(state.view,DEFAULT_MAP_VIEW); assert.deepEqual(state.trail,[]);
 assert.equal(normalizeMapView('0 0 900 800'),DEFAULT_MAP_VIEW);
});
test('published sidebar is scoped by geometry binding and release years',()=>{
 assert.equal(publishedPlaceForBlock(release,'南郡',208),'nanjun'); assert.equal(publishedPlaceForBlock(release,'南郡',209),'nanjun');
 assert.equal(publishedPlaceForBlock(release,'南郡',210),null); assert.equal(publishedPlaceForBlock(release,'江夏郡',208),null);
 assert.equal(publishedPlaceForBlock(null,'南郡',208),null);
});
test('disputed Nanjun and divided Jiangxia preserve an unrelated base-map record and input objects',()=>{
 const records=[{blockId:'南郡',controller:'蜀汉'},{blockId:'江夏郡',controller:'孙权'},{blockId:'郁林郡',controller:'士燮'}].map(r=>({...r,startYear:208,endYear:209}));
 const before=structuredClone(records);
 const visible=reviewedFactionTimeline(records);
 assert.deepEqual(visible,[records[2]]); assert.equal(visible[0],records[2]);
 assert.deepEqual(records,before);
 const later={...records[0],startYear:220,endYear:220};
 assert.equal(reviewedFactionTimeline([later])[0],later);
});
