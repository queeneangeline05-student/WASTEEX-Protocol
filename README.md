# WASTEEX — Website integration (Sepolia testnet)

Original Figma Make React application preserved, with an independent **Sepolia Live** tab. Existing marketplace, transactions and WEX wallet remain local IDR simulations; they do not execute blockchain transactions. Live tab reads real state through an injected EIP-1193 wallet provider (e.g. MetaMask), checks chain ID, contract bytecode, mutual linkage and token decimals, and shows actual wallet and contract data. It queries marketplace events from the documented testing window only. No private keys, seed phrases or transaction signatures are required. The original contract instance is single-order and already completed; this package intentionally does not submit writes or replay the order.

## Run locally

Use Node.js 22.12+ (prefer a supported current Node 22 release) and npm. Extract ZIP, open its folder in Terminal or VS Code, then:

```sh
npm install
npm run typecheck
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173) in a browser with MetaMask. Click **Sepolia Live**, **Connect MetaMask · Sepolia**, approve account connection and the network switch if asked. Do not approve any transfer or transaction. Switch between test wallets and use Refresh. For deployment, run `npm run build` and serve `dist/` as a static website. The project uses hash navigation.

## Acceptance checks on the user's browser

- Original simulation remains accessible; reset and role switching remain local.
- Reject wallet connection: display error; no invented values.
- Connect with wrong network: switch to Sepolia or fail visibly.
- Match supplied addresses and verify contract linkage/bytecode.
- Read order status, supply ledger, balances, reward reserve and consistency checks. Expected prior test snapshot: status 7; 1000 L; 2 suppliers; 3000 issued, 500 burned, 2500 outstanding; 0.0085 supplier settlement, 0.0012 platform revenue, 0.00025 remaining reserve, all ETH amounts in SepoliaETH. These are comparison values only, never a fallback for failed RPC reads; actual state may change.
- Switch supplier wallets: expected prior balances 600 and 1900 WEX; nonparticipant 0 WEX. No assumed identity assigned to unknown addresses.
- Open transaction links; history covers marketplace event logs in blocks 12279561–12279911 (not token deployment or failed gas estimates).
- Run `npm run build` successfully before hosting.

## Implementation notes

ABIs extracted from supplied Remix JSON files. Addresses supplied by the project owner. Dependencies use npm; original pnpm lock removed because it did not include ethers. Commit the generated package-lock.json after successful installation. Original Figma-specific Vite configuration is archived under docs for reference; portable Vite configuration is used for hosting. No Solidity source was supplied in these three uploads; ABI is not a replacement for Solidity source. No security audit claimed. Dependencies could not be installed in the preparation environment due to npm DNS/network failure; typecheck, build and real wallet/RPC acceptance checks remain outstanding.
