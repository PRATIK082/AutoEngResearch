# Front matter schema for the Technical Doc Hub

Status: **approved; rolled out 2026-12-14** — front matter is present on the three pilot files and, following owner approval on 2026-12-14, on the other research content files (body text unchanged). See Rollout note.

## Verdict

YAML front matter is still the current, portable convention (Jekyll, Hugo, Astro, Obsidian, MkDocs, Quartz), so keeping YAML is the right call. The field set in the agent brief is a good baseline, but it cannot be applied as-is to this corpus without breaking existing identities and indexes.

Keep: `title`, `type`, `summary`, `tags`, `platform`, `status`, `confidence`, `related`, `last_reviewed`.
Change: `id` (family conflict), `layer` (multi-domain docs), `type` (missing values), `related` syntax (stdlib parser), date quoting.

## What exists today (measured 2026-12-06)

- 107 Markdown files under `research/`; median 113 lines, max 1093.
- At measurement time (2026-12-06) **no file had YAML front matter**; metadata was written as bold lines after the H1 (`**Workstream:**`, `**Status:**`, `**Date:**`). (Updated 2026-12-14: front matter has since been rolled out — see Rollout note below.)
- **691 unique record IDs** already exist in the body text (`W6-001`, `G5-032`, `BN-100`, ...), and they are referenced by book chapters, `KNOWLEDGE_INDEX.md`, `CROSS_REFERENCE_INDEX.md`, `stakeholders.md` and the artefacts.
- Most files are multi-record reports, not single notes: `research/book/part6_ch35_problem_catalogue.md` references 258 IDs, `research/artefacts/problem_to_root_cause_matrix.md` 342.
- `research/artefacts/glossary.md` is damaged: 53 lines but claims 193 terms; the table header and first rows are missing. (Updated 2026-12-14: replaced by a pointer stub to the canonical glossary under owner-approved cleanup.)

Consequence: one front matter block with one `id` per file cannot represent the records the corpus is already built around. That is the main design decision, not the YAML syntax.

## Field review

| Field | Call | Reason |
|---|---|---|
| `id` | Change | Existing `W6-001`-style IDs are already cross-referenced. A parallel `PRB-0007` scheme would create two identities for the same record. |
| `title` | Keep | Mirrors the H1; checker can compare. |
| `type` | Extend | Current docs are mostly reports, indexes and matrices; `problem \| concept \| how-to \| reference \| case-study \| checklist` does not cover them. Propose adding `report` and `index`. |
| `summary` | Keep | Enforce max 25 words in the checker. |
| `layer` | Keep single, clarify | One primary layer drives the stack map; secondary domains are carried by tags. Multi-layer files (e.g. `W6`) would otherwise need a list. |
| `tags` | Keep | 3-8 tags, controlled list in `tags.md`. |
| `platform` | Keep | Free-form list; no enum, because MCU/toolchain names vary. |
| `status` | Keep | Editorial lifecycle: `draft \| reviewed \| verified`. |
| `confidence` | Keep, align | Use the same values as the body tags: `author-verified \| from-spec \| needs-verification`. |
| `related` | Keep relations, simplify syntax | `- {id: CON-0003, rel: prerequisite}` stays readable and is regex-parseable without a YAML library. |
| `last_reviewed` | Keep, quote | `"2026-12-06"` avoids date-vs-string differences between parsers. |

Optional field worth considering (not added without approval): `origin: author-experience | literature | mixed`, to distinguish experience notes from desk research.

## Recommended schema v1

```yaml
---
id: W6
title: Bootloader and flash programming
type: report
summary: Bootloader, flash programming, security and validation problems across the ECU lifecycle.
layer: bootloader-flash
tags: [autosar/classic/bootloader, flash, ota, safety/iso26262]
platform: [AUTOSAR Classic]
status: draft
confidence: needs-verification
related:
  - {id: W2, rel: prerequisite}
  - {id: G6, rel: see-also}
last_reviewed: "2026-12-06"
---
```

Record IDs such as `W6-001` stay in the body headings. A generated `_meta/record_index.md` maps every record ID to its file and anchor, so links and the `related` graph can target records without splitting documents.

## YAML subset (required by the stdlib-only checker)

Python 3 has no YAML parser in the standard library, so the checker will use a small documented parser. Only this subset is allowed:

- `---` on line 1 and a closing `---`.
- Flat `key: value` lines, lowercase `snake_case` keys.
- Scalars unquoted unless they contain `:`, `#`, `[`, `]`, `{`, `}`, or `,`; dates always double-quoted.
- Inline lists of scalars: `[a, b, c]`.
- `related` only as block list items of the exact form `- {id: X, rel: y}`.
- No multi-line strings, anchors, aliases, tags or nested maps.

## Rendering note

GitHub renders YAML front matter as a metadata table at the top of the file (it is not hidden and not part of GFM). This is accepted for portability to a future static-site build; if the owner wants a clean GitHub reading view, the alternative is a visible metadata table instead of YAML.

## Decisions (approved 2026-12-06, binding)

1. **Content model - hybrid.** File-level front matter plus a generated record index between `<!-- RECORDS:START -->` and `<!-- RECORDS:END -->`. Every record gets a stable lowercase anchor so links survive title edits. Files are not split.
2. **IDs - existing IDs are canonical.** `W*`, `G*`, `BN-*` IDs are never renumbered. New prefixes (`PRB/CON/HOW/REF/CASE/CHK`) only for new notes. File-level `id` = existing filename slug. The checker lists duplicate or missing record IDs; it never auto-fixes them.
3. **Layer - one primary layer per file.** Tags carry the remaining topics.
4. **Rollout - pilot on 3 files.** One multi-record problem doc, one concept/reference doc, one messy doc. Step 1 is front matter only with a byte-identical body; step 2 adds anchors and the record index to the same 3 files. Approval is required before touching any other file. (Superseded 2026-12-14: owner approved rollout to all content files; the pilot-only constraint is lifted.)
5. **Glossary - `_meta/glossary.md` is canonical.** `artefacts/glossary.md` stays untouched. Unreadable entries become `TODO(author)`; nothing is guessed. (Superseded in part 2026-12-14: owner approved replacing the truncated artefact copy with a pointer stub to the canonical glossary.)

## Rollout note (2026-12-14)

Owner approved rollout to all content files. Front matter (schema v1 above) was prepended to the 87 research content files that lacked it — research root workstream/index docs, `DOMAIN_MAP.md`, all 45 book chapters except the ch8 pilot, and the 12 artefacts except the `toolchain_map.md` pilot — by a local scripted pass; each file's body bytes are unchanged (verified: insertion-only diffs, e.g. 13 insertions / 0 deletions on sampled files). `status: draft` and `confidence: needs-verification` are used uniformly; `last_reviewed: "2026-12-14"`. One tag, `documentation`, was added to `tags.md` for index/meta pages before the pass. The 17 files under `research/ai_governance/` received front matter on 2026-12-14 after their expansion pass completed; front matter is now present on all 107 content files.
