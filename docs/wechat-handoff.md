# 司秋利 • Journal review 01

24 December 2026 · Draft PR #12 · review/wechat-journal · base ab55039.
Review only. Leave production, authentication, CMS, buyer permissions and originals alone. Keep the website’s current inquiry channel. Exclude all historical contact blocks, QR codes, links and contact details in photographs. No WeChat media imported.

## Resume
Use docs/wechat-inventory.json. Six observed leads, no full archive count. The original-content badge excludes other material. The desktop reader allowed the Roar text and opening screen, then returned stale selection text and timed out. Never assign a clipboard extract to a different tab. Match title, date and public permalink before consolidating entries. No verified post permalinks yet. Continue from the top of 全部, reconcile with 文章 and scroll past the December 2025 divider until the oldest post is confirmed. Keep video review separate. Check credits and reuse rights before adding files.

## Editorial map
- wx003 → /exhibitions/shanghai-tai-art-museum/ and Chinese counterpart. Opening photograph described from the September 19 account report. September 16 remains the event date. China News Service, Wang Ji and the studio catalogue support the scale and kiln sections. Three catalogue comparisons show Infinite, its detail and the framed Tian Keng. No inferred exhibition checklist.
- wx006 → /series/roaring-waves/ and Chinese counterpart. Same Chinese series title, different recorded sizes. No object-level match. Verify original post header and video.
- wx001, wx002, wx004, wx005 remain leads only. No auction result, speaker quotations or unseen material inferred.
- Existing Journal stories edited from the site’s own cited records and imagery, pending comparison with older WeChat posts. Youjing links the museum and auction chronology. LABA covers the group photograph. Kindheartedness pairs the Vatican record with the full panel. Anima Mundi distinguishes the coin title. Maryland separates event and report dates. Songzhuang includes a venue view. Jingdezhen adds the kiln. Beijing Art Expo discusses scale. Baker House is a separate announcement and remains unchanged.

## Recheck
Run node scripts/validate-content.mjs, node src/build.mjs, node scripts/check-links.mjs and node scripts/check-journal.mjs. Local build with no live CMS entries. Check remote media separately as the test only verifies their markup. Regression command is node --liftoff-only --no-wasm-async-compilation --test --test-concurrency=2 --test-timeout=90000 tests/*.test.mjs. Inspect the protected preview in English and Chinese before release. To withdraw, leave the draft unmerged or revert only its commits on the review branch. No SQL or storage rollback.

Contact update. Use the shared Mainland China block on stories and Inquiries. Keep both +86 lines and the designated QQ backup. Inquiries lists both main email addresses and the US phone. Gmail remains the form destination. Never copy the old WeChat footer, QR, emails or prior staff labels.

## Ceramics batch 02
Follow the current cursor in the inventory. The native reader showed the end marker but rejected clicks and scrolling, and its embedded viewer timed out. wx007 and wx009 are excluded. Hold wx008 and wx010. Do not count these as full reads.
Three existing bilingual Journal updates, using each story’s cited press source and the original catalogue files. Beijing Art Expo compares the square 2018 image with the separately dated 2019 vertical butterfly. Jingdezhen pairs Jiang Tao’s October opening coverage with studio photo 08. Songzhuang pairs the venue programme with Reincarnation as a same-year comparison only. No WeChat photos or historic contacts copied.
