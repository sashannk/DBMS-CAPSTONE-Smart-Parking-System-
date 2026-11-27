const ACTIVE_STATUSES=new Set(['pending','confirmed','checked_in']);

export function getAvailabilityWindow(reservations, now=new Date()) {
  const upcoming=(reservations||[])
    .filter(r=>ACTIVE_STATUSES.has(r.status)&&new Date(r.end_at)>now)
    .sort((a,b)=>Number(b.reservation_id)-Number(a.reservation_id))[0];
  if(upcoming){
    return {start:new Date(upcoming.start_at),end:new Date(upcoming.end_at),label:'latest upcoming reservation'};
  }
  return {start:now,end:new Date(now.getTime()+60*60*1000),label:'next hour'};
}

export function availabilityPath(window){
  const params=new URLSearchParams({start_at:window.start.toISOString(),end_at:window.end.toISOString()});
  return `/parking-availability?${params}`;
}
