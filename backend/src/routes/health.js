import { Router } from 'express';
import pool from '../config/database.js';
const router=Router();
router.get('/',async(_req,res,next)=>{
  try{
    await pool.query('SELECT 1');
    res.status(200).json({status:'ok',service:'smart-parking-api',database:'connected',timestamp:new Date().toISOString()});
  }catch(error){
    error.statusCode=503;
    error.publicMessage='Database unavailable; check the local MySQL service and backend .env settings';
    next(error);
  }
});
export default router;
