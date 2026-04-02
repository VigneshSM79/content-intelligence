# Opus Review — Gaps & Recommended Changes

Reviewed: PLAN.md, DEVELOPMENT_PLAN.md, full conversation history, Kallaway transcript, YouTube method file.

**Verdict:** Sonnet's plan is ~80% there. The DISCOVER → DEVELOP → WRITE flow, platform roles, and filters are solid. But seven gaps matter for the actual mission: content that drives app downloads, not just views.

---

## Gap 1: Download Potential Score

The Discover feed sorts by outlier score (views ÷ subscribers). But views ≠ downloads. A dopamine detox video might get 5M views and zero downloads. A "this app changed my phone habits" video might get 200K views and 5,000 downloads.

**Fix:** Layer a Download Potential Signal on top of outlier score. Factors:
- Is this topic being run as a competitor ad? (highest signal — they're paying because it converts)
- What stage of the buyer journey? (Stage 1-2 = views, Stage 3-4 = downloads)
- Does the topic naturally lead to an app CTA?

Surface ideas on two axes: **viral potential** AND **conversion potential**. Not just one.

---

## Gap 2: Audience Journey Should Not Be Cut

Sonnet built a 4-stage audience journey in v1 then dropped it as "too advanced." Wrong for this use case.

| Stage | Example | Views | Downloads |
|-------|---------|-------|-----------|
| 1 — Feels something wrong | "why can't I focus" | High | Low |
| 2 — Knows the problem | "phone addiction" | Medium | Low |
| 3 — Trying to fix it | "digital detox challenge" | Medium | Medium |
| 4 — Looking for tools | "best app to reduce screen time" | Low | High |

Every idea should be tagged with its stage. The app should track content mix balance and nudge: "You've done 4 awareness videos — time for a conversion piece."

Recommended mix: 3 Stage 1-2 (reach) for every 1 Stage 3-4 (conversion).

---

## Gap 3: No Feedback Loop After Publishing

Pipeline stops at Published. No way to know if the video actually worked.

**Fix:** Add a "Results" step after Published:
- View count after 7 days (manual entry or API pull)
- Downloads attributed (manual entry)
- What type of content actually converted?

Over time: "Dopamine detox topics get 3x views but app-comparison topics get 5x downloads." That insight is priceless.

---

## Gap 4: Setup Asks Too Much at Once

Current setup: audience profile → browse videos → page hypothesis → YouTube watch list → Instagram watch list. Too much for a beginner in one sitting.

**Fix:** Progressive onboarding:
- Day 1 (5 min): Enter keywords → immediately see outlier videos → save ideas. Instant value.
- Day 2-3: Prompt to write page hypothesis based on what they've browsed.
- First week: Suggest watch list creators based on what they've been saving.
- Ongoing: Instagram watch list, competitor ads, vault.

Principle: fastest path to "wow I found 3 great ideas" = they stick with the tool.

---

## Gap 5: "Why It Worked" Has No Engine

Phase 2 says "plain-English breakdown" but doesn't define HOW the app generates this.

**Fix — two options:**
- **Claude analysis:** Feed the video title + description + channel size + outlier score to Claude. Ask it to infer why the video broke out in 2-3 sentences.
- **Heuristic:** "This video got 8x their average. The hook keyword 'I quit' appears in 40% of outlier videos in your niche."

Either works. But this step cannot be a placeholder.

---

## Gap 6: No Content Mix / Format Strategy

Short vs Long is a binary per-idea choice. No strategic guidance on WHEN to use which.

**Fix:** Weekly content mix suggestion:
- Shorts = discovery (new eyeballs find you)
- Long-form = trust + conversion (deeper engagement, more likely to download)
- App suggests: "This week: 2 Shorts for reach + 1 Long-form for conversion"
- Based on what's in the pipeline and what stage each idea sits at

---

## Gap 7: Instagram Is Still a Black Box

Half the DEVELOP phase depends on Instagram data, but the source is "TBD."

**Fix:** Manual fallback — user can paste an Instagram Reel URL, app stores the reference (URL, description, format notes). Not as automated, but ensures the workflow doesn't collapse while the API question is unresolved.

Build automation later. Ship the workflow now.

---

## Summary of Recommended Changes

| # | Change | Why |
|---|--------|-----|
| 1 | Download Potential Score | Core mission is downloads, not views |
| 2 | Audience journey tags (Stage 1-4) on every idea | Content mix intelligence |
| 3 | Results tracking after Published | Feedback loop — learn what converts |
| 4 | Progressive onboarding | Reduce beginner overwhelm |
| 5 | Define "Why It Worked" engine | Phase 2 Step 1 needs a mechanism |
| 6 | Weekly content mix suggestion | Strategic guidance for format + funnel |
| 7 | Instagram manual fallback | Remove API blocker from workflow |
