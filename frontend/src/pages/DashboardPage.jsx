import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApi } from '../context/useApi';
import { useAuth } from '../context/AuthContext';
import { Loading, ErrorNotice, PageHeading, EmptyState } from '../components/Layout';
import { availabilityPath, getAvailabilityWindow } from '../lib/availability';

export default function DashboardPage() {
  const request=useApi(),{user}=useAuth(),location=useLocation();const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
  useEffect(()=>{let live=true;(async()=>{try{const [z,s,r]=await Promise.all([request('/parking-zones'),request('/parking-slots'),request('/reservations')]);const window=getAvailabilityWindow(r.data);const a=await request(availabilityPath(window));if(live)setData({zones:z.data,slots:s.data,reservations:r.data,availability:a.data,window})}catch(e){if(live)setError(e.message)}finally{if(live)setLoading(false)}})();return()=>{live=false}},[request]);
  const availableTotal=data?.availability.reduce((sum,z)=>sum+z.available_slots,0)||0;
  return <div className="wrap content-page"><PageHeading eyebrow="YOUR PARKING, AT A GLANCE" title={`Hello, ${user?.full_name?.split(' ')[0]||'there'}.`} text="A clear view of the places and plans in your parking orbit." action={<Link className="button button-primary" to="/book">Reserve a space <span>→</span></Link>}/>
    <ErrorNotice>{error}</ErrorNotice>{location.state?.notice&&<div className="notice notice-success" role="status">{location.state.notice}</div>}{loading?<Loading/>:data&&<>
      <div className="stats-grid"><Stat label="Parking zones" value={data.zones.length} icon="⌖" note="Connected locations"/><Stat label="Available slots" value={availableTotal} icon="▦" note={`For your ${data.window.label}`}/><Stat label="My reservations" value={data.reservations.length} icon="◷" note="Bookings on your account"/></div>
      <div className="section-row"><div><div className="eyebrow">PARKING AROUND YOU</div><h2>Find your zone</h2></div><Link to="/zones" className="text-link">All zones <span>→</span></Link></div>
      {data.zones.length?<div className="zone-grid">{data.zones.slice(0,3).map(z=><ZoneCard key={z.zone_id} zone={z} availability={data.availability.find(a=>a.zone_id===z.zone_id)}/>)}</div>:<EmptyState title="No zones yet" text="Parking zones will appear here when they are added to the system."/>}
      <div className="dashboard-bottom"><div className="booking-prompt"><div><div className="eyebrow">READY WHEN YOU ARE</div><h3>Make your next arrival easier.</h3><p>Pick a vehicle and time. We’ll check the slot when you submit.</p><Link className="button button-light" to="/book">Start a reservation <span>→</span></Link></div><div className="prompt-mark">P</div></div><div className="quick-links"><div className="eyebrow">QUICK LINKS</div><Link to="/vehicles"><span>▣</span> Manage vehicles <b>→</b></Link><Link to="/reservations"><span>◷</span> View reservations <b>→</b></Link><Link to="/passes"><span>◇</span> Visitor passes <b>→</b></Link></div></div>
      <p className="availability-note"><span>i</span> Availability is for your {data.window.label}: {data.window.start.toLocaleString()} – {data.window.end.toLocaleString()}. The server rechecks before every booking.</p>
    </>}
  </div>;
}
function Stat({label,value,icon,note}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></div>}
export function ZoneCard({zone,availability}){return <article className="zone-card"><div className="zone-card-top"><span className="zone-symbol">⌖</span><span className={Number(zone.is_active)?'status-pill status-active':'status-pill'}>{Number(zone.is_active)?'Open':'Inactive'}</span></div><div className="zone-code">{zone.zone_code}</div><h3>{zone.zone_name}</h3><p>{zone.address}</p><div className="zone-card-foot"><span>{availability?`${availability.available_slots} available of ${availability.total_active_slots} slots`:'Availability unavailable'}</span><Link to="/book">Choose <span>→</span></Link></div></article>}
