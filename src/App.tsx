import SepoliaLive from './SepoliaLive'
import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react'

type Page = 'home' | 'marketplace' | 'transactions' | 'wallet' | 'sepolia'
type Role = 'Industrial Buyer' | 'Waste Supplier' | 'Authorized Verifier'
type Modal = null | 'connect' | 'create' | 'join' | 'payment' | 'verify' | 'settle' | 'redeem' | 'details' | 'reset'
type SupplierId = 'Supplier A' | 'Supplier B' | 'Supplier C'

type DemoState = {
  connected: boolean
  role: Role
  orderActive: boolean
  quantity: number
  unitPrice: number
  deadline: string
  quality: string
  instructions: string
  contributions: Record<SupplierId, number>
  paymentDeposited: boolean
  acceptedQuantity: number
  acceptedContributions: Record<SupplierId, number>
  verified: boolean
  settled: boolean
  rewardsIssued: boolean
  issuedWex: number
  rewardAllocations: Record<SupplierId, number>
  redeemed: Record<SupplierId, number>
}

function dateFromToday(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

const today = () => new Date().toISOString().slice(0, 10)

const INITIAL: DemoState = {
  connected: false,
  role: 'Industrial Buyer',
  orderActive: true,
  quantity: 1000,
  unitPrice: 10000,
  deadline: dateFromToday(90),
  quality: 'Filtered UCO; free from water, food solids, and hazardous contaminants.',
  instructions: 'Deliver in sealed, labeled containers to the designated demo collection point.',
  contributions: { 'Supplier A': 200, 'Supplier B': 300, 'Supplier C': 0 },
  paymentDeposited: false,
  acceptedQuantity: 0,
  acceptedContributions: { 'Supplier A': 0, 'Supplier B': 0, 'Supplier C': 0 },
  verified: false,
  settled: false,
  rewardsIssued: false,
  issuedWex: 0,
  rewardAllocations: { 'Supplier A': 0, 'Supplier B': 0, 'Supplier C': 0 },
  redeemed: { 'Supplier A': 0, 'Supplier B': 0, 'Supplier C': 0 },
}

const suppliers: SupplierId[] = ['Supplier A', 'Supplier B', 'Supplier C']
const DEMO_STORAGE_KEY = 'wasteex-demo-state-v2'
const navItems: { key: Page; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'marketplace', label: 'Marketplace' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'wallet', label: 'WEX Wallet' },
  { key: 'sepolia', label: 'Sepolia Live' },
]

const idr = (value: number) => `Rp${Math.floor(value).toLocaleString('id-ID')}`
const number = (value: number) => value.toLocaleString('en-US')
const sumSupplierValues = (values: Record<SupplierId, number>) => suppliers.reduce((total, supplier) => total + (Number(values[supplier]) || 0), 0)

function loadDemoState(): DemoState {
  try {
    const saved = localStorage.getItem(DEMO_STORAGE_KEY)
    if (!saved) return INITIAL
    const parsed = JSON.parse(saved) as Partial<DemoState>
    return {
      ...INITIAL,
      ...parsed,
      deadline: parsed.deadline && parsed.deadline > today() ? parsed.deadline : INITIAL.deadline,
      contributions: { ...INITIAL.contributions, ...parsed.contributions },
      acceptedContributions: { ...INITIAL.acceptedContributions, ...parsed.acceptedContributions },
      rewardAllocations: { ...INITIAL.rewardAllocations, ...parsed.rewardAllocations },
      redeemed: { ...INITIAL.redeemed, ...parsed.redeemed },
    }
  } catch {
    return INITIAL
  }
}

function allocateWex(totalWex: number, accepted: Record<SupplierId, number>) {
  const totalAccepted = sumSupplierValues(accepted)
  const allocations = { ...INITIAL.rewardAllocations }
  if (!totalAccepted || !totalWex) return allocations
  const eligible = suppliers.filter(supplier => accepted[supplier] > 0)
  let allocated = 0
  eligible.forEach((supplier, index) => {
    const amount = index === eligible.length - 1
      ? totalWex - allocated
      : Math.floor(totalWex * accepted[supplier] / totalAccepted)
    allocations[supplier] = amount
    allocated += amount
  })
  return allocations
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    shield: <><path d="M12 3 4.5 6v5.4c0 4.6 3.2 7.8 7.5 9.6 4.3-1.8 7.5-5 7.5-9.6V6L12 3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></>,
    wallet: <><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H18v16H5.5A2.5 2.5 0 0 1 3 17.5v-11Z" /><path d="M15 9h6v6h-6a3 3 0 0 1 0-6Z" /></>,
    leaf: <><path d="M20 4c-8 0-14 4-14 10 0 3 2 5 5 5 6 0 9-7 9-15Z" /><path d="M4 21c2-6 7-9 12-12" /></>,
    box: <><path d="m4 7 8-4 8 4-8 4-8-4Z" /><path d="M4 7v10l8 4 8-4V7M12 11v10" /></>,
    coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v5c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 11v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></>,
    users: <><path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 20v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    droplet: <path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z" />,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    refresh: <><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8" /><path d="M20 3v5h-5" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6H5V6h6" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    spark: <><path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4L12 3Z" /><path d="m19 16 .6 1.9 1.9.6-1.9.6L19 22l-.6-1.9-1.9-.6 1.9-.6L19 16Z" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  }
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="brand"><img src="/brand/wasteex-logo.png" alt="WASTEEX" /><div className={compact ? 'hide-sm' : ''}><strong>WASTEEX</strong><span>Circular resources, verified.</span></div></div>
}

function Button({ children, variant = 'primary', icon, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'light' | 'danger'; icon?: string }) {
  return <button className={`btn btn-${variant} ${className}`} {...props}>{children}{icon && <Icon name={icon} size={17} />}</button>
}

function Status({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'success' | 'pending' | 'neutral' | 'warning' | 'dark' }) {
  return <span className={`status status-${tone}`}><span className="status-dot" />{children}</span>
}

function Metric({ icon, label, value, detail }: { icon: string; label: string; value: string; detail?: string }) {
  return <div className="metric card"><div className="metric-icon"><Icon name={icon} /></div><div><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div></div>
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

function Disclosure() {
  return <div className="disclosure"><Icon name="info" size={15} /><span>Academic Prototype</span><i />Simulation + separate Sepolia Live dashboard<i />Testnet only</div>
}

function ModalShell({ title, eyebrow, children, onClose, wide = false }: { title: string; eyebrow?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className={`modal ${wide ? 'modal-wide' : ''}`} onMouseDown={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
    <div className="modal-head"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
    {children}
  </div></div>
}

function SectionTitle({ eyebrow, title, text, side }: { eyebrow: string; title: string; text?: string; side?: ReactNode }) {
  return <div className="section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>{side}</div>
}

function App() {
  const [page, setPage] = useState<Page>(() => navItems.find(n => n.key === location.hash.replace('#/', ''))?.key ?? 'home')
  const [demo, setDemo] = useState<DemoState>(loadDemoState)
  const [modal, setModal] = useState<Modal>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierId>('Supplier B')
  const [joinSupplier, setJoinSupplier] = useState<SupplierId>('Supplier C')

  const committed = sumSupplierValues(demo.contributions)
  const remaining = Math.max(demo.quantity - committed, 0)
  const gross = demo.quantity * demo.unitPrice
  const issued = demo.rewardsIssued ? demo.issuedWex : 0
  const rewardAllocation = useMemo(() => demo.rewardsIssued ? demo.rewardAllocations : { ...INITIAL.rewardAllocations }, [demo.rewardAllocations, demo.rewardsIssued])
  const redeemedTotal = sumSupplierValues(demo.redeemed)
  const outstanding = issued - redeemedTotal

  useEffect(() => {
    const onHash = () => {
      const key = location.hash.replace('#/', '') as Page
      if (navItems.some(n => n.key === key)) setPage(key)
    }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(''), 3600)
    return () => clearTimeout(timeout)
  }, [toast])
  useEffect(() => {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demo))
  }, [demo])

  function navigate(next: Page) {
    location.hash = `/${next}`
    setPage(next)
    setMobileOpen(false)
    scrollTo({ top: 0, behavior: 'smooth' })
  }
  function notify(message: string) { setToast(message); setModal(null) }
  function requireConnection(action: Modal) {
    if (!demo.connected) setModal('connect')
    else setModal(action)
  }
  function updateRole(role: Role) {
    setDemo(d => ({ ...d, role }))
    setMobileOpen(false)
    setToast(`Demo role changed to ${role}.`)
  }

  return <div className="app">
    <Disclosure />
    <header className="header">
      <div className="container header-inner">
        <button className="logo-button" onClick={() => navigate('home')}><Logo /></button>
        <nav className={mobileOpen ? 'nav nav-open' : 'nav'}>
          {navItems.map(item => <button key={item.key} className={page === item.key ? 'active' : ''} onClick={() => navigate(item.key)}>{item.label}</button>)}
          <div className="mobile-actions">
            <RoleSelect role={demo.role} onChange={updateRole} />
            <Button onClick={() => setModal(demo.connected ? 'connect' : 'connect')}><Icon name="wallet" size={17} />{demo.connected ? 'Demo wallet' : 'Demo Wallet'}</Button>
          </div>
        </nav>
        <div className="header-actions">
          <div className="network"><span />Demo Network</div>
          {demo.connected && <RoleSelect role={demo.role} onChange={updateRole} />}
          <Button onClick={() => setModal('connect')} variant={demo.connected ? 'secondary' : 'primary'}><Icon name="wallet" size={17} />{demo.connected ? 'Demo wallet' : 'Demo Wallet'}</Button>
        </div>
        <button className="mobile-menu" onClick={() => setMobileOpen(v => !v)} aria-label="Open menu"><Icon name={mobileOpen ? 'close' : 'menu'} /></button>
      </div>
    </header>

    <main>
      {page === 'sepolia' && <SepoliaLive />}
      {page === 'home' && <Home navigate={navigate} />}
      {page === 'marketplace' && <Marketplace demo={demo} committed={committed} remaining={remaining} gross={gross} open={requireConnection} />}
      {page === 'transactions' && <Transactions demo={demo} committed={committed} gross={gross} open={requireConnection} />}
      {page === 'wallet' && <Wallet demo={demo} supplier={selectedSupplier} setSupplier={setSelectedSupplier} issued={issued} rewardAllocation={rewardAllocation} outstanding={outstanding} redeemedTotal={redeemedTotal} open={requireConnection} />}
    </main>

    <Footer navigate={navigate} onReset={() => setModal('reset')} />
    {toast && <div className="toast"><span><Icon name="check" size={17} /></span>{toast}</div>}
    {modal && <Modals modal={modal} close={() => setModal(null)} demo={demo} setDemo={setDemo} notify={notify} remaining={remaining} gross={gross} committed={committed} joinSupplier={joinSupplier} setJoinSupplier={setJoinSupplier} supplier={selectedSupplier} balance={rewardAllocation[selectedSupplier] - demo.redeemed[selectedSupplier]} setSupplier={setSelectedSupplier} reset={() => { localStorage.removeItem(DEMO_STORAGE_KEY); setDemo(INITIAL); setSelectedSupplier('Supplier B'); setJoinSupplier('Supplier C'); notify('Demo restored to its initial state.') }} />}
  </div>
}

function RoleSelect({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return <select className="role-select" value={role} onChange={e => onChange(e.target.value as Role)} aria-label="Demo role">
    <option>Industrial Buyer</option><option>Waste Supplier</option><option>Authorized Verifier</option>
  </select>
}

function Home({ navigate }: { navigate: (p: Page) => void }) {
  const steps = [
    ['01', 'Demand created', 'Industrial buyers publish precise resource requirements.'],
    ['02', 'Supply committed', 'Suppliers contribute recoverable resources to an open order.'],
    ['03', 'Delivery verified', 'An authorized demo verifier records accepted material.'],
    ['04', 'Settlement executed', 'Allocation rules distribute the illustrative order value.'],
    ['05', 'WEX issued', 'Eligible suppliers receive utility rewards for verified contribution.'],
  ]
  const resources = [
    {
      name: 'Used Cooking Oil',
      short: 'UCO',
      status: 'Initial Market — Functional Prototype',
      applications: 'Biodiesel, sustainable aviation fuel feedstock, and oleochemicals.',
      image: '/brand/uco-recovery.jpg',
      active: true,
    },
    {
      name: 'Spent Coffee Grounds',
      status: 'Future Expansion',
      applications: 'Biomass, biochar, compost, and bio-based materials.',
      image: '/resources/coffee.jpg',
    },
    {
      name: 'Agricultural Residues',
      status: 'Future Expansion',
      applications: 'Biomass energy, biochar, and bio-based industrial products.',
      image: '/resources/agricultural.jpg',
    },
    {
      name: 'Food Processing Residues',
      status: 'Future Expansion',
      applications: 'Biogas, compost, and resource recovery.',
      image: '/resources/food-processing.jpg',
    },
    {
      name: 'Recyclable Plastics',
      status: 'Future Expansion',
      applications: 'Recycled polymers and secondary manufacturing materials.',
      image: '/resources/plastics.jpg',
    },
    {
      name: 'Textile Residues',
      status: 'Future Expansion',
      applications: 'Recycled fibres and secondary manufacturing materials.',
      image: '/resources/textiles.jpg',
    },
  ]
  return <>
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="eyebrow-light"><span /> Demand-driven circular economy</div>
          <h1>Yesterday’s Waste.<br /><em>Tomorrow’s Wealth.</em></h1>
          <p>Connecting fragmented waste resources with industrial demand through verified contributions, transparent settlement, and blockchain-powered utility rewards.</p>
          <div className="button-row"><Button variant="light" icon="arrow" onClick={() => navigate('marketplace')}>Explore Marketplace</Button><Button variant="ghost" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}>How It Works</Button></div>
          <div className="hero-trust"><span><Icon name="shield" />Verification-led</span><span><Icon name="lock" />Simulation-safe</span><span><Icon name="leaf" />Resource focused</span></div>
        </div>
        <div className="hero-visual">
          <img src="/brand/uco-recovery.jpg" alt="Industrial used cooking oil recovery facility" />
          <div className="hero-image-shade" />
          <div className="float-card float-top"><span className="pulse" /><div><small>Resource demand</small><strong>1,000 L UCO</strong></div></div>
          <div className="float-card float-bottom"><div className="mini-token"><img src="/brand/wex-token.png" alt="" /></div><div><small>Verified utility</small><strong>WEX Rewards</strong></div><Icon name="arrow" /></div>
          <div className="visual-index">01 / Resource recovery</div>
        </div>
      </div>
    </section>

    <section className="value-strip"><div className="container value-grid">
      {[['chart','Economic Value','Unlock additional value from recoverable waste resources.'],['shield','Verified Resources','Coordinate procurement through verified material contributions.'],['coins','Token Utility','Reward eligible participation with WEX service benefits.']].map((v, i) =>
        <div className="value-item" key={v[1]}><span className="value-number">0{i + 1}</span><div className="value-icon"><Icon name={v[0]} /></div><div><h3>{v[1]}</h3><p>{v[2]}</p></div></div>)}
    </div></section>

    <section className="resource-ecosystem">
      <div className="container">
        <div className="resource-heading">
          <div><span className="eyebrow-light"><span /> Industrial resource ecosystem</span><h2>Turning Waste into<br /><em>Industrial Value.</em></h2></div>
          <p>One circular economy protocol. Multiple recoverable resources. WASTEEX begins with Used Cooking Oil and is designed for future expansion across selected industrial waste categories.</p>
        </div>
        <div className="resource-bento">
          {resources.map((resource, index) => <article className={`resource-card resource-card-${index + 1} ${resource.active ? 'resource-active' : ''}`} key={resource.name}>
            <img src={resource.image} alt={`${resource.name} industrial resource recovery`} />
            <div className="resource-shade" />
            <div className="resource-index">0{index + 1}</div>
            <div className="resource-card-content">
              <span className={resource.active ? 'resource-status active' : 'resource-status'}><i />{resource.status}</span>
              <h3>{resource.name}{resource.short && <small>{resource.short}</small>}</h3>
              <p><strong>Potential applications</strong>{resource.applications}</p>
            </div>
          </article>)}
        </div>
        <div className="ecosystem-roadmap">
          <div><span className="eyebrow-light">Common protocol mechanism</span><p>Industrial Demand <i /> Supplier Aggregation <i /> Authorized Physical Verification <i /> Settlement <i /> WEX Utility Rewards</p></div>
          <aside><Icon name="info" /><p>Future category expansion is a roadmap objective following initial UCO market and prototype validation. Each category may require distinct specifications, verification standards, logistics arrangements, and commercial rules.</p></aside>
        </div>
        <p className="resource-disclaimer">Future applications are potential opportunities subject to market, material-quality, operational, and regulatory validation. No commercial support for future categories is represented in this prototype.</p>
      </div>
    </section>

    <section className="section" id="how">
      <div className="container">
        <SectionTitle eyebrow="A verified flow" title="From industrial demand to circular value." text="One transparent workflow coordinates material, money, and utility rewards—without speculative mechanics." />
        <div className="process">
          {steps.map((step, i) => <div className="process-step" key={step[0]}><div className="process-top"><span>{step[0]}</span>{i < steps.length - 1 && <i />}</div><h3>{step[1]}</h3><p>{step[2]}</p></div>)}
        </div>
      </div>
    </section>

    <section className="token-section">
      <div className="container token-grid">
        <div className="token-art"><div className="token-orbit orbit-a" /><div className="token-orbit orbit-b" /><img src="/brand/wex-token.png" alt="WEX utility token" /><span className="token-badge">Utility reward token</span></div>
        <div className="token-copy"><span className="eyebrow">Waste Exchange Token</span><h2>Verified contribution.<br />Redeemable utility.</h2><p>WEX is a utility reward token designed to recognize verified circular economy contributions and provide access to eligible service benefits.</p>
          <div className="token-rules"><div><Icon name="check" /><span><strong>100%</strong> issued to eligible verified suppliers</span></div><div><Icon name="check" /><span><strong>0%</strong> public sale or speculative allocation</span></div></div>
          <Button icon="arrow" onClick={() => navigate('wallet')}>Explore WEX</Button>
        </div>
      </div>
    </section>

    <section className="final-cta"><div className="container"><div><span className="eyebrow-light">Industrial circularity starts with demand</span><h2>Build Value. Close the Loop.</h2></div><Button variant="light" icon="arrow" onClick={() => navigate('marketplace')}>Explore Industrial Demand</Button></div></section>
  </>
}

function PageHero({ eyebrow, title, text, action }: { eyebrow: string; title: string; text: string; action?: ReactNode }) {
  return <section className="page-hero"><div className="container"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div>{action}</div></section>
}

function Marketplace({ demo, committed, remaining, gross, open }: { demo: DemoState; committed: number; remaining: number; gross: number; open: (m: Modal) => void }) {
  const percent = Math.min(100, committed / demo.quantity * 100)
  const categories = [
    ['Used Cooking Oil', 'Active Demo', 'droplet'],
    ['Spent Coffee Grounds', 'Planned', 'coins'],
    ['Agricultural Residues', 'Planned', 'leaf'],
    ['Food Processing Residues', 'Planned', 'refresh'],
    ['Recyclable Plastics', 'Planned', 'box'],
    ['Textile Residues', 'Planned', 'users'],
  ]
  return <>
    <PageHero eyebrow="Resource procurement" title="Industrial Marketplace" text="Connect recoverable resources with verified industrial procurement requirements." action={<div className="role-context"><small>Viewing as</small><strong>{demo.role}</strong></div>} />
    <section className="section page-section"><div className="container">
      <div className="metrics-grid">
        <Metric icon="box" label="Open purchase orders" value={demo.orderActive ? '1' : '0'} detail="Demonstration data" />
        <Metric icon="droplet" label="Required resource volume" value={`${number(demo.quantity)} L`} detail="Used Cooking Oil" />
        <Metric icon="users" label="Committed supply" value={`${number(committed)} L`} detail={`${Math.round(percent)}% of requirement`} />
        <Metric icon="check" label="Completed demo transactions" value={demo.settled ? '1' : '0'} detail="Shared demo state" />
      </div>
      <div className="category-intelligence">
        <div className="category-intelligence-head"><div><span className="eyebrow">Resource categories</span><h3>One protocol. A broader industrial horizon.</h3></div><p>UCO is the only transaction-enabled category in this functional prototype.</p></div>
        <div className="category-rail">{categories.map((category, index) => <div className={index === 0 ? 'category-pill category-active' : 'category-pill'} key={category[0]}>
          <span><Icon name={category[2]} size={17} /></span><div><strong>{category[0]}</strong><small>{category[1]}</small></div>{index === 0 && <i />}
        </div>)}</div>
      </div>
      <div className="content-heading"><div><span className="eyebrow">Open demand</span><h2>Purchase orders</h2></div>{demo.role === 'Industrial Buyer' && <Button onClick={() => open('create')}>+ Create Purchase Order</Button>}</div>
      <article className="order-card card">
        <div className="order-image"><img src="/brand/uco-recovery.jpg" alt="Used cooking oil recovery" /><div className="image-label"><Icon name="droplet" size={16} />Used Cooking Oil</div></div>
        <div className="order-content">
          <div className="order-head"><div><span className="order-id">WEX-PO-001 · DEMONSTRATION</span><h2>Used Cooking Oil Procurement</h2><p>Demo Industrial Buyer</p></div><Status tone={remaining === 0 ? 'success' : 'pending'}>{remaining === 0 ? 'Supply completed' : 'Open for supply'}</Status></div>
          <div className="order-stats"><div><span>Required volume</span><strong>{number(demo.quantity)} L</strong></div><div><span>Illustrative unit price</span><strong>{idr(demo.unitPrice)}/L</strong></div><div><span>Gross order value</span><strong>{idr(gross)}</strong></div></div>
          <div className="progress-block"><div><span>Supply fulfilment</span><strong>{number(committed)} / {number(demo.quantity)} L</strong></div><div className="progress"><i style={{ width: `${percent}%` }} /></div><small>{remaining ? `${number(remaining)} litres remaining` : 'Required volume fully committed'}</small></div>
          <div className="requirement-row"><span><Icon name="calendar" />Delivery by {new Date(`${demo.deadline}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><span><Icon name="shield" />Quality confirmation required</span></div>
          <div className="order-actions"><Button variant="secondary" onClick={() => open('details')}>View Details</Button>{demo.role === 'Waste Supplier' && <Button onClick={() => open('join')} disabled={remaining === 0}>Join Order <Icon name="arrow" size={17} /></Button>}{demo.role === 'Industrial Buyer' && <span className="context-note">Buyer controls enabled</span>}{demo.role === 'Authorized Verifier' && <span className="context-note">Verification begins in Transactions</span>}</div>
        </div>
      </article>
      <div className="supplier-ledger">
        <SectionTitle eyebrow="Committed resources" title="Supplier contribution ledger" text="Illustrative supplier identities and quantities for this academic simulation." />
        <div className="table-wrap card"><table><thead><tr><th>Supplier</th><th>Contribution</th><th>Share of order</th><th>Status</th></tr></thead><tbody>{suppliers.map(s => <tr key={s}><td><span className="avatar">{s.slice(-1)}</span><strong>{s}</strong></td><td>{number(demo.contributions[s])} L</td><td>{Math.round(demo.contributions[s] / demo.quantity * 100)}%</td><td><Status tone={demo.contributions[s] ? 'success' : 'neutral'}>{demo.contributions[s] ? 'Committed' : 'Not registered'}</Status></td></tr>)}</tbody></table></div>
      </div>
    </div></section>
  </>
}

function currentStage(demo: DemoState, committed: number) {
  if (demo.rewardsIssued) return 7
  if (demo.settled) return 6
  if (demo.verified) return 6
  if (demo.paymentDeposited) return 4
  if (committed >= demo.quantity) return 3
  if (committed > 0) return 2
  return 1
}

function Transactions({ demo, committed, gross, open }: { demo: DemoState; committed: number; gross: number; open: (m: Modal) => void }) {
  const stage = currentStage(demo, committed)
  const timeline = ['Order Created', 'Supply Committed', 'Payment Deposited', 'Delivery Confirmed', 'Verification Completed', 'Settlement Executed', 'WEX Rewards Issued']
  return <>
    <PageHero eyebrow="Transaction operations" title="Transaction Center" text="Track procurement, verification, settlement, and planned blockchain transaction records." action={<Status tone={stage === 7 ? 'success' : 'pending'}>{stage === 7 ? 'Completed' : `Stage ${stage} of 7`}</Status>} />
    <section className="section page-section"><div className="container">
      <div className="transaction-layout">
        <div className="transaction-main">
          <div className="card transaction-summary">
            <div className="card-head"><div><span className="eyebrow">WEX-PO-001</span><h2>UCO procurement transaction</h2></div><Status tone={stage >= 6 ? 'success' : 'pending'}>{stage >= 6 ? 'Settled' : stage >= 3 ? 'In progress' : 'Awaiting action'}</Status></div>
            <div className="summary-grid">
              <div><span>Resource category</span><strong>Used Cooking Oil</strong></div><div><span>Required quantity</span><strong>{number(demo.quantity)} L</strong></div><div><span>Accepted quantity</span><strong>{demo.verified ? number(demo.acceptedQuantity) : 'Pending'}{demo.verified && ' L'}</strong></div><div><span>Buyer</span><strong>Demo Industrial Buyer</strong></div><div><span>Participating suppliers</span><strong>{Object.values(demo.contributions).filter(Boolean).length} demo suppliers</strong></div><div><span>Illustrative gross value</span><strong>{idr(gross)}</strong></div>
            </div>
          </div>
          <div className="card lifecycle">
            <div className="card-head"><div><span className="eyebrow">Controlled sequence</span><h2>Transaction lifecycle</h2></div><span className="sim-label">Simulation only</span></div>
            <div className="timeline">{timeline.map((item, i) => {
              const index = i + 1; const complete = index < stage || stage === 7; const active = index === stage && stage !== 7
              return <div className={`timeline-item ${complete ? 'complete' : active ? 'active' : ''}`} key={item}><div className="timeline-marker">{complete ? <Icon name="check" size={16} /> : index}</div><div><strong>{item}</strong><span>{complete ? 'Completed in simulation' : active ? 'Current transaction stage' : 'Pending prerequisite'}</span></div>{i < timeline.length - 1 && <i />}</div>
            })}</div>
            <NextAction demo={demo} committed={committed} open={open} />
          </div>
        </div>
        <aside className="transaction-side">
          <div className="card evidence"><div className="card-head"><div><span className="eyebrow">Separate live dashboard</span><h3>Blockchain evidence</h3></div><Icon name="external" /></div>
            {[['Network','Local simulation'],['Contract address','Not applicable'],['Transaction hash','Not applicable'],['Blockchain explorer','See Sepolia Live'],['Verification status','Simulation only']].map(row => <div className="evidence-row" key={row[0]}><span>{row[0]}</span><strong>{row[1]}</strong></div>)}
            <div className="notice"><Icon name="info" /><p>This demo does not submit blockchain transactions. Open Sepolia Live to inspect the deployed contracts and actual history.</p></div>
          </div>
          <div className="card participants"><span className="eyebrow">Participants</span><h3>Transaction parties</h3>{['Demo Industrial Buyer','Supplier A · 200 L','Supplier B · 300 L','Supplier C · 500 L'].map((p, i) => <div key={p}><span className="avatar">{i ? String.fromCharCode(64 + i) : 'B'}</span><p><strong>{p.split(' · ')[0]}</strong>{p.includes('·') && <small>{p.split(' · ')[1]}</small>}</p></div>)}</div>
        </aside>
      </div>
      <Settlement gross={gross} issued={demo.rewardsIssued} />
    </div></section>
  </>
}

function NextAction({ demo, committed, open }: { demo: DemoState; committed: number; open: (m: Modal) => void }) {
  let content: ReactNode
  if (committed < demo.quantity) content = <><div><strong>Complete supplier commitments</strong><p>{number(demo.quantity - committed)} L remains before payment can be deposited.</p></div><Button variant="secondary" disabled>Payment locked <Icon name="lock" size={16} /></Button></>
  else if (!demo.paymentDeposited) content = <><div><strong>Buyer action required</strong><p>Deposit the illustrative test payment to move this order forward.</p></div><Button onClick={() => open('payment')} disabled={demo.role !== 'Industrial Buyer'}>Deposit Test Payment</Button></>
  else if (!demo.verified) content = <><div><strong>Delivery verification required</strong><p>An authorized verifier must record delivery and accepted quantity.</p></div><Button onClick={() => open('verify')} disabled={demo.role !== 'Authorized Verifier'}>Confirm Delivery</Button></>
  else if (!demo.rewardsIssued) content = <><div><strong>Ready for settlement</strong><p>Payment and verification prerequisites are complete.</p></div><Button onClick={() => open('settle')} disabled={demo.role !== 'Industrial Buyer'}>Execute Settlement</Button></>
  else content = <><div><strong>Transaction complete</strong><p>Settlement and WEX reward issuance completed once in this simulation.</p></div><Status tone="success">Finalized</Status></>
  return <div className="next-action">{content}</div>
}

function Settlement({ gross, issued }: { gross: number; issued: boolean }) {
  const rows = [
    ['Supplier settlement','85%',gross * .85,'#18513D'],
    ['Platform revenue','12%',gross * .12,'#7EA968'],
    ['Reward reserve','3%',gross * .03,'#C5DBA5'],
  ]
  return <div className="settlement-grid">
    <div><SectionTitle eyebrow="Economic rules" title="Settlement allocation" text="The platform allocation is gross revenue before operating costs. The reward reserve remains separate from unrestricted platform revenue." />
      <div className="allocation-bar">{rows.map(r => <i key={r[0] as string} style={{ width: r[1] as string, background: r[3] as string }} />)}</div>
      <div className="allocation-legend">{rows.map(r => <div key={r[0] as string}><span style={{ background: r[3] as string }} /><p>{r[0]}<strong>{r[1]}</strong></p></div>)}</div>
    </div>
    <div className="card allocation-table"><div className="gross-row"><span>Illustrative gross value</span><strong>{idr(gross)}</strong></div>{rows.map(r => <div key={r[0] as string}><p><span style={{ background: r[3] as string }} />{r[0]}<small>{r[1]}</small></p><strong>{idr(r[2] as number)}</strong></div>)}<div className="reserve-note"><Icon name="coins" /><p><span>Proposed denomination</span><strong>Rp100 / WEX</strong></p><p><span>New WEX issued</span><strong>{issued ? '3,000 WEX' : 'Pending settlement'}</strong></p></div></div>
  </div>
}

function Wallet({ demo, supplier, setSupplier, issued, rewardAllocation, outstanding, redeemedTotal, open }: { demo: DemoState; supplier: SupplierId; setSupplier: (s: SupplierId) => void; issued: number; rewardAllocation: Record<SupplierId, number>; outstanding: number; redeemedTotal: number; open: (m: Modal) => void }) {
  const balance = rewardAllocation[supplier] - demo.redeemed[supplier]
  return <>
    <PageHero eyebrow="Utility rewards" title="WEX Wallet" text="Manage verified contribution rewards and eligible ecosystem service benefits." action={<div className="wallet-token-mini"><img src="/brand/wex-token.png" alt="WEX token" /><div><small>Token classification</small><strong>Utility Reward Token</strong></div></div>} />
    <section className="section page-section wallet-page"><div className="container">
      <div className="wallet-toolbar"><div><span>Selected demo supplier</span><select value={supplier} onChange={e => setSupplier(e.target.value as SupplierId)}>{suppliers.map(s => <option key={s}>{s}</option>)}</select></div><Status tone={demo.connected ? 'success' : 'neutral'}>{demo.connected ? 'Demo wallet connected' : 'Wallet not connected'}</Status></div>
      <div className="wallet-grid">
        <div className="balance-card">
          <div className="balance-top"><div className="token-small"><img src="/brand/wex-token.png" alt="" /></div><span>WEX · Utility reward</span><Icon name="spark" /></div>
          <div className="balance-main"><span>Available balance</span><strong>{number(balance)} <small>WEX</small></strong><p>Illustrative service-benefit value · {idr(balance * 100)}</p></div>
          <div className="balance-bottom"><div><span>Total earned</span><strong>{number(rewardAllocation[supplier])} WEX</strong></div><div><span>Redeemed & burned</span><strong>{number(demo.redeemed[supplier])} WEX</strong></div></div>
          <Button variant="light" onClick={() => open('redeem')} disabled={demo.role !== 'Waste Supplier' || !demo.rewardsIssued || balance === 0}>Redeem WEX <Icon name="arrow" size={17} /></Button>
        </div>
        <div className="wallet-metrics">
          <Metric icon="coins" label="Total WEX issued" value={`${number(issued)} WEX`} detail="Ecosystem-level issuance" />
          <Metric icon="chart" label="Outstanding WEX" value={`${number(outstanding)} WEX`} detail={`${number(redeemedTotal)} WEX burned`} />
          <Metric icon="shield" label="Remaining reward reserve" value={idr(outstanding * 100)} detail="Nominal service-benefit obligation" />
          <Metric icon="external" label="Network status" value="Planned" detail="Ethereum Sepolia · not deployed" />
        </div>
      </div>
      {!demo.rewardsIssued && <div className="empty-state card"><div><Icon name="lock" /></div><h3>Rewards are pending settlement</h3><p>Complete supply, payment, delivery verification, and settlement to issue WEX to eligible supplier accounts.</p></div>}
      <div className="utility-grid">
        <div><SectionTitle eyebrow="Redeemable value" title="Token utility" text="WEX provides access to eligible service benefits. It is not equity, a carbon credit, an investment product, or cash." />
          <div className="utility-cards"><div className="utility-card active"><Icon name="spark" /><span>MVP utility</span><h3>Platform service benefits</h3><p>Redeem WEX for an illustrative discount on eligible platform services.</p></div><div className="utility-card"><Icon name="box" /><span>Future roadmap</span><h3>Logistics discounts</h3><p>Potential benefits through future eligible logistics partners.</p></div><div className="utility-card"><Icon name="users" /><span>Future roadmap</span><h3>Subscription benefits</h3><p>Potential access to future platform service tiers.</p></div></div>
        </div>
        <div className="card reward-history"><div className="card-head"><div><span className="eyebrow">Activity</span><h3>Reward history</h3></div></div>
          {demo.rewardsIssued ? <><div className="history-row"><span className="history-icon earn"><Icon name="spark" /></span><div><strong>Verified contribution reward</strong><small>WEX-PO-001 · Simulated issuance</small></div><b>+{number(rewardAllocation[supplier])} WEX</b></div>{demo.redeemed[supplier] > 0 && <div className="history-row"><span className="history-icon burn"><Icon name="arrow" /></span><div><strong>Platform service benefit</strong><small>Simulated redemption & burn</small></div><b className="negative">−{number(demo.redeemed[supplier])} WEX</b></div>}</> : <div className="history-empty"><Icon name="coins" /><p>No reward activity yet.</p></div>}
        </div>
      </div>
    </div></section>
  </>
}

function Modals({ modal, close, demo, setDemo, notify, remaining, gross, committed, joinSupplier, setJoinSupplier, supplier, balance, setSupplier, reset }: {
  modal: Exclude<Modal, null>; close: () => void; demo: DemoState; setDemo: React.Dispatch<React.SetStateAction<DemoState>>; notify: (s: string) => void; remaining: number; gross: number; committed: number; joinSupplier: SupplierId; setJoinSupplier: (s: SupplierId) => void; supplier: SupplierId; balance: number; setSupplier: (s: SupplierId) => void; reset: () => void
}) {
  if (modal === 'connect') return <ModalShell title={demo.connected ? 'Demo wallet connected' : 'Connect Demo Wallet'} eyebrow="Frontend simulation" onClose={close}>
    <div className="modal-body"><div className="modal-illustration"><Icon name="wallet" size={30} /></div><p className="modal-intro">This prototype uses an illustrative wallet only. It will not request a real wallet, private key, funds, or blockchain signature.</p>
      {demo.connected ? <div className="connected-panel"><Status tone="success">Connected</Status><strong>0x71C4…9A42</strong><span>{demo.role}</span></div> : <div className="role-options"><span>Start with a demonstration role</span>{(['Industrial Buyer','Waste Supplier','Authorized Verifier'] as Role[]).map(r => <button key={r} className={demo.role === r ? 'selected' : ''} onClick={() => setDemo(d => ({ ...d, role: r }))}><span><Icon name={r === 'Industrial Buyer' ? 'box' : r === 'Waste Supplier' ? 'droplet' : 'shield'} /></span><div><strong>{r}</strong><small>{r === 'Industrial Buyer' ? 'Create demand and deposit payment' : r === 'Waste Supplier' ? 'Commit recoverable resources' : 'Confirm simulated delivery'}</small></div><i>{demo.role === r && <Icon name="check" size={15} />}</i></button>)}</div>}
    </div><div className="modal-actions"><Button variant="secondary" onClick={close}>Cancel</Button>{demo.connected ? <Button variant="danger" onClick={() => { setDemo(d => ({ ...d, connected: false })); notify('Demo wallet disconnected.') }}>Disconnect</Button> : <Button onClick={() => { setDemo(d => ({ ...d, connected: true })); notify('Demo wallet connected successfully.') }}>Connect Demo Wallet</Button>}</div>
  </ModalShell>

  if (modal === 'create') return <CreateOrder demo={demo} setDemo={setDemo} gross={gross} close={close} notify={notify} />
  if (modal === 'join') return <JoinOrder demo={demo} setDemo={setDemo} remaining={remaining} supplier={joinSupplier} setSupplier={setJoinSupplier} close={close} notify={notify} />
  if (modal === 'payment') return <ConfirmDialog icon="wallet" eyebrow="Buyer action" title="Deposit test payment?" text={`This will mark ${idr(gross)} as deposited for simulation purposes. No actual money, IDR, or blockchain asset will be transferred.`} confirm="Deposit Test Payment" close={close} onConfirm={() => {
    if (demo.role !== 'Industrial Buyer') return notify('Only the Industrial Buyer can deposit the simulated payment.')
    if (committed < demo.quantity) return notify('Payment remains locked until supply reaches 1,000 L.')
    if (demo.paymentDeposited) return notify('The test payment has already been deposited.')
    setDemo(d => ({ ...d, paymentDeposited: true }))
    notify('Test payment deposited. Delivery verification is now available.')
  }} />
  if (modal === 'verify') return <Verify demo={demo} setDemo={setDemo} close={close} notify={notify} />
  if (modal === 'settle') return <ConfirmDialog icon="shield" eyebrow="Final controlled action" title="Execute simulated settlement?" text={`Payment and verification are complete. This will allocate ${idr(gross)} using the 85 / 12 / 3 rule and issue 3,000 WEX once. This action cannot be repeated.`} confirm="Settle & Issue WEX" close={close} onConfirm={() => {
    if (demo.role !== 'Industrial Buyer') return notify('Only the Industrial Buyer can execute simulated settlement.')
    if (!demo.paymentDeposited || !demo.verified || demo.acceptedQuantity !== demo.quantity) return notify('Settlement requires completed payment and full verified acceptance.')
    if (demo.settled || demo.rewardsIssued) return notify('Settlement and WEX issuance have already been completed.')
    const reserve = Math.floor(gross * .03)
    const totalWex = Math.floor(reserve / 100)
    const allocations = allocateWex(totalWex, demo.acceptedContributions)
    if (sumSupplierValues(allocations) !== totalWex) return notify('Reward coverage validation failed. Settlement was not executed.')
    setDemo(d => ({ ...d, settled: true, rewardsIssued: true, issuedWex: totalWex, rewardAllocations: allocations }))
    notify(`Settlement executed and ${number(totalWex)} WEX issued to eligible suppliers.`)
  }} />
  if (modal === 'redeem') return <Redeem demo={demo} setDemo={setDemo} supplier={supplier} setSupplier={setSupplier} balance={balance} close={close} notify={notify} />
  if (modal === 'details') return <ModalShell title="Used Cooking Oil Procurement" eyebrow="WEX-PO-001 · Demonstration" onClose={close} wide><div className="modal-body detail-grid"><div><span>Resource category</span><strong>Used Cooking Oil</strong></div><div><span>Buyer</span><strong>Demo Industrial Buyer</strong></div><div><span>Required quantity</span><strong>{number(demo.quantity)} L</strong></div><div><span>Committed quantity</span><strong>{number(committed)} L</strong></div><div><span>Illustrative unit price</span><strong>{idr(demo.unitPrice)}/L</strong></div><div><span>Gross order value</span><strong>{idr(gross)}</strong></div><div className="full"><span>Quality requirements</span><p>{demo.quality}</p></div><div className="full"><span>Delivery instructions</span><p>{demo.instructions}</p></div></div><div className="modal-actions"><Button onClick={close}>Close</Button></div></ModalShell>
  return <ConfirmDialog icon="refresh" eyebrow="Reset demonstration" title="Restore initial demo state?" text="This will clear wallet connection, payment, verification, settlement, issuance, and redemption. Initial Supplier A and B commitments will be restored." confirm="Reset Demo" danger close={close} onConfirm={reset} />
}

function CreateOrder({ demo, setDemo, gross, close, notify }: { demo: DemoState; setDemo: React.Dispatch<React.SetStateAction<DemoState>>; gross: number; close: () => void; notify: (s: string) => void }) {
  const [quantity, setQuantity] = useState(String(demo.quantity))
  const [price, setPrice] = useState(String(demo.unitPrice))
  const [quality, setQuality] = useState(demo.quality)
  const [deadline, setDeadline] = useState(demo.deadline)
  const [instructions, setInstructions] = useState(demo.instructions)
  const [error, setError] = useState('')
  const calculated = Number(quantity) * Number(price)
  function submit(e: FormEvent) {
    e.preventDefault()
    if (demo.role !== 'Industrial Buyer') return setError('Only the Industrial Buyer can create or update a purchase order.')
    if (!quantity || Number(quantity) <= 0 || !price || Number(price) <= 0 || !quality.trim() || !deadline || !instructions.trim()) return setError('Complete every field with valid order details.')
    if (deadline <= today()) return setError('Select a future demonstration delivery date.')
    if (Number(quantity) < 500) return setError('The demonstration order must require at least 500 litres.')
    if (demo.paymentDeposited || demo.verified || demo.settled || demo.rewardsIssued) return setError('Order details are locked after payment. Use Reset Demo to begin a new transaction.')
    if (Number(quantity) < sumSupplierValues(demo.contributions)) return setError('Required quantity cannot be lower than the supply already committed.')
    setDemo(d => ({ ...d, orderActive: true, quantity: Number(quantity), unitPrice: Number(price), quality, deadline, instructions }))
    notify('Purchase order updated and activated for the demonstration.')
  }
  return <ModalShell title="Create Purchase Order" eyebrow="Industrial buyer · Demonstration" onClose={close} wide><form onSubmit={submit}><div className="modal-body form-grid">
    <Field label="Resource category"><select><option>Used Cooking Oil</option></select></Field><Field label="Required quantity (litres)"><input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} min="1" /></Field>
    <Field label="Illustrative unit price (IDR)"><input type="number" value={price} onChange={e => setPrice(e.target.value)} min="1" /></Field><Field label="Delivery deadline"><input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} min={dateFromToday(1)} /></Field>
    <Field label="Quality requirements"><textarea value={quality} onChange={e => setQuality(e.target.value)} /></Field><Field label="Delivery instructions"><textarea value={instructions} onChange={e => setInstructions(e.target.value)} /></Field>
    <div className="calculated full"><span>Illustrative gross order value</span><strong>{Number.isFinite(calculated) ? idr(calculated) : idr(gross)}</strong><small>Quantity × illustrative unit price</small></div>
    {error && <div className="form-error full"><Icon name="info" />{error}</div>}
  </div><div className="modal-actions"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit">Activate Purchase Order</Button></div></form></ModalShell>
}

function JoinOrder({ demo, setDemo, remaining, supplier, setSupplier, close, notify }: { demo: DemoState; setDemo: React.Dispatch<React.SetStateAction<DemoState>>; remaining: number; supplier: SupplierId; setSupplier: (s: SupplierId) => void; close: () => void; notify: (s: string) => void }) {
  const [available, setAvailable] = useState('500')
  const [amount, setAmount] = useState(String(Math.min(500, remaining)))
  const [condition, setCondition] = useState('Filtered and stored in sealed containers')
  const [delivery, setDelivery] = useState('Supplier delivery to designated demo collection point')
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault(); const value = Number(amount)
    if (demo.role !== 'Waste Supplier') return setError('Only the Waste Supplier role can register a contribution.')
    if (demo.paymentDeposited || demo.verified || demo.settled) return setError('Supplier commitments are locked after payment begins.')
    if (demo.contributions[supplier] > 0) return setError(`${supplier} already has a registered contribution.`)
    if (!value || value <= 0 || value > Number(available)) return setError('Contribution must be positive and cannot exceed available UCO.')
    if (value > remaining) return setError(`Contribution cannot exceed the remaining ${number(remaining)} litres.`)
    if (!condition || !delivery || !confirmed) return setError('Complete the material, delivery, and confirmation details.')
    setDemo(d => {
      if (d.paymentDeposited || d.verified || d.settled) return d
      const currentCommitted = sumSupplierValues(d.contributions)
      const currentRemaining = Math.max(d.quantity - currentCommitted, 0)
      if (d.contributions[supplier] > 0 || value > currentRemaining) return d
      return { ...d, contributions: { ...d.contributions, [supplier]: value } }
    })
    notify(`${supplier} committed ${number(value)} L to WEX-PO-001.`)
  }
  return <ModalShell title="Join Purchase Order" eyebrow="Waste supplier · WEX-PO-001" onClose={close} wide><form onSubmit={submit}><div className="modal-body form-grid">
    <Field label="Demo supplier"><select value={supplier} onChange={e => setSupplier(e.target.value as SupplierId)}>{suppliers.map(s => <option key={s} disabled={demo.contributions[s] > 0}>{s}{demo.contributions[s] ? ` · ${demo.contributions[s]} L committed` : ''}</option>)}</select></Field>
    <Field label="Available UCO quantity"><div className="input-unit"><input type="number" value={available} onChange={e => setAvailable(e.target.value)} /><span>L</span></div></Field>
    <Field label="Contribution quantity" hint={`${number(remaining)} L remains in this order`}><div className="input-unit"><input type="number" value={amount} onChange={e => setAmount(e.target.value)} max={remaining} /><span>L</span></div></Field>
    <Field label="Illustrative material condition"><select value={condition} onChange={e => setCondition(e.target.value)}><option>Filtered and stored in sealed containers</option><option>Unfiltered — requires review</option></select></Field>
    <Field label="Collection or delivery information"><textarea value={delivery} onChange={e => setDelivery(e.target.value)} /></Field>
    <label className="checkbox full"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /><span><Icon name={confirmed ? 'check' : ''} size={14} /></span><p>I confirm this is an illustrative contribution and the stated quantity is available for the demonstration.</p></label>
    {error && <div className="form-error full"><Icon name="info" />{error}</div>}
  </div><div className="modal-actions"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit">Register Contribution</Button></div></form></ModalShell>
}

function Verify({ demo, setDemo, close, notify }: { demo: DemoState; setDemo: React.Dispatch<React.SetStateAction<DemoState>>; close: () => void; notify: (s: string) => void }) {
  const [delivered, setDelivered] = useState(String(demo.quantity))
  const [accepted, setAccepted] = useState(String(demo.quantity))
  const [quality, setQuality] = useState(false)
  const [notes, setNotes] = useState('Full delivery accepted for the academic demonstration.')
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    if (demo.role !== 'Authorized Verifier') return setError('Only the Authorized Verifier can confirm delivery.')
    if (!demo.paymentDeposited) return setError('Test payment must be deposited before delivery verification.')
    if (demo.verified) return setError('Delivery has already been verified.')
    if (sumSupplierValues(demo.contributions) < demo.quantity) return setError('Committed supply must reach the required quantity before verification.')
    if (Number(delivered) !== demo.quantity || Number(accepted) !== demo.quantity) return setError(`The primary demonstration requires full acceptance of ${number(demo.quantity)} L.`)
    if (!quality || !notes.trim()) return setError('Confirm quality and provide verification notes.')
    setDemo(d => ({ ...d, acceptedQuantity: Number(accepted), acceptedContributions: { ...d.contributions }, verified: true })); notify(`Delivery and ${number(Number(accepted))} L accepted quantity recorded.`)
  }
  return <ModalShell title="Confirm Delivery" eyebrow="Authorized verifier · Manual simulation" onClose={close} wide><form onSubmit={submit}><div className="modal-body">
    <div className="notice warning"><Icon name="info" /><p>This is a manual design simulation, not automated physical waste inspection.</p></div><div className="form-grid verify-fields">
      <Field label="Delivered quantity"><div className="input-unit"><input type="number" value={delivered} onChange={e => setDelivered(e.target.value)} /><span>L</span></div></Field>
      <Field label="Accepted quantity"><div className="input-unit"><input type="number" value={accepted} onChange={e => setAccepted(e.target.value)} /><span>L</span></div></Field>
      <label className="checkbox full"><input type="checkbox" checked={quality} onChange={e => setQuality(e.target.checked)} /><span><Icon name={quality ? 'check' : ''} size={14} /></span><p>Illustrative quality requirements have been manually confirmed.</p></label>
      <Field label="Verification notes"><textarea value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      {error && <div className="form-error full"><Icon name="info" />{error}</div>}
    </div></div><div className="modal-actions"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit">Confirm Delivery</Button></div></form></ModalShell>
}

function Redeem({ demo, setDemo, supplier, setSupplier, balance, close, notify }: { demo: DemoState; setDemo: React.Dispatch<React.SetStateAction<DemoState>>; supplier: SupplierId; setSupplier: (s: SupplierId) => void; balance: number; close: () => void; notify: (s: string) => void }) {
  const [amount, setAmount] = useState(supplier === 'Supplier B' ? '500' : String(Math.min(balance, 500)))
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault(); const value = Number(amount)
    if (demo.role !== 'Waste Supplier') return setError('Only the Waste Supplier role can redeem WEX service benefits.')
    if (!demo.rewardsIssued || !demo.settled) return setError('WEX redemption requires completed settlement and issuance.')
    if (!value || value <= 0 || !Number.isInteger(value)) return setError('Enter a positive whole-number WEX amount.')
    if (value > balance) return setError(`Redemption cannot exceed the available ${number(balance)} WEX balance.`)
    if (value * 100 > 50000) return setError('This demonstration service has a maximum eligible cost of Rp50,000.')
    setDemo(d => {
      const currentBalance = d.rewardAllocations[supplier] - d.redeemed[supplier]
      if (d.role !== 'Waste Supplier' || !d.rewardsIssued || value > currentBalance) return d
      return { ...d, redeemed: { ...d.redeemed, [supplier]: d.redeemed[supplier] + value } }
    })
    notify(`${number(value)} WEX redeemed and burned for a ${idr(value * 100)} service benefit.`)
  }
  return <ModalShell title="Redeem WEX" eyebrow="Simulated MVP utility" onClose={close}><form onSubmit={submit}><div className="modal-body">
    <Field label="Selected demo supplier"><select value={supplier} onChange={e => { setSupplier(e.target.value as SupplierId); setAmount(''); setError('') }}>{suppliers.map(s => <option key={s}>{s}</option>)}</select></Field>
    <Field label="Eligible demonstration service"><select><option>Platform service benefit</option></select></Field>
    <div className="available-row"><span>Available balance</span><strong>{number(balance)} WEX</strong></div>
    <Field label="WEX to redeem" hint="Whole WEX only · maximum service cost Rp50,000"><div className="input-unit"><input type="number" value={amount} onChange={e => setAmount(e.target.value)} max={Math.min(balance, 500)} /><span>WEX</span></div></Field>
    <div className="redemption-calc"><div><span>Illustrative service discount</span><strong>{idr((Number(amount) || 0) * 100)}</strong></div><div><span>Tokens burned</span><strong>{number(Number(amount) || 0)} WEX</strong></div><div><span>Remaining balance</span><strong>{number(Math.max(balance - (Number(amount) || 0), 0))} WEX</strong></div></div>
    {error && <div className="form-error"><Icon name="info" />{error}</div>}
    <div className="notice"><Icon name="info" /><p>WEX cannot be withdrawn as cash, traded, or purchased in this prototype.</p></div>
  </div><div className="modal-actions"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit">Confirm Redemption</Button></div></form></ModalShell>
}

function ConfirmDialog({ icon, eyebrow, title, text, confirm, close, onConfirm, danger = false }: { icon: string; eyebrow: string; title: string; text: string; confirm: string; close: () => void; onConfirm: () => void; danger?: boolean }) {
  return <ModalShell title={title} eyebrow={eyebrow} onClose={close}><div className="modal-body confirm-body"><div className={`confirm-icon ${danger ? 'danger' : ''}`}><Icon name={icon} size={30} /></div><p>{text}</p></div><div className="modal-actions"><Button variant="secondary" onClick={close}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirm}</Button></div></ModalShell>
}

function Footer({ navigate, onReset }: { navigate: (p: Page) => void; onReset: () => void }) {
  return <footer><div className="container footer-grid"><div><Logo /><p className="footer-tagline">Yesterday’s Waste. Tomorrow’s Wealth.</p></div><div><strong>Navigate</strong>{navItems.map(n => <button key={n.key} onClick={() => navigate(n.key)}>{n.label}</button>)}</div><div><strong>About the protocol</strong><span>Demand-driven procurement</span><span>Verified contributions</span><span>Utility reward model</span></div><div><strong>Project information</strong><span>Telkom University</span><span>Blockchain business assignment</span><button onClick={onReset}><Icon name="refresh" size={14} />Reset Demo</button></div></div><div className="container footer-bottom"><p>WASTEEX is a conceptual blockchain business prototype developed for academic purposes. Commercial operations and environmental outcomes have not yet been validated.</p><span>© 2026 WASTEEX · Academic prototype</span></div></footer>
}

export default App
