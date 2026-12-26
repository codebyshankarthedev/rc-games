const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const RCMedia = require('../assets/shared/rc-media-preloader.js');

const GAMES = [
  'bomberman',
  'candy-drop',
  'contamination-the-final-war',
  'conveyor-sorter',
  'jet-set-go',
  'moisture-monster',
  'orbital-slingshot',
  'pinball',
  'sst-hangman',
  'sst-solitaire',
  'tetris'
];

test('RCMedia helper exports and kind inference work accurately', () => {
  assert.equal(typeof RCMedia.ZeroLagAudioEngine, 'function');
  assert.equal(typeof RCMedia.createAudioManagerClass, 'function');
  assert.equal(typeof RCMedia.preloadAll, 'function');

  assert.equal(RCMedia.inferKind('assets/foo/bar.mp3'), 'audio');
  assert.equal(RCMedia.inferKind('assets/foo/bar.wav?v=2'), 'audio');
  assert.equal(RCMedia.inferKind('assets/foo/takeoff.webm?v=2'), 'video');
  assert.equal(RCMedia.inferKind('assets/foo/intro.mp4'), 'video');
  assert.equal(RCMedia.inferKind('assets/foo/anim.gif?v=45'), 'animation');
  assert.equal(RCMedia.inferKind('assets/foo/bg.webp'), 'image');

  assert.equal(
    RCMedia.resolveAssetUrl('assets/jet-set-go-assets/audio/game-bgm1.mp3'),
    '../../assets/jet-set-go-assets/audio/game-bgm1.mp3'
  );
  assert.equal(RCMedia.resolveAssetUrl('../shared/rc-media-preloader.js'), '../shared/rc-media-preloader.js');
});

test('Every game integrates its preloader, preloads all media types, and validates manifest assets on disk', () => {
  for (const game of GAMES) {
    const htmlPath = path.join(ROOT, `assets/${game}-scripts/${game}.html`);
    const jsPath = path.join(ROOT, `assets/${game}-scripts/${game}.js`);
    const audioPath = path.join(ROOT, `assets/${game}-scripts/${game}-audio.js`);
    const corePath = path.join(ROOT, `assets/${game}-scripts/${game}-core.js`);

    const html = fs.readFileSync(htmlPath, 'utf8');
    const js = fs.readFileSync(jsPath, 'utf8');

    const coreScriptIdx = html.indexOf(`${game}-core.js`);
    if (game === 'jet-set-go') {
      const dedicatedIdx = html.indexOf('jet-set-go-preloader.js');
      assert.ok(dedicatedIdx !== -1, 'jet-set-go.html must load dedicated jet-set-go-preloader.js');
      assert.ok(dedicatedIdx < coreScriptIdx, 'jet-set-go.html must load jet-set-go-preloader.js before jet-set-go-core.js');
      assert.equal(html.includes('../shared/rc-media-preloader.js'), false, 'jet-set-go.html must not depend on shared rc-media-preloader.js');
      assert.ok(js.includes('JetSetGoPreloader.preloadAll'), 'jet-set-go.js must use JetSetGoPreloader.preloadAll in its Page 1 preloader');
    } else {
      const sharedIdx = html.indexOf('../shared/rc-media-preloader.js');
      assert.ok(sharedIdx !== -1, `${game}.html must load ../shared/rc-media-preloader.js`);
      assert.ok(sharedIdx < coreScriptIdx, `${game}.html must load rc-media-preloader.js before ${game}-core.js`);
      assert.ok(js.includes('RCMedia.preloadAll'), `${game}.js must use RCMedia.preloadAll in its Page 1 preloader`);
    }

    const core = require(corePath);
    const manifest = core.ASSET_MANIFEST || core.ASSETS;
    assert.ok(manifest, `${game}-core.js must export ASSET_MANIFEST or ASSETS`);

    const allDeclared = [
      ...(manifest.images || []),
      ...(manifest.animations || []),
      ...(manifest.videos || []),
      ...(manifest.audio || [])
    ];
    assert.ok(allDeclared.length > 0, `${game} manifest must declare media assets`);

    for (const rel of allDeclared) {
      const cleanRel = rel.split('?')[0];
      const fullPath = path.join(ROOT, cleanRel);
      assert.ok(fs.existsSync(fullPath), `${game} missing declared asset on disk: ${cleanRel}`);
      assert.ok(fs.statSync(fullPath).size > 0, `${game} empty declared asset on disk: ${cleanRel}`);
    }

    const audioExport = require(audioPath);
    const audioMgr = typeof audioExport === 'function' ? new audioExport() : audioExport;
    assert.ok(audioMgr && (typeof audioMgr.playSfx === 'function'), `${game}-audio.js missing playSfx`);
    assert.ok(
      typeof audioMgr.playBgm === 'function' || typeof audioMgr.switchBgm === 'function',
      `${game}-audio.js missing playBgm/switchBgm`
    );
  }
});
