# Lambfold

Picture-book Bible stories, prayers and memory verses for kids and families. Mobile web/iOS app developed by [vLin Labs](https://victor-v-lin.github.io/vLin-Labs/).

22 illustrated stories in two reading levels, read-aloud, prayers, memory verses, the gospel in six pictures, and the whole Bible in the BSB and 和合本. English and Traditional Chinese. Part of the vLin Labs family of apps. Plain HTML, CSS and JavaScript; no build step.

- `js/stories-ot.js`, `js/stories-nt.js`: the stories, both languages and both levels side by side
- `js/art.js`: the pictures, all drawn in code
- `js/lessons.js`: how to pray, prayers, the good news and help for parents
- `js/verses.js`: verse text, built by `tools/check.py`. Don't edit it by hand
- `audio/`, `js/voice.js`: the reading voice, 642 recordings in English and Mandarin made with Kokoro. Each is named after its words, so a line you change is read by the device's own voice until you record it again (`tools/lines.js`, `tools/record.py`)
- `js/books.js`, `data/`: Bible book names and text, one file per book
- `js/config.js`: the vLin Labs apps and the support links, the same block as in every app
- `js/data.js`: what a family saves, and how copies from two devices are combined
- `js/auth.js`, `js/firebase-config.js`: parent sign-in and syncing
- `sw.js`: offline cache. Stories work offline (without the recorded voice); Bible books are kept once opened, or all at once with Download under Grown-ups

After changing a story, run `python3 tools/check.py`. It stops if anything inside quotation marks isn't word for word in that story's Bible passage.

**When you change any file,** raise `V` in `sw.js` and every `?v=` in `index.html` and `manifest.webmanifest` to the same new number, or people will keep seeing the old copy.

## Accounts

Signing in is optional and sits under Grown-ups. It uses the shared vLin Labs Firebase project (`vlin-630d0`), so one account works in every vLin Labs app. Without it, everything stays on the device. There are no ads or trackers.

Progress, favorites, learned verses and prayers are kept in the `lambfold` field of `users/{uid}`, the same private record Cedar, Altar and Deeper use. The Firestore rules must let each person read and write only their own `users/{uid}`. Settings such as language and reading level stay on each device.

Bible text: Berean Standard Bible and Chinese Union Version (和合本, 1919), public domain, from github.com/scrollmapper/bible_databases.

© 2026 vLin Labs. All rights reserved.

## Privacy

Personal content is encrypted on the person's device before it is stored (`js/lock.js`, the same file in every vLin Labs app). Signing in opens it, because the key is kept in the account, so never say that vLin Labs can't read it. A few people kept their own recovery code from January 2, 2027; for them that is true until they turn it off.

- Never log a key, a code or anything a person wrote.
- Keep `privacy.html` true: change it, and its date, whenever the app changes what it stores or shares.
