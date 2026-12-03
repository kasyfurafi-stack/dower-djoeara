
require('dotenv').config();

const express=require('express'),cors=require('cors'),mysql=require('mysql2/promise'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');

const multer = require('multer');
const path = require('path');
const fs = require('fs');
if(!process.env.JWT_SECRET){console.error('JWT_SECRET belum diisi di .env');process.exit(1)}
const pool=mysql.createPool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT)||3306,user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',
 database:process.env.DB_NAME||'mie_djoeara_baru',ssl:process.env.DB_SSL==='true'?{minVersion:'TLSv1.2',rejectUnauthorized:process.env.DB_SSL_REJECT_UNAUTHORIZED!=='false'}:undefined,waitForConnections:true,connectionLimit:Number(process.env.DB_CONN_LIMIT)||5,dateStrings:true,decimalNumbers:true,timezone:'+07:00'});

const app = express();

app.use(cors());
app.use(express.json());

// Folder penyimpanan foto produk
const uploadDir = process.env.VERCEL ? '/tmp/uploads' : path.join(__dirname, 'uploads');
try { fs.mkdirSync(uploadDir, { recursive: true }); } catch {}

// Agar foto dapat diakses oleh frontend
app.use('/uploads', express.static(uploadDir));
app.get('/api/health', (_, res) => res.json({ ok: true }));
const wrap=f=>(req,res)=>f(req,res).catch(e=>{console.error(e);
 res.status(e.code==='ECONNREFUSED'||e.code==='PROTOCOL_CONNECTION_LOST'?503:500).json({error:e.code==='ECONNREFUSED'?'Database tidak dapat dihubungi':'Terjadi kesalahan server'})});
const auth=(...roles)=>(req,res,next)=>{try{const u=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),process.env.JWT_SECRET);
 if(roles.length&&!roles.includes(u.role))return res.status(403).json({error:'Tidak punya hak akses'});req.user=u;next()}catch{res.status(401).json({error:'Silakan login'})}};
const bad=(res,m)=>res.status(400).json({error:m});
const q=async(sql,p=[])=>(await pool.execute(sql,p))[0];
const localDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date());
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||'')) && !Number.isNaN(Date.parse(v+'T00:00:00+07:00'));

app.post('/api/auth/login',wrap(async(req,res)=>{const{username,password,role}=req.body||{};
 if(!username||!password)return bad(res,'Username dan password wajib diisi');
 const[u]=await q('SELECT * FROM users WHERE username=? AND is_active=1',[username]);
 if(!u||!await bcrypt.compare(password,u.password_hash)||(role&&u.role!==role))return res.status(401).json({error:'Username, password, atau jenis akun tidak sesuai'});
 const user={id:u.id,name:u.name,role:u.role};res.json({token:jwt.sign(user,process.env.JWT_SECRET,{expiresIn:'8h'}),user})}));
app.post('/api/users',auth('admin'),wrap(async(req,res)=>{const{username,name,password,role}=req.body||{};
 if(!username||!name||!password||password.length<8||!['admin','kasir'].includes(role))return bad(res,'Data akun tidak valid (password min 8)');
 try{await q('INSERT INTO users(username,name,password_hash,role) VALUES(?,?,?,?)',[username,name,await bcrypt.hash(password,10),role]);res.status(201).json({ok:true})}
 catch(e){if(e.code==='ER_DUP_ENTRY')return bad(res,'Username sudah dipakai');throw e}}));
app.get('/api/users',auth('admin'),wrap(async(_,res)=>res.json(await q('SELECT id,username,name,role,is_active FROM users'))));

app.get('/api/categories',auth(),wrap(async(_,res)=>res.json(await q('SELECT * FROM categories ORDER BY name'))));
app.post('/api/categories',auth('admin'),wrap(async(req,res)=>{const n=(req.body.name||'').trim();if(!n)return bad(res,'Nama kategori wajib');
 try{await q('INSERT INTO categories(name) VALUES(?)',[n]);res.status(201).json({ok:true})}catch(e){if(e.code==='ER_DUP_ENTRY')return bad(res,'Kategori sudah ada');throw e}}));

app.get('/api/products',auth(),wrap(async(req,res)=>{let s='SELECT p.*,c.name category FROM products p JOIN categories c ON c.id=p.category_id WHERE 1';const a=[];
 if(req.user.role==='kasir')s+=' AND p.is_available=1';
 if(req.query.q){s+=' AND p.name LIKE ?';a.push('%'+req.query.q+'%')}if(req.query.category_id){s+=' AND p.category_id=?';a.push(+req.query.category_id)}
 res.json(await q(s+' ORDER BY p.name',a))}));
const pv=b=>{const price=Number(b.price);if(!b.name?.trim()||!b.category_id)return'Nama dan kategori wajib diisi';if(!(price>=0)||b.price===''||b.price==null)return'Harga tidak valid (tidak boleh negatif)'};
app.post('/api/products',auth('admin'),wrap(async(req,res)=>{const e=pv(req.body);if(e)return bad(res,e);const b=req.body;
 await q('INSERT INTO products(category_id,name,description,price,is_available,image_url,stock) VALUES(?,?,?,?,?,?,?)',[b.category_id,b.name.trim(),b.description||null,b.price,b.is_available===false?0:1,b.image_url||null,Math.max(0,Number(b.stock)||0)]);res.status(201).json({ok:true})}));
app.put('/api/products/:id',auth('admin'),wrap(async(req,res)=>{const e=pv(req.body);if(e)return bad(res,e);const b=req.body;
 await q('UPDATE products SET category_id=?,name=?,description=?,price=?,is_available=?,image_url=?,stock=? WHERE id=?',[b.category_id,b.name.trim(),b.description||null,b.price,b.is_available?1:0,b.image_url||null,Math.max(0,Number(b.stock)||0),req.params.id]);res.json({ok:true})}));
app.delete('/api/products/:id',auth('admin'),wrap(async(req,res)=>{const used=await q('SELECT COUNT(*) count FROM transaction_items WHERE product_id=?',[req.params.id]);if(Number(used[0].count)>0)return res.status(409).json({error:'Menu sudah tercatat dalam transaksi. Nonaktifkan menu agar riwayat penjualan tetap aman.'});const r=await q('DELETE FROM products WHERE id=?',[req.params.id]);if(!r.affectedRows)return res.status(404).json({error:'Menu tidak ditemukan'});res.json({ok:true})}));

// Transaksi: harga selalu diambil dari DB; idempotency_key mencegah simpan ganda
app.post('/api/transactions',auth('kasir'),wrap(async(req,res)=>{const{items,payment_method,paid_amount,key}=req.body||{};
 const cashierName=String(req.body?.cashier_name||req.user.name||'Kasir').trim().slice(0,80);
 if(!key||!Array.isArray(items)||!items.length)return bad(res,'Keranjang kosong');if(!['tunai','qris'].includes(payment_method))return bad(res,'Metode pembayaran tidak valid');
 if(items.some(i=>!Number.isInteger(i.qty)||i.qty<1))return bad(res,'Jumlah item tidak valid');
 const dup=await q('SELECT id,invoice_no FROM transactions WHERE idempotency_key=?',[key]);if(dup[0])return res.json({...dup[0],duplicate:true});
 const c=await pool.getConnection();try{await c.beginTransaction();let total=0;const rows=[];
  for(const i of items){const[[p]]=await c.execute('SELECT * FROM products WHERE id=? AND is_available=1 FOR UPDATE',[i.product_id]);
   if(!p){await c.rollback();return bad(res,'Menu tidak tersedia')}if(Number(p.stock)<i.qty){await c.rollback();return bad(res,`Stok ${p.name} tidak mencukupi (tersisa ${p.stock})`)}const sub=p.price*i.qty;total+=sub;rows.push([p.id,p.name,p.price,i.qty,sub,String(i.note||'').trim().slice(0,255)])}
  const paid=payment_method==='qris'?total:Number(paid_amount);if(!(paid>=total)){await c.rollback();return bad(res,'Nominal bayar kurang dari total')}
  const[r]=await c.execute('INSERT INTO transactions(idempotency_key,user_id,cashier_name,total,payment_method,paid_amount,change_amount) VALUES(?,?,?,?,?,?,?)',[key,req.user.id,cashierName,total,payment_method,paid,paid-total]);
  const inv='MD'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+String(r.insertId).padStart(5,'0');
  await c.execute('UPDATE transactions SET invoice_no=? WHERE id=?',[inv,r.insertId]);
  for(const x of rows){await c.execute('INSERT INTO transaction_items(transaction_id,product_id,product_name,unit_price,qty,subtotal,note) VALUES(?,?,?,?,?,?,?)',[r.insertId,...x]);await c.execute('UPDATE products SET stock=stock-? WHERE id=?',[x[3],x[0]])}
  await c.commit();res.status(201).json({id:r.insertId,invoice_no:inv,total,change_amount:paid-total})}
 catch(e){await c.rollback();if(e.code==='ER_DUP_ENTRY'){const[d]=await q('SELECT id,invoice_no FROM transactions WHERE idempotency_key=?',[key]);return res.json({...d,duplicate:true})}throw e}finally{c.release()}}));
app.get('/api/transactions',auth('admin'),wrap(async(req,res)=>{let s=`SELECT t.*,COALESCE(t.cashier_name,u.name) cashier,(SELECT GROUP_CONCAT(CONCAT(product_name,' x',qty) SEPARATOR ', ') FROM transaction_items WHERE transaction_id=t.id) items
 FROM transactions t LEFT JOIN users u ON u.id=t.user_id WHERE 1`;const a=[],{q:qs,date,status}=req.query;
 if(req.user.role==='kasir'){s+=' AND t.user_id=?';a.push(req.user.id)}
 if(date){if(!validDate(date))return bad(res,'Format tanggal tidak valid');s+=' AND DATE(t.created_at)=?';a.push(date)}if(qs){s+=' AND t.invoice_no LIKE ?';a.push('%'+qs+'%')}if(status){s+=' AND t.status=?';a.push(status)}
 res.json(await q(s+' ORDER BY t.id DESC LIMIT 200',a))}));
app.get('/api/transactions/:id',auth('admin'),wrap(async(req,res)=>{const[t]=await q('SELECT t.*,COALESCE(t.cashier_name,u.name) cashier FROM transactions t LEFT JOIN users u ON u.id=t.user_id WHERE t.id=?',[req.params.id]);
 if(!t||(req.user.role==='kasir'&&t.user_id!==req.user.id))return res.status(404).json({error:'Transaksi tidak ditemukan'});
 res.json({...t,items:await q('SELECT * FROM transaction_items WHERE transaction_id=?',[t.id])})}));
app.post('/api/transactions/:id/void',auth('admin'),wrap(async(req,res)=>{const r=(req.body.reason||'').trim();if(!r)return bad(res,'Alasan pembatalan wajib');
 const x=await pool.execute("UPDATE transactions SET status='batal',void_reason=?,voided_by=?,voided_at=NOW() WHERE id=? AND status='lunas'",[r,req.user.id,req.params.id]);
 if(!x[0].affectedRows)return bad(res,'Transaksi tidak ditemukan / sudah batal');const items=await q('SELECT product_id,qty FROM transaction_items WHERE transaction_id=?',[req.params.id]);for(const i of items)await q('UPDATE products SET stock=stock+? WHERE id=?',[i.qty,i.product_id]);res.json({ok:true})}));

// Aturan laporan: hanya status 'lunas' dihitung sebagai penjualan
app.get('/api/reports',auth('admin'),wrap(async(req,res)=>{const from=req.query.from||localDate(),to=req.query.to||from;
 if(!validDate(from)||!validDate(to))return bad(res,'Format tanggal laporan tidak valid');if(from>to)return bad(res,'Tanggal awal tidak boleh melewati tanggal akhir');
 const[sum]=await q("SELECT COUNT(*) count,COALESCE(SUM(total),0) total FROM transactions WHERE status='lunas' AND DATE(created_at) BETWEEN ? AND ?",[from,to]);
 const menus=await q("SELECT i.product_name name,SUM(i.qty) qty,SUM(i.subtotal) total FROM transaction_items i JOIN transactions t ON t.id=i.transaction_id WHERE t.status='lunas' AND DATE(t.created_at) BETWEEN ? AND ? GROUP BY i.product_name ORDER BY qty DESC",[from,to]);
 const rows=await q("SELECT t.invoice_no,t.created_at,COALESCE(t.cashier_name,u.name) cashier,t.payment_method,t.total,(SELECT GROUP_CONCAT(CONCAT(i.product_name,' x',i.qty,IF(COALESCE(i.note,'')<>'',CONCAT(' (',i.note,')'),'')) SEPARATOR '; ') FROM transaction_items i WHERE i.transaction_id=t.id) items FROM transactions t LEFT JOIN users u ON u.id=t.user_id WHERE t.status='lunas' AND DATE(t.created_at) BETWEEN ? AND ? ORDER BY t.id",[from,to]);
 if(req.query.csv){const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const lines=[['Waktu','Nama Kasir','Item Dibeli','Pembayaran','Total'].map(esc).join(','),...rows.map(r=>[r.created_at,r.cashier,r.items,r.payment_method.toUpperCase(),r.total].map(esc).join(','))];res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename=laporan_penjualan_${from}_${to}.csv`});return res.send('\uFEFF'+lines.join('\r\n'))}
 res.json({from,to,summary:sum,menus,rows})}));
app.get('/api/dashboard',auth('admin'),wrap(async(_,res)=>{
 const[today]=await q("SELECT COUNT(*) count,COALESCE(SUM(total),0) total FROM transactions WHERE status='lunas' AND DATE(created_at)=CURDATE()");
 const[month]=await q("SELECT COUNT(*) count,COALESCE(SUM(total),0) total FROM transactions WHERE status='lunas' AND YEAR(created_at)=YEAR(CURDATE()) AND MONTH(created_at)=MONTH(CURDATE())");
 const daily=await q("SELECT DATE(created_at) date,SUM(total) total FROM transactions WHERE status='lunas' AND created_at>=CURDATE()-INTERVAL 6 DAY GROUP BY DATE(created_at) ORDER BY 1");
 const recent=await q("SELECT invoice_no,created_at,total,payment_method,status FROM transactions WHERE status='lunas' ORDER BY id DESC LIMIT 5");
 res.json({today,month,daily,recent})}));
if (require.main === module) {
  app.listen(process.env.PORT || 4000, () => console.log('API siap di port', process.env.PORT || 4000));
}
module.exports = app;
