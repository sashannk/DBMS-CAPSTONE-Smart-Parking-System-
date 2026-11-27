const defaults=['http://localhost:5173','http://127.0.0.1:5173'];
const configured=(process.env.CORS_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
const allowed=new Set([...defaults,...configured]);
export default function corsForFrontend(req,res,next){
  const origin=req.headers.origin;
  if(origin&&allowed.has(origin)){
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Vary','Origin');
    res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type,Accept');
    res.setHeader('Access-Control-Max-Age','600');
  }
  if(req.method==='OPTIONS')return res.status(origin&&allowed.has(origin)?204:403).end();
  next();
}
