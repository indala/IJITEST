# IJITEST — Phase 1 Initial Research & Baseline

**Assessment date:** 2026-12-05  
**Status:** Reconstructed on the home workstation from the prior research session; not byte-identical to the office-PC copy.  
**Mode:** Read-only source inspection and public HTTP/API checks  
**Repositories:** `Z:\projects\IJITEST Main\IJITEST` (Next.js) and `Z:\projects\IJITEST Main\storage-service` (NestJS)

## 1. Scope and limitations

The prior session compared public publishing guidance with local source code and public production metadata. It inspected policy, editorial-board, indexing, JATS, Crossref, OAI-PMH and storage-service areas; queried the public sitemap, OAI-PMH, Crossref and DataCite APIs.

No application code, database records, environment variables, cron schedules, hosting configuration or production data were changed. No authenticated author/editor/reviewer workflows were exercised. This is an initial baseline, not a complete functional, security, accessibility or production-readiness audit.

A source implementation is not proof that a workflow works. A public metadata record is not proof of editorial quality. A repository deposit is not proof that a journal is indexed as a whole.

## 2. International benchmark baseline

Use official, current sources and record retrieval date, version, normative requirement versus recommendation, and evidence expected.

### 2.1 DOAJ Guide to Applying — Version 2.9
Official guide: https://doaj.org/apply/guide/

Relevant criteria reviewed:
- At least five research articles per year.
- A new journal needs more than one year of publishing history or at least ten open-access research articles before applying.
- Each article needs a unique URL and full text in HTML or PDF.
- Public policies should clearly cover open access, aims and scope, editorial board and affiliations, author instructions, peer review, licensing/copyright, all author charges and publisher contact details.
- At least one ISSN must be registered and confirmed by the ISSN International Centre, and the title must match.
- Editorial board should have at least five qualified editors; two independent reviewers should review each article under the stated peer-review model.
- For an issue-based journal, the proportion of research papers authored by an editor, board member or reviewer must not exceed 25% in either of the latest two issues. The annual denominator applies to continuous-publication journals.
- Long-term archiving, author self-archiving and persistent identifiers are best-practice recommendations.
- AI/automated-tool policy should address authors, reviewers and editors, author disclosure and responsibility, AI non-authorship, confidentiality, routine automation disclosure and human oversight.

### 2.2 Principles of Transparency and Best Practice — Version 5.0
Official announcement: https://blog.doaj.org/2026/10/29/the-principles-of-transparency-and-best-practice-in-scholarly-publishing-have-been-revised-and-updated/

Released 2026-10-29 by COPE, DOAJ, OASPA and WAME. The update addresses AI governance for authors/reviewers/editors/editorial staff, routine automation and human oversight, journal website identity and hijacked-site safeguards, editorial independence, complaints/appeals/whistleblowers, misconduct, overlapping publications, text recycling, guest editors and reviewer instructions/training.

The IJITEST policy copy inspected in the previous session still refers to “DOAJ 2024 standards” in one place and should be reviewed against Version 5.0.

### 2.3 Crossref
Official references:
- https://www.crossref.org/documentation/principles-practices/best-practices/references/
- https://www.crossref.org/documentation/register-maintain-records/maintaining-your-metadata/add-references/
- https://www.crossref.org/documentation/register-maintain-records/creating-and-managing-dois/changing-or-deleting-dois/

Crossref strongly encourages complete reference deposits. References are required for Cited-by participation. Members should maintain accurate metadata and resolve duplicate DOI records, using aliasing where appropriate rather than leaving duplicate records unresolved.

### 2.4 JATS
Current standard reviewed: ANSI/NISO Z39.96-2024, JATS 1.4.
- https://www.niso.org/publications/z3996-2024-jats
- https://jats.nlm.nih.gov/publishing/1.4/

The declared tag set, schema, namespace and version must agree, and output should be validated against the selected official schema.

### 2.5 OAI-PMH and accessibility
- OAI-PMH 2.0: https://www.openarchives.org/OAI/openarchivesprotocol.html
- Repository guidelines: https://www.openarchives.org/OAI/2.0/guidelines-repository.htm
- WCAG 2.2: https://www.w3.org/TR/WCAG22/

Assess repository identity, datestamp semantics, metadata formats, resumption tokens and incremental harvesting. Accessibility must include public pages and authenticated author, reviewer and editorial workflows.

## 3. Public production baseline

Read-only requests to `https://ijitest.org/sitemap.xml` and `https://ijitest.org/api/oai?verb=ListRecords&metadataPrefix=jats` produced:

| Measurement | Observed |
|---|---:|
| Sitemap URLs | 74 |
| Article archive URLs | 31 |
| OAI-PMH JATS records | 31 |
| Records with DOI article-id | 31 |
| Records containing `ref-list` | 0 |
| OAI-PMH response | HTTP 200 |
| JATS ListRecords response | approximately 250 KB |

The 31 article identifiers in the sitemap matched the 31 OAI-PMH record identifiers at the time of the check. This is positive evidence of publication-set alignment.

### 3.1 OAI-PMH Identify datestamp
The public Identify response declared `earliestDatestamp = 2024-01-01T00:00:00Z`. The 31 current JATS record headers observed ranged from `2026-10-06T16:48:49Z` to `2026-12-05T07:51:37Z`. This discrepancy needs comparison with repository history. Identify declared `deletedRecord=no`; determine whether older records or historical datestamps justify the declared value.

### 3.2 OAI-PMH JATS format mismatch
The public ListMetadataFormats response declared JATS with schema `https://jats.nlm.nih.gov/publishing/0.4/xsd/JATS-journalpublishing0.xsd` and namespace `http://jats.nlm.nih.gov`. The live records instead used root namespace `https://jats.nlm.nih.gov/publishing/1.1/` and `dtd-version="1.3"`. The local generator inspected declares JATS Publishing DTD 1.3. The metadata-format declaration and actual XML are inconsistent. Validate against the intended official schema and align the declarations.

### 3.3 JATS reference-list omission
The live OAI-PMH response had 31 records and zero `ref-list` elements. The inspected `src/lib/jats-generator.ts` builds front matter, contributors, affiliations, dates, keywords, abstract and selected declarations. Its `<back>` section covers funding, competing interests, ethical approval and data availability. The inspected `PublishedPaperUI` input did not expose a reference-list field. The public article page says references are syndicated through JATS, which did not match the live output.

### 3.4 OAI-PMH scale
All 31 records were returned in one response without a resumption token. This is workable at the observed volume, but bounded responses, resumption tokens and incremental harvesting should be assessed as the archive grows. This is a scalability concern, not proof of a current protocol violation.

## 4. DOI and scholarly metadata baseline

### 4.1 Mixed DOI agencies
The live JATS output contained 31 distinct DOI values:
- 8 matched article DOI records under Crossref prefix `10.68139`.
- 23 were Zenodo/DataCite DOIs under `10.5281/zenodo`.

The Crossref REST API journal query for ISSN `3139-6887` returned ten records in total, including a journal-level record. A mixed Crossref/DataCite DOI footprint is not inherently invalid, but IJITEST must document the primary DOI agency and policy for each article.

The author-facing Zenodo component describes Crossref as the primary canonical DOI authority and Zenodo as an optional secondary deposit. The live JATS output used Zenodo DOIs as the article DOI for 23 of 31 records. Reconcile database values, agency records, landing pages and policy before changing any DOI.

### 4.2 Crossref references
The Crossref REST API article records inspected did not expose a `reference` field. The inspected `src/lib/crossref-generator.ts` built journal/article metadata and DOI resources but did not generate a `citation_list`. This limits reference deposit and Cited-by participation.

### 4.3 Potential duplicate DOI pair
Two Crossref records had the same article title, publisher and publication date:
- `10.68139/ijitest`
- `10.68139/ijitest.j2a6c1k001`

Both DOI URLs resolved to:
`https://ijitest.org/archives/volume1/issue6/IJITEST-2026-020`

The first DOI was not present in the current JATS record set; the second was. This is strong evidence of a duplicate or superseded record, but canonical DOI and Crossref alias state were not confirmed. Review Crossref conflict/alias history and internal publication records. Do not delete, redeposit or alter DOI records until the canonical DOI decision is approved.

### 4.4 DataCite example
The DataCite API record for `10.5281/zenodo.22016453` identified resource type `JournalArticle`, publisher Felix Academic Publications, an `IsVersionOf` relation to `10.5281/zenodo.22016452`, and an `IsPartOf` relation to ISSN `3139-6887`. One OpenAIRE result associated with one Zenodo record does not prove journal-wide indexing in OpenAIRE.

## 5. Public policy and claims requiring reconciliation

### 5.1 APC and author-guideline fees
Author Guidelines describe excess-page charges and a five-author limit. The APC page says there are no additional charges for co-authors and does not present the same excess-page terms. This is a public-policy inconsistency. Confirm the approved commercial policy and align all public pages, invoices and author communications. DOAJ expects charges from submission through publication to be clearly disclosed.

### 5.2 AI policy
Two policy sources were inspected: `src/features/policies/policy-data.tsx` and `src/features/policies/components/EthicsClient.tsx`.
- The AI policy metadata refers to “DOAJ 2024 standards”.
- The AI policy asks authors to disclose AI-assisted data analysis.
- The Ethics page prohibits AI use for data generation, collection, analysis and interpretation.
- The inspected AI policy does not provide a complete editor/editorial-staff AI-use policy or clear human-oversight requirements for routine automated tools.

Consolidate this into one authoritative, internally consistent policy aligned with Transparency Principles Version 5.0.

### 5.3 Endogeny threshold
The conflict-of-interest policy states a “DOAJ 25% annual endogeny ceiling”. For an issue-based journal, the current DOAJ guide applies the limit to either of the latest two issues; annual calculation applies to continuous-publication journals. Confirm IJITEST's publishing model and correct wording.

### 5.4 Preservation claims versus inspected implementation
The public archiving policy claims JATS 1.3 for every paper, PDF/A-1b with embedded fonts and Highwire metadata, geographically distributed S3 storage and automated point-in-time snapshots, perpetual availability through preservation partners, and Zenodo community mirroring.

Inspected source evidence:
- NestJS storage writes and reads files from a local filesystem directory configured by `STORAGE_DIR`.
- No S3 adapter or S3 SDK integration was found in the inspected application/storage-service source.
- Zenodo UI presents author self-archiving as optional; this is not proof of automatic journal-wide deposit.
- No PDF/A validator or PDF/A conversion pipeline was found in the source search.
- No named CLOCKSS, LOCKSS, Portico, Keepers Registry, Internet Archive or PubMed Central integration/partner record was found in inspected source.

This does not prove that no external Hostinger backup or separate agreement exists. Obtain evidence for storage topology, backup schedule, restore tests, preservation agreements, deposited records and PDF/A conformance. If evidence does not exist, revise the policy to describe actual practice.

### 5.5 Complaints, appeals and whistleblowers
A research-misconduct/whistleblower policy and public contact channels exist. The inspected policy pages did not establish a complete explicit process for complaints against the journal/editorial process and appeals of editorial decisions. Review against Transparency Principles V5 and COPE guidance.

### 5.6 Indexing claims
The inspected indexing page had conflicting statuses:
- Crossref shown as “Active Registration” in one component but DOI-prefix onboarding “In Progress” in the roadmap.
- Google Scholar shown as “Active Crawling” in one component but discovery “In Progress” in the roadmap.
- ROAD shown completed, but linked to a generic ROAD homepage rather than a journal record.
- OpenAIRE linked to one Zenodo article record, not a journal-level profile.
- “Now Indexing” logo grid included CiteFactor and SJIFactor while their status entries were “Under Evaluation”.
- Semantic Scholar and CiteSeerX claims need article-level evidence.

Separate ISSN/serial registries, DOI agencies, repositories/preservation services, discovery/search services, citation indexes and evaluation/ranking services. Each completed claim should link to an appropriate journal-level or article-level record and show exact status.

### 5.7 Editorial board
`src/features/public/data/editorial-board.ts` contained 22 editor-role entries and 3 reviewer-role entries in a static data file. This exceeds the code-list count of five editors, but does not verify qualifications, current affiliations, consent, availability, diversity or active responsibilities. Establish a controlled verification process.

## 6. Architecture inventory — initial

The Next.js application contains modules for public journal pages/policies; author submissions, tracking, revisions and profiles; editor/reviewer/admin panels; peer review and editorial actions; publication and issue archives; DOI registration/Crossref status; JATS, DOAJ, PubMed and OAI-PMH export paths; reference-extraction records and actions; payments, notifications, chat and event history.

The NestJS storage service contains local filesystem upload/download, DOCX/PDF processing, GROBID integration, file/process controllers and API-key authentication/configuration.

This is a substantial functional base. Module presence is not proof of workflow completeness. Full route/action/schema/data-flow and role-based testing remain outstanding.

## 7. Initial MWS MCP feedback

Positive:
- Explorer trees, workspace summaries, grep and bounded source reads made repository orientation efficient.
- MWS enabled inspection of Next.js and NestJS in one workflow.
- Unified `call_server` worked for Explorer and Terminal.
- Terminal requests were useful for read-only Crossref, DataCite, sitemap and OAI-PMH checks.

Friction:
- Terminal execution required an explicit workspace; the first request failed until one was supplied.
- Nested result envelopes and large grep artifacts sometimes required additional retrieval/pagination.
- Long source reads needed bounded line ranges to avoid truncation.

Improvement hypotheses:
- Normalize result envelopes.
- Improve pagination and artifact retrieval for large outputs.
- Add task-oriented cross-server orchestration.
- Produce evidence-linked audit reports connecting public claims, source paths, API responses and tests.
- Add reusable scholarly-publishing checks for Crossref DOI coverage, JATS schema validation, OAI-PMH conformance, DOI reconciliation and metadata completeness.
- Keep destructive operations approval-gated with secret redaction.

These are preliminary observations, not a complete MWS audit.

## 8. Initial priorities

1. Reconcile all 31 article DOIs; establish canonical DOI agency per article; investigate the duplicate pair and verify resolver targets.
2. Correct JATS/OAI metadata-format declarations; add references to JATS and Crossref deposits; validate XML; correct OAI earliest-datestamp semantics.
3. Reconcile fees, AI policy, endogeny and preservation claims against actual practice and evidence.
4. Verify each indexing/repository claim using the appropriate record.
5. Verify board membership, reviewer independence, conflicts, complaints/appeals and actual review counts.
6. Obtain evidence for backups, restore capability, off-site copies, PDF/A conformance and preservation agreements.
7. Trace author, reviewer, editor, finance, production and post-publication workflows across both repositories and the database.

## 9. Open questions

- Is ISSN `3139-6887` confirmed by the ISSN International Centre and ROAD, with matching title/publisher?
- Which articles use Crossref versus DataCite/Zenodo as primary DOI agency, and why?
- Is `10.68139/ijitest` aliased to `10.68139/ijitest.j2a6c1k001` in Crossref?
- Are Zenodo records journal deposits, author self-archives, version records or a mixture?
- What off-site storage, backup, restore and preservation agreements exist outside inspected source?
- Are published PDFs validated as PDF/A-1b?
- Does every article receive at least two independent reviews, and how are editor-authored papers handled?
- Are indexing claims supported by actual records at Google Scholar, Semantic Scholar, CiteSeerX, ROAD and OpenAIRE?
- What APC, waiver and page-charge policy is approved?
- Is IJITEST issue-based or continuous-publication?

## 10. Next audit tranche: publication lifecycle

Trace:
1. Author submission from UI through server action, schema, file storage and status transitions.
2. Editor assignment and reviewer invitation, acceptance, review and decision paths.
3. Accepted manuscript through production, DOI assignment, PDF/JATS generation and public publication.
4. Corrections/retractions and Crossref/DataCite updates.
5. Role-permission matrix and executable end-to-end test plan.

Do not implement fixes from this baseline until workflow behaviour, data ownership and editorial policy are confirmed. Preserve production data and existing work. Classify every finding as confirmed defect, policy inconsistency, unverified claim, risk or enhancement.
