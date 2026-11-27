import { Link } from 'react-router-dom';

export default function LandingPage() {
  return <>
    <section className="hero wrap">
      <div className="hero-copy"><div className="eyebrow eyebrow-pill"><span className="pulse" /> CAMPUS PARKING, REIMAGINED</div>
        <h1>Find your spot.<br /><span>Make your move.</span></h1>
        <p className="hero-lede">A calmer way to park. Explore campus zones, manage your vehicles, and reserve a space with a clear view of your bookings.</p>
        <div className="hero-actions"><Link className="button button-primary button-large" to="/register">Get started <span>→</span></Link><Link className="button button-outline button-large" to="/zones">Explore parking</Link></div>
        <div className="hero-trust"><span className="trust-icon">✓</span><span>Live information from the SmartPark database</span></div>
      </div>
      <div className="hero-art" aria-label="Illustration of a car in a parking space">
        <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="sun-glow"/>
        <div className="parking-sign"><span>P</span><small>PARKING</small></div>
        <div className="scene-label"><span className="scene-dot"/> YOUR NEXT STOP</div>
        <div className="road"><div className="road-line"/><div className="parking-bay bay-left"/><div className="parking-bay bay-right"/><div className="car"><div className="car-top"/><div className="car-window"/><div className="car-body"/><i className="wheel wheel-left"/><i className="wheel wheel-right"/><b className="headlight"/></div></div>
        <div className="art-caption"><span className="caption-pin">⌖</span><span><strong>Park with a plan</strong><small>One simple place to manage it all</small></span><span className="caption-arrow">↗</span></div>
      </div>
    </section>
    <section className="value-strip"><div className="wrap value-grid"><div><span className="value-icon">⌖</span><span><strong>Explore zones</strong><small>Know what’s where</small></span></div><div><span className="value-icon">▣</span><span><strong>Book your time</strong><small>Reserve around your day</small></span></div><div><span className="value-icon">◉</span><span><strong>Stay in control</strong><small>Vehicles and passes together</small></span></div></div></section>
    <section className="home-bottom wrap"><div><div className="eyebrow">MADE FOR EVERY ARRIVAL</div><h2>Your parking plans,<br/>without the guesswork.</h2></div><div><p>Availability is checked when you book, so your reservation reflects the latest slot information from the server.</p><Link to="/register" className="text-link">Create your account <span>→</span></Link></div></section>
  </>;
}
