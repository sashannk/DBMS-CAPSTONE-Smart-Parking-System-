import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import pool from '../config/database.js';
import { validatePayload } from '../utils/validation.js';

const specs={
  users:{id:'user_id',fields:['role_id','full_name','email','phone','account_status'],required:['full_name','email'],admin:true,registrationOnly:true},
  vehicles:{id:'vehicle_id',fields:['user_id','registration_number','make','model','color','vehicle_type'],required:['registration_number'],owner:'user_id',ownerField:'user_id'},
  'parking-zones':{table:'parking_zones',id:'zone_id',fields:['zone_code','zone_name','address','timezone_name','is_active'],required:['zone_code','zone_name','address'],writeAdmin:true},
  'parking-slots':{table:'parking_slots',id:'slot_id',fields:['zone_id','slot_code','slot_type','hourly_rate','is_active'],required:['zone_id','slot_code','hourly_rate'],writeAdmin:true},
  payments:{id:'payment_id',fields:['reservation_id','session_id','amount','currency','payment_method','payment_status','provider_reference','paid_at'],required:['amount','payment_method'],role:['admin','attendant']},
  'parking-sessions':{table:'parking_sessions',id:'session_id',fields:['reservation_id','vehicle_id','slot_id','checked_in_by','checked_out_by','entry_at','exit_at','session_status','amount_due'],required:['vehicle_id','slot_id','entry_at'],role:['admin','attendant']},
  violations:{id:'violation_id',fields:['session_id','vehicle_id','recorded_by','violation_type','details','fine_amount','violation_status','occurred_at'],required:['vehicle_id','violation_type','occurred_at'],role:['admin','attendant']},
  'visitor-passes':{table:'visitor_passes',id:'visitor_pass_id',fields:['host_user_id','zone_id','visitor_name','vehicle_registration','valid_from','valid_until','pass_status'],required:['zone_id','visitor_name','valid_from','valid_until'],owner:'host_user_id',ownerField:'host_user_id',passCode:true}
};
const tableOf=(key,spec)=>spec.table||key.replaceAll('-','_');
const fail=(message,statusCode=400)=>Object.assign(new Error(message),{statusCode});
const datetimeFields=['paid_at','entry_at','exit_at','occurred_at','valid_from','valid_until'];
function normalizeDateTimes(data){for(const field of datetimeFields)if(data[field]!=null)data[field]=new Date(data[field]).toISOString().slice(0,19).replace('T',' ');return data;}
function guard(spec,req,write=false){
  if((spec.admin||(write&&spec.writeAdmin))&&req.user.role!=='admin')throw fail('Administrator role required',403);
  if(spec.role&&!spec.role.includes(req.user.role))throw fail('Insufficient role permissions',403);
}
function routerFor(key,spec){
  const r=Router(), table=tableOf(key,spec), id=spec.id;
  const select=key==='users'?'user_id,role_id,full_name,email,phone,account_status,created_at,updated_at':'*';
  r.get('/',async(req,res,next)=>{try{
    guard(spec,req);let sql=`SELECT ${select} FROM ${table}`;const values=[];
    if(spec.owner&&req.user.role!=='admin'){sql+=` WHERE ${spec.owner}=?`;values.push(req.user.userId)}
    const [rows]=await pool.execute(sql,values);res.json({data:rows});
  }catch(e){next(e)}});
  r.get('/:id',async(req,res,next)=>{try{
    guard(spec,req);let sql=`SELECT ${select} FROM ${table} WHERE ${id}=?`;const values=[req.params.id];
    if(spec.owner&&req.user.role!=='admin'){sql+=` AND ${spec.owner}=?`;values.push(req.user.userId)}
    const [rows]=await pool.execute(sql,values);if(!rows.length)throw fail('Record not found',404);res.json({data:rows[0]});
  }catch(e){next(e)}});
  r.post('/',async(req,res,next)=>{try{
    guard(spec,req,true);
    if(spec.registrationOnly)throw fail('Create accounts with POST /api/auth/register');
    const data=normalizeDateTimes(validatePayload(req.body,spec));
    if(spec.ownerField){
      if(req.user.role==='admin'&&data[spec.ownerField]===undefined)throw fail(`${spec.ownerField} is required`);
      if(req.user.role!=='admin')data[spec.ownerField]=req.user.userId;
    }
    if(key==='payments'&&((data.reservation_id==null)===(data.session_id==null)))throw fail('Provide exactly one of reservation_id or session_id');
    if(key==='parking-sessions'){data.checked_in_by=req.user.userId;data.session_status='open'}
    if(key==='violations')data.recorded_by=req.user.userId;
    if(spec.passCode)data.pass_code=randomUUID();
    const columns=Object.keys(data);
    if(key==='parking-sessions'){
      const conn=await pool.getConnection();
      try{
        await conn.beginTransaction();
        const [slots]=await conn.execute('SELECT slot_id,is_active FROM parking_slots WHERE slot_id=? FOR UPDATE',[data.slot_id]);
        if(!slots.length||!slots[0].is_active)throw fail('Parking slot not found or inactive',409);
        if(data.reservation_id!=null){
          const [linked]=await conn.execute("SELECT reservation_id FROM reservations WHERE reservation_id=? AND slot_id=? AND vehicle_id=? AND status IN ('pending','confirmed','checked_in') FOR UPDATE",[data.reservation_id,data.slot_id,data.vehicle_id]);
          if(!linked.length)throw fail('Reservation does not match this vehicle and slot or is not active',409);
        }
        const [sessionConflicts]=await conn.execute("SELECT session_id FROM parking_sessions WHERE slot_id=? AND session_status IN ('open','overstay') AND (exit_at IS NULL OR exit_at>?) LIMIT 1 FOR UPDATE",[data.slot_id,data.entry_at]);
        if(sessionConflicts.length)throw fail('This slot already has an active parking session',409);
        const [bookingConflicts]=await conn.execute(
          `SELECT reservation_id FROM reservations WHERE slot_id=? AND status IN ('pending','confirmed','checked_in')
           AND start_at < COALESCE(?, '9999-12-31 23:59:59') AND end_at > ? AND (reservation_id IS NULL OR reservation_id<>?) LIMIT 1 FOR UPDATE`,
          [data.slot_id,data.exit_at||null,data.entry_at,data.reservation_id??0]
        );
        if(bookingConflicts.length)throw fail('This session conflicts with another active reservation',409);
        const [result]=await conn.execute(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`,columns.map(c=>data[c]));
        await conn.commit();res.status(201).json({id:result.insertId});return;
      }catch(e){await conn.rollback().catch(()=>{});throw e}finally{conn.release()}
    }
    const [result]=await pool.execute(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`,columns.map(c=>data[c]));
    res.status(201).json({id:result.insertId,...(spec.passCode?{pass_code:data.pass_code}:{})});
  }catch(e){next(e)}});
  r.patch('/:id',async(req,res,next)=>{try{
    guard(spec,req,true);
    const data=normalizeDateTimes(validatePayload(req.body,spec,true));
    if(!Object.keys(data).length)throw fail('At least one field is required');
    if(spec.ownerField&&req.user.role!=='admin'&&data[spec.ownerField]!=null&&String(data[spec.ownerField])!==String(req.user.userId))throw fail('Cannot change ownership',403);
    if(key==='payments'&&('reservation_id'in data||'session_id'in data))throw fail('Payment target cannot be changed after creation');
    if(key==='parking-sessions'&&data.exit_at){data.checked_out_by=req.user.userId;data.session_status='closed'}
    if(key==='violations'&&'recorded_by'in data)throw fail('recorded_by is assigned from the signed-in staff account');
    const [result]=await pool.execute(`UPDATE ${table} SET ${Object.keys(data).map(c=>`${c}=?`).join(',')} WHERE ${id}=?`,[...Object.values(data),req.params.id]);
    if(!result.affectedRows)throw fail('Record not found',404);res.json({message:'Updated'});
  }catch(e){next(e)}});
  r.delete('/:id',async(req,res,next)=>{try{
    guard(spec,req,true);if(!['users','vehicles','parking-zones','parking-slots'].includes(key))throw fail('Deletion is disabled for this historical or financial resource',405);
    if(req.user.role!=='admin')throw fail('Administrator role required',403);
    const [result]=await pool.execute(`DELETE FROM ${table} WHERE ${id}=?`,[req.params.id]);if(!result.affectedRows)throw fail('Record not found',404);res.status(204).end();
  }catch(e){next(e)}});
  return r;
}
export const resourceRouters=Object.entries(specs).map(([key,spec])=>[`/api/${key}`,routerFor(key,spec)]);





