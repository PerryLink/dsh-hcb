<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/dsh-hcb-hero-en-dark.webp">
  <img src="docs/assets/dsh-hcb-hero-en-light.webp" width="100%" alt="dsh-hcb: होस्ट 0.2.2-rc.3 पर dsh-auto-review@0.15.3 की मैट्रिक्स पंक्ति — compat declared-compatible, tracks ENTRY=runtime FLOW=manual, tested एविडेंस, risk medium, gate production-candidate — दाईं ओर तीनों tracks और तीन एविडेंस स्तर">
</picture>

# HCB — DeepSeek Harness प्लगइन्स के लिए होस्ट कम्पैटिबिलिटी बेसलाइन

**घोषित कम्पैटिबिलिटी + घोषित अपनाव ट्रैक, साथ में स्पष्ट `declared / checked / tested` एविडेंस सीढ़ी और DSH 0.3.0-rc.2 / 0.3.0-rc.3 के लिए अलग runtime-tested परत।**

*यह कोई स्कोर नहीं, कोई प्रमाणन नहीं, और रनटाइम की कोई गारंटी नहीं है। स्वतंत्र कम्युनिटी प्रोजेक्ट — DeepSeek से किसी तरह जुड़ा नहीं।*

[English](README.md) · [简体中文](README-zh.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![self-check](https://github.com/PerryLink/dsh-hcb/actions/workflows/self-check.yml/badge.svg)](https://github.com/PerryLink/dsh-hcb/actions/workflows/self-check.yml)
[![npm](https://img.shields.io/npm/v/dsh-hcb.svg)](https://www.npmjs.com/package/dsh-hcb)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

</div>

> **HCB, [dsh-standards](https://github.com/PerryLink/dsh-standards) का डेटा/गेट उपप्रोजेक्ट है।**
> नियम, चेकर और ENTRY/FLOW/BOOST की परिभाषाएँ dsh-standards में रहती हैं। यह रिपॉज़िटरी कम्पैटिबिलिटी मैट्रिक्स, tracks डेटा, v0.5 एविडेंस परत, जोखिम और `hcb-gate/1` रखती है।
> स्वतंत्र कम्युनिटी प्रोजेक्ट। **DeepSeek से किसी तरह जुड़ा नहीं।**

**आधिकारिक:** [GitHub (मुख्य)](https://github.com/PerryLink/dsh-hcb) · [npm](https://www.npmjs.com/package/dsh-hcb) · [Gitee मिरर](https://gitee.com/perrylink/dsh-hcb) · [GitCode मिरर](https://gitcode.com/PerryLink/dsh-hcb)

**नवीनतम घोषित host:** 0.3.0-rc.4 (143-पंक्ति घोषित स्नैपशॉट, 2026-12-19) · **नवीनतम runtime-tested host:** 0.3.0-rc.3 (अलग परत; नीचे देखें)

```bash
npx dsh-hcb check dsh-auto-review
```

DSH तेज़ी से आगे बढ़ता है और कम्पैटिबिलिटी अक्सर तोड़ देता है। प्लगइन लेखकों और एंटरप्राइज़ खरीदारों के पास यह जानने की एक जगह नहीं है:

- यह प्लगइन किन DSH वर्ज़नों का समर्थन *घोषित* करता है?
- क्या यह **DSH-ENTRY / DSH-FLOW / DSH-BOOST** स्थिति घोषित करता है — और किस एविडेंस के साथ?
- क्या किसी ने प्रकाशित tarball को स्वतंत्र रूप से **जाँचा** है, या पंक्ति अभी भी केवल दावा है?
- यह कितनी क्षमताओं का अनुरोध करता है?
- यह पायलट के लिए तैयार है, या पहले समीक्षा चाहिए?

HCB इनका उत्तर पैकेज मेटाडेटा (`engines.dsh`, `peerDependencies`, `dsh.capabilities`, `dsh.standards`), DSH GitHub releases, और — ऑडिट की गई पंक्तियों के लिए — संग्रहीत चेकर रिपोर्ट से देता है।

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/dsh-hcb-flow-v5-dark.svg">
  <img src="docs/assets/dsh-hcb-flow-v5-light.svg" width="100%" alt="dsh-hcb संरचना: npm मेटाडेटा और DSH release डेटा मैट्रिक्स में एकत्र होते हैं, dsh-standards से स्थिर tarball ऑडिट एक एविडेंस पैच बनाता है, ENTRY/FLOW/BOOST स्वतंत्र tracks बने रहते हैं, और hcb-gate/1 निर्णय कम्पैटिबिलिटी और जोखिम से निकलता है; declared/checked/tested एविडेंस परत है">
</picture>

*संरचना: एकत्र → ऑडिट → गेट; `data/matrix.json` स्रोत है, `row.evidence.checker` हर ऑडिट को लेबल करता है, और declared/checked/tested तीन एविडेंस स्तर हैं — skip, pass नहीं है और static, runtime नहीं है। डायग्राम के अंदर के लेबल असली फ़ाइल, स्क्रिप्ट और track नाम हैं, इसलिए एक ही चित्र पाँचों भाषाओं के लिए काम आता है।*

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **5,387** (2026-11-14 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-11-14:2026-12-21/dsh-hcb); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## तीन tracks, तीन स्तर नहीं

HCB [dsh-standards](https://github.com/PerryLink/dsh-standards) का मॉडल अपनाता है। **ENTRY / FLOW / BOOST स्वतंत्र tracks हैं; उन्हें कभी जोड़कर स्कोर नहीं बनाया जाता।**

| Track | प्रश्न | गेट | एविडेंस अवस्थाएँ |
|---|---|---|---|
| **DSH-ENTRY** | क्या इसे पहचाना, इंस्टॉल और बूट किया जा सकता है? | G0–G5 | runtime / recognized / static / blocked / failed / not-run / stale |
| **DSH-FLOW** | क्या उपयोगकर्ता इसे इंस्टॉल, कॉन्फ़िगर, इस्तेमाल, रिकवर, अनइंस्टॉल कर सकता है? | J1–J8 | runtime / manual / not-run / failed / stale |
| **DSH-BOOST** | क्या यह Cordis का मूल और कुशल उपयोग करता है? | LEV-1–8 | measured / not-measured / failed / stale |

नियम: **skip, pass नहीं है**; `static` `runtime` नहीं है; **BOOST कोई गेट नहीं है**; कम्पैटिबिलिटी पैकेज लेखक का दावा है, परीक्षण परिणाम नहीं। देखें [docs/TRACKS.md](docs/TRACKS.md)।

## v0.16.3 (schema v0.5) में क्या है

| फ़ाइल | अर्थ |
|---|---|
| `data/hosts.json` | DSH releases (tag → version → date) |
| `data/matrix.json` | plugin × host कम्पैटिबिलिटी **और** `standards` tracks, `evidence`, `risk`, `gate` |
| `data/tracks.json` | प्रत्येक ENTRY/FLOW/BOOST अवस्था और gate निर्णय की गणना |
| `data/capabilities.json` | क्षमता / जोखिम एकत्रीकरण |
| `spec/tracks.json` | `dsh-levels/1` का HCB उपभोक्ता मैपिंग |
| `schema/hcb.schema.json` | डेटा प्रारूप का JSON Schema (v0.5) |
| `data/roster.json` | मानक dsh-kit परिवार roster (112) + बाहरी |
| `data/coverage.json` | roster के मुकाबले कवरेज |
| `scripts/coverage.mjs` | पुनरुत्पादन जाँच |
| `scripts/collect.mjs` | पुनरुत्पाद्य कलेक्टर; एक ही संस्करण के checked एविडेंस सुरक्षित रखता है |
| `scripts/audit-entry.mjs` | **v0.5**: pack + स्थिर ENTRY जाँच -> एविडेंस पैच (वैकल्पिक `--merge`) |
| `scripts/migrate-v05.mjs` | एक बार का v0.4 -> v0.5 मैट्रिक्स माइग्रेशन |
| `scripts/validate.mjs` | मैट्रिक्स, एविडेंस, सारांश और gate को मान्य करता है |
| `data/runtime/index.json` | runtime-tested परत का सूचकांक: hosts, सारांश, provenance पॉइंटर और घोषित मैट्रिक्स से ओवरलैप |
| `data/runtime/<host>/` | rc.2 / rc.3 आउटपुट ज्यों का त्यों (`matrix.json`, `plugins.json`, `provenance.json`, `evidence/`) |
| `scripts/import-runtime.mjs` | पूर्ण runtime रन को सत्यापित करके `data/runtime/<host>/` में आयात करता है |
| `scripts/verify-runtime.mjs` | runtime परत के hashes दोबारा जाँचता है, provenance और सूचकांक सत्यापित करता है |
| `docs/EVIDENCE.md` | एविडेंस अनुबंध और दोबारा चलाने की गाइड |
| `.github/actions/check` | सीधे इस्तेमाल करने योग्य CI जाँच |
| `index.html` | स्थिर व्यूअर (GitHub Pages) |

**एविडेंस स्तर**:

| स्तर | किसने बनाया | क्या साबित करता है |
|---|---|---|
| `declared` | npm मेटाडेटा / `package.json#dsh.standards` | केवल लेखक का दावा |
| `checked` | `scripts/audit-entry.mjs` -> `dsh-standards@1.7.0 --scope entry --entry-claim static` (डिफ़ॉल्ट **1.7.0**; ऐतिहासिक पंक्तियाँ `row.evidence.checker` से लेबल होती हैं — v0.6–v0.8.2 दौर में `1.6.10` इस्तेमाल हुआ, सिवाय v0.8.2 में `dsh-permission-rules` के) | प्रकाशित tarball की स्थिर जाँच हुई; **कोई बूट नहीं** |
| `tested` | असली DSH होस्ट बूट (ENTRY G0–G3; भविष्य का harness) | रनटाइम व्यवहार देखा गया |

v0.5 `declared` और `checked` मशीनरी देता है। `tested` परिभाषित है, लेकिन `audit-entry.mjs` उसे नहीं बनाता; वह स्क्रिप्ट जानबूझकर केवल-स्थिर है। फ़ील्ड अनुबंध, विफलता / blocked अर्थशास्त्र और दोबारा चलाने के सटीक कमांड के लिए देखें [`docs/EVIDENCE.md`](docs/EVIDENCE.md)।

## घोषित कवरेज (2026-12-19, v0.16.3 डेटा)

यह खंड **घोषित कम्पैटिबिलिटी मैट्रिक्स** है: 143 पंक्तियाँ, `latestHost=0.3.0-rc.4`। rc.4 के साथ कम्पैटिबिलिटी हर पैकेज की घोषित `engines.dsh` / DSH peer रेंज से निकाली जाती है; इन पंक्तियों की DSH 0.3.0-rc.4 के लिए runtime समीक्षा **नहीं** हुई है, और runtime एविडेंस नीचे अलग डेटासेट में है। 2026-12-19 के `collect` ने 126 पंक्तियों को नए npm संस्करणों पर रीफ़्रेश किया; चूँकि वह `checked`/`tested` एविडेंस केवल ठीक उसी संस्करण के लिए रखता है, वे पंक्तियाँ `declared` पर लौट गईं। इस स्नैपशॉट पर 0.3.0 stable मौजूद नहीं था। हीरो और डेमो चित्र ऐतिहासिक उदाहरण हैं; इस खंड की संख्याएँ वर्तमान हैं।

- **143 प्लगइन** = पूरा 112-पैकेज dsh-kit परिवार (34 mainline-default + 53 opt-in + 10 catalog-only + 15 domain) + 31 बाहरी
- **123** `engines.dsh` घोषित करते हैं; **20** `unknown` हैं
- **6** `dsh.standards` घोषित करते हैं; **137** `not-declared` हैं
- ENTRY: **17 `recognized` + 1 `failed` + 4 `not-run` + 121 `unknown`** (17 checked + 126 declared); इस स्नैपशॉट में कोई `runtime` पंक्ति नहीं
- FLOW: **0 `manual` + 6 `not-run` + 137 `unknown`** — `manual` `runtime` नहीं है; किसी प्लगइन का रनटाइम FLOW दावा नहीं है
- BOOST: **0 `measured` + 6 `not-measured` + 137 `unknown`**
- एविडेंस: **126 `declared`, 17 `checked`, 0 `tested`**। 126 पंक्तियाँ संस्करण बदलने के कारण रीसेट हुईं; पुराने संस्करणों की `checked`/`tested` रिपोर्टें git इतिहास और `evidence/` में बनी हुई हैं।
- चेकर: **17/143 पंक्तियों** पर `dsh-standards@1.7.0` की स्थिर रिपोर्ट है; 126 पंक्तियाँ `declared` हैं जिनकी कोई संग्रहीत रिपोर्ट नहीं। "checked" का अर्थ केवल स्थिर tarball जाँच है।
- जोखिम: 3 high, 67 medium, 73 unknown
- गेट: 1 `blocked` (`dsh-session-fork@0.4.0`, ENTRY `failed`), 22 `review`, 120 `pilot`, 0 `production-candidate`। 2026-11-15 पर जो दो पंक्तियाँ `production-candidate` थीं (`dsh-auto-review` और `dsh-plugin-guide`) वे नए संस्करणों पर गईं और अब `pilot` में हैं।

> लगभग शून्य `dsh.standards` अपनाव अपने आप में एक निष्कर्ष है। गेट एक **कम्पैटिबिलिटी/जोखिम ह्यूरिस्टिक** है, गुणवत्ता ग्रेड नहीं।

## मानक roster के मुकाबले कवरेज (2026-12-19)

HCB को मानक `dsh-kit` परिवार roster (112 पैकेज) के मुकाबले मापा जाता है, किसी तदर्थ सूची के मुकाबले नहीं:

| समूह | कुल | HCB से कवर | Checked | गायब | घोषित tracks | घोषित compat |
|---|---:|---:|---:|---:|---:|---:|
| mainline-default | 34 | 34 | 1 | 0 | 6 | 34 |
| mainline-opt-in | 53 | 53 | 0 | 0 | 0 | 53 |
| catalog-only | 10 | 10 | 0 | 0 | 0 | 10 |
| domain | 15 | 15 | 0 | 0 | 0 | 15 |
| external | 31 | 31 | 16 | 0 | 0 | 11 |

**सभी 143 पंक्तियाँ कवर हैं** (परिवार 112/112 + 31 बाहरी); 17 `checked` (1 mainline-default + 16 external) और 126 `declared` हैं। कवरेज पूरा है, पर **एविडेंस की गहराई कम है**: केवल 6 प्लगइन tracks घोषित करते हैं और इस घोषित परत में कोई ENTRY runtime पंक्ति नहीं है। v0.6–v0.11.1 का ऑडिट इतिहास `CHANGELOG.md` में है; पुराने स्नैपशॉट और उनका एविडेंस git इतिहास में रहते हैं।

पुनरुत्पादन के लिए `npm run coverage` चलाएँ; मैट्रिक्स से निकला आउटपुट आधिकारिक है (कमिट किया गया `data/coverage.json` इस स्नैपशॉट के लिए फिर से बनाया गया है)।

## Runtime-tested परत (2026-12-17)

[dsh-hcb-runtime-matrix](https://github.com/PerryLink/dsh-hcb-runtime-matrix) runner ने असली DSH hosts पर अलग-अलग install + dump-config + web boot चलाए। इसके परिणाम एक **अलग डेटासेट** हैं, जिन्हें host के अनुसार ज्यों का त्यों `data/runtime/<host>/` में कॉपी किया गया है (matrix, plugin list, provenance, evidence) और `data/runtime/index.json` से इंडेक्स किया गया है। पंक्तियाँ अपना host और package version रखती हैं; rc.2 एविडेंस को कभी rc.3 नहीं बताया जाता।

| Host | पंक्तियाँ (core / control) | pass | pass-install-dump | partial | fail | एविडेंस | रन (UTC) |
|---|---:|---:|---:|---:|---:|---|---|
| 0.3.0-rc.2 | 83 (76 / 7) | 76 | 2 | 0 | 5 | 567 फ़ाइलें / 4,849,872 B | 2026-12-15 |
| 0.3.0-rc.3 | 83 (76 / 7) | 75 | 2 | 0 | 6 | 564 फ़ाइलें / 4,823,233 B | 2026-12-17 |
| **कुल** | **166 (152 / 14)** | **151** | **4** | **0** | **11** | **1,131 फ़ाइलें / 9,673,105 B** | |

- **नवीनतम runtime-tested host: 0.3.0-rc.3** (`data/runtime/index.json#latestHost`)। घोषित मैट्रिक्स का `latestHost` 2026-12-19 रीफ़्रेश के बाद **0.3.0-rc.4** है; दोनों परतें मिलाई नहीं जातीं।
- **rc.3 पुनरावृत्ति:** वही 83-पंक्ति सूची; 30 आधिकारिक `@deepseek-ai/*` पंक्तियाँ और tencent-meeting build-gate नियंत्रण `0.3.0-rc.3` पर दोबारा पिन किए गए (कुल 31 specs)। समुदाय और PerryLink/HCB पंक्तियाँ 2026-12-15 के संस्करणों पर रहीं; bare-name नियंत्रण bare रहे। कमांड व स्रोत `data/runtime/0.3.0-rc.3/provenance.json` में है। रन विंडो 2026-12-17 04:42:12–04:48:58 UTC (6m34s; bootstrap 32.1s), Node v24.22.3 / npm 11.19.1 / pnpm 12.21.0 / WSL2 Linux x64; host runtime अस्थायी Linux-native npm प्रति `@deepseek-ai/dsh@0.3.0-rc.3` थी।
- **rc.3 विफलताएँ (6):** `community-remote` (`dsh-remote@1.6.10` का `engines.dsh` rc.3 नहीं मानता), `control-remote-unpinned` (bare नाम 1.6.11 पर हल हुआ और अस्वीकार), `control-tencent-meeting-build-gate` (build approval gate अब भी `@tencentcloud/tmeet@1.1.3` रोकता है), `official-cua-mcp` (वही gate 3 पैकेज रोकता है), `community-agent-compare` (4.0.0 केवल rc.2 तक घोषित), `community-ops` (0.5.8 केवल rc.2 तक घोषित)। **0 boot विफलता/timeout**; 2 पंक्तियाँ डिज़ाइन से `pass-install-dump` हैं (गैर-bundle `dsh-plugin-catalog` और `dsh-hcb`)।
- **rc.2 की तुलना में 5 स्थिति बदलाव:** `community-remote`, `community-agent-compare`, `community-ops` pass -> fail; `control-union-search-unpinned` (0.41.81 हल) और `control-cost-meter-unpinned` (1.9.117 हल) fail -> pass — यह release-age विंडो का बदलाव है, plugin का फ़िक्स नहीं।
- **rc.2 विफलताएँ (5):** `official-cua-mcp` और 4 नियंत्रण (remote, tencent-meeting, union-search, cost-meter)।
- **rc.3 डिफ़ॉल्ट:** 0.3.0-rc.3 से CUA डिफ़ॉल्ट रूप से चालू है और Chat preset web search/fetch तक सीमित है। यह रन केवल install + dump-config + web boot करता है: 75 boot-योग्य पंक्तियाँ पास हुईं; `dsh-cua-mcp` खुद install पर बंद है, इसलिए CUA सुविधा पर निष्कर्ष नहीं निकाला गया, और Chat का इंटरैक्टिव परीक्षण नहीं हुआ।
- **कवरेज सीमा (143 पंक्तियाँ परीक्षित नहीं):** घोषित मैट्रिक्स में 0.3.0-rc.4 पर 143 पंक्तियाँ हैं; runtime परत प्रति host 83 package versions कवर करती है। केवल 7 नाम साझा हैं और **एक भी समान `name@version` नहीं** (`declaredMatrix.runtimeOverlap`)। 143 घोषित पंक्तियों को 0.3.0-rc.2/rc.3/rc.4 के लिए runtime में दोबारा ऑडिट **नहीं** किया गया, इसलिए उन सबके runtime-tested होने का दावा नहीं है। घोषित मैट्रिक्स अब 0 `tested` पंक्तियाँ दर्ज करता है (ऐतिहासिक 14 पंक्तियाँ 0.2.2-rc.3 पर थीं और git इतिहास में हैं)।
- **pass का अर्थ:** install + layer composition + module resolution + Loader tree का पूरा माउंट `dsh web:` startup लाइन तक (`web` template)। यह सुविधाएँ, credentials, असली SaaS, model calls, UI interaction, Windows/CUA/voice/desktop या headless/acp/sdk templates परीक्षित नहीं करता।
- **Provenance और सत्यापन:** हर host फ़ोल्डर में `provenance.json` और प्रति-फ़ाइल hashes हैं; `npm run verify:runtime` पूरी परत दोबारा जाँचता है और सूचकांक सत्यापित करता है। विवरण [`docs/EVIDENCE.md`](docs/EVIDENCE.md) §11 में।

## अपग्रेड तैयारी (profile / प्लगइन सूची)

`hcb readiness` केवल रिपॉज़िटरी के डेटा से बताता है कि लक्ष्य DSH host के लिए प्रत्येक सटीक `name@version` प्लगइन `ready`, `risk` या `unknown` है या नहीं।

```bash
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3 --format json
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3 --format markdown
```

- **ready** — लक्ष्य host पर सटीक संस्करण के लिए सकारात्मक HCB प्रमाण (runtime pass/pass-install-dump, या समीक्षित declared-compatible पंक्ति) और कोई नकारात्मक संकेत नहीं।
- **risk** — नकारात्मक संकेत: runtime fail/partial, समीक्षित declared-incompatible पंक्ति, घोषित `engines.dsh` रेंज जो लक्ष्य host को बाहर करती है, या PEX रिकॉर्ड `deprecated`/`yanked`।
- **unknown** — लक्ष्य host के लिए सटीक प्रमाण नहीं (यह असफलता का निर्णय नहीं है)।

सूची के रूप में सादा टेक्स्ट `name@version`, JSON array, `{"plugins":[...]}` या `{"dependencies":{"name":"version"}}` स्वीकार्य हैं। रिपोर्ट निश्चित (deterministic) है, नेटवर्क/मॉडल नहीं; `--pex` वैकल्पिक रूप से PEX रिकॉर्ड जोड़ता है। runtime प्रमाण WSL2/Linux x64, `web` टेम्पलेट, install + dump-config + web boot तक सीमित है; Windows/macOS का अभाव है। घोषित मैट्रिक्स (143 पंक्तियाँ, `latestHost=0.3.0-rc.4`, 2026-12-19) को 0.3.0-rc.2/rc.3/rc.4 के लिए runtime में पुनः समीक्षित नहीं किया गया। बाहरी live मुद्दे (जैसे upstream [deepseek-ai/deepseek-harness#15866](https://github.com/deepseek-ai/deepseek-harness/discussions/15866)) बाहरी तथ्य हैं, HCB पंक्तियाँ नहीं। किसी बाहरी profile (या "10 external profiles") का सत्यापन नहीं किया गया। **यह सुरक्षा प्रमाणन या आधिकारिक DeepSeek निष्कर्ष नहीं है।** पूर्ण अनुबंध: [`docs/UPGRADE-READINESS.md`](docs/UPGRADE-READINESS.md)।

## CLI

![dsh-hcb: ऐतिहासिक CLI रन — dsh-auto-review का check आउटपुट और roster समूह के अनुसार 143-पंक्ति मैट्रिक्स का coverage](docs/assets/dsh-hcb-demo.gif)

*ऐतिहासिक कैप्चर (2026-11-21): उस समय की कमिट मैट्रिक्स पर रिपॉज़िटरी के स्क्रिप्ट्स का असली आउटपुट (`node scripts/hcb-cli.mjs check dsh-auto-review`, फिर `node scripts/coverage.mjs`; बिना नेटवर्क)। 2026-12-19 के रीफ़्रेश के बाद वर्तमान आउटपुट अलग है; हर संख्या स्क्रिप्ट्स द्वारा `data/matrix.json` से पढ़ी जाती है, README में हाथ से नहीं लिखी जाती।*

```bash
node scripts/hcb-cli.mjs check dsh-auto-review
node scripts/badge.mjs dsh-auto-review > badge.svg
node scripts/hcb-cli.mjs readiness plugins.json --target-host 0.3.0-rc.3

# v0.5 एविडेंस ऑडिट (डिफ़ॉल्ट dry run)
node scripts/audit-entry.mjs dsh-plugin-guide
node scripts/audit-entry.mjs dsh-plugin-guide --merge   # पहले पैच की समीक्षा करें
npm run validate
npm test
```

## क्विक स्टार्ट

```bash
npm install
npm run collect   # ऊँची दर सीमा के लिए GITHUB_TOKEN चाहिए
npm run validate
npm run verify:runtime   # runtime-tested परत दोबारा जाँचें और सत्यापित करें
python3 -m http.server 8080   # index.html खोलें
```

## CI में उपयोग

```yaml
- uses: PerryLink/dsh-hcb/.github/actions/check@main
  with:
    package: your-npm-package
```

यह कम्पैटिबिलिटी + tracks + gate छापता है; डिफ़ॉल्ट में केवल `declared-incompatible` पर फ़ेल होता है। देखें [docs/CI.md](docs/CI.md)।

## प्लगइन कैसे जोड़ें

1. npm पैकेज का नाम `data/plugins.seed.json` में जोड़ें।
2. `npm run collect` चलाएँ।
3. वैकल्पिक पर सलाहित: `node scripts/audit-entry.mjs <package>` चलाएँ और,
   पैच की समीक्षा के बाद, `--merge` करें; कच्ची रिपोर्ट `evidence/` में कमिट करें।
4. पुनः उत्पन्न `data/*.json`, एविडेंस रिपोर्ट/पैच और कारण के साथ PR खोलें।
   checked पंक्ति में उसका `reportPath` शामिल होना चाहिए।

## यह क्या नहीं है

- सुरक्षा ऑडिट नहीं। घोषित क्षमताएँ ≠ असली व्यवहार।
- रनटाइम परीक्षण नहीं। `checked` स्थिर tarball जाँच है; केवल `tested` का अर्थ है कि किसी होस्ट ने इसे बूट किया।
- रैंकिंग नहीं। कोई कुल स्कोर नहीं; ENTRY/FLOW/BOOST अलग हैं।
- प्रमाणन नहीं। `production-candidate` का अर्थ केवल यह है कि HCB को अपनी ज्ञात जाँचों में कोई ब्लॉकर नहीं मिला।
- आधिकारिक नहीं। समर्थन का संकेत देने के लिए DeepSeek का नाम/लोगो न इस्तेमाल करें।

## रोडमैप

- **v0.4** पूरा 112-पैकेज परिवार कवरेज + तीन tracks + जोखिम/गेट।
- **v0.5** एविडेंस परत: `declared` / `checked` / `tested`, स्थिर ऑडिट पाइपलाइन, पैच।
- **v0.6** mainline-default का पूरा स्थिर `checked` कवरेज (34/34; कुल 41 checked); रनटाइम `tested` मैट्रिक्स, क्षमता diff और stale अलर्ट भविष्य का काम हैं।
- **v0.7** 53 mainline-opt-in पंक्तियों में से पहली 19 स्थिर `checked` (कुल 60 checked)।
- **v0.8** mainline-opt-in पूरा (53/53) और 10 catalog-only में से पहली 2 पंक्तियाँ स्थिर `checked` (कुल 96 checked); बची 8 catalog-only, 15 domain और 24 external पंक्तियाँ तथा रनटाइम `tested` भविष्य का काम हैं।
- **v0.8.1** npm से `dsh-auto-review@0.15.2`, `dsh-permission-rules@0.8.1` और `dsh-plugin-guide@0.5.9` रीफ़्रेश करें; तीनों को फिर ऑडिट करें (`checked` 96 पर रहता है); `dsh-permission-rules` का ENTRY `blocked` तब तक रखें जब तक 16-ID चेकर `sessions:write` को मान्य न कर सके; auto-review और permission-rules के लिए FLOW `manual` दर्ज करें (कभी `runtime` नहीं)।
- **v0.9** परिवार समाप्त करें: बची 8 catalog-only + 15 domain पंक्तियाँ `dsh-standards@1.7.0` से स्थिर `checked` (23 नई; कुल 119 checked; 112/112 परिवार `checked`); 24 बाहरी पंक्तियाँ `declared` रहती हैं, रनटाइम `tested` भविष्य का काम है।
- **v0.10** मैट्रिक्स समाप्त करें: बची सभी 24 बाहरी पंक्तियाँ `dsh-standards@1.7.0` से स्थिर `checked` (119 -> 143 checked; **0 `declared`**), 23 `recognized` + 1 `failed` (`dsh-session-fork@0.4.0`, बिल्ट एंट्री गायब)। कोई `tested` एविडेंस नहीं; रनटाइम `tested`, क्षमता diff और stale अलर्ट भविष्य का काम हैं।
- **v0.10.2** चेकर एकीकृत करें: अब भी `dsh-standards@1.6.10` पर रहने वाली 95 पंक्तियों को `1.7.0` से फिर ऑडिट करें (143/143 अब 1.7.0; ENTRY 141 `recognized` + 2 `failed` पर रहता है), 1.7.0 को डिफ़ॉल्ट बनाएँ, और ऐतिहासिक पंक्तियों को `row.evidence.checker` से लेबल करें।
- **v0.10.3** `dsh-lsp-actions@0.5.21`, `dsh-doublecheck@0.9.32`, `dsh-memento@0.5.31` और `dsh-session-sync@0.3.2` अपनाएँ: चार `1.7.0` पुनर्-ऑडिट, सभी `recognized` (13/14, 0 blocking); घोषित tracks 5 -> 9; ENTRY/gate अपरिवर्तित (141 `recognized` + 2 `failed`; 2 blocked / 21 review / 120 pilot)।
- **v0.11.1** 12 नए release अपनाएँ (`dsh-research-report@0.4.2` से `dsh-test-drive@0.3.26` तक): 12 `1.7.0` पुनर्-ऑडिट, सभी `recognized` (13/14, 0 blocking), 52 क्षमता प्रविष्टियाँ, घोषित tracks 9 -> 21; नौ उच्च-क्षमता पंक्तियाँ `pilot` से `review` पर जाती हैं, इसलिए gate 2 blocked / 30 review / 110 pilot / 1 production-candidate है। `dsh-mcp-panel` (0.6.32 प्रकाशित नहीं) और `dsh-click` (0.3.29; दायरा तय करते समय 0.3.30 staging में था) अपने पुराने संस्करणों पर रहते हैं।
- **v1.0** स्थिर schema + CI action + साप्ताहिक रीफ़्रेश + DOI।

## लाइसेंस

MIT (कोड और डेटा)। देखें `LICENSE`। track मॉडल dsh-standards से Apache-2.0 है; देखें `NOTICE.md`।
