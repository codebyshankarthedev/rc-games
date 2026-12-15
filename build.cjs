/**
 * RC Games Production Validation & Build Script
 * Verifies all game assets, scripts, and test suites across all 4 mini-games.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Starting production validation for RC Games...');

const criticalFiles = [
  'index.html',
  'sw.js',
  '.nojekyll',
  'assets/orbital-slingshot-scripts/orbital-slingshot.html',
  'assets/orbital-slingshot-scripts/orbital-slingshot.js',
  'assets/orbital-slingshot-scripts/orbital-slingshot-core.js',
  'assets/tetris-scripts/tetris.html',
  'assets/tetris-scripts/tetris.js',
  'assets/tetris-scripts/tetris-core.js',
  'assets/conveyor-sorter-scripts/conveyor-sorter.html',
  'assets/conveyor-sorter-scripts/conveyor-sorter.js',
  'assets/conveyor-sorter-scripts/conveyor-sorter-core.js',
  'assets/sst-solitaire-scripts/sst-solitaire.html',
  'assets/sst-solitaire-scripts/sst-solitaire.js',
  'assets/sst-solitaire-scripts/sst-solitaire-core.js',
  'assets/pinball-scripts/pinball.html',
  'assets/pinball-scripts/pinball.js',
  'assets/pinball-scripts/pinball-core.js',
  'assets/pinball-scripts/pinball-audio.js',
  'assets/sst-hangman-scripts/sst-hangman.html',
  'assets/sst-hangman-scripts/sst-hangman.js',
  'assets/sst-hangman-scripts/sst-hangman-core.js',
  'assets/sst-hangman-scripts/sst-hangman-audio.js',
  'assets/candy-drop-scripts/candy-drop.html',
  'assets/candy-drop-scripts/candy-drop.js',
  'assets/candy-drop-scripts/candy-drop-core.js',
  'assets/candy-drop-scripts/candy-drop-audio.js',
  'assets/bomberman-scripts/bomberman.html',
  'assets/bomberman-scripts/bomberman.js',
  'assets/bomberman-scripts/bomberman-core.js',
  'assets/bomberman-scripts/bomberman-audio.js',
  'assets/moisture-monster-scripts/moisture-monster.html',
  'assets/moisture-monster-scripts/moisture-monster.js',
  'assets/moisture-monster-scripts/moisture-monster-core.js',
  'assets/moisture-monster-scripts/moisture-monster-audio.js',
  'assets/coal-rush-scripts/coal-rush.html',
  'assets/coal-rush-scripts/coal-rush.js',
  'assets/coal-rush-scripts/coal-rush-core.js',
  'assets/coal-rush-scripts/coal-rush-audio.js',
  'assets/jet-set-go-scripts/jet-set-go.html',
  'assets/jet-set-go-scripts/jet-set-go.js',
  'assets/jet-set-go-scripts/jet-set-go-core.js',
  'assets/jet-set-go-scripts/jet-set-go-audio.js'
];

for (const relPath of criticalFiles) {
  const fullPath = path.join(__dirname, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`Missing critical file: ${relPath}`);
    process.exit(1);
  }
}
console.log(`Verified ${criticalFiles.length} critical files on disk.`);

const jsFilesToCheck = [
  'assets/orbital-slingshot-scripts/orbital-slingshot-core.js',
  'assets/orbital-slingshot-scripts/orbital-slingshot.js',
  'assets/tetris-scripts/tetris-core.js',
  'assets/tetris-scripts/tetris.js',
  'assets/conveyor-sorter-scripts/conveyor-sorter-core.js',
  'assets/conveyor-sorter-scripts/conveyor-sorter.js',
  'assets/sst-solitaire-scripts/sst-solitaire-core.js',
  'assets/sst-solitaire-scripts/sst-solitaire.js',
  'assets/pinball-scripts/pinball-core.js',
  'assets/pinball-scripts/pinball-audio.js',
  'assets/pinball-scripts/pinball.js',
  'assets/sst-hangman-scripts/sst-hangman-core.js',
  'assets/sst-hangman-scripts/sst-hangman-audio.js',
  'assets/sst-hangman-scripts/sst-hangman.js',
  'assets/candy-drop-scripts/candy-drop-core.js',
  'assets/candy-drop-scripts/candy-drop-audio.js',
  'assets/candy-drop-scripts/candy-drop.js',
  'assets/bomberman-scripts/bomberman-core.js',
  'assets/bomberman-scripts/bomberman-audio.js',
  'assets/bomberman-scripts/bomberman.js',
  'assets/moisture-monster-scripts/moisture-monster-core.js',
  'assets/moisture-monster-scripts/moisture-monster-audio.js',
  'assets/moisture-monster-scripts/moisture-monster.js',
  'assets/coal-rush-scripts/coal-rush-core.js',
  'assets/coal-rush-scripts/coal-rush-audio.js',
  'assets/coal-rush-scripts/coal-rush.js',
  'assets/jet-set-go-scripts/jet-set-go-core.js',
  'assets/jet-set-go-scripts/jet-set-go-audio.js',
  'assets/jet-set-go-scripts/jet-set-go.js'
];

for (const f of jsFilesToCheck) {
  execSync(`node --check ${f}`, { stdio: 'inherit' });
}
console.log('JavaScript syntax valid for all game scripts.');

execSync(
  'node --test tests/orbital-slingshot.test.cjs tests/tetris.test.cjs tests/conveyor-sorter.test.cjs tests/sst-solitaire.test.cjs tests/pinball.test.cjs tests/sst-hangman.test.cjs tests/candy-drop.test.cjs tests/bomberman.test.cjs tests/moisture-monster.test.cjs tests/coal-rush.test.cjs tests/jet-set-go.test.cjs',
  { stdio: 'inherit' }
);
console.log('All unit tests passed successfully.');
