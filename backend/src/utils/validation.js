const enums={
  account_status:['active','suspended','pending'],vehicle_type:['car','motorcycle','van','accessible','other'],
  slot_type:['standard','accessible','electric','motorcycle','visitor'],
  status:['pending','confirmed','checked_in','completed','cancelled','no_show'],
  payment_method:['cash','card','upi','online','other'],payment_status:['pending','succeeded','failed','refunded'],
  session_status:['open','closed','overstay','void'],violation_type:['overstay','unauthorized_parking','payment_issue','other'],
  violation_status:['open','appealed','paid','waived','resolved'],pass_status:['issued','used','expired','revoked']
};
const limits={full_name:120,email:254,phone:30,registration_number:20,make:60,model:60,color:40,zone_code:20,zone_name:100,address:255,timezone_name:64,slot_code:20,currency:3,provider_reference:100,visitor_name:120,vehicle_registration:20,details:500};
const ids=['role_id','user_id','zone_id','vehicle_id','slot_id','reservation_id','session_id','checked_in_by','checked_out_by','host_user_id','recorded_by'];
const money=['hourly_rate','quoted_total','amount','amount_due','fine_amount'];
const dateFields=['start_at','end_at','created_at','cancelled_at','entry_at','exit_at','paid_at','valid_from','valid_until','occurred_at'];
function bad(message){return Object.assign(new Error(message),{statusCode:400})}
export function validatePayload(body,{fields,required},partial=false){
  if(!body||typeof body!=='object'||Array.isArray(body))throw bad('JSON object body required');
  const unsupported=Object.keys(body).find(key=>!fields.includes(key));
  if(unsupported)throw bad(`Unsupported field: ${unsupported}`);
  if(!partial)for(const key of required)if(body[key]===undefined||body[key]===null||body[key]==='')throw bad(`${key} is required`);
  for(const [key,value] of Object.entries(body)){
    if(value===null)continue;
    if(enums[key]&&!enums[key].includes(value))throw bad(`Invalid ${key}`);
    if(limits[key]&&(typeof value!=='string'||value.length>limits[key]))throw bad(`${key} must be a string up to ${limits[key]} characters`);
    if(key==='email'&&(typeof value!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)))throw bad('email must be valid');
    if(key==='is_active'&&![true,false,0,1].includes(value))throw bad('is_active must be boolean');
    if(ids.includes(key)&&(!Number.isSafeInteger(Number(value))||Number(value)<1))throw bad(`${key} must be a positive integer`);
    if(money.includes(key)&&(!Number.isFinite(Number(value))||Number(value)<0))throw bad(`${key} must be a non-negative number`);
    if(dateFields.includes(key)&&(typeof value!=='string'||Number.isNaN(Date.parse(value))))throw bad(`${key} must be a valid date/time`);
  }
  return {...body};
}
