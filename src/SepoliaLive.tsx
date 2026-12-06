import { useCallback, useEffect, useRef, useState } from 'react'
import { BrowserProvider, Contract, formatEther, getAddress, type Eip1193Provider } from 'ethers'
import tokenAbi from './abi/WEXToken.json'
import marketplaceAbi from './abi/WasteexMarketplace.json'

const TOKEN = '0xb39a58356c82fd94a53be847b03e020a97a85686'
const MARKET = '0xde06097b83f1464f34744d354b92312321644c96'
const CHAIN = '0xaa36a7'
const EXPLORER = 'https://sepolia.etherscan.io'
const START = 12279561
const END = 12279911
const STAGES = ['Not created','Order created','Supply committed','Payment deposited','Delivery confirmed','Verification completed','Settlement executed','Rewards issued','Cancelled']
type Injected = Eip1193Provider & { isMetaMask?: boolean; on?: (event: string, handler: (...args: unknown[]) => void) => void; removeListener?: (event: string, handler: (...args: unknown[]) => void) => void }
const walletProvider = () => (window as Window & { ethereum?: Injected }).ethereum
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
const short = (a: string) => `${a.slice(0,6)}…${a.slice(-4)}`
const eth = (a: bigint) => `${formatEther(a)} SepoliaETH`
const num = (a: bigint) => a.toLocaleString('en-US')
const errorText = (e: unknown) => e instanceof Error ? e.message : String(e)
type Supplier = {address:string; committed:bigint; accepted:bigint; payment:bigint; issued:bigint; redeemed:bigint; balance:bigint; withdrawable:bigint}
type Snapshot = {block:number; account:string; role:string; walletBalance:bigint; walletWex:bigint; walletWithdrawable:bigint; status:number; required:bigint; committed:bigint; accepted:bigint; count:bigint; orderPayment:bigint; escrow:bigint; settlement:bigint; revenue:bigint; reserve:bigint; obligation:bigint; coverage:boolean; issued:bigint; burned:bigint; supply:bigint; marketIssued:bigint; marketBurned:bigint; marketOutstanding:bigint; rewardRate:bigint; contractBalance:bigint; suppliers:Supplier[]; admin:string; buyer:string; verifier:string; treasury:string; tokenName:string; decimals:bigint}
type Evidence = {name:string; hash:string; block:number; index:number; details:string}
function Address({address}:{address:string}) { return <a href={`${EXPLORER}/address/${address}`} target="_blank" rel="noreferrer" title={address}>{short(address)}</a> }
function Metric({label,value}:{label:string;value:string}) {return <div className="live-metric"><span>{label}</span><strong>{value}</strong></div>}

export default function SepoliaLive(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null)
 const [evidence,setEvidence]=useState<Evidence[]|null>(null)
 const [historyError,setHistoryError]=useState('')
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const epoch=useRef(0)
 const refresh=useCallback(async(requestAccess=false)=>{
  const id=++epoch.current
  setBusy(true); setError(''); setSnapshot(null); setEvidence(null); setHistoryError('')
  try {
   const injected=walletProvider(); if(!injected) throw new Error('No injected wallet detected. Open this website in a browser with MetaMask installed.')
   let accounts=await injected.request({method:requestAccess?'eth_requestAccounts':'eth_accounts'}) as string[]
   if(!accounts.length) throw new Error('Connect MetaMask to read the live dashboard.')
   let chain=await injected.request({method:'eth_chainId'}) as string
   if(chain.toLowerCase()!==CHAIN){
    if(!requestAccess) throw new Error('Wrong network. Select Ethereum Sepolia in MetaMask, then refresh.')
    await injected.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN}]})
    chain=await injected.request({method:'eth_chainId'}) as string
    if(chain.toLowerCase()!==CHAIN) throw new Error('Sepolia network not selected.')
    accounts=await injected.request({method:'eth_accounts'}) as string[]
   }
   if(!accounts.length) throw new Error('Wallet disconnected.')
   const account=getAddress(accounts[0]); const provider=new BrowserProvider(injected)
   const block=await provider.getBlockNumber(); const at={blockTag:block}
   const [tokenCode,marketCode]=await Promise.all([provider.getCode(TOKEN,block),provider.getCode(MARKET,block)])
   if(tokenCode==='0x'||marketCode==='0x') throw new Error('Contract bytecode not found on Sepolia at the supplied addresses.')
   const t=new Contract(TOKEN,tokenAbi,provider), m=new Contract(MARKET,marketplaceAbi,provider)
   const [linkedMarket,linkedToken,decimals]=await Promise.all([t.marketplace(at),m.wexToken(at),t.decimals(at)])
   if(!same(linkedMarket,MARKET)||!same(linkedToken,TOKEN)||decimals!==0n) throw new Error('Contract linkage or token decimals do not match the expected WASTEEX deployment.')
   const [status,required,committed,accepted,count,orderPayment,escrow,settlement,revenue,reserve,obligation,coverage,issued,burned,supply,marketIssued,marketBurned,marketOutstanding,rewardRate,contractBalance,addresses,admin,buyer,verifier,treasury,tokenName,walletBalance,walletWex,walletWithdrawable]=await Promise.all([
    m.status(at),m.REQUIRED_QUANTITY(at),m.committedQuantity(at),m.acceptedQuantity(at),m.supplierCount(at),m.ORDER_PAYMENT(at),m.escrowBalance(at),m.supplierSettlement(at),m.platformRevenue(at),m.rewardReserve(at),m.reserveObligation(at),m.reserveCoverageValid(at),t.totalIssued(at),t.totalBurned(at),t.totalSupply(at),m.totalRewardIssued(at),m.totalRedeemed(at),m.outstandingWEX(at),m.REWARD_PER_WEX(at),m.contractBalance(at),m.getSuppliers(at),m.administrator(at),m.buyer(at),m.verifier(at),m.treasury(at),t.name(at),provider.getBalance(account,block),t.balanceOf(account,at),m.withdrawable(account,at)])
   const suppliers:Supplier[]=await Promise.all((Array.from(addresses) as string[]).map(async(address)=>{
    const [committed,accepted,payment,issued,redeemed,balance,withdrawable]=await Promise.all([m.contributions(address,at),m.acceptedContributions(address,at),m.supplierPayments(address,at),m.supplierRewards(address,at),m.redeemedRewards(address,at),t.balanceOf(address,at),m.withdrawable(address,at)])
    return {address,committed,accepted,payment,issued,redeemed,balance,withdrawable}
   }))
   const roles=[same(account,admin)&&'Administrator',same(account,buyer)&&'Buyer',same(account,verifier)&&'Verifier',same(account,treasury)&&'Treasury',suppliers.some(s=>same(account,s.address))&&'Registered supplier'].filter(Boolean)
   const currentChain=await injected.request({method:'eth_chainId'}) as string; const currentAccounts=await injected.request({method:'eth_accounts'}) as string[]
   if(currentChain.toLowerCase()!==CHAIN || !currentAccounts[0] || !same(currentAccounts[0],account)) throw new Error('Wallet or network changed during synchronization. Refresh again.')
   if(id!==epoch.current)return
   setSnapshot({block,account,role:roles.join(' / ')||'Unregistered observer',walletBalance,walletWex,walletWithdrawable,status:Number(status),required,committed,accepted,count,orderPayment,escrow,settlement,revenue,reserve,obligation,coverage,issued,burned,supply,marketIssued,marketBurned,marketOutstanding,rewardRate,contractBalance,suppliers,admin,buyer,verifier,treasury,tokenName,decimals})
   // Deliberately query the documented historical test window, not unbounded history.
   try {
    const logs=await provider.getLogs({address:MARKET,fromBlock:START,toBlock:Math.min(END,block)})
    const parsed:Evidence[]=logs.flatMap(log=>{const event=m.interface.parseLog({topics:[...log.topics],data:log.data}); if(!event)return []; return [{name:event.name,hash:log.transactionHash,block:log.blockNumber,index:log.index,details:event.fragment.inputs.map((input,i)=>`${input.name}: ${String(event.args[i])}`).join(' · ')}]})
    if(id===epoch.current)setEvidence(parsed.sort((a,b)=>a.block-b.block||a.index-b.index))
   }catch(e){if(id===epoch.current)setHistoryError(errorText(e))}
  }catch(e){if(id===epoch.current)setError(errorText(e))}finally{if(id===epoch.current)setBusy(false)}
 },[])
 useEffect(()=>{
  const p=walletProvider(); if(!p)return
  const changed=()=>{void refresh(false)}
  p.on?.('accountsChanged',changed);p.on?.('chainChanged',changed);p.on?.('disconnect',changed)
  return ()=>{++epoch.current;p.removeListener?.('accountsChanged',changed);p.removeListener?.('chainChanged',changed);p.removeListener?.('disconnect',changed)}
 },[refresh])
 const checks=snapshot?[
  ['Contract linkage and zero-decimal token',true],['Token supply = issued − burned',snapshot.supply===snapshot.issued-snapshot.burned],['Token and marketplace counters agree',snapshot.issued===snapshot.marketIssued&&snapshot.burned===snapshot.marketBurned&&snapshot.supply===snapshot.marketOutstanding],['Reserve covers outstanding WEX obligation',snapshot.coverage&&snapshot.reserve>=snapshot.obligation&&snapshot.obligation===snapshot.supply*snapshot.rewardRate],['Supplier accepted totals reconcile',snapshot.suppliers.reduce((n,s)=>n+s.accepted,0n)===snapshot.accepted],['Supplier balances reconcile with supply',snapshot.suppliers.reduce((n,s)=>n+s.balance,0n)===snapshot.supply],['Escrow cleared after settlement',snapshot.status>=6&&snapshot.status!==8&&snapshot.escrow===0n]
 ] as const:[]
 return <section className="live-page"><div className="live-hero"><div className="container"><span className="live-kicker">WASTEEX PROTOCOL / ETHEREUM SEPOLIA</span><h1>Live blockchain evidence.</h1><p>Read actual contract state and your connected wallet. This testnet dashboard is separate from the interactive IDR simulation. No funds, signatures or state-changing transactions are requested.</p><div className="live-actions"><button className="btn btn-light" disabled={busy} onClick={()=>void refresh(true)}>Connect MetaMask · Sepolia</button><button className="btn btn-ghost" disabled={busy} onClick={()=>void refresh(false)}>Refresh on-chain data</button><a className="btn btn-ghost" href={`${EXPLORER}/address/${MARKET}`} target="_blank" rel="noreferrer">Open explorer ↗</a></div></div></div>
 <div className="container live-content"><div className="live-panel"><h2>Deployment registry</h2><p>Network: Ethereum Sepolia · Chain ID 11155111 · Academic testnet only.</p><div className="live-address"><span>WEXToken</span><a href={`${EXPLORER}/address/${TOKEN}`} target="_blank" rel="noreferrer">{getAddress(TOKEN)}</a></div><div className="live-address"><span>WasteexMarketplace</span><a href={`${EXPLORER}/address/${MARKET}`} target="_blank" rel="noreferrer">{getAddress(MARKET)}</a></div><p>One-order contract: the original workflow cannot be replayed as a new order on this instance. Live actions are intentionally read-only.</p></div>
 {busy&&<div className="live-panel" role="status">Synchronizing with your wallet provider…</div>}{error&&<div className="live-panel live-error" role="alert"><strong>Live data unavailable</strong><p>{error}</p><p>No simulated values are substituted.</p></div>}
 {!snapshot&&!busy&&!error&&<div className="live-panel">Connect MetaMask to retrieve actual data. Contract explorer links above also work without a connected wallet.</div>}
 {snapshot&&<><div className="live-panel"><span className="live-kicker dark">LIVE SNAPSHOT · BLOCK {snapshot.block.toLocaleString()}</span><h2>Connected account</h2><div className="live-address"><span>{snapshot.role}</span><a href={`${EXPLORER}/address/${snapshot.account}`} target="_blank" rel="noreferrer">{snapshot.account}</a></div><div className="live-grid"><Metric label="Wallet WEX" value={`${num(snapshot.walletWex)} WEX`}/><Metric label="Wallet test ETH" value={eth(snapshot.walletBalance)}/><Metric label="Withdrawable credit" value={eth(snapshot.walletWithdrawable)}/></div></div>
 <div className="live-panel"><h2>Procurement & settlement</h2><div className="live-grid">{[['Order state',`${snapshot.status} · ${STAGES[snapshot.status]??'Unknown'}`],['Required quantity',`${num(snapshot.required)} L`],['Committed quantity',`${num(snapshot.committed)} L`],['Accepted quantity',`${num(snapshot.accepted)} L`],['Registered suppliers',num(snapshot.count)],['Order payment',eth(snapshot.orderPayment)],['Escrow balance',eth(snapshot.escrow)],['Supplier settlement',eth(snapshot.settlement)],['Gross platform revenue',eth(snapshot.revenue)],['Remaining reward reserve',eth(snapshot.reserve)],['Reserve obligation',eth(snapshot.obligation)],['Contract balance',eth(snapshot.contractBalance)]].map(([label,value])=><Metric key={label} label={label} value={value}/>)}</div></div>
 <div className="live-panel"><h2>WEX token lifecycle</h2><p>{snapshot.tokenName} · {snapshot.decimals.toString()} decimals · Restricted utility token, not a real currency or investment.</p><div className="live-grid"><Metric label="Lifetime issued" value={`${num(snapshot.issued)} WEX`}/><Metric label="Lifetime burned" value={`${num(snapshot.burned)} WEX`}/><Metric label="Outstanding supply" value={`${num(snapshot.supply)} WEX`}/><Metric label="Test service benefit per WEX" value={eth(snapshot.rewardRate)}/></div></div>
 <div className="live-panel"><h2>Registered supplier ledger</h2><p>Names are not stored on-chain; supplier rows follow contract registration order. Non-participating wallets are not included.</p><div className="live-scroll"><table><thead><tr>{['Wallet','Committed (L)','Accepted (L)','Settlement (test ETH)','Issued WEX','Redeemed WEX','Balance WEX','Withdrawable (test ETH)'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{snapshot.suppliers.map(s=><tr key={s.address}><td><Address address={s.address}/></td><td>{num(s.committed)}</td><td>{num(s.accepted)}</td><td>{formatEther(s.payment)}</td><td>{num(s.issued)}</td><td>{num(s.redeemed)}</td><td>{num(s.balance)}</td><td>{formatEther(s.withdrawable)}</td></tr>)}</tbody></table></div><div className="live-roles">{[['Administrator',snapshot.admin],['Buyer',snapshot.buyer],['Verifier',snapshot.verifier],['Treasury',snapshot.treasury]].map(([label,address])=><span key={label}>{label}: <Address address={address}/></span>)}</div></div>
 <div className="live-panel"><h2>Snapshot consistency checks</h2>{checks.map(([label,pass])=><div className="live-check" key={label}><span>{label}</span><strong className={pass?'live-pass':'live-fail'}>{pass?'PASS':'REVIEW'}</strong></div>)}<p>These checks verify selected state relationships, not a security audit or proof of physical delivery.</p></div>
 <div className="live-panel"><h2>Historical test evidence</h2><p>Actual marketplace event logs from documented blocks {START}–{END}. Multiple events may share one transaction. Raw event amounts are shown in contract units (wei for ETH amounts).</p>{historyError&&<p className="live-error">Event lookup unavailable through the wallet RPC: {historyError}. Use the explorer link above.</p>}{evidence&&<div className="live-scroll"><table><thead><tr><th>Block</th><th>Event</th><th>Decoded arguments</th><th>Transaction</th></tr></thead><tbody>{evidence.map(e=><tr key={`${e.hash}-${e.index}`}><td>{e.block}</td><td>{e.name}</td><td className="live-details">{e.details}</td><td><a href={`${EXPLORER}/tx/${e.hash}`} target="_blank" rel="noreferrer">{short(e.hash)} ↗</a></td></tr>)}</tbody></table>{!evidence.length&&<p>No logs returned for this range.</p>}</div>}{!evidence&&!historyError&&<p>Loading history…</p>}</div></>}
 </div></section>
}
