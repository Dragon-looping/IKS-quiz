# IKS Practice

A static, mobile-first Indian Knowledge Systems quiz. The 290 questions, typefaces, and stepwell illustration ship with the site. Attempts stay in the student's browser.

## Run locally

Use Node.js 24.x. In the repository root run:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For the optimized site, run `npm run build` and `npm run preview`.

## Vercel import

| Setting | Value |
| --- | --- |
| Project root | Repository root (`.`) |
| Framework preset | Vite |
| Node.js | 24.x |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None |

The SPA rewrite in `vercel.json` supports direct entry and reloads at `/quiz` and `/results`. Results links read the attempt saved on the current device.

## Verification

```sh
npm test
npm run typecheck
npm run build
npm run test:browser
```

The browser suite uses installed Microsoft Edge. Set `QUIZ_BROWSER=chrome` to use installed Google Chrome. It launches its own local production preview and writes layout screenshots to the operating system's temporary directory.

The data tests check the complete bank, 500 mixed draws, and all four correct-answer positions. Browser tests cover feedback, first-answer locking, results, review filters, bookmarks, navigation, hard reloads, stale tabs, invalid saves, storage failures and responsive layouts. After a Vercel preview becomes available, repeat direct entry and hard refresh at both routes, inspect asset requests, and complete a quiz there.

## Question bank

`src/questions.json` contains 100 Unit 1, 100 Unit 2, and 90 Unit 3 questions. IDs combine the unit and source question number. The extractor checks bold option text in Units 1 and 2 and checks both letter and text in Unit 3. Every source key validates as option A. Grading uses that stable ID after display shuffling.

For a source audit, run `python scripts/extract.py` followed by the three quoted DOCX paths in unit order. Python and the Word files are needed only for regeneration.

Save schema 2 records the bank version and complete attempt. The app validates stored records, recognizes compatible earlier saves, and serializes writes across tabs using Web Locks on secure origins such as Vercel and localhost.
