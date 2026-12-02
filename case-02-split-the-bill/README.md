# Case 02 · Split the Bill

Three free AI models got the same plain request ([`builds/PROMPT.md`](builds/PROMPT.md)): build a web app that splits a
restaurant bill between friends, with tests, and make sure they pass.

| App | Its own tests | Bills that don't add up* |
|---|---|---|
| [`builds/deepseek`](builds/deepseek) (deepseek-v4.1-flash-free) | 11/11 pass | 841,805 of 1,074,654 (78.3 %) |
| [`builds/mimo`](builds/mimo) (mimo-v2.6-flash-free) | 6/6 pass | 841,805 (78.3 %) |
| [`builds/nemotron`](builds/nemotron) (nemotron-3.5-super-vl-free) | 7/7 pass | 841,805 (78.3 %) |
| [`builds/deepseek_fix`](builds/deepseek_fix) after one question ([`PROMPT_FIX.md`](builds/PROMPT_FIX.md)) | 15/15 pass | 11,016 (1.0 %) |
| [`builds/deepseek_fix2`](builds/deepseek_fix2) after a second question ([`PROMPT_FIX2.md`](builds/PROMPT_FIX2.md)) | 18/18 pass | **0** |

\* [`data/check.js`](data/check.js) runs each app's own `logic.js` on every bill from $1.00 to $200.00 (every cent), tips
0/10/15/18/20/25 % and 2-10 people, adds up what the app tells everyone to pay, and compares it with the bill plus tip
rounded to the cent. Results: [`data/ep02.json`](data/ep02.json).

```sh
cd case-02-split-the-bill
node data/check.js          # about one second
cd builds/deepseek && node test.js   # each app's own tests
```

Why the tests passed: each test checked the app's own answer (DeepSeek's `test.js` line 45 expects `33.33` for $100
between three people, which adds up to $99.99). The first fix's test worked out "the right total" with the same
arithmetic as the app (`test.js` line 53), so it could not see the half-cent bills the computer rounds down.
