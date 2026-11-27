import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SiteLayout, RequireAuth } from './components/Layout';
import LandingPage from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import { ZonesPage, VehiclesPage } from './pages/InventoryPages';
import { BookingPage, ReservationsPage } from './pages/BookingPages';
import PassesPage from './pages/PassesPage';
import AccountPage from './pages/AccountPage';

function Protected({ children }) { return <RequireAuth>{children}</RequireAuth>; }
export default function App(){return <BrowserRouter><AuthProvider><Routes><Route element={<SiteLayout/>}>
  <Route index element={<LandingPage/>}/><Route path="login" element={<LoginPage/>}/><Route path="register" element={<RegisterPage/>}/><Route path="zones" element={<Protected><ZonesPage/></Protected>}/>
  <Route path="dashboard" element={<Protected><DashboardPage/></Protected>}/><Route path="vehicles" element={<Protected><VehiclesPage/></Protected>}/><Route path="book" element={<Protected><BookingPage/></Protected>}/><Route path="reservations" element={<Protected><ReservationsPage/></Protected>}/><Route path="passes" element={<Protected><PassesPage/></Protected>}/><Route path="account" element={<Protected><AccountPage/></Protected>}/><Route path="*" element={<Navigate to="/" replace/>}/>
</Route></Routes></AuthProvider></BrowserRouter>}
