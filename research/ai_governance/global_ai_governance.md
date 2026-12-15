---
id: global_ai_governance
title: "Global AI governance"
type: concept
summary: "EU AI Act, India, US (NIST AI RMF), China, UK, OECD, ISO/IEC 42001, ISO/IEC 23894, emerging standards — with automotive-software applicability noted"
layer: safety
tags: [ai/governance, regulation/eu-ai-act, ai/validation]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-14"
---

# Global AI governance

> **Disclaimer:** Research summary only, not legal advice. Status is summarised from the official sources cited, accessed 2026-12-14; verify the current text and application dates before relying on any statement here.

## Scope

EU AI Act, India, US (NIST AI RMF), China, UK, OECD, ISO/IEC 42001, ISO/IEC 23894, emerging standards — with automotive-software applicability noted for each. This note distinguishes binding legislation, treaties, voluntary standards/frameworks, and guidance, because they have different legal effects. It summarises official texts in the author's own words and does not reproduce copyrighted text beyond short titles and identifiers.

## Summary

- EU AI Act: risk-based framework; high-risk AI systems require conformity assessment, risk management, data governance, transparency, human oversight. As amended in 2026, the main high-risk dates are now 2 December 2027 (Annex III) and 2 August 2028 (Annex I products).
- US: sectoral approach; NIST AI RMF voluntary; executive orders and agency guidance. AI RMF 1.0 remains the published framework at the access date, with a draft revision released 9 December 2026.
- China: algorithm registration/filing, data security, and generative AI measures for services offered to the public in China.
- India: emerging framework; advisory guidelines and sectoral regulators. The binding instrument evidenced here is the Digital Personal Data Protection Act, 2023 and its 2025 Rules; the November 2025 India AI Governance Guidelines are guidance, not an enacted AI Act.
- UK: pro-innovation, sector-led. Five principles are implemented through existing regulators; the House of Commons Library states there is no AI-specific legislation covering AI as a technology.
- OECD: AI principles (human-centred, fair, transparent, robust) in a Council Recommendation — an intergovernmental standard, not a domestic statute by itself.
- ISO/IEC 42001: voluntary AI management-system standard with certifiable requirements.
- ISO/IEC 23894: voluntary AI risk-management guidance.

### At a glance

| Jurisdiction / body | Instrument | Legal status in this summary |
|---|---|---|
| European Union | Regulation (EU) 2024/1689 (AI Act), as amended by Regulation (EU) 2026/1744 | Binding regulation, directly applicable; phased application |
| India | DPDP Act, 2023 and DPDP Rules, 2025; India AI Governance Guidelines (2025) | Binding data-protection law/rules; guidelines are non-binding policy guidance |
| United States | NIST AI RMF 1.0 (NIST AI 100-1) | Voluntary risk-management framework |
| China | Generative AI Interim Measures (2023); Algorithm Recommendation Provisions (2022) | Binding departmental rules for in-scope services in China |
| United Kingdom | 2023 AI Regulation White Paper and regulator guidance | Policy framework and guidance; no AI-specific statute evidenced |
| OECD | Recommendation on Artificial Intelligence, OECD/LEGAL/0449 | Intergovernmental standard / recommendation |
| Council of Europe | Framework Convention on AI, CETS No. 225 | Treaty; entry into force depends on ratifications (see below) |
| ISO/IEC | ISO/IEC 42001:2023; ISO/IEC 23894:2023 | Voluntary international standards unless adopted by law, contract, or procurement |

## European Union — AI Act

- **Official title/identifier:** Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act), OJ L, 2024/1689, 12 July 2024 [EUR-Lex consolidated text](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng).
- **Issuing authority / jurisdiction:** European Parliament and Council; EU-wide, with the regulation stating it is binding and directly applicable in all Member States.
- **Legal status:** Binding legislation. The Commission describes it as the first comprehensive legal framework on AI and sets out a risk-based approach for developers and deployers [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).
- **Entry into force:** 1 August 2024 [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).

### Risk classes

- **Unacceptable risk / prohibited practices:** The Commission lists nine prohibited practices after the 2026 amendment. Prohibitions 1–8 applied from February 2025; prohibition 9 — AI systems generating non-consensual sexually explicit/intimate content or child sexual abuse material — applies from 2 December 2026 [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).
- **High risk:** AI uses that can pose serious risks to health, safety, or fundamental rights, including safety components in critical infrastructures such as transport and AI-based safety components of products [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).
- **Transparency risk:** Disclosure duties for certain systems, for example informing people they are interacting with AI and labelling certain AI-generated content; the Commission states these transparency rules come into effect in August 2026 [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).
- **Minimal/no risk:** The Commission states the Act does not introduce rules for AI deemed minimal or no risk and that most current EU AI use falls in this category [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).
- **General-purpose AI (GPAI) models** are a separate layer: rules on transparency, copyright, and (for systemic-risk models) safety/security apply from August 2025 [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).

### When is an automotive system "high-risk"? — read carefully

**Do not assume every automotive AI system is high-risk.** Classification depends on intended purpose and the two routes in Article 6.

- **Route 1 — Annex I regulated products (Article 6(1)).** Both conditions must be met: (a) the AI system is intended as a safety component of a product, or is itself a product, covered by Union harmonisation legislation listed in Annex I; **and** (b) that product must undergo third-party conformity assessment under that legislation [Article 6 — AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-6). The Service Desk summarises the same two cumulative conditions, and explains a "safety component" by reference to a safety function or to failure/malfunctioning that would endanger health, safety, or property [High-risk AI in regulated products](https://ai-act-service-desk.ec.europa.eu/en/high-risk-ai-regulated-products).
- As amended, Article 6(1a)–(1c) adds that systems used **solely** for non-safety assistance, optimisation, efficiency, automation/convenience, or quality control do not qualify as safety components, whereas systems whose failure would endanger health and safety do qualify; a third-party assessment required only for non-health/safety risks (e.g. radio spectrum/electromagnetic interference not affecting health and safety) does not by itself meet condition (b) [Article 6 — AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-6).
- **Route 2 — Annex III listed uses (Article 6(2)).** AI systems listed in Annex III are high-risk, subject to a documented derogation where the system does not pose a significant risk and meets the conditions in Article 6(3); profiling of natural persons always remains high-risk [Article 6 — AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-6). For road transport, Annex III point 2 covers AI intended as safety components in management/operation of road traffic as critical infrastructure [Annex III](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3).
- **Practical consequence for vehicles:** an in-vehicle assistant, navigation aid, or quality-control tool is not high-risk merely because it is "AI in a car" or "automotive software". The analysis turns on safety function / failure effect, Annex I product coverage, whether third-party conformity assessment is required for that product, and any Annex III use — system by system, intended purpose by intended purpose.

### Annex I / II sectoral overlap and motor-vehicle type approval

- Annex I Section B ("other Union harmonisation legislation") lists, at item 18, Regulation (EU) 2018/858 on approval and market surveillance of motor vehicles and their trailers and of systems/components/separate technical units for such vehicles, and at item 19, Regulation (EU) 2019/2144 on type-approval requirements for motor vehicles regarding general safety and protection of occupants and vulnerable road users [Annex I](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-1). Those are the type-approval instruments that can bring an Annex I safety-component analysis into play — they do not make every vehicle function high-risk.
- The AI Act itself amends Regulation (EU) 2018/858 (Article 107) and Regulation (EU) 2019/2144 (Article 109) [AI Act Service Desk — Annex I](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-1). Article 107 adds that, when adopting delegated acts under Regulation (EU) 2018/858 concerning AI safety components, the Chapter III Section 2 high-risk requirements shall be taken into account [Article 107 — AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-107).
- **Annex II is not sectoral product legislation.** In the consolidated text Annex II is the list of criminal offences referred to for a prohibited-practice provision [Annex II](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-2). Summaries that treat "Annex I/II" as two product lists conflate different annexes; the product-legislation list relevant to vehicles is Annex I, and the use-case list is Annex III.
- The Commission states the 2026 Digital Omnibus clarifies the interplay between the AI Act and EU product-safety laws, in particular the Machinery Regulation, to avoid duplication between sectoral and AI rules [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai). TODO(author): map, per vehicle system category, which conformity-assessment route applies under Regulations (EU) 2018/858 and 2019/2144 as amended, and where the AI Act assessment sits inside type approval rather than beside it.

### High-risk obligations (in outline)

For high-risk systems the Commission lists, before market placement: adequate risk assessment and mitigation; high-quality datasets; logging/traceability; detailed documentation; clear information to deployers; appropriate human oversight; and a high level of robustness, cybersecurity, and accuracy [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai). The corresponding requirement headings in Chapter III Section 2 are risk management, data/data governance, technical documentation, record-keeping, transparency/information to deployers, human oversight, and accuracy/robustness/cybersecurity (Articles 9–15, listed in the [Article 6 explorer page](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-6)). Provider duties also include a post-market monitoring system, and providers/deployers report serious incidents and malfunctioning [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai). A conformity assessment and declaration are part of the provider process before placing on the market, as shown in the Commission's lifecycle summary [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).

### Phased application — as amended in 2026 (important)

Do not use the pre-amendment "2 August 2026 / 2 August 2027" high-risk dates without checking the amendment. Regulation (EU) 2026/1744 of 8 July 2026 (Digital Omnibus on AI), published in the Official Journal 24 July 2026, amends Regulation (EU) 2024/1689 [Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng), and entered into force 27 July 2026 [AI Omnibus enters into force](https://digital-strategy.ec.europa.eu/en/news/ai-omnibus-enters-force). Consolidated Article 113 now provides [Article 113 — AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-113):

| Provision | Applies from |
|---|---|
| Chapters I–II (general provisions / prohibitions), with stated exceptions for new Article 5 points | 2 February 2025 (new points from 2 December 2026) |
| Chapter III Section 4, Chapter V (GPAI), Chapter VII, Chapter XII and Article 78 (with stated exceptions) | 2 August 2025 |
| General application date stated in Article 113 | 2 August 2026 |
| Articles 102–110 (sectoral amendments, incl. motor vehicles) | 27 July 2026 |
| Chapter III Sections 1–3 for Annex III high-risk systems (Article 6(2)) | **2 December 2027** |
| Chapter III Sections 1–3 for Annex I high-risk systems (Article 6(1)) | **2 August 2028** |

The Commission's timeline page matches this: entry into force 1 August 2024; prohibitions/AI literacy 2 February 2025; governance and GPAI 2 August 2025; Annex III extension to 2 December 2027 and Annex I extension to 2 August 2028 following the AI Omnibus [European Commission AI Act page](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).

## India

- **Binding data-protection law — Digital Personal Data Protection Act, 2023 (No. 22 of 2023).** Enacted 11 August 2023; it governs processing of digital personal data, recognising rights of individuals and lawful processing purposes [DPDP Act, 2023 (MeitY PDF)](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf). The DPDP Rules, 2025 were notified in November 2025; the Press Information Bureau states this marks full operationalisation of the Act, with an 18-month phased compliance timeline [PIB — DPDP Rules 2025 notified](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655&lang=2&reg=48), and the notified Rules text is held by MeitY [DPDP Rules, 2025 (MeitY PDF)](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf).
- **AI-specific instrument evidenced — India AI Governance Guidelines (2025).** On 5 November 2025 MeitY, under the IndiaAI Mission, unveiled the India AI Governance Guidelines, described by PIB as a framework with seven guiding principles ("Sutras"), recommendations across six pillars, and practical guidelines for industry, developers, and regulators [PIB — MeitY unveils India AI Governance Guidelines](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2186639). PIB reports the MeitY Secretary emphasising use of existing legislation wherever possible, with human-centricity at the heart of the approach [PIB — MeitY unveils India AI Governance Guidelines](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2186639).
- **Status statement:** The official sources consulted for this note evidence (i) a binding personal-data Act/Rules and (ii) AI governance **guidelines**, but do not evidence an enacted economy-wide AI Act. TODO(author): exhaustive check of the Gazette/Parliament record for any AI Act or AI Bill introduced/enacted after the 5 November 2025 guidelines, before stating a negative as settled fact.
- **Automotive-software applicability:** DPDP duties are engaged where vehicle software processes digital personal data (for example connected-vehicle, telematics, driver-account, or in-cabin data — applicability is fact-specific). The guidelines are relevant as governance expectations for developers/deployers and regulators, not as a vehicle approval regime. TODO(author): check sectoral Indian automotive/road-transport rules separately; they are not established by the sources above.

## United States — NIST AI RMF and sectoral approach

- **Official title/identifier:** Artificial Intelligence Risk Management Framework (AI RMF 1.0), NIST AI 100-1 [NIST AI RMF 1.0 (PDF)](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf).
- **Issuing authority / jurisdiction:** National Institute of Standards and Technology (NIST), US Department of Commerce. NIST states it published AI RMF 1.0 in early 2023 carrying out an assignment in the National AI Innovation Act of 2020 [NIST AI Risk Management Framework page](https://www.nist.gov/itl/ai-risk-management-framework).
- **Legal status:** Voluntary framework. NIST describes the AI RMF as a set of guidelines for voluntary use to improve incorporation of trustworthiness into design, development, use, and evaluation of AI products, services, and systems [NIST AI Risk Management Framework page](https://www.nist.gov/itl/ai-risk-management-framework). It is not, by itself, a market-approval regulation for vehicles.
- **Core functions:** **Govern** (cross-cutting: culture, accountability, policies, workforce, third-party/supply-chain risk), **Map** (establish context and frame risks/impacts), **Measure** (test/evaluate with quantitative and qualitative methods, incl. TEVV), and **Manage** (prioritise, respond to, monitor, and communicate risk; plan incident response/recovery) [NIST AI RMF Core](https://airc.nist.gov/AI_RMF_Knowledge_Base/AI_RMF/Core_And_Profiles/5-sec-core). NIST stresses the functions are iterative and applied across the AI lifecycle, not a rigid checklist [NIST AI RMF Core](https://airc.nist.gov/AI_RMF_Knowledge_Base/AI_RMF/Core_And_Profiles/5-sec-core).
- **Status at access date (2026-12-14):** NIST states AI RMF 1.0 is being revised as part of the White House AI Action Plan, and that on 9 December 2026 it released the **draft** Super Intelligence Risk Management Framework (SI RMF) 2.0, soliciting comments until 8 February 2027 [NIST AI Risk Management Framework page](https://www.nist.gov/itl/ai-risk-management-framework). Treat the draft as a draft, not as the final framework. The July 2025 White House AI Action Plan had recommended revision of the NIST AI RMF through the Department of Commerce/NIST [America's AI Action Plan (White House PDF)](https://www.whitehouse.gov/wp-content/uploads/2025/07/Americas-AI-Action-Plan.pdf).
- **Sectoral/automotive relevance:** US handling evidenced here is sector-specific technical work rather than a single AI approval statute: NIST's automated-vehicles work addresses measurement methods for AV sensors/perception, AI, cybersecurity, and communications [NIST Automated Vehicles](https://www.nist.gov/automated-vehicles). For automotive software, the RMF is best used as an engineering risk-management structure alongside applicable US vehicle, safety, privacy, and sector rules. TODO(author): name and cite the competent US sector regulators/statutes from primary sources before mapping vehicle-specific legal duties; not established by the NIST sources above.

## China

Summaries below are the author's paraphrase of the Chinese official texts; article-level duties should be checked against the Chinese text before reliance.

- **Generative AI — Interim Measures for the Management of Generative AI Services.** Issued jointly by the Cyberspace Administration of China (CAC) and six other departments (Order No. 15), published 13 July 2023 and effective **15 August 2023** [CAC — Generative AI Interim Measures](https://www.cac.gov.cn/2023-07/13/c_1690898327029107.htm).
  - **Scope (paraphrased):** using generative AI technology to provide services to the public in China that generate text, images, audio, video, etc. R&D/application by organisations that does not provide generative AI services to the public in China is stated not to fall under these Measures.
  - **Key duties (paraphrased):** lawful-source training data and respect for IP/personal-information duties; content-safety and anti-discrimination expectations; transparency and labelling of generated image/video content under the deep-synthesis rules; user agreements, complaint channels, and handling of unlawful content/users; and, for services with public-opinion or social-mobilisation attributes, safety assessment plus algorithm filing/change/cancellation under the Algorithm Recommendation Provisions.
- **Algorithm recommendation — Provisions on the Management of Internet Information Services' Algorithmic Recommendation.** Issued by CAC with the Ministry of Industry and Information Technology, Ministry of Public Security, and State Administration for Market Regulation (Order No. 9), signed 31 December 2021 and effective **1 March 2022** [CAC — Algorithm Recommendation Provisions](https://www.cac.gov.cn/2022-01/04/c_1642894606364259.htm).
  - **Scope (paraphrased):** providing internet information services in China using recommendation algorithms, expressly including generative/synthetic, personalised-push, sorting/selection, retrieval/filtering, and scheduling/decision algorithms.
  - **Key duties (paraphrased):** algorithm-security responsibility and regular review/evaluation of mechanisms, models, data, and outcomes; transparency about the service and its basic principles; user choice/opt-out and label controls; protections for minors, older people, workers, and consumers; complaint routes; graded/classified supervision; and filing — for providers with public-opinion/social-mobilisation attributes, filing information within ten working days of providing the service, with change/cancellation filings and display of the filing number.
- **Automotive-software applicability:** The China instruments are service-facing, not a vehicle type-approval code. They are most directly relevant where a vehicle offers public-facing generative-AI services (e.g. in-car generative assistants/content) in China or internet information services using recommendation algorithms in China. Purely internal/no-public-service R&D is treated differently under the generative-AI Measures as noted above. TODO(author): verify any post-2023 amendments and the AI-generated-content labelling measures in official Chinese sources, and confirm an authoritative English translation before quoting duties.

## United Kingdom

- **Official instrument:** *A pro-innovation approach to AI regulation* (AI Regulation White Paper), presented to Parliament 29 March 2023 (CP 815) [GOV.UK White Paper](https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper).
- **Approach/legal status:** A principles-based, pro-innovation framework to be delivered through existing sector regulators rather than a new AI regulator. The five principles are: safety, security and robustness; appropriate transparency and explainability; fairness; accountability and governance; contestability and redress [GOV.UK White Paper](https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper). The White Paper states the principles would not initially be put on a statutory footing and would be issued on a non-statutory basis for implementation by regulators [GOV.UK White Paper](https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper).
- **Implementation guidance:** February 2024 initial guidance for regulators describes the principles as voluntary and regulators' consideration as discretionary, with tools/guidance tailored to each remit [GOV.UK guidance for regulators](https://www.gov.uk/government/publications/implementing-the-uks-ai-regulatory-principles-initial-guidance-for-regulators/implementing-the-uks-ai-regulatory-principles-initial-guidance-for-regulators). In May 2024 the government collected regulators' strategic approaches to AI, stating the principles-based framework is delivered through existing regulators using their sector expertise [GOV.UK Regulators' strategic approaches to AI](https://www.gov.uk/government/publications/regulators-strategic-approaches-to-ai/regulators-strategic-approaches-to-ai).
- **Current status evidenced:** The House of Commons Library (30 November 2026) states the UK does not have AI-specific regulation/legislation covering AI as a technology; AI is regulated in the context of use through existing frameworks, and signalled binding frontier-model legislation had not been forthcoming as of that briefing [House of Commons Library — AI regulation in the UK](https://commonslibrary.parliament.uk/research-briefings/cbp-10003).
- **Automotive-software applicability:** Context/sector-led: the question is which existing UK laws and regulator expectations apply to the particular vehicle/software use (safety, product, data protection, equality, consumer, road-traffic/vehicle regimes), rather than a single AI approval. TODO(author): re-check Parliament/GOV.UK after 30 November 2026 for any enacted AI legislation before the access date is relied on.

## International instruments

### OECD AI Principles

- **Official title/identifier:** Recommendation of the Council on Artificial Intelligence, OECD/LEGAL/0449 [OECD Legal Instruments](https://legalinstruments.oecd.org/en/instruments/oecd-legal-0449).
- **Issuing authority / dates:** OECD Council; adopted 22 May 2019 and amended/updated 3 May 2024 [OECD Legal Instruments](https://legalinstruments.oecd.org/en/instruments/oecd-legal-0449). The OECD describes the update as addressing general-purpose/generative AI developments including privacy, IP, safety, and information integrity [OECD press release on updated AI Principles](https://www.oecd.org/en/about/news/press-releases/2024/05/oecd-updates-ai-principles-to-stay-abreast-of-rapid-technological-developments.html).
- **Legal status:** Intergovernmental standard/recommendation (five values-based principles for trustworthy AI plus five recommendations to governments), not a self-executing vehicle regulation [OECD Legal Instruments](https://legalinstruments.oecd.org/en/instruments/oecd-legal-0449). In general terms the values cover inclusive growth/well-being, human rights/fairness/privacy, transparency/explainability, robustness/security/safety, and accountability.
- **Automotive relevance:** A common policy vocabulary and benchmark for national frameworks (its AI-system definitions are widely reused); for a vehicle programme it informs governance expectations rather than granting type approval.

### Council of Europe Framework Convention on AI

- **Official title/identifier:** Framework Convention on Artificial Intelligence and Human Rights, Democracy and the Rule of Law, CETS No. 225 [Council of Europe — Framework Convention](https://www.coe.int/en/web/artificial-intelligence/the-framework-convention-on-artificial-intelligence).
- **Issuing authority / dates:** Council of Europe; adopted 17 May 2024 and opened for signature 5 September 2024 [Council of Europe — Framework Convention](https://www.coe.int/en/web/artificial-intelligence/the-framework-convention-on-artificial-intelligence).
- **Legal status:** Described by the Council of Europe as the first international legally binding treaty in this field, but treaty obligations bite for a state when it becomes bound under the Convention's entry-into-force/ratification conditions [Council of Europe — Framework Convention](https://www.coe.int/en/web/artificial-intelligence/the-framework-convention-on-artificial-intelligence); the Treaty Office lists entry into force by reference to five ratifications including at least three Council of Europe member states [Council of Europe Treaty Office — CETS 225](https://www.coe.int/en/web/Conventions/full-list?module=signatures-by-treaty&treatynum=225&lang=en). TODO(author): verify the ratification count and exact entry-into-force date from the Treaty Office chart at the moment of reliance; the Council of Europe page accessed for this note lists parties/signatories dynamically.
- **Substance (paraphrased):** lifecycle activities should respect human dignity/autonomy, equality/non-discrimination, privacy/data protection, transparency/oversight, accountability, reliability, and safe innovation; parties must address risk/impact assessment, remedies/procedural safeguards, and complaint possibilities, with a Conference of the Parties follow-up mechanism [Council of Europe — Framework Convention](https://www.coe.int/en/web/artificial-intelligence/the-framework-convention-on-artificial-intelligence).
- **Automotive relevance:** A human-rights/democracy framing for state implementation (public authorities and private actors acting for/on behalf of them, with stated options for private-sector implementation). It is not an EU vehicle type-approval instrument; its practical effect for a manufacturer flows through implementing national/EU law.

### ISO/IEC 42001:2023 — AI management systems

- **Official title:** ISO/IEC 42001:2023, Information technology — Artificial intelligence — Management system [ISO/IEC 42001](https://www.iso.org/standard/42001).
- **Issuing authority / status:** ISO/IEC (developed under ISO/IEC JTC 1/SC 42); an international **standard** specifying requirements for establishing, implementing, maintaining, and continually improving an Artificial Intelligence Management System (AIMS) [ISO/IEC 42001](https://www.iso.org/standard/42001). ISO describes it as a management-system standard using Plan-Do-Check-Act, focused on organisational governance of AI rather than the details of a specific AI application [ISO/IEC 42001](https://www.iso.org/standard/42001).
- **Automotive-software applicability:** Useful as an organisation-wide management-system backbone (policies, roles, risk/opportunity processes, operation, performance evaluation, improvement) for suppliers/OEMs deploying AI across products. Certification against it is a separate conformity activity; the standard does not itself approve a vehicle system for the road.

### ISO/IEC 23894:2023 — AI risk-management guidance

- **Official title:** ISO/IEC 23894:2023, Information technology — Artificial intelligence — Guidance on risk management [ISO/IEC 23894](https://www.iso.org/standard/77304.html).
- **Issuing authority / status:** ISO/IEC JTC 1/SC 42; published international standard providing **guidance** (not a management-system requirements standard) on managing AI-specific risks and integrating risk management into AI activities/functions [ISO/IEC 23894](https://www.iso.org/standard/77304.html). ISO states the guidance can be customised to an organisation and its context [ISO/IEC 23894](https://www.iso.org/standard/77304.html).
- **Automotive-software applicability:** A method reference for risk criteria, assessment, treatment, monitoring/review, and recording/reporting across the AI lifecycle; it complements ISO/IEC 42001 (management system) and sector safety processes but does not replace them.

**Standards note:** ISO/IEC standards are voluntary unless a law, regulation, contract, or customer/procurement requirement makes them applicable. That distinction is the author's reading aid, not a claim that any particular standard is legally mandated for a given vehicle system.

## Cross-cutting implications for automotive software (author synthesis)

- **Classify by purpose and context, not by the label "automotive AI".** The EU analysis turns on safety function/failure effect, Annex I coverage plus third-party assessment, and Annex III use; the UK approach is explicitly context-based through existing regulators.
- **Separate three questions:** (1) Is this a regulated product/safety component requiring a sector conformity route? (2) What governance/risk-management system evidences control (NIST RMF, ISO/IEC 42001/23894, OECD principles as benchmarks)? (3) What data-protection and consumer-facing duties apply to personal data and public AI services (e.g. India DPDP, China service rules)?
- **Voluntary frameworks help engineering governance; they do not grant market access.** NIST RMF and ISO standards structure risk work, while binding duties come from applicable legislation/sector approval regimes identified jurisdiction by jurisdiction.
- **Public-facing generative/recommendation features attract service rules** (transparency/labelling, filing, complaints) in China and transparency duties in the EU, even when the underlying model is also used inside a vehicle.

## Evidence limitations

- Regulatory status evolving; verify before publication. This note is only as current as the access date in the heading.
- TODO(author): India — exhaustive Gazette/Parliament check for any enacted/introduced omnibus AI Act after the November 2025 guidelines.
- TODO(author): EU — per-category mapping of Regulations (EU) 2018/858 / 2019/2144 conformity routes for AI safety components, and status of harmonised standards supporting the AI Act.
- TODO(author): US — primary-source mapping of competent sector regulators for road vehicles (the NIST sources here do not establish that mapping).
- TODO(author): China — check post-2023 amendments/labelling measures and obtain/verify an official English translation if duties will be quoted operationally.
- TODO(author): UK and Council of Europe — re-verify legislative/ratification status at reliance date (Commons Library briefing is dated 30 November 2026; Treaty Office chart is dynamic).
- TODO(author): GDPR/ePrivacy and UNECE vehicle regulations are outside the official sources used here and are not summarised; do not infer their interaction with the instruments above from this note.

## Sources (accessed 2026-12-14)

- Regulation (EU) 2024/1689 (consolidated, 27 July 2026) — EUR-Lex — https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng — 13 June 2024 (as amended 2026).
- Regulation (EU) 2026/1744 (Digital Omnibus on AI) — EUR-Lex — https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng — 8 July 2026; OJ 24 July 2026.
- AI Act — European Commission (Shaping Europe's digital future) — https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai — page updated 27 November 2026.
- AI Omnibus enters into force — European Commission — https://digital-strategy.ec.europa.eu/en/news/ai-omnibus-enters-force — 27 July 2026.
- Article 113: Entry into force and application — AI Act Service Desk (advisory, based on EUR-Lex consolidated text) — https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-113.
- Article 6: Classification rules for high-risk AI systems — AI Act Service Desk — https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-6.
- High-risk AI in regulated products — AI Act Service Desk — https://ai-act-service-desk.ec.europa.eu/en/high-risk-ai-regulated-products.
- Annex I — AI Act Service Desk — https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-1.
- Annex II — AI Act Service Desk — https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-2.
- Annex III — AI Act Service Desk — https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3.
- Article 107: Amendment to Regulation (EU) 2018/858 — AI Act Service Desk — https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-107.
- The Digital Personal Data Protection Act, 2023 (No. 22 of 2023) — Ministry of Electronics and Information Technology (MeitY) — https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf — 11 August 2023.
- Digital Personal Data Protection Rules, 2025 — MeitY — https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf — notified November 2025.
- DPDP Rules, 2025 Notified (backgrounder) — Press Information Bureau, Government of India — https://pib.gov.in/PressReleasePage.aspx?PRID=2190655&lang=2&reg=48 — 17 November 2025.
- MeitY Unveils India AI Governance Guidelines under IndiaAI Mission — Press Information Bureau — https://www.pib.gov.in/PressReleasePage.aspx?PRID=2186639 — 5 November 2025.
- AI Risk Management Framework (AI RMF 1.0), NIST AI 100-1 — National Institute of Standards and Technology — https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf — 26 January 2023.
- AI Risk Management Framework — NIST — https://www.nist.gov/itl/ai-risk-management-framework — page as accessed (includes 9 December 2026 draft notice).
- AI RMF Core (Section 5) — NIST AI Resource Center — https://airc.nist.gov/AI_RMF_Knowledge_Base/AI_RMF/Core_And_Profiles/5-sec-core — excerpt from AI RMF 1.0 (2023).
- America's AI Action Plan — The White House — https://www.whitehouse.gov/wp-content/uploads/2025/07/Americas-AI-Action-Plan.pdf — July 2025.
- Automated vehicles — NIST — https://www.nist.gov/automated-vehicles.
- Interim Measures for the Management of Generative AI Services (生成式人工智能服务管理暂行办法, Order No. 15) — Cyberspace Administration of China — https://www.cac.gov.cn/2023-07/13/c_1690898327029107.htm — effective 15 August 2023.
- Provisions on the Management of Internet Information Services' Algorithmic Recommendation (互联网信息服务算法推荐管理规定, Order No. 9) — Cyberspace Administration of China — https://www.cac.gov.cn/2022-01/04/c_1642894606364259.htm — effective 1 March 2022.
- A pro-innovation approach to AI regulation (White Paper, CP 815) — GOV.UK / Department for Science, Innovation and Technology — https://www.gov.uk/government/publications/ai-regulation-a-pro-innovation-approach/white-paper — 29 March 2023 (updated 3 August 2023).
- Implementing the UK's AI regulatory principles: initial guidance for regulators — GOV.UK — https://www.gov.uk/government/publications/implementing-the-uks-ai-regulatory-principles-initial-guidance-for-regulators/implementing-the-uks-ai-regulatory-principles-initial-guidance-for-regulators — 6 February 2024.
- Regulators' strategic approaches to AI — GOV.UK — https://www.gov.uk/government/publications/regulators-strategic-approaches-to-ai/regulators-strategic-approaches-to-ai — 1 May 2024.
- AI regulation in the UK (Research Briefing CBP-10003) — House of Commons Library — https://commonslibrary.parliament.uk/research-briefings/cbp-10003 — 30 November 2026.
- Recommendation of the Council on Artificial Intelligence, OECD/LEGAL/0449 — OECD Legal Instruments — https://legalinstruments.oecd.org/en/instruments/oecd-legal-0449 — adopted 22 May 2019, amended 3 May 2024.
- OECD updates AI Principles to stay abreast of rapid technological developments — OECD — https://www.oecd.org/en/about/news/press-releases/2024/05/oecd-updates-ai-principles-to-stay-abreast-of-rapid-technological-developments.html — 3 May 2024.
- The Framework Convention on Artificial Intelligence — Council of Europe — https://www.coe.int/en/web/artificial-intelligence/the-framework-convention-on-artificial-intelligence — opened for signature 5 September 2024.
- Council of Europe Framework Convention on AI (CETS No. 225) — signatures/ratifications chart, Treaty Office — https://www.coe.int/en/web/Conventions/full-list?module=signatures-by-treaty&treatynum=225&lang=en.
- ISO/IEC 42001:2023 — AI management systems — ISO — https://www.iso.org/standard/42001 — 2023.
- ISO/IEC 23894:2023 — AI: Guidance on risk management — ISO — https://www.iso.org/standard/77304.html — 2023.
