import mysql from 'mysql2/promise';

const required = ['DB_HOST','DB_USER','DB_NAME'];
const missing = required.filter((name)=>!process.env[name]);
if(missing.length) throw new Error(`Missing required database configuration: ${missing.join(', ')}. Copy .env.example to .env and configure it locally.`);

const pool=mysql.createPool({
  host:process.env.DB_HOST,
  port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER,
  password:process.env.DB_PASSWORD ?? '',
  database:process.env.DB_NAME,
  waitForConnections:true,
  connectionLimit:Number(process.env.DB_CONNECTION_LIMIT||10),
  queueLimit:0,
  timezone:'Z',
  decimalNumbers:true,
  enableKeepAlive:true
});
export default pool;
