# SCAMNET
### Autonomous Scam Intelligence & Counter-Engagement Platform

**Tagline:** Don't just waste scammers' time. Expose the network behind them.

**Theme:** Signal in the Noise

---

## 1. Product Overview

SCAMNET is an AI-powered scam intelligence platform that actively engages scammers through autonomous AI personas while collecting, analysing and correlating intelligence across suspicious conversations.

Traditional scam detection systems focus on identifying suspicious messages and warning potential victims. SCAMNET takes a more proactive approach: instead of simply detecting and blocking scammers, it deploys AI agents to engage them in controlled conversations, extract valuable intelligence and investigate the infrastructure behind their operations.

Every interaction becomes an opportunity to gather information.

SCAMNET analyses conversations to identify suspicious phone numbers, payment accounts, phishing domains, URLs, impersonated organisations and other indicators of compromise (IOCs). It then correlates these indicators across multiple investigations to uncover potential connections between seemingly unrelated scam campaigns.

Rather than treating every scam as an isolated incident, SCAMNET builds an evolving intelligence network that helps investigators understand the bigger picture.

**The ultimate goal is to turn individual scam encounters into actionable threat intelligence.**

---

## 2. The Problem

Scam messages are becoming increasingly sophisticated. Fraudsters use social engineering, impersonation, fake investment opportunities, phishing websites and psychological manipulation to convince victims to transfer money or reveal sensitive information.

Existing solutions primarily focus on three areas:

1. **Detection:** Identifying suspicious messages, links and phone numbers.
2. **Prevention:** Warning users before they interact with potential scammers.
3. **Reporting:** Allowing victims to report fraudulent activities after encountering them.

Although these approaches are useful, they have limitations.

### 2.1 Scammers operate across multiple channels

A scam campaign may involve multiple phone numbers, messaging accounts, websites and payment accounts. Investigating each suspicious message independently makes it difficult to identify connections between different campaigns.

### 2.2 Valuable intelligence is lost

Most victims simply block the scammer or delete the conversation after recognising a scam. Information that could help investigators identify fraudulent infrastructure is often lost.

### 2.3 Manual investigation is time-consuming

Cybersecurity investigators need to manually examine conversations, extract indicators, search for additional information and compare findings against previous incidents.

### 2.4 Existing detection systems are mostly reactive

Most detection tools stop at identifying suspicious activity. They do not actively engage scammers to gather additional information or automatically connect findings across separate investigations.

SCAMNET addresses these limitations by combining autonomous engagement with continuous intelligence gathering.

---

## 3. The Solution

SCAMNET introduces an autonomous AI honeypot that engages suspicious actors while operating as a threat intelligence collection system.

When a suspicious message is submitted, SCAMNET performs five major operations:

1. **Detect:** Analyse the message and determine whether it exhibits scam characteristics.
2. **Engage:** Deploy an AI persona to conduct a controlled conversation.
3. **Extract:** Identify and collect useful intelligence from the interaction.
4. **Investigate:** Research suspicious indicators using external information sources.
5. **Correlate:** Connect newly discovered indicators with existing investigations to uncover potential fraud networks.

The platform continuously updates its intelligence database as new information becomes available.

---

## 4. Core Features

### 4.1 AI-Powered Scam Detection

SCAMNET first analyses incoming messages to identify potential security threats.

The detection engine examines:

- Suspicious language and messaging patterns.
- Impersonation of banks, government agencies and legitimate organisations.
- Artificial urgency and pressure tactics.
- Requests for financial transfers or sensitive information.
- Suspicious URLs, domains and contact details.
- Common social engineering techniques.

The system generates a structured threat assessment containing:

- Scam classification.
- Risk score.
- Confidence level.
- Detected manipulation techniques.
- Extracted indicators of compromise.

Example:

**Incoming message:**

"Your bank account has been temporarily suspended. Verify your identity immediately through the following link to restore access."

**SCAMNET analysis:**

- Classification: Bank impersonation / Phishing.
- Risk: High.
- Manipulation technique: Urgency and authority impersonation.
- Suspicious indicator: Unverified verification URL.
- Recommended action: Initiate controlled investigation.

The system distinguishes between suspicious signals and confirmed malicious activity rather than automatically labelling every unusual message as a scam.

### 4.2 Autonomous AI Scam-Baiting

This is the engagement component of SCAMNET.

Instead of immediately blocking suspicious actors, SCAMNET can deploy an AI persona to engage them in a controlled, simulated environment.

The AI adopts a consistent conversational personality and generates contextually appropriate responses.

For example:

**Scammer:**
"Congratulations! You have been selected for our exclusive investment programme. Deposit RM500 to get started."

**SCAMNET AI:**
"That sounds interesting! Could you explain how the investment works? I'm not very familiar with these things."

**Scammer:**
"You need to register through our investment platform first."

**SCAMNET AI:**
"Do you have an official website? I want to make sure I'm using the correct platform."

The objective is not simply to generate as many replies as possible. The AI has specific intelligence-gathering objectives.

It tracks which information has already been obtained and determines what information is still missing.

For example:

- Suspicious website.
- Payment account.
- Requested payment method.
- Impersonated organisation.
- Additional contact details.

The agent adapts its next response according to the available evidence and remaining intelligence gaps.

This transforms a conventional chatbot into an objective-driven investigative agent.

### 4.3 Adaptive Intelligence Extraction

SCAMNET maintains an intelligence checklist for every investigation.

Rather than asking random questions, the engagement agent works towards collecting useful indicators.

Example:

| Intelligence | Status |
|---|---|
| Contact number | Collected |
| Suspicious domain | Collected |
| Bank account | Collected |
| Payment QR code | Pending |
| Impersonated organisation | Collected |

The agent uses this information to determine its next conversational objective.

For example, if the payment account has already been collected, the AI should prioritise discovering the suspicious website rather than repeatedly asking for payment details.

The investigation director evaluates the collected intelligence, identifies missing information and updates the agent's objectives.

This creates a continuous feedback loop between engagement and intelligence collection.

### 4.4 External OSINT Investigation

SCAMNET integrates external search capabilities through the Exa API to investigate suspicious indicators.

Whenever an indicator is discovered, the system can search publicly available information for related reports, organisations, domains and known scam activity.

For example:

1. The AI discovers a suspicious investment domain.
2. SCAMNET extracts the domain.
3. Exa searches for publicly available information related to the domain.
4. The system identifies relevant reports and potentially associated entities.
5. The findings are compared against existing intelligence.
6. Relevant evidence is attached to the investigation.

The system records the source of each finding and distinguishes between verified facts, third-party reports and unverified hypotheses.

This allows investigators to understand not only what was discovered, but also why the system considers it suspicious.

### 4.5 Cross-Conversation Intelligence Correlation

**This is SCAMNET's central differentiating feature.**

Most scam-baiting systems focus on individual conversations. SCAMNET uses information gathered across multiple investigations to identify relationships between seemingly unrelated scams.

Consider three separate incidents:

**Investigation A — Fake Investment Scam**

A victim receives an investment opportunity through a messaging application.

SCAMNET discovers:
- Suspicious investment website.
- Payment account A.
- Contact number A.

**Investigation B — Bank Impersonation Scam**

Another victim receives a message claiming to be from a bank.

SCAMNET discovers:
- Fake bank verification website.
- Payment account B.
- Contact number B.

**Investigation C — Fake Parcel Delivery Scam**

A third victim receives a suspicious delivery notification.

SCAMNET discovers:
- Suspicious delivery website.
- Payment account A.
- Contact number C.

Initially, these appear to be three unrelated scams.

However, SCAMNET identifies that Investigations A and C share the same payment account.

The system connects the two investigations and highlights the shared indicator.

Investigators can now examine whether these campaigns are potentially related.

The intelligence graph visualises relationships between:

- Phone numbers.
- Payment accounts.
- Domains and URLs.
- Organisations.
- Scam campaigns.
- Individual investigations.

Each connection includes its supporting evidence and source.

Importantly, a shared indicator is a potential relationship, not definitive proof that two scammers belong to the same criminal organisation.

### 4.6 Interactive Threat Intelligence Dashboard

SCAMNET provides a central dashboard for monitoring scam engagement and investigating discovered threats.

The dashboard includes:

**Live Investigation Feed**
- Newly submitted suspicious messages.
- Active simulated conversations.
- Newly extracted indicators.
- Investigation status updates.

**Threat Intelligence Graph**
- Interactive network of suspicious entities.
- Connections between investigations.
- Shared indicators.
- Evidence behind individual relationships.

**Investigation Details**
- Original suspicious message.
- Conversation history.
- AI-generated threat assessment.
- Extracted intelligence.
- External research findings.
- Confidence and evidence status.

**Threat Analytics**
- Scam categories.
- Frequently observed indicators.
- Repeated domains and payment accounts.
- Number of connected investigations.
- Newly discovered relationships.

The objective is to turn complex scam investigations into information that can be understood quickly.

---

## 5. What Makes SCAMNET Unique?

SCAMNET does not claim to invent AI scam-baiting. Existing research and projects have already explored automated scam engagement, persona generation and intelligence extraction.

Its differentiation lies in combining these capabilities into a unified, continuously evolving intelligence workflow.

### 5.1 From Individual Conversations to Collective Intelligence

Traditional scam-baiting systems primarily optimise individual conversations.

SCAMNET treats every conversation as a potential source of intelligence for other investigations.

Information extracted from one incident can help reveal relationships in another.

This creates a collective intelligence system instead of isolated chatbot interactions.

### 5.2 Objective-Driven Engagement

Rather than generating arbitrary responses, SCAMNET maintains an explicit intelligence-gathering objective.

It knows what information has already been obtained, what is missing and what should be investigated next.

The AI's responses are therefore guided by investigative priorities.

### 5.3 Engagement Combined with External Investigation

SCAMNET does not rely exclusively on information provided during conversations.

It supplements collected indicators with external OSINT research.

This allows the system to investigate suspicious infrastructure independently and enrich its intelligence database with supporting evidence.

### 5.4 Evidence-Backed Relationship Discovery

SCAMNET does not simply display an AI-generated graph.

Every relationship should be supported by an identifiable piece of evidence, such as a repeated domain, shared payment account or matching contact number.

Investigators can inspect why two entities are connected and assess the reliability of the relationship.

### 5.5 Continuous Intelligence Accumulation

Every completed investigation contributes to the existing intelligence database.

As the database grows, SCAMNET can identify repeated indicators and potentially reveal relationships that were not visible when individual incidents were first investigated.

This makes the platform increasingly useful as more investigations are conducted.

---

## 6. Comparison With Existing Solutions

SCAMNET builds upon existing research rather than claiming that its individual components are unprecedented.

| Capability | Conventional scam detection | Existing scam-baiting projects | SCAMNET |
|---|---|---|---|
| Detect suspicious messages | Yes | Sometimes | Yes |
| Automatically engage scammers | No | Yes | Yes |
| Maintain AI personas | No | Yes | Yes |
| Extract intelligence | Limited | Yes | Yes |
| Adaptive intelligence objectives | No | Some projects | Yes |
| External OSINT investigation | Limited | Varies | Integrated |
| Cross-investigation correlation | Limited | Some projects | Core feature |
| Evidence-backed relationship graph | Rare | Varies | Core feature |
| Continuously accumulate intelligence | Limited | Varies | Yes |

The key differentiation is the complete investigative workflow rather than any single AI capability.

---

## 7. System Architecture

SCAMNET uses a modular architecture consisting of four specialised AI components.

### Agent 1: Threat Detection Agent

Responsibilities:
- Analyse incoming messages.
- Identify potential scam categories.
- Detect social engineering techniques.
- Extract initial suspicious indicators.
- Produce a structured threat assessment.

### Agent 2: Engagement Agent

Responsibilities:
- Maintain a consistent AI persona.
- Generate contextually appropriate responses.
- Follow the investigation's intelligence objectives.
- Maintain conversation context.
- Avoid repetitive or irrelevant questions.

### Agent 3: Intelligence Extraction Agent

Responsibilities:
- Extract phone numbers, domains, URLs and payment identifiers.
- Structure extracted information.
- Trigger external OSINT searches.
- Attach supporting sources to discovered indicators.
- Identify possible matches in the existing database.

### Agent 4: Investigation Director

Responsibilities:
- Coordinate the other components.
- Track intelligence-gathering progress.
- Identify missing information.
- Determine the next investigative objective.
- Trigger correlation analysis.
- Generate investigation summaries.

### High-Level Workflow

Incoming Message  
→ Threat Detection  
→ Investigation Creation  
→ AI Engagement  
→ Intelligence Extraction  
→ External OSINT Investigation  
→ Cross-Case Correlation  
→ Threat Intelligence Dashboard

The system uses PostgreSQL for persistent intelligence storage and NetworkX for graph relationship analysis.

---

## 8. Proposed Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React + Tailwind CSS | Interactive dashboard |
| Backend | FastAPI | API and orchestration |
| Main AI | OpenAI API | Threat analysis and agent reasoning |
| External research | Exa API | OSINT investigation |
| Secondary models | OpenRouter | Alternative model access |
| Database | PostgreSQL | Conversations and indicators |
| Graph analysis | NetworkX | Relationship discovery |
| Realtime updates | WebSockets | Live investigation updates |

The prototype can use simulated scam conversations instead of requiring direct messaging-platform integration.

This keeps the project achievable within hackathon constraints while still demonstrating the complete investigative workflow.

---

## 9. Demonstration Scenario

The demo will demonstrate how SCAMNET transforms three unrelated-looking scam conversations into a connected intelligence investigation.

### Stage 1: First Scam Encounter

A simulated investment scam message enters SCAMNET.

The threat detection agent classifies the message as a potential investment scam.

The engagement agent begins a controlled conversation.

The system extracts a suspicious website and payment account.

### Stage 2: Second Scam Encounter

A simulated bank impersonation scam enters the platform.

The engagement agent interacts with the suspicious actor.

SCAMNET extracts another payment account and a suspicious verification domain.

The external research agent investigates the discovered domain.

### Stage 3: Third Scam Encounter

A fake parcel delivery scam enters the platform.

SCAMNET discovers a payment account matching the one found in the first investigation.

### Stage 4: Intelligence Correlation

The correlation engine identifies the repeated payment account.

The threat intelligence graph updates automatically.

Two previously separate investigations are now connected through a shared indicator.

### Stage 5: Investigation Report

SCAMNET generates a consolidated report containing:

- Three investigated scam incidents.
- Extracted suspicious indicators.
- External research findings.
- Shared indicators.
- Visualised relationships.
- Supporting evidence.
- Investigation confidence and limitations.

**Final demonstration moment:**

The judges see three different scams appear on the dashboard. As intelligence is extracted, the graph dynamically connects them through a shared indicator.

The message is simple:

**What looks like noise individually can reveal a pattern when intelligence is connected.**

---

## 10. Security, Ethics and Limitations

SCAMNET is designed as a controlled cybersecurity research and investigation tool.

The prototype uses synthetic conversations and simulated scam actors.

For real-world deployment, engagement should be opt-in, authorised, rate-limited and supervised.

Additional safeguards include:

- No automatic financial transactions.
- No downloading or executing suspicious files.
- No unauthorised account access.
- No attempts to retaliate against suspected scammers.
- Protection of personal and financial information.
- Evidence provenance and confidence tracking.
- Human review before reporting or escalating suspected criminal activity.

SCAMNET should never treat an AI-generated suspicion as confirmed criminal activity.

---

## 11. Future Development

Potential extensions include:

1. **Messaging Platform Integration:** Integrate with authorised WhatsApp, Telegram and email workflows.
2. **Collaborative Intelligence Sharing:** Allow organisations to share anonymised scam indicators.
3. **Advanced Fraud Network Detection:** Apply graph algorithms to identify highly connected suspicious infrastructure.
4. **Temporal Analysis:** Identify how suspicious domains, accounts and phone numbers change over time.
5. **Malaysian Scam Intelligence:** Add local scam patterns involving bank impersonation, DuitNow, parcel delivery and investment fraud.
6. **Investigation Prioritisation:** Rank cases according to risk, evidence quality and potential impact.

---

## 12. Product Vision

SCAMNET aims to move scam investigation beyond reactive detection.

Instead of simply warning people about suspicious messages, it uses autonomous AI agents to engage, investigate and connect intelligence across multiple incidents.

Every conversation contributes to a larger picture.

Every extracted indicator provides another investigative lead.

Every discovered relationship helps reveal patterns that might otherwise remain hidden.

**SCAMNET — Don't just detect the scam. Discover the network behind it.**