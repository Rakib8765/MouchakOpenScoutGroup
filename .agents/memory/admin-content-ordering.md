---
name: Admin content ordering
description: Why manual record ordering must take priority on public content lists.
---

Admin up/down ordering must persist and determine the public website's order, including lists that also contain dates. Dates are a fallback for tied manual positions, not the primary ordering.

**Why:** The user explicitly requested that moving leaders and similar Admin list items also changes their order on the site. Date-first public sorting would ignore a successfully saved manual order.

**How to apply:** Preserve manual-order priority when adding or changing public lists, previews, filters, or Admin reordering. A filtered reorder must retain hidden records rather than dropping them.
