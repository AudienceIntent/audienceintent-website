---
title: Are You Tracking the Wrong Prompts? How to Build an AEO Prompt Set That
  Drives Recommendations
meta_title: "AEO Prompt Sets: Keep, Rewrite or Drop Each Prompt"
date: 2026-12-17T16:15:00.000-05:00
category: AI Recommended
author: Kevin Bovett - AudienceIntent
description: Build an AEO prompt set around buying intent. Sort informational
  and high-intent prompts, then keep, rewrite, or drop each one. Start your
  audit today.
focus_keyword: AEO Prompt
image: /images/uploads/are-you-tracking-the-wrong-prompts.jpg
og_image: /images/uploads/are-you-tracking-the-wrong-prompts.jpg
schema: >-
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": "https://www.audienceintent.ai/insights/are-you-tracking-the-wrong-prompts-how-to-build-an-aeo-prompt-set-that-drives-recommendations#article",
        "headline": "Are You Tracking the Wrong Prompts? How to Build an AEO Prompt Set That Drives Recommendations",
        "description": "Build an AEO prompt set around buying intent. Sort informational and high-intent prompts, then keep, rewrite, or drop each one.",
        "image": {
          "@type": "ImageObject",
          "url": "https://www.audienceintent.ai/images/uploads/are-you-tracking-the-wrong-prompts.jpg",
          "width": 1600,
          "height": 900
        },
        "datePublished": "2026-12-17",
        "dateModified": "2026-12-17",
        "author": {
          "@type": "Person",
          "@id": "https://www.audienceintent.ai/about#kevin-bovett",
          "name": "Kevin Bovett",
          "url": "https://www.audienceintent.ai/about",
          "sameAs": [
            "https://www.linkedin.com/in/kevinbovett/",
            "https://www.crunchbase.com/person/kevin-bovett"
          ]
        },
        "publisher": {
          "@type": "Organization",
          "@id": "https://www.audienceintent.ai/#organization",
          "name": "AudienceIntent",
          "logo": {
            "@type": "ImageObject",
            "url": "https://www.audienceintent.ai/images/uploads/audienceintent-logo.png",
            "width": 512,
            "height": 512
          }
        },
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": "https://www.audienceintent.ai/insights/are-you-tracking-the-wrong-prompts-how-to-build-an-aeo-prompt-set-that-drives-recommendations"
        },
        "articleSection": "AI Recommended",
        "keywords": "AEO Prompt",
        "wordCount": 2908,
        "inLanguage": "en-US"
      },
      {
        "@type": "FAQPage",
        "@id": "https://www.audienceintent.ai/insights/are-you-tracking-the-wrong-prompts-how-to-build-an-aeo-prompt-set-that-drives-recommendations#faq",
        "inLanguage": "en-US",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How many prompts should I track in total?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "There is no universal number, but a practical starting point is 65 to 110 prompts split across three tiers: 25 to 40 in Tier 1 (BOFU), 20 to 30 in Tier 2 (MOFU), and 20 to 40 in Tier 3 (TOFU). The exact count matters less than the ratio. If more than half your tracked prompts are informational, your visibility metrics will not reflect your actual recommendation rate."
            }
          },
          {
            "@type": "Question",
            "name": "Should I track TOFU prompts at all?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, but separately. TOFU prompts are useful for monitoring topical authority and identifying content gaps. They should not be mixed into the same set as your BOFU prompts or weighted equally in your visibility score. Track them monthly rather than daily, and use them as a content planning signal rather than a performance metric."
            }
          },
          {
            "@type": "Question",
            "name": "What if I do not know whether a prompt is TOFU or BOFU?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Apply the vendor test: could an AI engine give a complete, satisfying answer to this question without naming a single company? If yes, it is TOFU. If the question requires naming a vendor, provider, or specific service, it is BOFU. When you are unsure, it is usually MOFU, an evaluation prompt worth tracking in Tier 2."
            }
          },
          {
            "@type": "Question",
            "name": "How often should I audit my prompt set?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "A full audit every quarter is a reasonable cadence for most teams. Between audits, review your Tier 2 prompts monthly and move any that have started generating vendor mentions up to Tier 1. If your category is changing quickly, for example if new competitors are entering or a new buying pattern is emerging, audit more frequently."
            }
          },
          {
            "@type": "Question",
            "name": "What is the difference between a mention and a citation in AEO reporting?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "A mention is when an AI engine names your brand in an answer. A citation is when it links to your content as a source. Both matter, but they measure different things. Mentions reflect recommendation behavior. Citations reflect content authority. BOFU prompts should drive mentions. TOFU prompts are more likely to drive citations. For a full breakdown of how AEO metrics are tracked and reported, the distinction between these two signals shapes how you interpret your visibility score."
            }
          },
          {
            "@type": "Question",
            "name": "Can I reuse the same prompts for SEO keyword research?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Partially. Some BOFU prompts overlap with high-intent search queries and are worth targeting in both channels. But the two disciplines are not the same. SEO and AEO serve different goals, and a prompt that performs well in AI answers may not map to a high-volume search keyword. Build your prompt set for AI behavior first, then check for SEO overlap as a secondary step."
            }
          }
        ]
      }
    ]
  }
---
Most AEO prompt sets have the same problem: they are long on curiosity and short on intent.

A team will spend a week building out a list of questions their audience might ask AI. They end up with 80, 90, sometimes over 100 prompts. The list looks thorough. It covers every stage of the topic. But when they check their visibility reports, the numbers that matter most, vendor mentions, recommendations, and citation-to-conversion signals, are thin.

The reason is almost always the same. The prompt set is weighted toward informational questions that an AI engine answers without naming anyone. Questions like "how does X work" or "what is Y" generate answers, but those answers rarely say "you should contact [your company]." They explain a concept and move on.

**The core problem:** a large prompt set built around informational questions measures how well AI engines understand your topic, not how often they recommend your business.

This guide explains how to separate informational top-of-funnel prompts from high-intent prompts that are more likely to generate vendor mentions, how to decide which prompts belong in your tracked set, and how to apply a simple keep, rewrite, or drop framework to any prompt list you already have.

> **Key Takeaways**
> 
> -   Informational (TOFU) prompts build topical authority but rarely produce vendor recommendations.
>     
> -   High-intent (BOFU) prompts, those that reflect a buying decision or vendor comparison, are where AI engines name specific businesses.
>     
> -   A well-structured AEO prompt set is not the longest one. It is the one most likely to surface your brand at the moment someone is ready to act.
>     
> -   You do not need to delete your TOFU prompts. You need to track them separately and weight your content investment toward the prompts that drive recommendations.
>     
> -   The keep, rewrite, or drop framework gives you a repeatable way to audit any prompt list in under an hour.
>     

## What TOFU and BOFU Mean in an AEO Context

The terms come from content marketing, but they map cleanly onto how AI engines behave.

### TOFU prompts: informational questions

Top-of-funnel prompts are questions someone asks when they are learning, not buying. They want to understand a concept, compare approaches, or get context on a problem. Examples:

-   "What is answer engine optimization?"
    
-   "How do AI search engines decide what to show?"
    
-   "What is the difference between SEO and AEO?"
    
-   "Why does Google AI give different answers than ChatGPT?"
    

When an AI engine receives one of these questions, it draws on its training data and cited sources to explain the concept. It does not need to recommend a vendor. The question does not ask for one. The answer is educational, and your brand may or may not appear in it, usually as a passing citation at best.

TOFU prompts are not worthless. They matter for topical authority. If your content consistently appears in AI answers to foundational questions in your category, the engine builds a stronger association between your brand and that topic. That association can influence how you are described in higher-intent answers later. Think of TOFU coverage as reputation infrastructure.

### BOFU prompts: decision-stage questions

Bottom-of-funnel prompts are questions someone asks when they are close to a decision. They want to know who to hire, which product to buy, or how to choose between options. Examples:

-   "Who are the best AEO companies in the US?"
    
-   "Which service should I use to improve my AI search visibility?"
    
-   "What should I look for when hiring an AEO partner?"
    
-   "Compare managed AEO services for small businesses."
    

These prompts put AI engines in recommendation mode. The engine is expected to name options. It will cite specific providers, describe what they do, and sometimes explain why one might be a better fit than another. This is where vendor mentions happen.

**The distinction that matters for your tracking set:** TOFU prompts measure awareness. BOFU prompts measure recommendation. Both have a place in your strategy, but they should be tracked, reported, and prioritized separately.

## Why Prompt Count Is Not the Same as Prompt Value

There is a natural tendency to build the biggest prompt list possible. It feels like thoroughness. If you are tracking 150 prompts across ChatGPT, Perplexity, and Google AI, you must be covering the category well.

The problem is that visibility scores calculated across a large, mostly informational prompt set can look healthy while your actual recommendation rate stays flat. You are measuring the wrong thing at scale.

Consider a hypothetical that illustrates the issue clearly. Imagine two teams managing AEO campaigns in the same category:

| - | Team A | Team B |
| --- | --- | --- |
| Total prompts tracked | 120 | 60 |
| TOFU (informational) | 90 | 20 |
| BOFU (decision/recommendation) | 30 | 40 |
| Vendor mentions per week | Low | Significantly higher |

Team A looks more thorough on paper. But Team B's tracked set is weighted toward the prompts where AI engines actually name vendors. Their visibility score reflects something closer to real buying intent.

The insight here is not that TOFU prompts are bad. It is that mixing them into the same tracked set as BOFU prompts, without separating the metrics, obscures what your campaign is actually doing.

> **The question to ask about every prompt you track:** "If an AI engine gives a perfect answer to this question, does it need to name my business?" If the answer is no, the prompt belongs in a topical authority set, not your primary recommendation tracking set.

## How to Classify Any Prompt by Funnel Intent

You do not need a complicated scoring system. The classification comes down to two questions asked in sequence.

### Step 1: Does this prompt require a vendor to answer?

Read the prompt and ask: could an AI engine give a complete, satisfying answer without naming a single company or service provider?

-   "What is structured data markup?" — Yes, it can answer this fully without naming anyone.
    
-   "Which companies offer managed AEO services?" — No. The question requires naming vendors.
    

If the answer is yes, the prompt is TOFU. If the answer is no, move to step 2.

### Step 2: Does the prompt reflect a buying signal?

Look for language that signals a decision in progress. Common patterns:

| Signal language | Example prompt |
| --- | --- |
| "best" or "top" + category | "Best AEO agencies for local businesses" |
| "who should I" / "who do you recommend" | "Who should I hire for AI search optimization?" |
| "compare" or "vs" | "Compare AEO services for mid-size companies" |
| Location + category | "AEO company in Florida" |
| "how to choose" / "what to look for" | "What to look for in an AEO partner" |
| Branded comparison | "Is [your brand] better than [competitor]?" |

If the prompt matches one or more of these patterns, it is a BOFU prompt. These are the ones that belong in your primary tracked set.

### Middle-of-funnel prompts: the category to watch

There is a third group that sits between pure information and pure decision. These are evaluation prompts, questions someone asks when they are actively considering a category but have not yet named a vendor.

Examples:

-   "How long does AEO take to show results?"
    
-   "What does an AEO campaign include?"
    
-   "Is AEO worth it for a small business?"
    

These prompts are worth tracking because they often appear just before a buying decision. An AI engine answering "is AEO worth it for a small business?" may cite a specific provider as an example of what good results look like. That citation is a soft recommendation. Include these in a secondary tracked set and monitor them for mention rate, not just citation volume.

For a deeper look at [how AI visibility is measured across different prompt types](https://audienceintent.ai/insights/how-audienceintent-measures-ai-visibility-every-metric-score-and-attribution-model-explained), the metrics differ meaningfully between awareness and recommendation signals.

## The Keep, Rewrite, or Drop Framework

Once you have classified your prompts, the next step is deciding what to do with each one. This framework applies to any existing prompt list.

### Keep

Keep a prompt when it meets at least one of these conditions:

-   It is a BOFU prompt with clear buying intent and your brand has a realistic chance of being named in the answer.
    
-   It is a MOFU evaluation prompt with a meaningful mention rate already, meaning AI engines are citing your content in response to it.
    
-   It is a TOFU prompt that is closely tied to a topic where you have strong, citable content and you want to monitor topical authority over time.
    

Kept prompts go into your tracked set. BOFU prompts go into your primary set, the one that drives your visibility score and weekly reporting. TOFU and MOFU prompts go into a secondary set, monitored monthly rather than weekly.

### Rewrite

Rewrite a prompt when the intent is right but the phrasing is too vague to generate a useful answer. Vague prompts produce vague answers. AI engines respond to specificity.

Common rewrites:

| Original | Rewritten |
| --- | --- |
| "AEO services" | "Best managed AEO services for small businesses in the US" |
| "AI search help" | "Who can help my business get recommended by ChatGPT?" |
| "content for AI" | "What kind of content helps a business appear in AI search answers?" |
| "improve AI visibility" | "How do I improve my company's visibility in Google AI and Perplexity?" |

The rewrite adds the context that pushes the prompt from TOFU toward MOFU or BOFU. More specific prompts surface more specific answers, and more specific answers are more likely to include vendor names.

### Drop

Drop a prompt when:

-   It is purely definitional and there is no plausible path to a vendor mention. ("What is a large language model?")
    
-   It is so broad that the AI answer will cover dozens of unrelated topics and your brand has no foothold in any of them.
    
-   It duplicates another prompt in your set that covers the same intent more precisely.
    
-   It was added to inflate prompt count rather than because a real customer would ever ask it.
    

Dropping a prompt does not mean abandoning the topic. It means removing it from your tracked set so your visibility metrics reflect genuine recommendation opportunity, not category noise.

> **A practical rule of thumb:** your primary tracked set should contain no more than 30 to 40 prompts. If you are tracking more than that in a single set without separating by intent tier, the signal is getting diluted. Quality over quantity applies here as much as it does in content.

## How to Structure Your Prompt Set Going Forward

After running the keep, rewrite, or drop audit, organize your prompts into three tiers. Each tier has a different tracking cadence, reporting weight, and content priority.

### Tier 1: Primary recommendation prompts (BOFU)

These are your highest-value prompts. They reflect a decision in progress and name a category where your business competes. Track these daily across ChatGPT, Perplexity, and Google AI. Report on them weekly. These prompts drive your visibility score and your most important KPI: vendor mention rate.

Target size: 25 to 40 prompts.

### Tier 2: Evaluation prompts (MOFU)

These prompts reflect active consideration of your category. The person asking is not yet choosing a vendor, but they are close. Track these weekly. Report on them monthly. When an evaluation prompt starts generating mentions, move it up to Tier 1.

Target size: 20 to 30 prompts.

### Tier 3: Topical authority prompts (TOFU)

These are informational prompts that build your brand's association with the category. Track them monthly. Do not weight them heavily in your visibility score. Use them to identify content gaps: if a TOFU prompt is generating zero citations for your brand, that is a signal that your foundational content on that topic needs work.

Target size: 20 to 40 prompts.

---

This three-tier structure keeps your reporting honest. Your weekly visibility report reflects the prompts where recommendations actually happen. Your monthly review catches movement in the evaluation tier. Your quarterly content planning uses TOFU data to find gaps in topical authority.

For context on [how to measure AEO campaign success across these tiers](https://audienceintent.ai/insights/how-to-measure-the-success-of-an-aeo-campaign-metrics-kpis-and-benchmarks-for-2026), the metrics you track at each tier should be calibrated to what that tier is actually measuring.

## Content Prioritization: Where to Focus After the Audit

The prompt audit does more than clean up your tracking set. It tells you where to put your content budget.

Once you know which prompts are in Tier 1 and Tier 2, map each one to your existing content. For every high-intent prompt, ask:

1.  Do we have a page that directly answers this question?
2.  Does that page name our business as a solution, not just describe the category?
3.  Is that page structured so AI engines can extract and cite it cleanly?
    

If the answer to any of these is no, that is a content gap. BOFU prompts with no supporting content are the highest-priority items on your editorial calendar.

### What content works for BOFU prompts

AI engines answering decision-stage questions look for content that is specific, credible, and comparative. The formats that tend to generate vendor citations include:

-   **Comparison pages** that name your service alongside the category and explain what makes it different
    
-   **Case study pages** that describe a real outcome with specific numbers, not generic claims
    
-   **"How to choose" guides** that walk through evaluation criteria and position your approach as the right answer
    
-   **FAQ pages** that address the exact questions a buyer asks before committing
    

This is different from the content that works for TOFU prompts. Foundational explainers and category guides build topical authority, but they do not generate vendor mentions on their own. The [structure of a blog post built for AI search](https://audienceintent.ai/insights/what-does-the-perfect-blog-post-for-ai-search-look-like) differs depending on whether the goal is awareness or recommendation.

### A simple prioritization rule

If a prompt is in Tier 1 and you have no content that directly supports it, that is your first content priority. If a prompt is in Tier 1 and you have content but it is not generating mentions, that content needs to be rewritten or restructured. Everything else comes after.

This keeps your content calendar connected to your visibility goals rather than running on topics that feel interesting but do not move the metrics that matter.

## Frequently Asked Questions

**How many prompts should I track in total?**

There is no universal number, but a practical starting point is 65 to 110 prompts split across three tiers: 25 to 40 in Tier 1 (BOFU), 20 to 30 in Tier 2 (MOFU), and 20 to 40 in Tier 3 (TOFU). The exact count matters less than the ratio. If more than half your tracked prompts are informational, your visibility metrics will not reflect your actual recommendation rate.

**Should I track TOFU prompts at all?**

Yes, but separately. TOFU prompts are useful for monitoring topical authority and identifying content gaps. They should not be mixed into the same set as your BOFU prompts or weighted equally in your visibility score. Track them monthly rather than daily, and use them as a content planning signal rather than a performance metric.

**What if I do not know whether a prompt is TOFU or BOFU?**

Apply the vendor test: could an AI engine give a complete, satisfying answer to this question without naming a single company? If yes, it is TOFU. If the question requires naming a vendor, provider, or specific service, it is BOFU. When you are unsure, it is usually MOFU, an evaluation prompt worth tracking in Tier 2.

**How often should I audit my prompt set?**

A full audit every quarter is a reasonable cadence for most teams. Between audits, review your Tier 2 prompts monthly and move any that have started generating vendor mentions up to Tier 1. If your category is changing quickly, for example if new competitors are entering or a new buying pattern is emerging, audit more frequently.

**What is the difference between a mention and a citation in AEO reporting?**

A mention is when an AI engine names your brand in an answer. A citation is when it links to your content as a source. Both matter, but they measure different things. Mentions reflect recommendation behavior. Citations reflect content authority. BOFU prompts should drive mentions. TOFU prompts are more likely to drive citations. For a full breakdown of [how AEO metrics are tracked and reported](https://audienceintent.ai/insights/how-audienceintent-measures-ai-visibility-every-metric-score-and-attribution-model-explained), the distinction between these two signals shapes how you interpret your visibility score.

**Can I reuse the same prompts for SEO keyword research?**

Partially. Some BOFU prompts overlap with high-intent search queries and are worth targeting in both channels. But the two disciplines are not the same. [SEO and AEO serve different goals](https://audienceintent.ai/insights/aeo-vs-seo), and a prompt that performs well in AI answers may not map to a high-volume search keyword. Build your prompt set for AI behavior first, then check for SEO overlap as a secondary step.

## Run a Prompt Audit Before Your Next Reporting Cycle

The prompt set you are tracking right now is either measuring your recommendation rate or measuring something that looks like it. The difference matters, and the audit described in this guide takes less time than building a new list from scratch.

Start with what you have. Apply the vendor test to every prompt. Sort them into tiers. Rewrite the vague ones. Drop the ones that could never produce a vendor mention. Then check whether your Tier 1 prompts have content behind them.

If you want to know whether your current tracked prompts reflect genuine buying intent, an AI visibility check will show you where your mentions are coming from, which prompts are generating recommendations, and where the gaps are. That is the fastest way to know whether your prompt set is doing the job it is supposed to do.

[Check your AI visibility](https://www.audienceintent.ai) or [learn more about how AudienceIntent tracks and reports on prompt performance](https://audienceintent.ai/insights/how-audienceintent-measures-ai-visibility-every-metric-score-and-attribution-model-explained).
