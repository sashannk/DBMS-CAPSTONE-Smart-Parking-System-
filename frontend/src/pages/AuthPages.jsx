import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../context/useApi';
import { ErrorNotice } from '../components/Layout';

export function LoginPage() {
  const [form,setForm]=useState({email:'',password:''}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const {isAuthenticated,signIn}=useAuth();const navigate=useNavigate();
  if(isAuthenticated)return <Navigate to="/dashboard" replace/>;
  const submit=async e=>{e.preventDefault();setError('');setBusy(true);try{await signIn('/auth/login',{email:form.email.trim(),password:form.password});navigate('/dashboard')}catch(err){setError(err.message)}finally{setBusy(false)}};
  return <AuthFrame eyebrow="WELCOME BACK" title="Good to see you." text="Sign in to pick up where you left off."><form onSubmit={submit} className="form-stack"><ErrorNotice>{error}</ErrorNotice><label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Your password"/></label><button className="button button-primary button-full" disabled={busy}>{busy?'Signing in…':'Sign in'} <span>→</span></button></form><p className="auth-switch">New to SmartPark? <Link to="/register">Create an account</Link></p></AuthFrame>;
}

export function RegisterPage() {
  const [form,setForm]=useState({full_name:'',email:'',password:'',phone:''}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const {isAuthenticated,signIn}=useAuth();const navigate=useNavigate();
  if(isAuthenticated)return <Navigate to="/dashboard" replace/>;
  const submit=async e=>{e.preventDefault();setError('');setBusy(true);try{await signIn('/auth/register',{...form,full_name:form.full_name.trim(),email:form.email.trim(),phone:form.phone.trim()||undefined});navigate('/dashboard')}catch(err){setError(err.message)}finally{setBusy(false)}};
  return <AuthFrame eyebrow="START PARKING SMARTER" title="Make room for easy." text="Create your account to explore, reserve, and manage your parking."><form onSubmit={submit} className="form-stack"><ErrorNotice>{error}</ErrorNotice><label>Full name<input required minLength="2" maxLength="120" autoComplete="name" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} placeholder="Your name"/></label><label>Email address<input type="email" required maxLength="254" autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label><label>Phone <span className="optional">Optional</span><input maxLength="30" autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Phone number"/></label><label>Password<input type="password" required minLength="10" maxLength="72" autoComplete="new-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 10 characters"/><small>Use 10–72 characters. Your password is hashed by the backend.</small></label><button className="button button-primary button-full" disabled={busy}>{busy?'Creating account…':'Create account'} <span>→</span></button></form><p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p></AuthFrame>;
}

function AuthFrame({eyebrow,title,text,children}) { return <section className="auth-layout"><div className="auth-aside"><div className="auth-aside-mark">P</div><div className="eyebrow">SMART PARKING, SIMPLIFIED</div><h2>Arrive with<br/>one less thing<br/>to think about.</h2><p>Bring your parking plans into one clear view.</p></div><div className="auth-card"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{text}</p>{children}</div></section>; }
