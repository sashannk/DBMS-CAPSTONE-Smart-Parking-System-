import { Router } from 'express';
import pool from '../config/database.js';

const router=Router();
const fail=(message,statusCode=400)=>Object.assign(new Error(message),{statusCode});
const asSqlDate=value=>new Date(value).toISOString().slice(0,19).replace('T',' ');

router.get('/',async(req,res,next)=>{
  try{
    const hasStart=req.query.start_at!==undefined,hasEnd=req.query.end_at!==undefined;
    if(hasStart!==hasEnd)throw fail('Provide both start_at and end_at, or neither');
    const start=hasStart?new Date(req.query.start_at):new Date();
    const end=hasEnd?new Date(req.query.end_at):new Date(start.getTime()+60*60*1000);
    if(Number.isNaN(+start)||Number.isNaN(+end)||end<=start)throw fail('A valid end_at later than start_at is required');
    const [rows]=await pool.execute(
      `SELECT z.zone_id,z.zone_code,z.zone_name,z.address,z.is_active,
              COUNT(DISTINCT s.slot_id) AS total_active_slots,
              COUNT(DISTINCT CASE WHEN z.is_active=1 AND r.reservation_id IS NULL THEN s.slot_id END) AS available_slots
       FROM parking_zones z
       LEFT JOIN parking_slots s ON s.zone_id=z.zone_id AND s.is_active=1
       LEFT JOIN reservations r
         ON r.slot_id=s.slot_id
        AND r.status IN ('pending','confirmed','checked_in')
        AND r.start_at < ? AND r.end_at > ?
       GROUP BY z.zone_id,z.zone_code,z.zone_name,z.address,z.is_active
       ORDER BY z.zone_name`,
      [asSqlDate(end),asSqlDate(start)]
    );
    res.json({
      data:rows.map(row=>({...row,total_active_slots:Number(row.total_active_slots),available_slots:Number(row.available_slots)})),
      interval:{start_at:start.toISOString(),end_at:end.toISOString()}
    });
  }catch(error){next(error)}
});
export default router;
