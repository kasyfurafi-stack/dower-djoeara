import React,{useState,useEffect,useCallback} from 'react';
const rp=n=>'Rp'+Number(n||0).toLocaleString('id-ID');
const FALLBACK={Makanan:'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=700&q=85',Minuman:'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=700&q=85'};
async function api(path,opt={},tok){const r=await fetch('/api'+path,{...opt,headers:{'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:opt.body?JSON.stringify(opt.body):undefined});if(path.includes('csv=1')&&r.ok)return r.blob();const d=await r.json().catch(()=>({error:'Server tidak merespons'}));if(!r.ok)throw Error(d.error||'Gagal');return d}
export default function App(){const[s,setS]=useState(()=>JSON.parse(localStorage.getItem('sess')||'null'));const[page,setPage]=useState('kasir');const[toast,setToast]=useState(null);const[receipt,setReceipt]=useState(null);
 const notify=(m,t='ok')=>{setToast({m,t});setTimeout(()=>setToast(null),3500)};
 const call=useCallback((p,o)=>api(p,o,s?.token).catch(e=>{if(e.message==='Silakan login'){localStorage.removeItem('sess');setS(null)}throw e}),[s]);
 if(!s)return <Login onLogin={x=>{localStorage.setItem('sess',JSON.stringify(x));setS(x);setPage(x.user.role==='admin'?'dashboard':'kasir')}} toast={toast} notify={notify}/>;
 const admin=s.user.role==='admin';const nav=admin?[['dashboard','Dashboard'],['menu','Menu & Stok'],['riwayat','Transaksi'],['laporan','Laporan']]:[['kasir','Pesan Menu']];
 const P={call,notify,admin,onReceipt:setReceipt,cashierName:s.user.name||'Kasir'};
 return <div className="app-shell"><div className="ambient ambient-a"/><div className="ambient ambient-b"/><div className="mascot-bg" aria-hidden="true">
  <img src="/mascot-mie.png" alt="" />
</div>
 {toast&&<div className={'toast '+toast.t}>{toast.m}</div>}
 <aside className="sidebar"><div className="brand"><div className="brand-icon">MD</div><div><b>MIE DJOEARA</b></div></div><div className="role-chip">{admin?'PEMILIK':'KASIR'}</div><nav>{nav.map(([k,l])=><button key={k} className={page===k?'active':''} onClick={()=>setPage(k)}>{l}</button>)}</nav><div className="sidebar-bottom"><div className="profile"><div className="avatar">{s.user.name?.[0]||'M'}</div><div><b>{s.user.name}</b><small>{admin?'Pemilik toko':'Petugas kasir'}</small></div></div><button className="logout" onClick={()=>{if(confirm('Keluar dari sistem?')){localStorage.removeItem('sess');setS(null)}}}>↗ Keluar</button></div></aside>
 <main className="main-content"><header className="topbar"><div><span className="eyebrow">MIE DJOEARA</span><h1>{admin?({dashboard:'Dashboard',menu:'Menu & Stok',riwayat:'Transaksi',laporan:'Laporan'}[page]||'Dashboard'):'Pesan Menu'}</h1></div><div className="top-pill">{s.user.name}</div></header>
 {page==='dashboard'&&admin&&<Dashboard {...P}/>}{page==='kasir'&&<Kasir {...P}/>}{page==='menu'&&admin&&<Menu {...P}/>}{page==='riwayat'&&admin&&<Riwayat {...P}/>}{page==='laporan'&&admin&&<Laporan {...P}/>}
 </main>{receipt&&<Receipt data={receipt} onClose={()=>setReceipt(null)}/>}
 </div>}
function Login({onLogin,toast,notify}) {
 const [role,setRole]=useState('admin'),[u,setU]=useState(''),[p,setP]=useState(''),[busy,setBusy]=useState(false);
 const go=async e=>{e.preventDefault();setBusy(true);try{const x=await api('/auth/login',{method:'POST',body:{username:u,password:p,role}});onLogin(x)}catch(x){notify(x.message,'err')}finally{setBusy(false)}};
 return <div className="login-page"><div className="login-card">
  <div className="login-brand">MIE <span>DJOEARA</span></div><p className="login-sub">Sistem kasir</p>
  <div className="role-picker"><button type="button" className={role==='admin'?'chosen':''} onClick={()=>{setRole('admin');setU('')}}><b>Pemilik</b><small>Menu, stok, transaksi, laporan</small></button><button type="button" className={role==='kasir'?'chosen':''} onClick={()=>{setRole('kasir');setU('')}}><b>Kasir</b><small>Pemesanan menu</small></button></div>
  <form onSubmit={go} className="login-form"><label>USERNAME</label><input required autoComplete="username" placeholder="Masukkan username" value={u} onChange={e=>setU(e.target.value)}/><label>PASSWORD</label><input required type="password" autoComplete="current-password" placeholder="Masukkan password" value={p} onChange={e=>setP(e.target.value)}/><button className="primary-btn login-submit" disabled={busy}>{busy?'Memeriksa...':'Masuk'}</button></form>
 </div>{toast&&<div className={'toast '+toast.t}>{toast.m}</div>}</div>;
}

function Dashboard({call}){const[d,setD]=useState(null),[err,setE]=useState('');useEffect(()=>{call('/dashboard').then(setD).catch(e=>setE(e.message))},[]);if(err)return <div className="panel">{err}</div>;if(!d)return <div className="panel">Memuat dashboard…</div>;const mx=Math.max(1,...d.daily.map(x=>x.total));return <><section className="hero-banner"><div><span className="hero-tag">MIE DJOEARA</span><h2>Ringkasan penjualan</h2><p>Pantau aktivitas toko.</p></div><div className="hero-spark">✳</div></section><div className="stats-grid"><Stat icon="Rp" label="Penjualan hari ini" value={rp(d.today.total)} tone="red"/><Stat icon="TRX" label="Transaksi hari ini" value={d.today.count} tone="blue"/><Stat icon="BLN" label="Penjualan bulan ini" value={rp(d.month.total)} tone="yellow"/></div><section className="panel"><div className="section-head"><div><span className="eyebrow">PENJUALAN</span><h2>Penjualan 7 hari terakhir</h2></div><span className="soft-label">Mingguan</span></div>{d.daily.length?d.daily.map(x=><div className="chart-row" key={x.date}><span>{x.date}</span><div className="chart-track"><div className="chart-fill" style={{width:(x.total/mx*100)+'%'}}/></div><b>{rp(x.total)}</b></div>):<p className="muted">Belum ada data penjualan.</p>}</section><section className="panel"><div className="section-head"><div><span className="eyebrow">TERBARU</span><h2>Transaksi terbaru</h2></div></div><div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Waktu</th><th>Metode</th><th>Status</th><th>Total</th></tr></thead><tbody>{d.recent.map(r=><tr key={r.invoice_no}><td><b>{r.invoice_no}</b></td><td>{r.created_at}</td><td>{r.payment_method?.toUpperCase()}</td><td><span className="status">{r.status}</span></td><td><b>{rp(r.total)}</b></td></tr>)}</tbody></table></div></section></>}
function Stat({icon,label,value,tone}){return <div className="stat-card"><div className={'stat-icon '+tone}>{icon}</div><div><small>{label}</small><strong>{value}</strong></div><span className="stat-deco">✦</span></div>}
function Kasir({call,notify,onReceipt,cashierName}) {
 const [prods,setPr]=useState([]),[cats,setC]=useState([]),[q,setQ]=useState(''),[cat,setCat]=useState('');
 const [cart,setCart]=useState([]),[pay,setPay]=useState('tunai'),[paid,setPaid]=useState('');
 const [servedBy,setServedBy]=useState(['Jay','Cipto','Kiyo'].includes(cashierName)?cashierName:'Jay');
 const [key,setKey]=useState(crypto.randomUUID()),[busy,setBusy]=useState(false),[confirmOrder,setConfirmOrder]=useState(false);
 useEffect(()=>{call('/categories').then(setC).catch(e=>notify(e.message,'err'))},[]);
 useEffect(()=>{call(`/products?q=${encodeURIComponent(q)}&category_id=${cat}`).then(setPr).catch(e=>notify(e.message,'err'))},[q,cat]);
 const add=p=>setCart(c=>c.find(i=>i.id===p.id)?c.map(i=>i.id===p.id?{...i,qty:i.qty+1}:i):[...c,{...p,qty:1,note:''}]);
 const chg=(id,d)=>setCart(c=>c.map(i=>i.id===id?{...i,qty:i.qty+d}:i).filter(i=>i.qty>0));
 const note=(id,value)=>setCart(c=>c.map(i=>i.id===id?{...i,note:value}:i));
 const total=cart.reduce((a,i)=>a+i.price*i.qty,0),change=Number(paid)-total;
 const ready=cart.length>0&&(pay==='qris'||Number(paid)>=total);
 const submit=async()=>{
  if(busy||!ready)return;setBusy(true);
  try{
   const r=await call('/transactions',{method:'POST',body:{
    key,payment_method:pay,paid_amount:pay==='tunai'?Number(paid):total,cashier_name:servedBy,
    items:cart.map(i=>({product_id:i.id,qty:i.qty,note:i.note||''}))
   }});
   const data={...r,items:cart.map(i=>({...i,subtotal:i.price*i.qty})),payment_method:pay,
    paid_amount:pay==='tunai'?Number(paid):total,change_amount:pay==='tunai'?Number(paid)-total:0,
    cashier:servedBy,created_at:new Date().toLocaleString('id-ID')};
   notify('Transaksi berhasil disimpan');setCart([]);setPaid('');setConfirmOrder(false);setKey(crypto.randomUUID());onReceipt(data);
  }catch(e){notify(e.message,'err')}finally{setBusy(false)}
 };
 return <div className="order-layout">
  <section className="menu-section">
   <div className="section-head page-heading"><div><span className="eyebrow">MENU</span><h2>Pilih pesanan</h2></div></div>
   <div className="menu-tools"><div className="search-box"><input placeholder="Cari menu..." value={q} onChange={e=>setQ(e.target.value)}/></div>
    <select value={cat} onChange={e=>setCat(e.target.value)}><option value="">Semua kategori</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
   </div>
   {!prods.length&&<div className="empty-state"><b>Menu belum tersedia</b><span>Pemilik dapat menambahkan menu melalui halaman Menu & Stok.</span></div>}
   <div className="product-grid">{prods.map(p=><button key={p.id} className="product-card" onClick={()=>add(p)} disabled={p.stock!==undefined&&p.stock<=0}>
    <div className="product-photo"><img src={p.image_url||FALLBACK[p.category]||FALLBACK.Makanan} onError={e=>{e.currentTarget.src=FALLBACK.Makanan}}/>{p.stock!==undefined&&p.stock<=5&&<span className="stock-tag">Sisa {p.stock}</span>}</div>
    <div className="product-info"><small>{p.category}</small><b>{p.name}</b><strong>{rp(p.price)}</strong></div>
   </button>)}</div>
  </section>
  <aside className="cart-panel">
   <div className="cart-title"><div><span className="eyebrow">PESANAN</span><h2>Keranjang</h2></div><span className="cart-count">{cart.reduce((a,i)=>a+i.qty,0)} item</span></div>
   <div className="cashier-select"><label>Kasir yang melayani</label><select value={servedBy} onChange={e=>setServedBy(e.target.value)}>{['Jay','Cipto','Kiyo'].map(n=><option key={n}>{n}</option>)}</select></div>
   <div className="cart-items">{!cart.length?<div className="cart-empty"><b>Keranjang masih kosong</b><small>Pilih menu untuk mulai memesan.</small></div>:cart.map(i=><div className="cart-item" key={i.id}>
    <div className="cart-thumb"><img src={i.image_url||FALLBACK[i.category]||FALLBACK.Makanan}/></div>
    <div className="cart-desc"><b>{i.name}</b><small>{rp(i.price)} / item</small><strong>{rp(i.price*i.qty)}</strong>
     <textarea className="item-note" rows="2" placeholder="Catatan menu, mis. es teh tanpa es" value={i.note||''} onChange={e=>note(i.id,e.target.value)}/>
    </div><div className="qty-control"><button onClick={()=>chg(i.id,-1)} aria-label="Kurangi">−</button><b>{i.qty}</b><button onClick={()=>chg(i.id,1)} aria-label="Tambah">+</button></div>
   </div>)}</div>
   <div className="cart-bottom">
    <div className="total-line"><span>Total</span><b>{rp(total)}</b></div>
    <div className="payment-label">METODE PEMBAYARAN</div>
    <div className="payment-options"><button className={pay==='tunai'?'selected':''} onClick={()=>setPay('tunai')}>Tunai</button><button className={pay==='qris'?'selected':''} onClick={()=>setPay('qris')}>QRIS</button></div>
    {pay==='tunai'?<div className="cash-input"><label>Uang diterima</label>
     <div className="cash-presets">{[20000,50000,100000].map(v=><button type="button" key={v} className={Number(paid)===v?'selected':''} onClick={()=>setPaid(String(v))}>{rp(v)}</button>)}</div>
     <input type="number" min="0" placeholder="Atau masukkan nominal manual" value={paid} onChange={e=>setPaid(e.target.value)}/>
     <div className="change-line"><span>Kembalian</span><b>{paid&&change>=0?rp(change):'—'}</b></div>
    </div>:<div className="qris-note"><b>Pembayaran QRIS toko</b><small>Minta pelanggan memindai QRIS milik toko. Konfirmasi setelah pembayaran diterima. QRIS tidak dibuat oleh sistem.</small></div>}
    <button className="primary-btn checkout-btn" disabled={!ready||busy} onClick={()=>setConfirmOrder(true)}>Lanjutkan ke pembayaran</button>
   </div>
  </aside>
  {confirmOrder&&<div className="modal-backdrop"><div className="confirm-modal"><button className="modal-x" onClick={()=>setConfirmOrder(false)}>×</button>
   <span className="eyebrow">KONFIRMASI</span><h2>Periksa pesanan</h2><p>Kasir: <b>{servedBy}</b></p>
   {cart.map(i=><div className="confirm-row" key={i.id}><span>{i.name} × {i.qty}{i.note&&<small className="confirm-note">Catatan: {i.note}</small>}</span><b>{rp(i.price*i.qty)}</b></div>)}
   <div className="confirm-total"><span>Total · {pay.toUpperCase()}</span><b>{rp(total)}</b></div>
   {pay==='qris'&&<p className="muted">Pastikan pembayaran QRIS toko sudah diterima sebelum menyelesaikan transaksi.</p>}
   <button className="primary-btn" disabled={busy} onClick={submit}>{busy?'Menyimpan...':'Selesaikan Pesanan'}</button>
  </div></div>}
 </div>;
}

function Menu({call,notify}){const[list,setL]=useState([]),[cats,setC]=useState([]),[f,setF]=useState(null),[q,setQ]=useState('');const load=()=>{call('/products?q='+encodeURIComponent(q)).then(setL);call('/categories').then(setC)};useEffect(load,[q]);const save=async e=>{e.preventDefault();try{await call(f.id?'/products/'+f.id:'/products',{method:f.id?'PUT':'POST',body:f});notify('Menu berhasil disimpan!');setF(null);load()}catch(x){notify(x.message,'err')}};const toggle=async p=>{try{await call('/products/'+p.id,{method:'PUT',body:{...p,is_available:!p.is_available}});notify('Status menu diperbarui');load()}catch(x){notify(x.message,'err')}};const remove=async p=>{if(!confirm(`Hapus menu ${p.name}?`))return;try{await call('/products/'+p.id,{method:'DELETE'});notify('Menu dihapus');load()}catch(x){notify(x.message,'err')}};const addCat=async()=>{const name=prompt('Nama kategori baru');if(name)try{await call('/categories',{method:'POST',body:{name}});load()}catch(x){notify(x.message,'err')}};
 return <><div className="section-head page-heading"><div><span className="eyebrow">MENU</span><h2>Atur menu & stok</h2></div><button className="primary-btn" onClick={()=>setF({name:'',category_id:cats[0]?.id,price:'',description:'',is_available:true,stock:0,image_url:''})}>＋ Tambah menu</button></div><div className="menu-tools"><div className="search-box">⌕ <input placeholder="Cari menu…" value={q} onChange={e=>setQ(e.target.value)}/></div><button className="outline-btn" onClick={addCat}>＋ Kategori</button></div>{f&&<form className="panel edit-form" onSubmit={save}><div className="section-head"><h2>{f.id?'Edit menu':'Menu baru'}</h2><button type="button" className="icon-btn" onClick={()=>setF(null)}>×</button></div><div className="form-grid"><label>Nama menu<input required value={f.name} onChange={e=>setF({...f,name:e.target.value})} placeholder="Contoh: Mie Djoeara Original"/></label><label>Kategori<select required value={f.category_id||''} onChange={e=>setF({...f,category_id:+e.target.value})}>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Harga (Rp)<input required type="number" min="0" value={f.price} onChange={e=>setF({...f,price:e.target.value})}/></label><label>Stok tersedia<input type="number" min="0" value={f.stock??0} onChange={e=>setF({...f,stock:+e.target.value})}/></label><label className="span-2">URL gambar menu<input value={f.image_url||''} onChange={e=>setF({...f,image_url:e.target.value})} placeholder="https://... (opsional)"/></label><label className="span-2">Deskripsi<textarea value={f.description||''} onChange={e=>setF({...f,description:e.target.value})} placeholder="Ceritakan menu ini…"/></label></div><div className="form-actions"><button className="primary-btn">Simpan menu ✓</button><button type="button" className="outline-btn" onClick={()=>setF(null)}>Batal</button></div></form>}<div className="owner-product-grid">{list.map(p=><article className="owner-product" key={p.id}><div className="owner-product-img"><img src={p.image_url||FALLBACK[p.category]||FALLBACK.Makanan} onError={e=>e.currentTarget.src=FALLBACK.Makanan}/></div><div className="owner-product-body"><span className="soft-label">{p.category}</span><h3>{p.name}</h3><b>{rp(p.price)}</b><div className="stock-line"><span>Stok tersedia</span><strong>{p.stock??0}</strong></div><div className="product-actions"><button className="outline-btn" onClick={()=>setF({...p,category_id:+p.category_id,stock:p.stock??0})}>Edit</button><button className="outline-btn" onClick={()=>toggle(p)}>{p.is_available?'Nonaktifkan':'Aktifkan'}</button><button className="outline-btn danger-outline" onClick={()=>remove(p)}>Hapus</button></div></div></article>)}</div>{!list.length&&<div className="empty-state"><b>Belum ada menu</b><span>Tambahkan menu pertama Mie Djoeara.</span></div>}</>}
function Riwayat({call,notify}){const[l,setL]=useState([]),[q,setQ]=useState(''),[date,setD]=useState(''),[st,setSt]=useState(''),[det,setDet]=useState(null);const load=()=>call(`/transactions?q=${q}&date=${date}&status=${st}`).then(setL).catch(e=>notify(e.message,'err'));useEffect(()=>{load()},[q,date,st]);const view=async id=>{try{setDet(await call('/transactions/'+id))}catch(e){notify(e.message,'err')}};const vd=async()=>{const reason=prompt('Alasan pembatalan transaksi:');if(!reason)return;try{await call(`/transactions/${det.id}/void`,{method:'POST',body:{reason}});notify('Transaksi dibatalkan');setDet(null);load()}catch(e){notify(e.message,'err')}};return <><div className="section-head page-heading"><div><span className="eyebrow">TRANSAKSI</span><h2>Semua transaksi</h2></div></div><div className="filter-bar"><input placeholder="Cari nomor invoice" value={q} onChange={e=>setQ(e.target.value)}/><input type="date" value={date} onChange={e=>setD(e.target.value)}/><select value={st} onChange={e=>setSt(e.target.value)}><option value="">Semua status</option><option value="lunas">Lunas</option><option value="batal">Batal</option></select></div>{det&&<div className="panel detail-panel"><div className="section-head"><h3>{det.invoice_no}</h3><button className="icon-btn" onClick={()=>setDet(null)}>×</button></div><p>{det.cashier} • {det.created_at} • {det.payment_method?.toUpperCase()} • {det.status}</p>{det.items.map(i=><div className="confirm-row" key={i.id}><span>{i.product_name} × {i.qty}{i.note&&<small className="confirm-note">Catatan: {i.note}</small>}</span><b>{rp(i.subtotal)}</b></div>)}<h3>Total {rp(det.total)}</h3>{det.status==='lunas'&&<button className="outline-btn" onClick={vd}>Batalkan transaksi</button>}</div>}<div className="panel table-wrap"><table><thead><tr><th>Invoice</th><th>Waktu</th><th>Kasir</th><th>Item</th><th>Metode</th><th>Status</th><th>Total</th><th/></tr></thead><tbody>{l.map(t=><tr key={t.id}><td><b>{t.invoice_no}</b></td><td>{t.created_at}</td><td>{t.cashier}</td><td>{t.items}</td><td>{t.payment_method}</td><td><span className="status">{t.status}</span></td><td>{rp(t.total)}</td><td><button className="outline-btn" onClick={()=>view(t.id)}>Detail</button></td></tr>)}</tbody></table>{!l.length&&<p className="muted">Belum ada transaksi pada filter ini.</p>}</div></>}
function printOnly(kind){
 const cls=kind==='receipt'?'printing-receipt':'printing-report';
 document.body.classList.remove('printing-receipt','printing-report');
 document.body.classList.add(cls);
 const pageStyle=document.createElement('style');
 pageStyle.textContent=kind==='receipt'
  ?'@page { size: 58mm auto; margin: 2mm; }'
  :'@page { size: A4 portrait; margin: 12mm; }';
 document.head.appendChild(pageStyle);
 const cleanup=()=>{document.body.classList.remove(cls);pageStyle.remove();window.removeEventListener('afterprint',cleanup)};
 window.addEventListener('afterprint',cleanup);
 window.print();
}

function SalesLineChart({rows=[]}){
 const daily=Object.values(rows.reduce((acc,r)=>{const date=String(r.created_at||'').slice(0,10)||'Tidak diketahui';acc[date]??={date,total:0};acc[date].total+=Number(r.total||0);return acc},{})).sort((a,b)=>a.date.localeCompare(b.date));
 if(!daily.length)return <p className="muted">Belum ada transaksi pada periode ini untuk ditampilkan dalam grafik.</p>;
 const W=800,H=260,L=64,R=24,T=22,B=52,vals=daily.map(x=>x.total),max=Math.max(1,...vals),min=0;
 const x=i=>daily.length===1?(W-L-R)/2+L:L+i*(W-L-R)/(daily.length-1);
 const y=v=>T+(H-T-B)*(1-(v-min)/(max-min||1));
 const points=daily.map((d,i)=>`${x(i)},${y(d.total)}`).join(' ');
 const labelEvery=Math.max(1,Math.ceil(daily.length/7));
 return <div className="line-chart-wrap"><svg className="sales-line-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik garis total penjualan harian">{[0,.25,.5,.75,1].map((v,i)=><g key={i}><line x1={L} x2={W-R} y1={T+(H-T-B)*v} y2={T+(H-T-B)*v} stroke="#e8edf5" strokeDasharray="4 5"/><text x={L-10} y={T+(H-T-B)*v+4} textAnchor="end" fontSize="11" fill="#77839a">{rp(max*(1-v))}</text></g>)}<polyline points={points} fill="none" stroke="#0D00A5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>{daily.map((d,i)=><g key={d.date}><circle cx={x(i)} cy={y(d.total)} r="5" fill="#fff" stroke="#0D00A5" strokeWidth="3"><title>{d.date}: {rp(d.total)}</title></circle>{(i%labelEvery===0||i===daily.length-1)&&<text x={x(i)} y={H-20} textAnchor="middle" fontSize="11" fill="#77839a">{d.date.slice(5)}</text>}</g>)}</svg></div>
}
function Laporan({call,notify}) {
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date()),[from,setF]=useState(today),[to,setT]=useState(today),[d,setD]=useState(null),[exporting,setExporting]=useState(false);
 const load=()=>call(`/reports?from=${from}&to=${to}`).then(setD).catch(e=>notify(e.message,'err'));
 useEffect(()=>{load()},[from,to]);
 const shift=n=>{const a=new Date();a.setDate(a.getDate()-n);setF(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(a));setT(today)};
 const exportExcel=async()=>{
  setExporting(true);
  try{const blob=await call(`/reports?from=${from}&to=${to}&csv=1`);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`laporan_penjualan_${from}_${to}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('File Excel berhasil dibuat')}
  catch(e){notify(e.message,'err')}finally{setExporting(false)}
 };
 return <>
  <div className="section-head page-heading"><div><span className="eyebrow">LAPORAN</span><h2>Penjualan</h2></div>
   <div className="report-actions no-print"><button className="outline-btn" disabled={exporting} onClick={exportExcel}>{exporting?'Menyiapkan...':'Export Excel (CSV)'}</button><button className="primary-btn" onClick={()=>printOnly('report')}>Simpan PDF A4</button></div>
  </div>
  <div className="report-filters no-print"><button className="outline-btn" onClick={()=>shift(0)}>Hari ini</button><button className="outline-btn" onClick={()=>shift(6)}>7 hari</button><button className="outline-btn" onClick={()=>shift(29)}>30 hari</button><label>Dari<input type="date" value={from} onChange={e=>setF(e.target.value)}/></label><label>Sampai<input type="date" value={to} onChange={e=>setT(e.target.value)}/></label></div>
  {d&&<div id="print-report">
   <div className="print-heading"><h1>MIE DJOEARA</h1><h2>Laporan Penjualan</h2><p>Periode {from} sampai {to}</p></div>
   <div className="report-summary"><div className="report-total-card"><span>TOTAL PENJUALAN</span><strong>{rp(d.summary.total)}</strong><small>{Number(d.summary.count||0).toLocaleString('id-ID')} transaksi lunas</small></div>
    <div className="report-mini-stats"><div><small>Jumlah transaksi</small><b>{Number(d.summary.count||0).toLocaleString('id-ID')}</b></div><div><small>Rata-rata transaksi</small><b>{rp(d.summary.count?Number(d.summary.total)/Number(d.summary.count):0)}</b></div><div><small>Menu terjual</small><b>{d.menus.reduce((n,m)=>n+Number(m.qty||0),0).toLocaleString('id-ID')}</b></div></div>
   </div>
   <section className="panel report-chart-panel"><div className="section-head"><div><span className="eyebrow">TREN PENJUALAN</span><h3>Grafik penjualan harian</h3></div></div><SalesLineChart rows={d.rows}/></section>
   <section className="panel"><h3>Menu terlaris</h3><div className="table-wrap"><table><thead><tr><th>Nama menu</th><th>Jumlah terjual</th><th>Total penjualan</th></tr></thead><tbody>{d.menus.map(m=><tr key={m.name}><td>{m.name}</td><td>{m.qty}</td><td>{rp(m.total)}</td></tr>)}</tbody></table>{!d.menus.length&&<p className="muted">Belum ada data.</p>}</div></section>
   <section className="panel"><h3>Rincian transaksi</h3><div className="table-wrap"><table><thead><tr><th>Waktu</th><th>Nama kasir</th><th>Item dibeli</th><th>Pembayaran</th><th>Total</th></tr></thead><tbody>{d.rows.map((r,i)=><tr key={r.invoice_no||i}><td>{r.created_at}</td><td>{r.cashier}</td><td>{r.items||'-'}</td><td>{String(r.payment_method||'').toUpperCase()}</td><td>{rp(r.total)}</td></tr>)}</tbody></table>{!d.rows.length&&<p className="muted">Tidak ada transaksi pada periode ini.</p>}</div></section>
   <p className="report-footnote">Laporan menghitung transaksi dengan status lunas.</p>
  </div>}
 </>;
}


function esc(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function receiptHTML(data){
 const items=Array.isArray(data.items)?data.items:[];
 const meta=(label,value)=>`<div class="r-meta"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
 const itemRows=items.map(i=>`<div class="r-item"><div class="r-item-info"><b>${esc(i.name||i.product_name||'Menu')}</b><span>${esc(i.qty)} x ${esc(rp(i.price))}</span>${i.note?`<small>Catatan: ${esc(i.note)}</small>`:''}</div><b>${esc(rp(i.subtotal??(Number(i.price||0)*Number(i.qty||0))))}</b></div>`).join('');
 const address='Perumahan Griya Bungah Asri (Perum GBA), samping Alfamidi Bungah, Gang 2 belok kanan (Blok F 10)';
 return `<div class="r-head"><h2>MIE DJOEARA</h2><p>Struk Pembayaran</p><p class="r-address">${esc(address)}</p></div>
 <div class="r-dash"></div>
 ${meta('No. transaksi',data.invoice_no||'-')}
 ${meta('Waktu',data.created_at||'-')}
 ${meta('Nama kasir',data.cashier||data.cashier_name||'Kasir')}
 <div class="r-dash"></div>
 ${itemRows}
 <div class="r-dash"></div>
 <div class="r-total"><span>TOTAL</span><b>${esc(rp(data.total))}</b></div>
 ${meta('Pembayaran',(data.payment_method||'-').toUpperCase())}
 ${meta('Uang diterima',rp(data.paid_amount))}
 ${data.payment_method==='tunai'?meta('Kembalian',rp(data.change_amount)):''}
 <div class="r-dash"></div><p class="r-thanks">Terima kasih telah berbelanja.</p>`;
}
function printReceipt(data){
 const popup=window.open('','_blank','width=420,height=760');
 if(!popup){alert('Izinkan pop-up untuk mencetak nota.');return;}
 const items=Array.isArray(data.items)?data.items:[];
 const extraLines=items.reduce((n,i)=>n+Math.ceil(String(i.name||i.product_name||'Menu').length/30)+(i.note?Math.ceil(String(i.note).length/30)+1:0),0);
 const height=Math.max(90,Math.min(300,72+items.length*9+extraLines*4));
 const html=receiptHTML(data);
 popup.document.open();
 popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Nota ${esc(data.invoice_no||'Mie Djoeara')}</title><style>
 @page{size:58mm ${height}mm;margin:0}
 *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 html,body{margin:0!important;padding:0!important;width:58mm!important;background:#fff!important;color:#000!important}
 body{font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.35}
 .paper{width:54mm;margin:0 auto;padding:3mm 1mm 5mm}
 .r-head{text-align:center}.r-head h2{font-size:17px;line-height:1.2;margin:0 0 2px;font-weight:800}.r-head p{margin:2px 0;font-size:9px}
 .r-address{font-size:8.5px!important;line-height:1.35;margin:5px 0!important}
 .r-dash{border-top:1px dashed #333;margin:7px 0}
 .r-meta{display:flex;justify-content:space-between;gap:5px;margin:4px 0;align-items:flex-start}
 .r-meta span{flex:0 0 auto}.r-meta b{font-weight:500;text-align:right;overflow-wrap:anywhere}
 .r-item{display:flex;justify-content:space-between;gap:5px;margin:6px 0;align-items:flex-start}
 .r-item-info{min-width:0;display:flex;flex-direction:column;gap:2px}.r-item-info b{font-weight:600;overflow-wrap:anywhere}.r-item-info span,.r-item-info small{font-size:9px}
 .r-item> b{white-space:nowrap;font-weight:600}
 .r-total{display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin:7px 0}
 .r-thanks{text-align:center;font-size:9px;margin:6px 0 0}
 @media screen{body{background:#eee!important;padding:12px 0!important}.paper{background:#fff;box-shadow:0 2px 12px #0002}}
 </style></head><body><main class="paper">${html}</main><script>
 window.addEventListener('load',()=>{setTimeout(()=>{window.focus();window.print()},350)});
 window.addEventListener('afterprint',()=>window.close());
 </script></body></html>`);
 popup.document.close();
}

function Receipt({data,onClose}) {
 return <div className="modal-backdrop"><div className="receipt-modal">
  <div className="receipt-actions no-print"><button className="outline-btn" onClick={onClose}>Tutup</button><button className="primary-btn" onClick={()=>printReceipt(data)}>Cetak nota / Simpan PDF</button></div>
  <div className="receipt-paper" id="receipt-print" dangerouslySetInnerHTML={{__html:receiptHTML(data)}}/>
 </div></div>;
}
