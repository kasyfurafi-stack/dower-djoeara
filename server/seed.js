require('dotenv').config();
const mysql=require('mysql2/promise'),bcrypt=require('bcryptjs');
(async()=>{
 const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT)||3306,user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'mie_djoeara_baru',ssl:process.env.DB_SSL==='true'?{minVersion:'TLSv1.2',rejectUnauthorized:process.env.DB_SSL_REJECT_UNAUTHORIZED!=='false'}:undefined});
 const accounts=[
  {username:process.env.OWNER_USERNAME||'owner mie djoeara',name:'Pemilik Mie Djoeara',password:process.env.OWNER_PASSWORD||'hanyaowner12',role:'admin'},
  {username:process.env.CASHIER_USERNAME||'kasir mie djoeara',name:'Kasir Mie Djoeara',password:process.env.CASHIER_PASSWORD||'kasirdjoeara34',role:'kasir'}
 ];
 for(const a of accounts){const hash=await bcrypt.hash(a.password,10);await db.execute('INSERT INTO users(username,name,password_hash,role) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role=VALUES(role),is_active=1',[a.username,a.name,hash,a.role]);console.log('Akun disiapkan:',a.role,a.username)}
 await db.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
