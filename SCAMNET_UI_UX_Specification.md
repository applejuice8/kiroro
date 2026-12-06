# Scamilton --- UI/UX Design Specification

**Product:** Autonomous Scam Intelligence & Cross-Investigation
Platform\
**Theme:** Signal in the Noise\
**Document type:** Frontend design and implementation blueprint\
**Version:** 1.0\
**Date:** 6 December 2026

------------------------------------------------------------------------

## 1. Product experience in one sentence

Scamilton turns suspicious messages into structured investigations: it
analyses the message, runs a controlled AI engagement, extracts
indicators, researches them with OSINT, and connects evidence across
separate cases.

The interface must make that workflow visible. It should not feel like a
generic chatbot or a generic analytics template.

### Primary user

A security analyst or investigator who needs to: - Triage suspicious
messages. - Review an AI-assisted conversation. - See which intelligence
has been collected and what is still missing. - Inspect external
research and evidence provenance. - Discover whether separate scam
incidents share infrastructure. - Export a defensible investigation
report.

### Product principles

1.  **Evidence before conclusions.** A relationship is only as strong as
    the evidence supporting it.
2.  **Show the investigation, not just the AI output.** Expose agent
    status, objectives, extracted indicators and source records.
3.  **Make the network the centrepiece.** Cross-case correlation is
    Scamilton's main differentiator.
4.  **Keep uncertainty visible.** Use labels such as `Unverified`,
    `Corroborated`, `Potential match` and `Confirmed match`; do not
    equate an AI risk score with proof.
5.  **A clear path from signal to action.** Every screen should make the
    next useful step obvious.

------------------------------------------------------------------------

# 2. Design direction

## 2.1 Visual concept: Dark intelligence workspace

Use a restrained security-operations aesthetic: deep navy surfaces, thin
borders, compact data-dense layouts, clear typography and a small amount
of vivid colour for status.

Avoid: - Bright neon borders around every card. - Excessive glow,
gradients and sci-fi decoration. - Huge dashboard numbers that push
useful information below the fold. - Random animated charts that do not
represent real data. - Treating every suspicious indicator as a
confirmed threat.

The product should look like a serious investigative tool that happens
to have a modern interface.

## 2.2 Colour tokens

  Token                Hex         Use
  -------------------- ----------- ---------------------------------------
  `canvas`             `#080D16`   Main application background
  `sidebar`            `#0D1420`   Navigation rail
  `surface-1`          `#111C2B`   Cards and panels
  `surface-2`          `#172437`   Hover, selected and nested surfaces
  `border`             `#263449`   Dividers and card outlines
  `text-primary`       `#E8EDF5`   Main text
  `text-secondary`     `#91A0B4`   Supporting text
  `text-muted`         `#718198`   Metadata and timestamps
  `accent`             `#00D6A0`   Primary actions and positive progress
  `accent-secondary`   `#8B7CFF`   AI / graph emphasis
  `warning`            `#FFB547`   Needs review / uncertain
  `danger`             `#FF5263`   High-risk / critical
  `info`               `#55A6FF`   Informational state

**Colour rule:** colour communicates meaning, not decoration. A green
indicator means collected/healthy, not automatically trustworthy. A red
indicator means high risk or critical status, not guilt or attribution.

## 2.3 Typography

-   **Primary:** Inter or Geist Sans.
-   **Technical data:** Geist Mono or JetBrains Mono.
-   **Page title:** 24--28 px, semibold.
-   **Section title:** 14--16 px, semibold.
-   **Body:** 13--14 px.
-   **Metadata:** 11--12 px.
-   **Technical identifiers:** 12--13 px monospace.

Use sentence case. Keep labels short. Prefer `Payment account` over
verbose explanatory labels in dense tables.

## 2.4 Layout and spacing

-   Desktop-first application, designed around a 1440 × 900 viewport.
-   Sidebar: 232 px expanded; 64 px collapsed.
-   Top bar: 64 px high.
-   Main content: flexible width with 24 px outer padding.
-   Standard card radius: 10--12 px.
-   Inputs and buttons: 40--44 px high.
-   Use an 8 px spacing scale.
-   Keep important content visible without requiring excessive
    scrolling.

At widths below 1100 px, collapse the sidebar and allow multi-column
layouts to stack. At mobile widths, prioritise investigation review and
read-only graph exploration; do not try to squeeze the full three-column
workbench onto a phone.

## 2.5 Shared application shell

Every authenticated screen uses the same shell:

``` text
┌──────────────────────────────────────────────────────────────────────┐
│ Scamilton     Search indicators / cases          Help   Profile        │
├──────────────┬───────────────────────────────────────────────────────┤
│              │                                                       │
│ Command      │                                                       │
│ Centre       │                   PAGE CONTENT                        │
│              │                                                       │
│ Investigations│                                                      │
│              │                                                       │
│ Intelligence │                                                       │
│ Network      │                                                       │
│              │                                                       │
│ OSINT        │                                                       │
│ Explorer     │                                                       │
│              │                                                       │
│ Reports      │                                                       │
│              │                                                       │
│ ───────────  │                                                       │
│ AI Agents    │                                                       │
│ Settings     │                                                       │
│              │                                                       │
│ ● System     │                                                       │
│   operational│                                                       │
└──────────────┴───────────────────────────────────────────────────────┘
```

### Sidebar navigation

1.  Command Centre
2.  Investigations
3.  Intelligence Network
4.  OSINT Explorer
5.  Reports
6.  Divider
7.  AI Agents
8.  Settings

The active route uses a muted accent background and a narrow accent bar.
Show a small count badge only when it communicates something useful,
such as active investigations requiring review.

### Global top bar

-   Breadcrumb / current page title.
-   Global search for case ID, domain, phone number or payment
    identifier.
-   `New investigation` primary action.
-   Notification icon (optional for prototype).
-   User avatar / workspace menu.

Global search should return grouped results: Investigations, Indicators
and Reports. It should not pretend to search external sources; external
research belongs in OSINT Explorer.

------------------------------------------------------------------------

# 3. Screen inventory

Build the following screens. The order below is also the recommended
implementation order.

  --------------------------------------------------------------------------------------------
  ID             Screen           Route                   Priority       Main purpose
  -------------- ---------------- ----------------------- -------------- ---------------------
  S01            Command Centre   `/dashboard`            P0             Overview and live
                                                                         activity

  S02            Investigations   `/investigations`       P0             Browse, filter and
                 List                                                    open cases

  S03            New              `/investigations/new`   P0             Submit a suspicious
                 Investigation                                           message

  S04            Investigation    `/investigations/:id`   P0             Review engagement and
                 Workbench                                               extracted
                                                                         intelligence

  S05            Intelligence     `/network`              P0             Reveal
                 Network                                                 cross-investigation
                                                                         relationships

  S06            Indicator /      `/indicators/:id`       P1             Inspect one indicator
                 Entity Detail                                           and its evidence

  S07            OSINT Explorer   `/osint`                P1             Research an indicator
                                                                         and review sources

  S08            Investigation    `/reports/:id`          P1             Read and export a
                 Report                                                  case report

  S09            AI Agents        `/agents`               P2             Show agent health and
                                                                         responsibilities

  S10            Settings         `/settings`             P2             Configure workspace
                                                                         and demo controls
  --------------------------------------------------------------------------------------------

**P0** means required for a convincing hackathon prototype. **P1** means
important supporting functionality. **P2** can be simplified or
represented with a static view.

------------------------------------------------------------------------

# 4. Detailed screen specifications

## S01 --- Command Centre

**Route:** `/dashboard`\
**Purpose:** Give the analyst a quick understanding of current activity
and direct them to the most important investigation.

### Layout

``` text
┌─────────────────────────────────────────────────────────────────────┐
│ Command Centre                              [ + New investigation ] │
│ Overview of scam activity and collected intelligence                │
├──────────────┬──────────────┬──────────────┬────────────────────────┤
│ Investigations│ Indicators  │ Linked cases │ Active engagements     │
│      24       │      87      │      12      │          03            │
├──────────────────────────────────────┬──────────────────────────────┤
│ LIVE INVESTIGATION ACTIVITY          │ THREAT DISTRIBUTION          │
│                                      │                              │
│ ● New case detected                  │ Investment       █████       │
│ ● Domain extracted                   │ Impersonation    ████        │
│ ● Cross-case match                   │ Parcel           ███         │
│ ● OSINT research completed           │ Phishing         ██          │
├──────────────────────────────────────┴──────────────────────────────┤
│ RECENT INVESTIGATIONS                                                │
│ ID       TYPE              RISK       STATUS          UPDATED        │
│ INV-024  Investment scam   High       Engaging        2 min ago      │
│ INV-023  Bank imperson.    High       Review          8 min ago      │
│ INV-022  Parcel phishing   Medium     Completed       1 hr ago       │
├─────────────────────────────────────────────────────────────────────┤
│ NETWORK DISCOVERY                                                   │
│ [Compact graph preview showing a newly discovered shared indicator]│
│ Two investigations connected through a shared payment account.     │
│                                             [Open intelligence graph]│
└─────────────────────────────────────────────────────────────────────┘
```

### Components

**A. KPI cards --- four cards** - Total investigations. - Unique
indicators extracted. - Connected investigations (cases participating in
at least one relationship). - Active engagements.

Each card has: - Large numeric value. - Short label. - Optional small
trend / comparison only if the prototype has meaningful historical
data. - No decorative sparkline with invented values.

**B. Live investigation activity** - Chronological event feed. - Each
row has event icon, event summary, case ID and timestamp. - Event types:
case created, detection completed, agent replied, indicator extracted,
OSINT completed, relationship discovered, report generated. - New events
should appear at the top. - Clicking an event opens the relevant case or
indicator.

**C. Threat distribution** - Horizontal bar chart by scam
classification. - Categories: investment scam, bank impersonation,
parcel delivery, phishing, other. - Use actual case counts from the
prototype dataset. - Clicking a category filters the investigation list.

**D. Recent investigations** - Table columns: Case ID, Classification,
Risk, Status, Last updated. - Row click opens the workbench. - Risk and
status are separate concepts. A high-risk case can still be under
investigation.

**E. Network discovery preview** - Small, non-interactive graph
preview. - Show one recent relationship discovery and its two connected
cases. - CTA opens S05.

### Interactions

-   `New investigation` opens S03.
-   KPI cards navigate to filtered investigation or indicator views.
-   Activity rows deep-link to the relevant item.
-   Recent case rows open S04.
-   `Open intelligence graph` opens S05 with the latest relationship
    highlighted.

### Empty state

If no investigations exist, replace the KPI values with zero and show a
central CTA: `Start your first investigation` → S03.

------------------------------------------------------------------------

## S02 --- Investigations List

**Route:** `/investigations`\
**Purpose:** A searchable case register for all submitted suspicious
messages.

### Layout

``` text
┌─────────────────────────────────────────────────────────────────────┐
│ Investigations                         [ + New investigation ]      │
│ Review and manage suspicious conversations                           │
├─────────────────────────────────────────────────────────────────────┤
│ [ Search cases, domains, accounts... ] [Type ▾] [Risk ▾] [Status ▾] │
├─────────────────────────────────────────────────────────────────────┤
│ ALL 24     ACTIVE 6     NEEDS REVIEW 4     COMPLETED 14              │
├─────────────────────────────────────────────────────────────────────┤
│ CASE ID   CLASSIFICATION     RISK    STATUS       INDICATORS  UPDATED│
│ INV-024   Investment scam    HIGH    Engaging     3           2m     │
│ INV-023   Bank impersonation HIGH    Review       4           8m     │
│ INV-022   Parcel phishing    MEDIUM  Completed    5           1h     │
│ INV-021   Investment scam    HIGH    Completed    2           3h     │
└─────────────────────────────────────────────────────────────────────┘
```

### Components

-   Search input with clear button.
-   Filters: Scam type, Risk, Investigation status, Date created.
-   Status tabs: All, Active, Needs review, Completed.
-   Table with sortable columns.
-   Pagination or load-more control.
-   Optional saved filter chip such as `High risk`.

### Status vocabulary

Use these exact statuses consistently: - `New` - `Analysing` -
`Engaging` - `Researching` - `Needs review` - `Completed` - `Failed`

Risk levels: - `Critical` - `High` - `Medium` - `Low` - `Unrated`

Do not use `Confirmed scam` as a workflow status. Classification
confidence and investigation progress are different fields.

### Interactions

-   Search filters locally for the prototype.
-   Filter chips can be combined.
-   Clicking a row opens S04.
-   New Investigation opens S03.
-   A row's overflow menu can include Open, Generate report and Mark for
    review.

### Empty and loading states

-   Empty: "No investigations match these filters." with
    `Clear filters`.
-   Loading: skeleton rows, not a full-screen spinner.
-   Failed case: show a visible reason and a retry action if safe.

------------------------------------------------------------------------

## S03 --- New Investigation / Message Intake

**Route:** `/investigations/new`\
**Purpose:** Make it easy to submit a suspicious message and understand
what Scamilton will do next.

### Layout

Use a focused single-column form (max width approximately 860 px), not a
dashboard grid.

``` text
┌─────────────────────────────────────────────────────────────────────┐
│ New investigation                                                   │
│ Submit a suspicious message for controlled analysis                 │
├─────────────────────────────────────────────────────────────────────┤
│ MESSAGE SOURCE                                                      │
│ [ WhatsApp ▾ ]   [ SMS ]   [ Email ]   [ Other ]                     │
│                                                                     │
│ SUSPICIOUS MESSAGE                                                  │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ Paste the message, including suspicious links or contact details│ │
│ │                                                                 │ │
│ └─────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│ OPTIONAL CONTEXT                                                    │
│ [Sender / phone / email]                                            │
│ [Notes]                                                             │
│                                                                     │
│ INVESTIGATION MODE                                                  │
│ ● Analyse only   ○ Analyse + simulated AI engagement                 │
│                                                                     │
│ [ ] I understand the prototype uses a controlled simulated actor.  │
│                                                                     │
│                            [Cancel] [Analyse message →]              │
└─────────────────────────────────────────────────────────────────────┘
```

### Fields

1.  **Source channel** --- WhatsApp, SMS, Email, Telegram, Website,
    Other.
2.  **Message body** --- required multiline input.
3.  **Sender identifier** --- optional text field; helper text warns
    against entering unrelated personal data.
4.  **Context / notes** --- optional.
5.  **Mode** --- `Analyse only` or `Analyse + simulated engagement`.

### Submit behaviour

On submit: 1. Validate message body. 2. Create an investigation record.
3. Show a short processing state with named steps: - Analysing
message. - Extracting initial indicators. - Preparing investigation. 4.
Navigate to S04 when the analysis result is ready.

Do not fake a long loading animation. If the backend is synchronous, use
a brief real loading state. If it is asynchronous, show actual job
progress.

### Safety and consent copy

Use a short note below the mode selector: "Engagement in this prototype
takes place with a simulated scam actor. Do not use the system to
contact, threaten or retaliate against real people."

### Validation

-   Empty message: inline error.
-   Message too long: clear maximum length.
-   Invalid sender field: do not block message analysis unless the field
    is required by the backend.
-   Do not automatically open submitted URLs.

------------------------------------------------------------------------

## S04 --- Investigation Workbench

**Route:** `/investigations/:id`\
**Purpose:** This is the most important operational screen. It shows the
original message, detection result, AI engagement, intelligence
checklist and investigation events in one workspace.

### Desktop layout

Use three columns: - Left: case context and threat assessment (280
px). - Centre: conversation and agent activity (flexible, minimum 480
px). - Right: extracted intelligence and objectives (320 px).

``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ ← Investigations   INV-024 / Investment scam        HIGH RISK   ENGAGING    │
├─────────────────┬────────────────────────────────────┬─────────────────────┤
│ CASE OVERVIEW   │ AI ENGAGEMENT                      │ INTELLIGENCE        │
│                 │                                    │                     │
│ Classification │ [Agent: Scam-bait persona]           │ Collection progress │
│ Investment scam │                                    │ ███████░░░  70%    │
│                 │ Scammer                             │                     │
│ Risk score      │ “Deposit RM500 to activate...”     │ ✓ Domain            │
│ 92 / 100        │                                    │ ✓ Organisation      │
│                 │ AI persona                          │ ○ Payment account   │
│ Confidence      │ “Could you explain how the...”     │ ○ Contact number    │
│ High            │                                    │ ✓ Payment method    │
│                 │ Scammer                             │                     │
│ Tactics         │ “Register through this site...”    │ NEXT OBJECTIVE      │
│ • Urgency       │                                    │ Find payment        │
│ • Authority     │ AI persona                          │ destination         │
│ • Financial ask │ “Is there an official website...” │                     │
│                 │                                    │ EXTRACTED INDICATORS│
│ ORIGINAL MESSAGE│                                    │ example-site.com    │
│ [View full text]│                                    │ Domain · Unverified │
│                 │                                    │                     │
│                 │ [Conversation input / simulated]   │ [View all]          │
├─────────────────┴────────────────────────────────────┴─────────────────────┤
│ INVESTIGATION TIMELINE                                                     │
│ Created → Analysed → Engagement started → Domain extracted → OSINT queued   │
└────────────────────────────────────────────────────────────────────────────┘
```

### Left column --- Case overview

Display: - Case ID and created time. - Scam classification. - Risk score
(0--100) with a label. - Confidence level. - Detected manipulation
techniques. - Original submitted message in a collapsible panel. -
Source channel and sender identifier, if supplied.

**Risk score presentation** - Large score with a horizontal meter. -
Label: Low / Medium / High / Critical. - A tooltip or expandable
explanation lists the signals contributing to the score. - Never imply
that a score is a probability unless the model is calibrated to mean
that.

### Centre column --- Engagement transcript

This should feel like an investigative conversation viewer, not a
consumer messaging app.

Message styling: - Suspicious actor: neutral dark surface, label
`SUSPICIOUS ACTOR`. - Scamilton persona: subtle teal-tinted surface, label
`Scamilton PERSONA`. - System event: compact centred event row,
e.g. `Domain extracted`. - Every message has timestamp. - AI messages
may have a small `Generated by agent` marker. - Keep transcript
scrolling independent from the rest of the page.

Composer: - For the hackathon demo, use a simulated actor input or a
`Send next simulated reply` control. - Do not connect to a real scammer
or send messages to external accounts. - Add `Pause engagement` and
`End simulation` controls. - Show the persona name and short
description.

### Right column --- Intelligence collection

Show a progress summary and objective checklist.

Example checklist: - Contact number --- Pending. - Suspicious domain ---
Collected. - Payment account --- Pending. - Payment method ---
Collected. - Impersonated organisation --- Collected. - Related URL ---
Collected.

Each item should show: - Type. - Status. - Extracted value when
available. - Source message / evidence reference. - Confidence or
verification state.

**Next investigative objective card** Example: - Title:
`Discover payment destination`. - Reason:
`The domain has been collected, but the payment destination is still unknown.` -
State: `Queued` / `In progress` / `Completed`.

This is a core differentiator: show that the agent has a goal and tracks
missing information instead of replying randomly.

### Bottom --- Investigation timeline

A horizontal or vertical event timeline: 1. Case created. 2. Threat
analysis completed. 3. Engagement started. 4. Indicator extracted. 5.
OSINT research started. 6. Related indicator found. 7. Relationship
review required.

Each event opens its supporting detail.

### Workbench interactions

-   Click an indicator to open S06 in a side drawer or route.
-   Click an OSINT event to open S07 pre-filtered to that indicator.
-   Click a relationship event to open S05 with the relevant nodes
    highlighted.
-   Pause / resume simulated engagement.
-   Expand original message.
-   View full event history.
-   Generate report → S08.

### Responsive behaviour

At tablet widths, convert the three columns into tabs: `Overview`,
`Conversation`, `Intelligence`. On mobile, default to Conversation and
make the other panels accessible as separate tabs.

------------------------------------------------------------------------

## S05 --- Intelligence Network

**Route:** `/network`\
**Purpose:** The signature Scamilton screen. Reveal relationships between
investigations through shared indicators.

This screen deserves the most design and interaction attention.

### Main layout

``` text
┌────────────────────────────────────────────────────────────────────────────┐
│ Intelligence Network                    [Search graph...] [Layout ▾] [Fit] │
│ Explore connections across investigations                                  │
├───────────────────────┬──────────────────────────────────┬─────────────────┤
│ FILTERS               │                                  │ SELECTED ENTITY │
│                       │          GRAPH CANVAS             │                 │
│ Entity types          │                                  │ Payment account │
│ ☑ Investigations      │      [INV-A]                      │                 │
│ ☑ Domains             │          \                       │ Type            │
│ ☑ Phone numbers       │       [PAYMENT]────[INV-C]        │ Bank account    │
│ ☑ Payment accounts    │          /                       │                 │
│ ☑ Organisations       │      [DOMAIN]                     │ First seen      │
│                       │                                  │ INV-A           │
│ Relationship types    │                                  │                 │
│ ☑ Shared indicator    │                                  │ Also found in   │
│ ☑ Mentioned in        │                                  │ INV-C           │
│ ☑ Resolved to         │                                  │                 │
│                       │                                  │ EVIDENCE        │
│ [Reset filters]       │                                  │ Matching account│
│                       │                                  │ identifier      │
├───────────────────────┴──────────────────────────────────┴─────────────────┤
│ 5 ENTITIES   4 RELATIONSHIPS   2 INVESTIGATIONS CONNECTED                   │
└────────────────────────────────────────────────────────────────────────────┘
```

### Graph canvas

Use Cytoscape.js for the graph rendering.

Node types and visual semantics: - Investigation: rounded rectangle or
case icon. - Domain / URL: globe or link icon. - Phone number: phone
icon. - Payment account: bank / wallet icon. - Organisation: building
icon. - Person / account identity: user icon, only if the data model
supports it.

Node colour: - Investigation nodes: violet. - Shared indicator nodes:
teal. - Other indicator nodes: muted blue. - Selected node: accent
outline. - Unverified indicator: dashed outline or small warning marker.

Edge semantics: - `SHARES INDICATOR` --- two investigations contain the
same indicator. - `MENTIONED IN` --- an indicator appears in a case. -
`RESOLVES TO` --- a domain resolves to an infrastructure entity, only if
this relationship is actually collected. - `POSSIBLY RELATED` --- a
lower-confidence inferred relationship.

Do not draw an edge merely because two records have similar names. Every
edge must have an evidence record.

### Graph toolbar

-   Search nodes.
-   Layout selector: Organic, Hierarchical, Circular.
-   Fit graph to screen.
-   Zoom in / out.
-   Reset layout.
-   Toggle labels.
-   Export graph image (optional).

### Left filter panel

-   Entity type checkboxes.
-   Relationship type checkboxes.
-   Investigation selector.
-   Confidence filter.
-   Date range (optional).
-   Reset filters.

### Right entity detail panel

When a node is selected, show: - Entity type. - Entity value / masked
identifier. - First seen date. - Number of linked cases. - Evidence
status. - Source investigations. - Relationship list. -
`Open investigation` action. - `View evidence` action.

When an edge is selected, show: - Relationship type. - Source entity and
target entity. - Evidence that supports the relationship. - Source
case(s). - First observed date. - Confidence / review status. - A clear
disclaimer:
`A shared indicator suggests a possible relationship; it does not prove common ownership or criminal attribution.`

### Graph interaction behaviour

1.  Clicking a node selects it and opens the right detail panel.
2.  Clicking an edge opens the evidence panel.
3.  Double-clicking an investigation node opens S04.
4.  Clicking `Open related cases` filters the graph to the selected
    node's neighbourhood.
5.  A new shared indicator should appear with a brief highlight
    animation, not a dramatic full-screen effect.
6.  When a new edge appears, show a toast:
    `New relationship discovered — INV-024 ↔ INV-022`.

### Important graph design rule

Do not show a graph with dozens of arbitrary nodes just to look
impressive. The demo graph should be small enough to understand at a
glance. Start with three scam investigations, a handful of indicators
and one deliberately shared payment account.

### Graph layouts

-   **Organic:** default for exploring clusters.
-   **Hierarchical:** useful for tracing from investigation to
    indicators.
-   **Circular:** useful for highlighting a central shared entity.

Provide a list/table view fallback for accessibility and for users who
prefer structured data.

------------------------------------------------------------------------

## S06 --- Indicator / Entity Detail

**Route:** `/indicators/:id`\
**Purpose:** A focused view of one extracted indicator, its provenance
and the cases in which it appears.

### Example: payment account

``` text
┌─────────────────────────────────────────────────────────────────────┐
│ Indicators / Payment account                                        │
│ BANK ACCOUNT · •••• 4821                           [Open in graph]   │
├─────────────────────────────────────────────────────────────────────┤
│ Status: Needs review       First seen: 06 Dec 2026                  │
│                                                                     │
│ SUMMARY                                                             │
│ This account identifier was extracted from two separate simulated  │
│ scam conversations. It is a shared indicator, not proof of common  │
│ ownership.                                                         │
├─────────────────────────────────────────────────────────────────────┤
│ LINKED INVESTIGATIONS                                               │
│ INV-024 · Investment scam · Extracted from message 04               │
│ INV-022 · Parcel scam · Extracted from message 02                   │
├─────────────────────────────────────────────────────────────────────┤
│ EVIDENCE                                                            │
│ Evidence item 1 · Conversation excerpt · INV-024                    │
│ Evidence item 2 · Conversation excerpt · INV-022                    │
├─────────────────────────────────────────────────────────────────────┤
│ RELATIONSHIPS                                                       │
│ Shared indicator between INV-024 and INV-022                        │
└─────────────────────────────────────────────────────────────────────┘
```

### Required information

-   Indicator type.
-   Display value (mask sensitive values where appropriate).
-   First seen / last seen.
-   Number of linked cases.
-   Verification status.
-   Extraction source and exact message reference.
-   Related OSINT findings.
-   Relationship evidence.

### Interactions

-   Open in graph.
-   Open source investigation.
-   Search this indicator in OSINT Explorer.
-   Mark for analyst review.

------------------------------------------------------------------------

## S07 --- OSINT Explorer

**Route:** `/osint`\
**Purpose:** Research an indicator using Exa and present results with
source provenance.

### Layout

``` text
┌─────────────────────────────────────────────────────────────────────┐
│ OSINT Explorer                                                      │
│ Research public information related to a suspicious indicator       │
├─────────────────────────────────────────────────────────────────────┤
│ [ Enter domain, URL, phone number or organisation... ] [ Search ]   │
│                                                                     │
│ RECENT INDICATORS                                                   │
│ example-site.com     INV-024     Research completed                 │
├───────────────────────────────┬─────────────────────────────────────┤
│ SEARCH RESULTS                │ INVESTIGATION CONTEXT                │
│                               │                                     │
│ Result 1                      │ Indicator                           │
│ Source title                  │ example-site.com                    │
│ Domain / date                 │                                     │
│ Short excerpt                 │ Found in: INV-024                    │
│ [Open source ↗]               │ Type: Domain                         │
│                               │ Status: Unverified                   │
│ Result 2                      │                                     │
│ Source title                  │ RELATED INDICATORS                   │
│ Domain / date                 │ payment account •••• 4821            │
│ Short excerpt                 │ phone number •••• 1930              │
│ [Open source ↗]               │                                     │
└───────────────────────────────┴─────────────────────────────────────┘
```

### Search interaction

-   Search input accepts a domain, URL, phone number, organisation or
    free-text query.
-   Search button starts an Exa lookup.
-   Show query status: `Queued`, `Searching`, `Completed`, `No results`,
    `Failed`.
-   Keep the original query visible.
-   Allow the user to rerun a query.

### Search result card

Each result must show: - Source title. - Source domain. - Published
date, if available. - Short excerpt. - Source URL. - Retrieved
timestamp. - Relevance / confidence label only if the backend provides a
defensible score.

### Evidence classification

Use three clear labels: - `Corroborated`: supported by more than one
independent source or a trusted source plus case evidence. - `Reported`:
stated by an external source, not independently verified by Scamilton. -
`Unverified`: a lead that requires further review.

Do not use a search result alone to label a person, account or website
as criminal.

### Right context panel

-   Indicator details.
-   Cases where it was found.
-   Related indicators.
-   Previous searches.
-   `Add finding to investigation` action.

### No-result state

"No relevant public sources found for this query." Offer a refined query
or return to the indicator record. Do not fabricate results.

------------------------------------------------------------------------

## S08 --- Investigation Report

**Route:** `/reports/:id`\
**Purpose:** Turn the investigation into a concise, evidence-backed
report that can be reviewed or exported.

### Layout

``` text
┌─────────────────────────────────────────────────────────────────────┐
│ Investigation Report: INV-024                [Export PDF] [Print]   │
│ Generated 06 Dec 2026                                               │
├─────────────────────────────────────────────────────────────────────┤
│ EXECUTIVE SUMMARY                                                   │
│ Potential investment scam using urgency and financial pressure.    │
│ Risk: HIGH     Confidence: HIGH     Status: Completed               │
├─────────────────────────────────────────────────────────────────────┤
│ ORIGINAL MESSAGE                                                    │
│ [Submitted message and source channel]                               │
├─────────────────────────────────────────────────────────────────────┤
│ AI ANALYSIS                                                         │
│ Classification · Manipulation tactics · Risk rationale              │
├─────────────────────────────────────────────────────────────────────┤
│ ENGAGEMENT SUMMARY                                                  │
│ [Conversation transcript or selected excerpts]                      │
├─────────────────────────────────────────────────────────────────────┤
│ EXTRACTED INDICATORS                                                 │
│ Type          Value                 Evidence reference              │
│ Domain        example-site.com      Message 04                      │
│ Account       •••• 4821             Message 06                      │
├─────────────────────────────────────────────────────────────────────┤
│ OSINT FINDINGS                                                       │
│ [Source-linked findings and evidence classification]               │
├─────────────────────────────────────────────────────────────────────┤
│ CROSS-CASE RELATIONSHIPS                                             │
│ [Related case IDs, shared indicator and evidence]                   │
├─────────────────────────────────────────────────────────────────────┤
│ LIMITATIONS & REVIEW NOTES                                           │
│ Shared indicators do not establish common ownership or attribution. │
└─────────────────────────────────────────────────────────────────────┘
```

### Report sections

1.  Report metadata.
2.  Executive summary.
3.  Original message.
4.  Threat assessment.
5.  Engagement summary.
6.  Extracted indicators.
7.  OSINT findings with source links.
8.  Cross-case relationships.
9.  Evidence references.
10. Limitations and analyst review notes.

### Export behaviour

-   PDF export should preserve headings, tables and clickable source
    URLs.
-   Include generated timestamp and case ID.
-   Clearly mark synthetic demo data if the report is based on simulated
    conversations.
-   Do not include masked data in one view and unmasked data in the
    export unless the user explicitly has permission and the product
    supports that policy.

------------------------------------------------------------------------

## S09 --- AI Agents

**Route:** `/agents`\
**Purpose:** Make the multi-agent system understandable and
demonstrable.

### Layout

Use four agent cards in a 2 × 2 grid, with a workflow strip above or
below them.

### Agent cards

**1. Threat Detection Agent** - Status: Ready / Running / Failed. -
Responsibility: Classifies the submitted message, identifies
manipulation techniques and extracts initial indicators. - Last run. -
Latest output / case link.

**2. Engagement Agent** - Status: Ready / Running / Paused. -
Responsibility: Maintains the simulated persona and pursues the current
intelligence objective. - Current case. - Current objective.

**3. Intelligence Extraction Agent** - Status: Ready / Running /
Failed. - Responsibility: Extracts domains, URLs, phone numbers, payment
identifiers and organisations; triggers OSINT research. - Indicators
extracted. - Latest research job.

**4. Investigation Director** - Status: Ready / Running / Failed. -
Responsibility: Coordinates agents, tracks missing intelligence, chooses
the next objective and triggers correlation. - Current objective. -
Cases coordinated.

### Workflow visual

``` text
Message intake
     ↓
Threat Detection
     ↓
Investigation created
     ↓
Engagement Agent  ⇄  Intelligence Extraction
     ↓
OSINT research
     ↓
Investigation Director
     ↓
Cross-case correlation
     ↓
Report / analyst review
```

Do not show fake CPU usage, token counts or uptime. Only display
operational metrics that the backend actually measures.

------------------------------------------------------------------------

## S10 --- Settings

**Route:** `/settings`\
**Purpose:** Basic workspace configuration. Keep this simple for the
hackathon.

Sections: - Workspace profile. - API connection status (OpenAI, Exa). -
Data retention / demo data reset. - Simulation mode. - Theme
preference. - About Scamilton.

Never display API keys in plaintext after they have been saved. For the
hackathon, connection status can be represented by a masked key and a
`Connected` / `Not configured` state.

------------------------------------------------------------------------

# 5. Key interaction flows

## Flow A --- Submit and investigate a suspicious message

``` text
Command Centre
   ↓ Click "New investigation"
New Investigation
   ↓ Paste message and select mode
Analyse message
   ↓
Processing state
   ↓
Investigation Workbench
   ├─ Review threat assessment
   ├─ Watch simulated conversation
   ├─ Watch intelligence checklist update
   └─ Open OSINT findings
```

## Flow B --- Discover a cross-case relationship

``` text
Investigation A extracts payment account X
   ↓
Indicator X saved to database
   ↓
Investigation C extracts payment account X
   ↓
Normalise and compare indicator values
   ↓
Correlation engine finds exact match
   ↓
Create relationship record with evidence references
   ↓
Graph updates with shared indicator node
   ↓
Analyst clicks edge to inspect evidence
```

The graph must be driven by a real relationship record, not by a
frontend animation that invents a connection.

## Flow C --- Research an indicator

``` text
Indicator extracted
   ↓
OSINT job created
   ↓
Exa search
   ↓
Results normalised and stored with source URL
   ↓
Analyst reviews source and evidence status
   ↓
Finding attached to investigation
```

------------------------------------------------------------------------

# 6. Demo dataset and visual story

Use a small, deliberately designed synthetic dataset so the demo is
repeatable and the graph tells a clear story.

**Important:** The following values are fictional demo data. Do not use
real personal or financial identifiers.

## Three demo investigations

### INV-024 --- Fake investment opportunity

-   Classification: Investment scam.
-   Initial message: "Congratulations! You have been selected for our
    exclusive investment programme. Deposit RM500 to get started."
-   Extracted indicators:
    -   `invest-example.test` (synthetic domain).
    -   `DEMO-ACCOUNT-4821` (synthetic payment identifier).
    -   `DEMO-CONTACT-0101` (synthetic contact).
-   Engagement objective: Discover the payment destination and platform.

### INV-023 --- Bank impersonation

-   Classification: Bank impersonation / phishing.
-   Initial message: "Your bank account has been suspended. Verify your
    identity immediately."
-   Extracted indicators:
    -   `bank-verify-example.test` (synthetic domain).
    -   `DEMO-ACCOUNT-7390` (synthetic payment identifier).
    -   `DEMO-CONTACT-0202` (synthetic contact).
-   Engagement objective: Discover the verification website and claimed
    organisation.

### INV-022 --- Fake parcel delivery

-   Classification: Parcel delivery phishing.
-   Initial message: "Your parcel is on hold. Pay a small redelivery fee
    to release it."
-   Extracted indicators:
    -   `parcel-example.test` (synthetic domain).
    -   `DEMO-ACCOUNT-4821` (same synthetic payment identifier as
        INV-024).
    -   `DEMO-CONTACT-0303` (synthetic contact).
-   Engagement objective: Discover the payment destination and delivery
    claim.

## The reveal

At the beginning, show three disconnected investigation clusters.

When INV-022's payment identifier is extracted: 1. Normalise the
identifier. 2. Find the existing exact match from INV-024. 3. Create a
`SHARES INDICATOR` relationship. 4. Add the shared indicator node to the
graph. 5. Connect INV-024 and INV-022 to it. 6. Display a toast
explaining the discovery. 7. Let the user click the edge and inspect the
two source messages.

**The reveal should communicate:** "These looked like unrelated scams.
One repeated indicator gives investigators a lead connecting them."

Do not say the two scams are operated by the same criminal group. The
evidence supports a shared identifier, not attribution.

------------------------------------------------------------------------

# 7. Component inventory

Build reusable components rather than styling every page independently.

  Component                   Purpose
  --------------------------- ---------------------------------------
  `AppShell`                  Sidebar, top bar and page content
  `SidebarNav`                Main navigation
  `PageHeader`                Title, description and primary action
  `KpiCard`                   Dashboard metric
  `StatusBadge`               Case / agent / research status
  `RiskBadge`                 Risk level
  `ConfidenceLabel`           Evidence or model confidence
  `InvestigationTable`        Sortable case table
  `ActivityFeed`              Live event list
  `MessageBubble`             Actor / Scamilton conversation
  `AgentStatusCard`           Agent status and current task
  `ObjectiveCard`             Current intelligence objective
  `IntelligenceChecklist`     Collected / pending indicators
  `IndicatorCard`             Indicator summary
  `EvidenceCard`              Source and evidence details
  `Timeline`                  Investigation event history
  `GraphCanvas`               Cytoscape graph
  `EntityDetailPanel`         Selected node detail
  `RelationshipDetailPanel`   Selected edge evidence
  `OsintResultCard`           External search result
  `EmptyState`                No data / no results
  `ErrorState`                Failed action with recovery path
  `ConfirmDialog`             Destructive or terminating actions
  `Toast`                     Short action feedback

### Shared state rules

-   A case's risk, status and confidence are separate fields.
-   An indicator's extraction status and verification status are
    separate fields.
-   A relationship has its own evidence and confidence.
-   A graph node must reference a stored entity.
-   A graph edge must reference a stored relationship.
-   A message must retain its source and timestamp.
-   Do not use one generic `status` field for all these concepts.

------------------------------------------------------------------------

# 8. Recommended frontend implementation

## Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Reason
  ----------------------- ----------------------- -----------------------
  App                     React + TypeScript +    Fits the proposed
                          Vite                    frontend

  Styling                 Tailwind CSS            Fast consistent styling

  Components              shadcn/ui + Radix       Accessible base
                                                  components

  Icons                   Lucide React            Consistent line icons

  Graph                   Cytoscape.js            Entity relationship
                                                  graph and layouts

  Charts                  Recharts                Dashboard distributions

  Motion                  Framer Motion           Small state transitions

  Data fetching           TanStack Query          Loading, caching and
                                                  mutations

  Routing                 React Router            Screen navigation

  Backend                 FastAPI                 API and agent
                                                  orchestration

  Persistence             PostgreSQL              Cases, messages,
                                                  indicators,
                                                  relationships

  Live updates            WebSockets              Engagement and event
                                                  updates
  -----------------------------------------------------------------------

Do not add a complex state-management library unless the prototype needs
it. Start with route-level data fetching and local component state.

## Suggested frontend structure

``` text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers.tsx
├── components/
│   ├── layout/
│   ├── dashboard/
│   ├── investigations/
│   ├── workbench/
│   ├── graph/
│   ├── osint/
│   ├── reports/
│   └── shared/
├── pages/
│   ├── DashboardPage.tsx
│   ├── InvestigationsPage.tsx
│   ├── NewInvestigationPage.tsx
│   ├── InvestigationWorkbenchPage.tsx
│   ├── IntelligenceNetworkPage.tsx
│   ├── IndicatorDetailPage.tsx
│   ├── OsintExplorerPage.tsx
│   ├── ReportPage.tsx
│   ├── AgentsPage.tsx
│   └── SettingsPage.tsx
├── hooks/
├── lib/
│   ├── api.ts
│   ├── formatters.ts
│   └── graph.ts
├── types/
└── styles/
```

## Core data model for UI

The backend remains the source of truth. These are suggested
frontend-facing shapes, not a mandate to replace the backend schema.

``` ts
type InvestigationStatus =
  | 'new'
  | 'analysing'
  | 'engaging'
  | 'researching'
  | 'needs_review'
  | 'completed'
  | 'failed';

type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'unrated';

type EvidenceStatus = 'unverified' | 'reported' | 'corroborated' | 'reviewed';

type IndicatorType =
  | 'domain'
  | 'url'
  | 'phone'
  | 'payment_account'
  | 'organisation';

interface Investigation {
  id: string;
  classification: string;
  status: InvestigationStatus;
  riskScore: number | null;
  riskLevel: RiskLevel;
  confidence: string;
  createdAt: string;
  updatedAt: string;
}

interface Indicator {
  id: string;
  type: IndicatorType;
  value: string;
  evidenceStatus: EvidenceStatus;
  firstSeenAt: string;
}

interface Relationship {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  type: string;
  confidence: number | null;
  evidenceIds: string[];
  reviewStatus: string;
}

interface InvestigationEvent {
  id: string;
  investigationId: string;
  type: string;
  message: string;
  createdAt: string;
}
```

## Graph data mapping

Cytoscape elements should be generated from stored entities and
relationships.

-   Node ID = stable entity ID.
-   Edge ID = stable relationship ID.
-   Edge source / target = entity IDs.
-   Node data includes type, display label and evidence status.
-   Edge data includes relationship type, confidence and evidence count.

Do not generate node identity from array indexes. Stable IDs are
required so the graph does not jump or duplicate nodes when new data
arrives.

------------------------------------------------------------------------

# 9. Motion and feedback

Use motion only to communicate a state change.

  -----------------------------------------------------------------------
  Interaction                         Feedback
  ----------------------------------- -----------------------------------
  New case created                    Short success toast and route
                                      transition

  Agent starts                        Status changes to Running

  New message                         Message appears at bottom of
                                      transcript

  Indicator extracted                 Checklist item changes to Collected

  OSINT completes                     Research status updates and result
                                      count appears

  Shared indicator found              New node and edges appear with a
                                      brief highlight

  Report generated                    Success toast and report opens
  -----------------------------------------------------------------------

### Motion guidance

-   Typical transitions: 150--220 ms.
-   Avoid constant pulsing and spinning elements.
-   Respect reduced-motion preferences.
-   Do not animate the entire graph on every refresh.
-   Use skeleton loading for data panels and tables.

------------------------------------------------------------------------

# 10. Accessibility and usability

-   Maintain readable contrast for muted text.
-   Never communicate risk or verification status through colour alone;
    include text labels and icons.
-   All graph entities must also be available in a keyboard-accessible
    list or table.
-   Buttons and icon-only controls need accessible names.
-   Provide visible focus states.
-   Ensure modals trap focus and close predictably.
-   Use semantic headings and table headers.
-   Do not rely on hover to expose essential evidence.
-   Provide a reduced-motion mode.

------------------------------------------------------------------------

# 11. Prototype scope and build order

For a hackathon, complete the working core before polishing secondary
screens.

## Phase 1 --- Foundation

-   App shell and navigation.
-   Design tokens and typography.
-   Shared badges, cards, tables and page headers.
-   Seed synthetic dataset.

## Phase 2 --- Core investigation

-   S02 Investigations List.
-   S03 New Investigation.
-   S04 Investigation Workbench.
-   Wire threat analysis and simulated engagement to the backend.

## Phase 3 --- Differentiator

-   S05 Intelligence Network.
-   Store entities and relationships.
-   Detect exact shared indicators.
-   Show evidence when an edge is selected.

## Phase 4 --- Supporting intelligence

-   S01 Command Centre.
-   S06 Indicator Detail.
-   S07 OSINT Explorer.

## Phase 5 --- Presentation polish

-   S08 Report.
-   S09 Agent status.
-   Demo reset control.
-   Loading, empty and error states.
-   Responsive and accessibility pass.

### Minimum viable demo acceptance checklist

-   [ ] A user can submit a suspicious message.
-   [ ] The message receives a structured threat assessment.
-   [ ] A simulated AI conversation is visible in the workbench.
-   [ ] The intelligence checklist updates from extracted indicators.
-   [ ] An OSINT search result can be attached to an indicator.
-   [ ] Three synthetic investigations can be loaded.
-   [ ] A repeated indicator creates a stored cross-case relationship.
-   [ ] The graph renders that relationship.
-   [ ] Clicking the edge shows the evidence behind it.
-   [ ] A report can be generated from stored case data.
-   [ ] The UI clearly labels synthetic data and unverified claims.

------------------------------------------------------------------------

# 12. Design references and what to take from them

The following are **reference products and documented design patterns**,
not screens to copy. Scamilton should use their interaction ideas while
retaining its own information architecture, colour system and product
identity.

## Reference A --- Maltego Graph

**Links** - [Maltego Graph product
page](https://www.maltego.com/graph/) - [Maltego Graph layouts: official
knowledge
base](https://maltego.freshdesk.com/en/support/solutions/articles/15000059535-visualizing-results-with-layouts) -
[Maltego Graph sidebar: official
documentation](https://docs.maltego.com/support/solutions/articles/15000009615-maltego-graph-sidebar) -
[Maltego Graph browser interface
navigation](https://maltego.freshdesk.com/support/solutions/articles/15000059532-navigate-the-interface)

**What informs Scamilton** - A central graph canvas with supporting
controls and detail panels. - Entity nodes and relationship links as the
primary visual language. - Multiple graph layouts for different
investigative questions. - Selecting an entity or link to inspect its
details. - A list/table alternative to graph exploration.

**Where applied** - S05 Intelligence Network. - S06 Indicator Detail.

**What Scamilton should do differently** - Keep the graph deliberately
small and legible for the hackathon demonstration. - Make evidence
behind every relationship one click away. - Emphasise
cross-investigation links rather than broad OSINT transformation
workflows.

## Reference B --- Recorded Future Intelligence Platform

**Links** - [Recorded Future Intelligence
Platform](https://www.recordedfuture.com/platform) - [Recorded Future
Threat
Intelligence](https://www.recordedfuture.com/products/threat-intelligence)

**What informs Scamilton** - Present intelligence as connected context
rather than isolated alerts. - Prioritise findings and make them
actionable. - Bring external information and internal observations into
one investigative view. - Use clear summaries to help analysts
understand why a threat matters.

**Where applied** - S01 Command Centre. - S07 OSINT Explorer. - S08
Investigation Report.

**What Scamilton should do differently** - Focus on scam conversations and
extracted scam infrastructure. - Show the source conversation for each
indicator. - Keep reported, corroborated and unverified findings
distinct.

## Reference C --- Splunk Enterprise Security / SOAR investigation workspaces

**Links** - [Splunk Enterprise
Security](https://www.splunk.com/en_us/products/enterprise-security.html) -
[Splunk investigation interface example in a conference
presentation](https://conf.splunk.com/files/2022/slides/SEC1304C.pdf)

**What informs Scamilton** - An investigation workspace organised around
status, activity, timeline and evidence. - A chronological record of
actions and artifacts. - Separate views for summary, timeline and
supporting data. - Clear status and severity indicators.

**Where applied** - S04 Investigation Workbench. - S08 Investigation
Report. - S01 Live Activity Feed.

**What Scamilton should do differently** - Make the AI engagement
transcript a first-class part of the investigation. - Show the current
intelligence objective and missing information. - Keep the interface
simpler and less operationally dense than a full enterprise SOAR
product.

## Reference D --- shadcn/ui

**Link** - [shadcn/ui documentation](https://ui.shadcn.com/)

**What informs Scamilton** - Consistent primitives for dialogs, dropdowns,
tabs, tables, cards and form controls. - A coherent component system
that can be customised to Scamilton's dark theme. - Accessible interaction
patterns and predictable component behaviour.

**Where applied** - Across all screens.

**What Scamilton should do differently** - Apply the Scamilton design tokens
rather than leaving default component styling. - Keep custom components
for the graph, evidence cards, intelligence checklist and agent
workflow.

## Reference E --- Cytoscape.js

**Link** - [Cytoscape.js documentation](https://js.cytoscape.org/)

**What informs Scamilton** - Graph rendering and node/edge interaction. -
Layout algorithms. - Selection, zoom, pan and graph data updates.

**Where applied** - S05 Intelligence Network.

**Implementation note** Cytoscape.js is a technical implementation
reference rather than a visual product reference. Use it to build the
graph interaction model; use Maltego as the product-design reference for
investigative graph workflows.

------------------------------------------------------------------------

# 13. Reference-to-screen mapping

  -----------------------------------------------------------------------
  Scamilton screen          Main reference          Specific pattern
  ----------------------- ----------------------- -----------------------
  S01 Command Centre      Recorded Future, Splunk Prioritised overview,
                                                  activity feed, threat
                                                  distribution

  S02 Investigations List Splunk                  Case table, filters,
                                                  severity and status

  S03 New Investigation   shadcn/ui               Focused form and
                                                  validation

  S04 Investigation       Splunk                  Case workspace,
  Workbench                                       activity timeline,
                                                  evidence

  S05 Intelligence        Maltego Graph           Entity graph, layouts,
  Network                                         selected-node detail

  S06 Indicator Detail    Maltego, Recorded       Entity context and
                          Future                  related intelligence

  S07 OSINT Explorer      Recorded Future         External findings and
                                                  source context

  S08 Investigation       Splunk                  Structured
  Report                                          investigation record

  S09 AI Agents           Original Scamilton        Agent roles and
                          concept                 objective visibility

  S10 Settings            shadcn/ui               Standard configuration
                                                  patterns
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 14. Final design direction

The most important screens to get right are:

1.  **Investigation Workbench:** judges must see the agent's
    conversation, current objective and extracted intelligence updating
    together.
2.  **Intelligence Network:** judges must understand the
    shared-indicator discovery immediately and be able to inspect the
    evidence.
3.  **Command Centre:** judges need a quick overview that makes the
    platform feel like a complete product.

The visual hierarchy should tell one story:

**A suspicious message enters → Scamilton investigates → intelligence is
extracted → evidence is researched → separate cases become connected.**

The graph is the reveal, but the workbench is what proves that the
reveal came from a meaningful investigative process.

**Scamilton --- Don't just detect the scam. Discover the network behind
it.**
