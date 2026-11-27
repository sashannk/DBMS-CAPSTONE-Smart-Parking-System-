export default function errorHandler(error,_req,res,_next){
  let status=Number.isInteger(error.statusCode)?error.statusCode:(Number.isInteger(error.status)?error.status:500);
  let message=error.publicMessage||error.message||'Internal server error';
  if(error.code==='ER_DUP_ENTRY'){status=409;message='A record with that unique value already exists'}
  else if(error.code==='ER_NO_REFERENCED_ROW_2'){status=400;message='A referenced record does not exist'}
  else if(error.code==='ER_ROW_IS_REFERENCED_2'){status=409;message='Record is still referenced and cannot be deleted'}
  else if(error.code==='ER_DATA_TOO_LONG'||error.code==='ER_TRUNCATED_WRONG_VALUE'){status=400;message='One or more values are invalid'}
  if(process.env.NODE_ENV!=='production'&&status>=500)console.error(error.message);
  res.status(status).json({error:{message:status>=500&&process.env.NODE_ENV==='production'?'Internal server error':message}})
}

