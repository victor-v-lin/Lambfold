// Lists every line the app reads aloud that has a recording: [key, language, text].
// The key comes from the words themselves, so a changed line never plays an old recording.
const path = require('path'), root = path.join(__dirname, '..', 'js');
global.window = {};
for (const f of ['art', 'stories-ot', 'stories-nt', 'lessons', 'verses', 'data']) require(path.join(root, f + '.js'));
const { STORIES, VERSES, MOMENTS, YES_PRAYER, LORDS, BLESSING, LambData } = window;
const lines = new Map(), add = (lang, text) => lines.set(LambData.voiceKey(lang, text), [lang, text]);
const both = pair => { add('en', pair[0]); add('zh', pair[1]); };
for (const s of STORIES) {
  both([s.t[0] + '.', s.t[1] + '。']);
  for (const p of s.pages) { both([p[1], p[3]]); both([p[2], p[4]]); }
  both([s.talk.map(q => q[0]).join(' '), s.talk.map(q => q[1]).join(' ')]);
  both(VERSES[s.v]);
  both(s.pray);
}
MOMENTS.forEach(m => both(m[3]));
both(YES_PRAYER);
both([0, 1].map(i => LORDS.map(x => VERSES[x[0]][i]).join(' ')));
both(VERSES[BLESSING]);
console.log(JSON.stringify([...lines].map(([k, [lang, text]]) => [k, lang, text])));
