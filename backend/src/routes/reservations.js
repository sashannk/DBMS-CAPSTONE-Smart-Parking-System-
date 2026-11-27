import { Router } from 'express';
import pool from '../config/database.js';
import { allowRoles } from '../middleware/auth.js';
import { canExtendReservation, quoteExtension, toMysqlDateTime, validateExtensionMinutes } from '../utils/reservationExtension.js';
const router = Router();
const fail=(message,statusCode=400)=>Object.assign(new Error(message),{statusCode});
const active=['pending','confirmed','checked_in'];

router.get('/', async(req,res,next)=>{
  try {
    let sql=`SELECT r.reservation_id,r.user_id,r.vehicle_id,r.slot_id,r.start_at,r.end_at,r.status,r.quoted_total,r.created_at,r.cancelled_at,
      EXISTS(SELECT 1 FROM parking_sessions ps WHERE ps.reservation_id=r.reservation_id AND ps.session_status IN ('open','overstay') AND ps.exit_at IS NULL) AS has_active_session
      FROM reservations r`;
    const params=[];
    if(req.user.role!=='admin') { sql+=' WHERE r.user_id=?'; params.push(req.user.userId); }
    sql+=' ORDER BY r.start_at DESC'; const [rows]=await pool.execute(sql,params); res.json({data:rows});
  }catch(e){next(e)}
});

router.patch('/:id/extend',async(req,res,next)=>{
  if(req.user.role!=='customer')return next(fail('Customer role required to extend a reservation',403));
  let minutes;
  try {
    if(!req.body || Object.keys(req.body).length!==1 || !Object.hasOwn(req.body,'extension_minutes')) throw fail('Provide only extension_minutes');
    minutes=validateExtensionMinutes(req.body.extension_minutes);
  } catch(e) { return next(e); }
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1)return next(fail('Invalid reservation ID'));
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    // Lock the common slot row first, matching reservation creation/status activation.
    const [owned]=await conn.execute('SELECT slot_id FROM reservations WHERE reservation_id=? AND user_id=?',[id,req.user.userId]);
    if(!owned.length)throw fail('Reservation not found',404);
    const [slots]=await conn.execute('SELECT slot_id,hourly_rate,is_active FROM parking_slots WHERE slot_id=? FOR UPDATE',[owned[0].slot_id]);
    if(!slots.length||!slots[0].is_active)throw fail('Parking slot not found or inactive',404);
    const [rows]=await conn.execute('SELECT reservation_id,slot_id,start_at,end_at,status,quoted_total FROM reservations WHERE reservation_id=? AND user_id=? FOR UPDATE',[id,req.user.userId]);
    if(!rows.length)throw fail('Reservation not found',404);
    const reservation=rows[0];
    if(!canExtendReservation(reservation.status,reservation.end_at))throw fail('Only future confirmed or checked-in reservations can be extended',409);
    let activeSession=null;
    if(reservation.status==='checked_in'){
      const [sessions]=await conn.execute("SELECT session_id FROM parking_sessions WHERE reservation_id=? AND slot_id=? AND session_status IN ('open','overstay') AND exit_at IS NULL LIMIT 1 FOR UPDATE",[id,reservation.slot_id]);
      if(!sessions.length)throw fail('This checked-in reservation has no active parking session',409);
      activeSession=sessions[0];
    }
    const previousEnd=new Date(reservation.end_at);
    const proposedEnd=new Date(previousEnd.getTime()+minutes*60_000);
    const endSql=toMysqlDateTime(proposedEnd);
    const startSql=toMysqlDateTime(reservation.start_at);
    const [conflicts]=await conn.execute(
      `SELECT reservation_id FROM reservations WHERE slot_id=? AND reservation_id<>?
       AND status IN ('pending','confirmed','checked_in') AND start_at < ? AND end_at > ? LIMIT 1 FOR UPDATE`,
      [reservation.slot_id,id,endSql,startSql]
    );
    if(conflicts.length)throw fail('Cannot extend: another reservation already uses this slot during the added time',409);
    const [sessionConflicts]=await conn.execute(
      `SELECT session_id FROM parking_sessions WHERE slot_id=? AND session_status IN ('open','overstay')
       AND entry_at < ? AND (exit_at IS NULL OR exit_at > ?) AND (reservation_id IS NULL OR reservation_id<>?) LIMIT 1 FOR UPDATE`,
      [reservation.slot_id,endSql,reservation.end_at,id]
    );
    if(sessionConflicts.length)throw fail('Cannot extend: an active parking session is using this slot',409);
    const additional=quoteExtension(slots[0].hourly_rate,minutes);
    const total=Number((Number(reservation.quoted_total)+additional).toFixed(2));
    await conn.execute('UPDATE reservations SET end_at=?,quoted_total=? WHERE reservation_id=?',[endSql,total,id]);
    // amount_due is an estimate for the active visit; this does not record a payment.
    if(activeSession)await conn.execute('UPDATE parking_sessions SET amount_due=COALESCE(amount_due,0)+? WHERE session_id=?',[additional,activeSession.session_id]);
    await conn.commit();
    res.json({reservation_id:id,extension_minutes:minutes,previous_end_at:reservation.end_at,new_end_at:endSql,additional_quote:additional,quoted_total:total,currency:'INR'});
  }catch(e){await conn.rollback().catch(()=>{});next(e)}finally{conn.release()}
});

router.post('/', async(req,res,next)=>{
  const {vehicle_id,slot_id,start_at,end_at}=req.body||{};
  const vehicle=Number(vehicle_id), slot=Number(slot_id);
  const start=new Date(start_at), end=new Date(end_at);
  if(!Number.isSafeInteger(vehicle)||vehicle<1||!Number.isSafeInteger(slot)||slot<1||!start_at||!end_at||Number.isNaN(+start)||Number.isNaN(+end)||end<=start) return next(fail('vehicle_id, slot_id, valid start_at, and later end_at are required'));
  if(start.getTime()<=Date.now()) return next(fail('Reservation start_at must be in the future'));
  const startSql=start.toISOString().slice(0,19).replace('T',' ');
  const endSql=end.toISOString().slice(0,19).replace('T',' ');
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    // Serializes every allocator for this slot, even when no reservations exist yet.
    const [slots]=await conn.execute('SELECT slot_id,hourly_rate,is_active FROM parking_slots WHERE slot_id=? FOR UPDATE',[slot]);
    if(!slots.length||!slots[0].is_active) throw fail('Parking slot not found or inactive',404);
    const [vehicles]=await conn.execute('SELECT vehicle_id FROM vehicles WHERE vehicle_id=? AND user_id=?',[vehicle,req.user.userId]);
    if(!vehicles.length) throw fail('Vehicle not found for this account',404);
    const [overlaps]=await conn.execute(
      `SELECT reservation_id FROM reservations
       WHERE slot_id=? AND status IN ('pending','confirmed','checked_in')
         AND start_at < ? AND end_at > ? LIMIT 1 FOR UPDATE`,[slot,endSql,startSql]
    );
    if(overlaps.length) throw fail('Slot is unavailable for the requested time',409);
    // Charge is prorated using the slot's hourly_rate; the quoted amount is a snapshot.
    const hours=(end-start)/3600000;
    const quoted=Number((hours*Number(slots[0].hourly_rate)).toFixed(2));
    const [result]=await conn.execute(
      `INSERT INTO reservations (user_id,vehicle_id,slot_id,start_at,end_at,status,quoted_total)
       VALUES (?,?,?,?,?,'confirmed',?)`,[req.user.userId,vehicle,slot,startSql,endSql,quoted]
    );
    await conn.commit(); res.status(201).json({reservation_id:result.insertId,quoted_total:quoted,currency:'INR',status:'confirmed'});
  }catch(e){await conn.rollback().catch(()=>{});next(e)}finally{conn.release()}
});

router.patch('/:id/cancel', async(req,res,next)=>{
  try{
    const [result]=await pool.execute(
      `UPDATE reservations SET status='cancelled',cancelled_at=NOW()
       WHERE reservation_id=? AND user_id=? AND status IN ('pending','confirmed')`,[req.params.id,req.user.userId]
    );
    if(!result.affectedRows) throw fail('Reservation not found or cannot be cancelled',404);
    res.json({message:'Reservation cancelled'});
  }catch(e){next(e)}
});
router.get('/:id',async(req,res,next)=>{
  try{
    const [rows]=await pool.execute(
      `SELECT reservation_id,user_id,vehicle_id,slot_id,start_at,end_at,status,quoted_total,created_at,cancelled_at FROM reservations WHERE reservation_id=? AND (user_id=? OR ?='admin')`,[req.params.id,req.user.userId,req.user.role]
    );
    if(!rows.length) throw fail('Reservation not found',404);res.json({data:rows[0]});
  }catch(e){next(e)}
});
router.patch('/:id/status',allowRoles('admin','attendant'),async(req,res,next)=>{
  const allowed=['pending','confirmed','checked_in','completed','cancelled','no_show'];
  const status=req.body?.status;
  if(!allowed.includes(status))return next(fail('Invalid reservation status'));
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [current]=await conn.execute('SELECT slot_id,start_at,end_at FROM reservations WHERE reservation_id=?',[req.params.id]);
    if(!current.length)throw fail('Reservation not found',404);
    // Lock the common slot row before any update that might make a booking active.
    await conn.execute('SELECT slot_id FROM parking_slots WHERE slot_id=? FOR UPDATE',[current[0].slot_id]);
    const [reservation]=await conn.execute('SELECT slot_id,start_at,end_at FROM reservations WHERE reservation_id=? FOR UPDATE',[req.params.id]);
    if(['pending','confirmed','checked_in'].includes(status)){
      const [conflicts]=await conn.execute(
        `SELECT reservation_id FROM reservations
         WHERE slot_id=? AND reservation_id<>? AND status IN ('pending','confirmed','checked_in')
           AND start_at < ? AND end_at > ? LIMIT 1 FOR UPDATE`,
        [reservation[0].slot_id,req.params.id,reservation[0].end_at,reservation[0].start_at]
      );
      if(conflicts.length)throw fail('Cannot activate reservation because the slot time overlaps another booking',409);
    }
    await conn.execute('UPDATE reservations SET status=? WHERE reservation_id=?',[status,req.params.id]);
    await conn.commit();res.json({message:'Status updated'});
  }catch(e){await conn.rollback().catch(()=>{});next(e)}finally{conn.release()}
});export default router;





