# WASTEEX Protocol

<p align="center">
  <img src="public/brand/wasteex-logo.png" alt="WASTEEX Logo" width="180">
</p>

<h3 align="center">Yesterday's Waste. Tomorrow's Wealth.</h3>

<p align="center">
  A Demand-Driven Blockchain-Based Circular Economy Marketplace
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Blockchain-Ethereum%20Sepolia-627EEA">
  <img src="https://img.shields.io/badge/Solidity-0.8.24-363636">
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB">
  <img src="https://img.shields.io/badge/Language-TypeScript-3178C6">
  <img src="https://img.shields.io/badge/Hosting-Vercel-black">
  <img src="https://img.shields.io/badge/Project-Academic%20Prototype-16865C">
</p>

---

## 01. Project Overview

WASTEEX is a demand-driven, blockchain-based circular economy marketplace designed to connect fragmented waste resources with industrial buyers through verified supplier contributions, smart contract escrow, automated financial settlement, and utility token rewards.

The initial implementation focuses on Used Cooking Oil (UCO), demonstrating how multiple suppliers can collectively satisfy a single industrial procurement order while maintaining transparent contribution records and proportional financial allocations.

The protocol combines conventional circular economy business processes with blockchain-based transaction accountability. Physical delivery and resource quality verification remain the responsibility of authorized off-chain participants.

### Project Objectives

- Connect fragmented waste suppliers with industrial procurement demand.
- Enable collective fulfillment of industrial resource requirements.
- Improve transparency through blockchain-recorded transactions.
- Demonstrate rule-based escrow and proportional settlement.
- Incentivize verified supplier participation through WEX utility rewards.
- Validate blockchain functionality through Ethereum Sepolia public testnet implementation.
- Provide a publicly accessible website with actual blockchain data verification.

---

## 02. Live Project Access

| Resource | Access |
|---|---|
| Live Website | [WASTEEX Platform](https://wasteex-navy.vercel.app) |
| Live Blockchain Dashboard | [Sepolia Live](https://wasteex-navy.vercel.app/#/sepolia) |
| Source Code | [GitHub Repository](https://github.com/queeneangeline05-student/WASTEEX-Protocol) |
| Smart Contracts | [Solidity Source Files](contracts/) |
| Technical Evidence | [Sepolia Testing and Evidence](docs/WASTEEX_Protocol_Sepolia_Testing_and_Evidence.pdf) |
| Development Environment | [Remix IDE](https://app.remix.live/) |
| Blockchain Explorer | [Sepolia Etherscan](https://sepolia.etherscan.io/) |

---

## 03. Business Model

WASTEEX adopts a demand-driven business-to-business marketplace model. Rather than relying exclusively on individual waste listings, industrial buyers establish procurement demand that can be collectively fulfilled by participating suppliers.

### Core Participants

| Participant | Responsibility |
|---|---|
| Industrial Buyer | Creates procurement demand and deposits payment |
| Waste Supplier | Registers resource contributions and receives eligible settlement and rewards |
| Authorized Verifier | Confirms delivery and completes verification |
| Administrator | Manages authorized protocol operations |
| Platform Treasury | Receives allocated platform revenue and applicable service compensation |

### Initial Market Scope

- Used Cooking Oil (UCO)
- Industrial resource procurement
- Aggregated supplier contributions
- Verified resource delivery

Potential future resource categories include coffee grounds, agricultural residues, food-processing residues, recyclable plastics, and textiles. These categories are conceptual expansion opportunities and are not part of the tested smart contract implementation.

---

## 04. System Architecture

```mermaid
flowchart TD
    A[WASTEEX Web Platform]
    A --> B[Interactive IDR Simulation]
    A --> C[Sepolia Live Dashboard]
    C --> D[Ethers.js Integration]
    D --> E[MetaMask Wallet Provider]
    E --> F[Ethereum Sepolia Testnet]
    F --> G[WasteexMarketplace.sol]
    F --> H[WEXToken.sol]
    G --> H
    G --> I[Order and Settlement Records]
    H --> J[Token Supply and Wallet Balances]
    F --> K[Blockchain Explorer]
```

The website contains two explicitly separated operating environments.

### Interactive Simulation

The original marketplace, transactions, and WEX Wallet modules demonstrate business processes using simulated IDR values and local application state.

These modules do not execute Ethereum transactions.

### Sepolia Live

The independent Sepolia Live dashboard connects to an injected EIP-1193 wallet provider, such as MetaMask, and reads actual deployed smart contract data.

The integration includes:

- Wallet account detection
- Ethereum Sepolia network identification
- Contract bytecode verification
- Contract linkage verification
- WEX token decimal validation
- Order status retrieval
- Supplier contribution records
- Settlement and reward reserve information
- Wallet-specific WEX balances
- Historical marketplace event retrieval
- On-chain consistency checks

The live dashboard is intentionally read-only. It does not request transaction signatures, transfer funds, or replay completed procurement transactions.

---

## 05. Technology Stack

| Layer | Technology |
|---|---|
| UI/UX Design | Figma Make |
| Frontend | React |
| Programming Language | TypeScript |
| Styling | CSS and Tailwind-based styling |
| Build Tool | Vite |
| Runtime | Node.js 22 |
| Package Management | npm |
| Blockchain Integration | Ethers.js v6 |
| Smart Contract Language | Solidity ^0.8.24 |
| Token Standard | ERC-20 |
| Contract Development | Remix IDE |
| Local Testing | Remix VM Osaka |
| E-Wallet | MetaMask |
| Public Blockchain Network | Ethereum Sepolia |
| Network Chain ID | 11155111 |
| Website Hosting | Vercel |
| Version Control | Git |
| Source Code Repository | GitHub |

---

## 06. Smart Contract Deployment Registry

Both contracts were deployed to Ethereum Sepolia for academic proof-of-concept testing.

### WEXToken

- Contract: `WEXToken.sol`
- Token name: Waste Exchange Token
- Symbol: WEX
- Token decimals: 0
- Network: Ethereum Sepolia

Contract address:

```text
0xb39A58356C82fd94A53be847B03e020A97A85686
```

[View WEXToken on Sepolia Etherscan](https://sepolia.etherscan.io/address/0xb39A58356C82fd94A53be847B03e020A97A85686)

### WasteexMarketplace

- Contract: `WasteexMarketplace.sol`
- Network: Ethereum Sepolia
- Implementation: Single-order procurement proof of concept

Contract address:

```text
0xdE06097B83f1464F34744D354b92312321644c96
```

[View WasteexMarketplace on Sepolia Etherscan](https://sepolia.etherscan.io/address/0xdE06097B83f1464F34744D354b92312321644c96)

The Solidity source files and frontend contract ABIs are included in this repository. Explorer links provide access to publicly recorded blockchain information; their availability does not itself constitute an independent security audit.

---

## 07. Smart Contract Responsibilities

### WEXToken.sol

The token contract manages:

- ERC-20 token accounting
- Authorized marketplace configuration
- Controlled WEX issuance
- Restricted token transfer functionality
- Token burning during redemption
- Total issuance tracking
- Total burned token tracking
- Outstanding token supply

### WasteexMarketplace.sol

The marketplace contract manages:

- Procurement order creation
- Supplier contribution registration
- Buyer payment deposit
- Delivery confirmation
- Authorized verification
- Financial settlement
- Reward issuance
- Reward redemption
- Withdrawable payment credits
- Protocol accounting and validation

---

## 08. Protocol Workflow

```mermaid
flowchart TD
    A[Buyer Creates Order]
    B[Suppliers Register Contributions]
    C[Buyer Deposits Escrow Payment]
    D[Verifier Confirms Delivery]
    E[Verifier Completes Verification]
    F[Execute Financial Settlement]
    G[Issue WEX Rewards]
    H[Supplier Redeems WEX]
    I[Burn Redeemed Tokens]
    J[Eligible Participants Withdraw Payments]
    K[Validate Final Blockchain State]
    A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K
```

### Smart Contract Lifecycle

| Stage | Contract Function |
|---|---|
| Marketplace configuration | `configureMarketplace()` |
| Order creation | `createOrder()` |
| Supply aggregation | `registerSupply()` |
| Escrow deposit | `depositPayment()` |
| Delivery confirmation | `confirmDelivery()` |
| Verification | `completeVerification()` |
| Settlement execution | `executeSettlement()` |
| Reward issuance | `issueRewards()` |
| Token redemption | `redeemRewards()` |
| Payment withdrawal | `withdrawPayment()` |

The tested contract instance supports one complete procurement order and has already reached its completed reward issuance state.

---

## 09. Financial Settlement Model

The protocol demonstrates the following allocation structure.

| Allocation | Percentage | Purpose |
|---|---:|---|
| Supplier settlement | 85% | Proportional supplier payments |
| Platform revenue | 12% | Gross platform revenue |
| Reward reserve | 3% | Funding allocated to utility rewards |
| Total | 100% | Total deposited procurement payment |

Platform revenue represents gross revenue allocation and must not be interpreted as net profit.

### Actual Sepolia Settlement

| Component | Amount |
|---|---:|
| Buyer escrow deposit | 0.01000 SepoliaETH |
| Supplier settlement | 0.00850 SepoliaETH |
| Platform revenue | 0.00120 SepoliaETH |
| Initial reward reserve | 0.00030 SepoliaETH |
| Reward service compensation | 0.00005 SepoliaETH |
| Remaining reward reserve | 0.00025 SepoliaETH |

All amounts represent testnet units and do not represent actual commercial revenue or real-world payments.

---

## 10. WEX Utility Token Model

<p align="center">
  <img src="public/brand/wex-token.png" alt="WEX Utility Token" width="150">
</p>

WEX is designed as a restricted utility reward token that incentivizes eligible and verified supplier participation.

### Token Design Principles

- No public token sale.
- No initial speculative token allocation.
- No founder token allocation.
- Rewards are issued through authorized marketplace operations.
- Reward issuance is supported by the designated reward reserve.
- Redemption reduces outstanding token supply through burning.
- Transfers are restricted by the implemented token logic.
- WEX does not represent company equity, investment ownership, or carbon credits.
- WEX is not designed as a publicly traded investment asset.

### Actual Testnet Token Lifecycle

| Metric | Result |
|---|---:|
| Initial token supply | 0 WEX |
| Total tokens issued | 3,000 WEX |
| Total tokens redeemed and burned | 500 WEX |
| Final outstanding supply | 2,500 WEX |
| Reserve allocation per WEX | 0.0000001 SepoliaETH |
| Final reward reserve | 0.00025 SepoliaETH |

The testnet redemption mechanism demonstrates reserve accounting and simulated service compensation. It does not establish real-world cash redemption rights.

---

## 11. Actual Ethereum Sepolia Testing

Testing was conducted using Remix IDE, MetaMask, and Ethereum Sepolia on 6 December 2026.

### Designed Scenario vs Actual Execution

| Supplier | Original Simulation | Actual Sepolia Test |
|---|---:|---:|
| Supplier A | 200 L | 200 L |
| Supplier B | 300 L | 800 L |
| Supplier C | 500 L | 0 L |
| Total | 1,000 L | 1,000 L |

During public testnet execution, an additional 500 L contribution was submitted using Supplier B's wallet rather than Supplier C's wallet.

The transaction succeeded and was retained on-chain. Consequently, the actual test proceeded with two active suppliers while maintaining the original total procurement requirement of 1,000 L.

The original frontend simulation and the actual blockchain test are therefore documented as distinct scenarios.

### Actual Supplier Settlement and Rewards

| Metric | Supplier A | Supplier B | Supplier C |
|---|---:|---:|---:|
| Accepted quantity | 200 L | 800 L | 0 L |
| Supplier settlement | 0.0017 ETH | 0.0068 ETH | 0 ETH |
| Initial WEX rewards | 600 | 2,400 | 0 |
| WEX redeemed | 0 | 500 | 0 |
| Final WEX balance | 600 | 1,900 | 0 |

Amounts denominated in ETH in this table refer exclusively to SepoliaETH.

### Final Protocol State

| Validation Metric | Recorded Result |
|---|---|
| Order status | 7 — RewardsIssued |
| Registered suppliers | 2 |
| Committed quantity | 1,000 L |
| Accepted quantity | 1,000 L |
| Escrow balance | 0 SepoliaETH |
| Supplier settlement | 0.0085 SepoliaETH |
| Platform revenue | 0.0012 SepoliaETH |
| Total rewards issued | 3,000 WEX |
| Total rewards redeemed | 500 WEX |
| Outstanding token supply | 2,500 WEX |
| Remaining reward reserve | 0.00025 SepoliaETH |

These figures represent the documented test snapshot rather than hardcoded fallback values for unsuccessful blockchain requests.

### Negative Testing

| Test Scenario | Observed Result |
|---|---|
| Administrator attempts to create a buyer order | Rejected: Invalid buyer account |
| Nonparticipating Supplier C attempts withdrawal | Rejected: No payment available |

These rejected attempts were identified during gas estimation and were not submitted as mined failed transactions.

---

## 12. Website Integration and Deployment Validation

The frontend was integrated with the deployed smart contracts and subsequently hosted using Vercel.

### Observed Validation Results

| Validation Activity | Status |
|---|---|
| Dependency installation | Successful |
| Dependency remediation | npm reported 0 vulnerabilities |
| Local development server | Successful |
| Website rendering | Successful |
| MetaMask account connection | Successful |
| Sepolia network connection | Successful |
| Actual smart contract data retrieval | Successful |
| Supplier B wallet identification | Successful |
| Supplier B balance retrieval | 1,900 WEX |
| Production build | Successful |
| Vercel production deployment | Successful |
| Hosted Sepolia dashboard validation | Successful |
| GitHub source code publication | Successful |
| Solidity source publication | Successful |
| Technical evidence publication | Successful |

The dependency audit result reflects the observed npm audit snapshot and does not constitute an independent application or smart contract security audit.

---

## 13. Technical Documentation and Evidence

The technical evidence document contains five generated visual reference sheets accompanied by explicit technical corrections, followed by two sheets containing 79 original screenshot captures.

The original screenshots document development and testnet activities, including environment preparation, deployment, supplier registration, escrow, verification, settlement, token issuance, redemption, withdrawals, and final contract checks.

Generated infographic panels are provided for visual explanation only. Where discrepancies exist, accompanying corrections take precedence. Original screenshots and publicly recorded blockchain information should be used as primary evidence.

**[Access Technical Testing and Evidence PDF](docs/WASTEEX_Protocol_Sepolia_Testing_and_Evidence.pdf)**

The marketplace event history displayed by the live dashboard focuses on the documented testing window from block 12279561 to block 12279911. It does not represent a complete history of all token deployments or rejected transaction attempts.

---

## 14. Repository Structure

```text
WASTEEX-Protocol/
├── contracts/
│   ├── WEXToken.sol
│   └── WasteexMarketplace.sol
├── docs/
│   ├── WASTEEX_Protocol_Sepolia_Testing_and_Evidence.pdf
│   └── vite.config.figma.original.txt
├── public/
│   ├── brand/
│   ├── resources/
│   └── favicon.png
├── src/
│   ├── abi/
│   │   ├── WEXToken.json
│   │   └── WasteexMarketplace.json
│   ├── App.tsx
│   ├── SepoliaLive.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

The structure above highlights the principal implementation files. Generated dependency folders and production build output are excluded from version control.

---

## 15. Local Installation

### Prerequisites

- Node.js 22.12 or later within the supported Node.js 22 release line
- npm
- Git
- A compatible web browser
- MetaMask browser extension
- Access to Ethereum Sepolia

### Clone Repository

```bash
git clone https://github.com/queeneangeline05-student/WASTEEX-Protocol.git
cd WASTEEX-Protocol
```

### Install Dependencies

```bash
npm ci
```

### Type Checking

```bash
npm run typecheck
```

### Run Development Server

```bash
npm run dev
```

Open the local URL displayed in Terminal, normally:

```text
http://localhost:5173/
```

### Create Production Build

```bash
npm run build
```

The production output is generated in the `dist/` directory and can be deployed to a static hosting provider.

The website uses hash-based navigation.

---

## 16. How to Access Live Blockchain Data

1. Open the live WASTEEX website.
2. Install or open MetaMask.
3. Select Ethereum Sepolia.
4. Navigate to the Sepolia Live page.
5. Select Connect MetaMask · Sepolia.
6. Approve wallet account connection.
7. Approve the network switch if required.
8. Select Refresh on-chain data.
9. Review the contract state, wallet balance, supplier ledger, and consistency checks.
10. Follow blockchain explorer links for independent transaction inspection.

The dashboard does not require funds, private keys, recovery phrases, or transaction signatures.

Wallet connection does not transfer ownership of tokens or authorize spending.

Only the project test accounts will display the corresponding supplier balances and historical participation records. Unknown wallet addresses must not be assigned an assumed participant identity.

---

## 17. Security Considerations

The prototype incorporates several implementation-level safeguards, including:

- Role-based smart contract permissions
- Authorized token issuance and burning
- Restricted token transfers
- Supplier contribution constraints
- Escrow and settlement accounting
- Withdrawable payment credit accounting
- Network and contract validation
- Read-only frontend blockchain integration
- Separation between simulated and on-chain data
- Exclusion of sensitive configuration files from version control

A dependency override was applied to address the reported `ws` vulnerability while preserving Ethers.js v6 compatibility. Subsequent npm installation reported zero known vulnerabilities.

The smart contracts have not undergone an independent professional security audit. No claim of production-grade security is made.

---

## 18. Technical Limitations

The current implementation is an academic proof of concept with the following limitations:

- The deployed marketplace supports one procurement order.
- The existing Sepolia order has already completed its primary lifecycle.
- A new end-to-end blockchain order requires a separately deployed contract instance or an expanded contract implementation.
- The live website provides read-only blockchain integration.
- The interactive marketplace remains an independent IDR simulation.
- Physical resource verification depends on authorized off-chain participants.
- Blockchain records do not independently prove physical delivery or resource quality.
- Testnet ETH does not represent commercial funds.
- Transaction availability depends on network and RPC provider conditions.
- Future resource categories are not yet implemented in the tested contract.
- Commercial scalability, regulatory compliance, and production security remain outside the validated scope.

---

## 19. Future Development Roadmap

| Phase | Development Direction |
|---|---|
| Phase 1 | Multi-order marketplace architecture |
| Phase 2 | Direct frontend transaction integration |
| Phase 3 | Enhanced supplier identity and verification |
| Phase 4 | Digital resource traceability |
| Phase 5 | Multi-resource procurement support |
| Phase 6 | Automated testing and independent security assessment |
| Phase 7 | Commercial feasibility and regulatory evaluation |

These items represent proposed development opportunities rather than completed implementation features.

---

## 20. Academic Project Information

| Information | Details |
|---|---|
| Project | WASTEEX Protocol |
| Institution | Telkom University |
| Faculty | Faculty of Economics and Business |
| Study Program | Telecommunication and Informatics Business Management |
| Course Code | ICT4702 |
| Group | Group 04 |
| Development Period | December 2026 |
| Project Classification | Academic Blockchain Proof of Concept |

---

## 21. Academic and Legal Disclaimer

WASTEEX is developed exclusively as an academic blockchain proof of concept.

The project does not operate as a licensed commercial marketplace, cryptocurrency exchange, financial institution, investment platform, or carbon credit registry.

WEX is an experimental utility reward token. It does not represent an investment instrument or guarantee monetary returns.

All on-chain transactions documented in this project were conducted using Ethereum Sepolia testnet resources.

---

## 22. Conclusion

WASTEEX demonstrates the technical feasibility of combining demand-driven circular economy procurement with blockchain-based supplier aggregation, escrow accounting, proportional settlement, and controlled utility token rewards within a limited academic test scenario.

The successful Sepolia execution, read-only website integration, public hosting, and GitHub publication provide a reproducible foundation for further technical development and academic evaluation.

---

<p align="center">
  <strong>WASTEEX PROTOCOL</strong><br>
  Yesterday's Waste. Tomorrow's Wealth.<br><br>
  GROUP 04 · ICT4702<br>
  TELKOM UNIVERSITY · 2026
</p>
