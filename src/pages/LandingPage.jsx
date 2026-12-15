import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { hasAuthRedirectParams } from '../lib/authUrls';
import { rememberCheckoutIntent } from '../lib/checkout';
import Mark from '../components/landing/Mark';
import { usePlanPrices } from '../hooks/usePlanPrices';
import { formatUsdAmount, priceAmount, pricePeriodLabel } from '../../shared/planPrices.js';
import './home.css';

const PAGE_TITLE = 'Change Management Services and Software | ChangeView';

function trialSignupPath(tier, billingCycle = 'monthly') {
  const cycle = tier === 'solo' ? 'monthly' : (billingCycle === 'annual' ? 'annual' : 'monthly');
  if (tier === 'enterprise') return '/contact';
  if (tier === 'small') return `/signup?plan=small&billing=${cycle}`;
  return '/signup?plan=solo&billing=monthly';
}

function PlanCta({ tier, billingCycle = 'monthly', className, children }) {
  const cycle = tier === 'solo' ? 'monthly' : billingCycle;
  return (
    <Link
      to={trialSignupPath(tier, cycle)}
      data-plan={tier}
      data-billing={cycle}
      className={className}
      onClick={() => rememberCheckoutIntent(tier, cycle)}
    >
      {children}
    </Link>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const root = useRef(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const { plans, annualSaveLabel } = usePlanPrices();
  const accountDeleted = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('account') === 'deleted';

  useEffect(() => {
    if (!hasAuthRedirectParams()) return;
    navigate(`/auth/callback${window.location.search}${window.location.hash}`, { replace: true });
  }, [navigate]);

  useEffect(() => {
    const prev = document.title;
    document.title = PAGE_TITLE;
    const id = 'cv-caveat-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap';
      document.head.appendChild(link);
    }
    return () => { document.title = prev || 'ChangeView'; };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const reveal = (node) => {
      node.classList.add('in');
      node.querySelectorAll('.bar').forEach((b, i) => {
        b.style.left = `${b.dataset.l}%`;
        setTimeout(() => { b.style.width = `${b.dataset.w}%`; }, 300 + i * 130);
      });
      node.querySelectorAll('.fill').forEach((f, i) => {
        setTimeout(() => { f.style.width = `${f.dataset.w}%`; }, 300 + i * 160);
      });
    };
    const nodes = el.querySelectorAll('.rv');
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach(reveal);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        reveal(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const soloPrice = priceAmount(plans, 'solo', 'monthly');
  const smallPrice = priceAmount(plans, 'small', billingCycle);
  const pricePer = pricePeriodLabel(billingCycle);

  return (
    <div className="cv-home" ref={root}>
      {accountDeleted ? (
        <div className="notice">Your account has been deleted. Billing is cancelled and all data was removed.</div>
      ) : null}

      <nav>
        <div className="w">
          <Link className="brand" to="/">
            <Mark variant="full" style={{ width: 38, height: 30, display: 'block' }} />
            <span><b>Change</b>View</span>
          </Link>
          <div className="navlinks links">
            <a href="#see">How we help</a>
            <a href="#services">Services</a>
            <a href="#partners">Partners</a>
            <Link to="/blog">Resources</Link>
            <Link className="signin" to="/login">Sign in</Link>
            <a className="pill" href="#talk" style={{ padding: '10px 18px', fontSize: 14 }}>Talk to us</a>
          </div>
        </div>
      </nav>

      
      <header className="hero">
        <span className="dot" style={{width:'14px',height:'14px',background:'var(--red)',left:'22%',top:'40px'}} />
        <span className="dot" style={{width:'26px',height:'26px',background:'#c9dcc4',left:'14%',top:'150px'}} />
        <span className="dot" style={{width:'18px',height:'18px',background:'var(--pink)',right:'20%',top:'140px'}} />
        <svg className="doodle float" style={{left:'10%',top:'30px'}} width="70" height="60" viewBox="0 0 70 60" fill="none" stroke="#1a2240" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 30 L64 6 L44 54 L32 36 Z"/><path d="M32 36 L64 6"/></svg>
        <svg className="doodle" style={{right:'24%',top:'20px'}} width="40" height="30" viewBox="0 0 40 30" fill="none" stroke="#1a2240" strokeWidth="2" strokeLinecap="round"><path d="M4 22 L14 6"/><path d="M18 26 L32 10"/><path d="M26 28 L38 20"/></svg>
        <div className="hand note1">Six changes.<br />Zero burnout.</div>
        <div className="hand note2" style={{color:'var(--blue)'}}>your people<br />come with you ↓</div>
      
        <div className="w">
          <h1 className="rv">Go-live day. Everyone's ready. Nobody's burnt out.</h1>
          <p className="rv d1">That's what getting change done feels like. A change lead in your business and every program in one view, so the new system, the restructure and the move all land, and stay landed.</p>
          <div className="rv d2" style={{display:'flex',gap:'10px',justifyContent:'center',flexWrap:'wrap'}}>
            <a className="pill" href="#talk">Book an impact sprint →</a>
            <a className="pill ghost" href="#see" style={{padding:'13px 22px',fontSize:'15px'}}>See how it works</a>
          </div>
      
          <div className="frame rv d2">
            <div className="screen">
              <div className="side">
                <div style={{fontWeight:'700',fontSize:'13px',margin:'0 0 12px 8px'}}>Acme Group</div>
                <div className="it on"><i style={{background:'var(--blue)'}}></i>Portfolio</div>
                <div className="it"><i style={{background:'var(--navy)'}}></i>Finance system</div>
                <div className="it"><i style={{background:'var(--red)'}}></i>Restructure</div>
                <div className="it"><i style={{background:'#7180d6'}}></i>Office move</div>
                <div className="it"><i style={{background:'#9fc79a'}}></i>AI tools</div>
                <div className="it"><i style={{background:'#e8a87c'}}></i>New CRM</div>
                <div className="it"><i style={{background:'#c4a6e0'}}></i>Policy update</div>
              </div>
              <div className="main">
                <h3>Good morning, Sarah</h3>
                <div className="s">Here's where every change stands this week.</div>
                <div className="kp">
                  <div style={{background:'var(--sky)'}}><span>Programs</span><b>6</b><span>2 need attention</span></div>
                  <div style={{background:'var(--pink)'}}><span>People impacted</span><b>412</b><span>across 5 teams</span></div>
                  <div style={{background:'var(--mint)'}}><span>Avg readiness</span><b>71%</b><span>up 8% this month</span></div>
                </div>
                <div className="mini-g">
                  <div className="r"><span>Finance system</span><div className="t"><div className="b" style={{left:'0',width:'58%',background:'var(--navy)'}}></div></div></div>
                  <div className="r"><span>Restructure</span><div className="t"><div className="b" style={{left:'25%',width:'34%',background:'var(--red)'}}></div></div></div>
                  <div className="r"><span>Office move</span><div className="t"><div className="b" style={{left:'33%',width:'25%',background:'#7180d6'}}></div></div></div>
                  <div className="r"><span>AI tools</span><div className="t"><div className="b" style={{left:'17%',width:'50%',background:'#9fc79a'}}></div></div></div>
                  <div className="r"><span>New CRM</span><div className="t"><div className="b" style={{left:'58%',width:'33%',background:'#e8a87c'}}></div></div></div>
                </div>
              </div>
            </div>
          </div>
          <div className="base"></div>
        </div>
      </header>
      
      <div className="strip w rv">
        <small>The changes we manage</small>
        <div className="chips"><span>System rollouts</span><span>Restructures</span><span>Office moves</span><span>AI adoption</span><span>Mergers</span><span>Policy change</span><span>New ways of working</span></div>
      </div>
      
      <div className="w" id="see">
        
        <div className="row">
          <div className="txt rv">
            <h2>See every change at once</h2>
            <p className="sub">Most businesses manage change one project at a time. We map them all on one timeline, so you can see where they collide before your people feel it.</p>
            <a className="pill ghost" href="#services">How we plan it</a>
          </div>
          <div className="card rv d1" id="gantt">
            <h4>Change portfolio · 2027 <span>6 programs</span></h4>
            <div className="lane"><b>Finance system</b><div className="track"><div className="bar" data-l="0" data-w="58" style={{background:'var(--sky)',color:'var(--navy)'}}>Finance, Ops</div><div className="clash" style={{left:'24%',width:'28%'}}></div></div></div>
            <div className="lane"><b>Restructure</b><div className="track"><div className="bar" data-l="25" data-w="34" style={{background:'#fbd4cf',color:'#a3271d'}}>All teams</div></div></div>
            <div className="lane"><b>Office move</b><div className="track"><div className="bar" data-l="33" data-w="25" style={{background:'var(--lilac)',color:'#4b3a78'}}>Everyone</div></div></div>
            <div className="lane"><b>AI tools</b><div className="track"><div className="bar" data-l="17" data-w="50" style={{background:'var(--mint)',color:'#2f6b40'}}>Sales, Finance</div></div></div>
            <div className="lane"><b>New CRM</b><div className="track"><div className="bar" data-l="58" data-w="33" style={{background:'var(--peach)',color:'#8a4a1f'}}>Sales</div></div></div>
            <div className="lane"><b>Policy update</b><div className="track"><div className="bar" data-l="8" data-w="17" style={{background:'var(--butter)',color:'#7a6210'}}>Leaders</div></div></div>
            <div className="hand" style={{color:'var(--red)',fontSize:'22px',marginTop:'10px'}}>↑ 4 changes hit Finance in April</div>
          </div>
        </div>
      
        
        <div className="row flip">
          <div className="card rv" id="loads">
            <h4>Change load by team <span>This quarter</span></h4>
            <div className="load"><div className="top"><span>Finance</span><span className="warn">Overloaded · 4 changes</span></div><div className="tr"><div className="fill" data-w="94" style={{background:'var(--red)'}}></div></div></div>
            <div className="load"><div className="top"><span>Operations</span><span style={{fontSize:'12px',color:'var(--muted)'}}>3 changes</span></div><div className="tr"><div className="fill" data-w="72" style={{background:'#f2a08a'}}></div></div></div>
            <div className="load"><div className="top"><span>Sales</span><span style={{fontSize:'12px',color:'var(--muted)'}}>3 changes</span></div><div className="tr"><div className="fill" data-w="64" style={{background:'#f2a08a'}}></div></div></div>
            <div className="load"><div className="top"><span>Leadership</span><span style={{fontSize:'12px',color:'var(--muted)'}}>2 changes</span></div><div className="tr"><div className="fill" data-w="38" style={{background:'var(--blue)'}}></div></div></div>
          </div>
          <div className="txt rv d1">
            <h2>Know which teams are close to breaking</h2>
            <p className="sub">Change fatigue is real. We track the load on every team, then move dates, share the work or add support before it turns into resistance.</p>
            <a className="pill ghost" href="#services">See our services</a>
          </div>
        </div>
      
        
        <div className="row">
          <div className="txt rv">
            <h2>A real person, inside your business</h2>
            <p className="sub">Your change lead runs the sessions, writes the comms, builds the training and talks to the people who are worried. Software can't do that part.</p>
            <a className="pill ghost" href="#talk">Meet your change lead</a>
          </div>
          <div className="rv d1" style={{position:'relative'}}>
            <div className="photo"></div>
            <div className="tagnote float" style={{left:'-14px',bottom:'26px'}}><b>Stakeholder session</b>Finance team · week 2</div>
            <div className="tagnote" style={{right:'-10px',top:'22px',background:'var(--mint)'}}><b>Readiness up 12%</b>after this week</div>
            <div className="hand" style={{position:'absolute',right:'10px',bottom:'-36px',fontSize:'24px',transform:'rotate(-4deg)'}}>people first, always</div>
          </div>
        </div>
      
        
        <div className="row flip">
          <div className="card rv">
            <h4>Go-live readiness · Finance system <span>6 of 8</span></h4>
            <div className="ck"><i className="y">✓</i>Impact assessment signed off</div>
            <div className="ck"><i className="y">✓</i>Leaders briefed</div>
            <div className="ck"><i className="y">✓</i>Comms plan live</div>
            <div className="ck"><i className="y">✓</i>Super users trained</div>
            <div className="ck"><i className="y">✓</i>FAQs published</div>
            <div className="ck"><i className="y">✓</i>Resistance plan for Ops</div>
            <div className="ck"><i></i>All staff trained</div>
            <div className="ck"><i></i>Day one support rostered</div>
          </div>
          <div className="txt rv d1">
            <h2>Readiness you can actually see</h2>
            <p className="sub">No more waiting for the monthly deck. Your leaders check the same live view your change lead works from, for every program.</p>
            <a className="pill ghost" href="#talk">Ask for a walkthrough</a>
          </div>
        </div>
      </div>
      
      <section className="svc" id="services"><div className="w">
        <h2 className="rv">Start with one change. Grow to all of them.</h2>
        <p className="sub rv d1" style={{margin:'12px auto 0'}}>Every engagement includes the ChangeView platform for your whole team.</p>
        <div className="tiers">
          <div className="tier rv" style={{background:'var(--sky)'}}>
            <h3>Impact Sprint</h3><div className="term">2 to 4 weeks · fixed fee</div>
            <p>For a change that's coming and you're not sure how hard it will land.</p>
            <ul><li>Stakeholder map</li><li>Impact assessment</li><li>Team heat map</li><li>A clear plan for what's next</li></ul>
            <a className="pill" href="#talk">Book a sprint</a>
          </div>
          <div className="tier rv d1" style={{background:'var(--pink)'}}>
            <h3>Program Delivery</h3><div className="term">Monthly · per program</div>
            <p>We run the people side of one program, from kick-off to go-live and beyond.</p>
            <ul><li>Dedicated change lead</li><li>Comms and training</li><li>Resistance management</li><li>Fortnightly status reports</li></ul>
            <a className="pill" href="#talk">Start a program</a>
          </div>
          <div className="tier rv d2" style={{background:'var(--mint)'}}>
            <h3>Portfolio</h3><div className="term">Ongoing · every change</div>
            <p>For businesses running several changes at once and worried about overload.</p>
            <ul><li>A change lead per program</li><li>One view across all changes</li><li>Change load by team</li><li>Executive reporting</li></ul>
            <a className="pill" href="#talk">Talk portfolio</a>
          </div>
        </div>
      </div></section>
      
      <section className="how"><div className="w">
        <h2 className="rv">From "we're changing" to "it stuck"</h2>
        <div className="steps">
          <div className="step rv"><div className="ic">👂</div><h4>Listen</h4><p>We meet the people driving each change and the people living it.</p></div>
          <div className="step rv d1"><div className="ic">🗺️</div><h4>Map</h4><p>Every program, team and impact on one platform in two weeks.</p></div>
          <div className="step rv d2"><div className="ic">🤝</div><h4>Deliver</h4><p>Comms, training and support, adjusted as readiness moves.</p></div>
          <div className="step rv d3"><div className="ic">🌱</div><h4>Embed</h4><p>We stay until it's how you work, then hand over the record.</p></div>
        </div>
      </div></section>
      
      <div className="w part" id="partners">
        <div className="rv">
          <h2>Change managers: do the work you love. We'll bring it to you.</h2>
          <p className="sub">Independent change managers deliver ChangeView programs on our platform, under our name. You focus on the people. We find the work and handle the tools.</p>
          <a className="pill" href="#talk">Become a delivery partner</a>
        </div>
        <div className="pcards">
          <div className="pc rv" style={{background:'var(--peach)'}}><div className="hand">Work comes to you</div><p>Programs matched to your experience.</p></div>
          <div className="pc ph rv d1"></div>
          <div className="pc rv d1" style={{background:'var(--lilac)'}}><div className="hand">Tools included</div><p>The full platform, templates and AI comms drafting.</p></div>
          <div className="pc rv d2" style={{background:'var(--butter)'}}><div className="hand">No chasing</div><p>No hunting for clients or invoices. Just the work.</p></div>
        </div>
      </div>
      
      <section className="final rv" id="talk">
        <span className="dot" style={{width:'22px',height:'22px',background:'var(--red)',left:'8%',top:'30px'}} />
        <span className="dot" style={{width:'34px',height:'34px',background:'#c9dcc4',right:'9%',bottom:'40px'}} />
        <span className="dot" style={{width:'16px',height:'16px',background:'var(--pink)',right:'18%',top:'40px'}} />
        <div className="hand" style={{fontSize:'26px',color:'var(--blue)',marginBottom:'10px'}}>ready when you are</div>
        <h2>Picture the day it's all done, and it stuck.</h2>
        <p>Start with a two to four week impact sprint. You'll see every change, who it lands on, and the path to finished.</p>
        <a className="pill" href="/contact">Book an impact sprint →</a>
      </section>
      

      <section className="plat" id="platform">
        <div className="w">
          <h2 className="rv">Prefer to run it yourself?</h2>
          <p className="sub rv d1" style={{ margin: '12px auto 0' }}>Use the ChangeView platform on its own. 1-week free trial. Card required, charged only when the trial ends.</p>
          <div className="ptiers">
            <div className="pt rv">
              <h3>Single Project</h3>
              <div className="price">${formatUsdAmount(soloPrice)} <span>/ mo</span></div>
              <p>2 users, 1 workspace. For a consultant running one client rollout. Monthly billing only.</p>
              <PlanCta tier="solo" className="pill ghost">Start free trial</PlanCta>
            </div>
            <div className="pt pop rv d1">
              <h3>Multiple Projects</h3>
              <div className="toggle" role="group" aria-label="Billing cycle">
                <button type="button" className={billingCycle === 'monthly' ? 'on' : ''} aria-pressed={billingCycle === 'monthly'} onClick={() => setBillingCycle('monthly')}>Monthly</button>
                <button type="button" className={billingCycle === 'annual' ? 'on' : ''} aria-pressed={billingCycle === 'annual'} onClick={() => setBillingCycle('annual')}>Annual</button>
              </div>
              <div className="price">${formatUsdAmount(smallPrice)} <span>{pricePer}</span></div>
              {billingCycle === 'annual' ? <div className="save">{annualSaveLabel}</div> : null}
              <p>5 users, unlimited workspaces. For teams running change across several clients or departments.</p>
              <PlanCta tier="small" billingCycle={billingCycle} className="pill">Start free trial</PlanCta>
            </div>
            <div className="pt rv d2">
              <h3>Enterprise</h3>
              <div className="price">Custom</div>
              <p>Unlimited users and workspaces. We set you up and onboard your team.</p>
              <Link className="pill ghost" to="/contact">Contact us</Link>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <div className="w">
          <div>© ChangeView · a Blackhand Technologies product</div>
          <div className="cols">
            <Link to="/about">About</Link>
            <Link to="/blog">Resources</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
          <div style={{ width: '100%', fontSize: 11 }}>Photos: Unsplash (wocintechchat)</div>
        </div>
      </footer>
    </div>
  );
}
