import SiteShell from '../components/landing/SiteShell';
import MarkdownBody from '../components/landing/MarkdownBody';

const ABOUT_MD = `# About ChangeView

## Real help, with a system behind it.

ChangeView is a change management service with its own platform. A change lead works inside your business, and every change you're running sits in one live view: the programs, the people affected, the impacts, readiness and the plan to get it done.

## We were the ones stuck in the spreadsheet.

ChangeView wasn't built by a software company that decided change management looked like a good market. It was built by people who spent years running actual change programs, migrations, reorgs and new system rollouts, and hit the same wall every time: the tools didn't exist.

The frameworks were never the problem. ADKAR, Kotter and Prosci hold decades of good thinking on how change is supposed to work. What was missing was somewhere to actually *run* it. A place to scope who's impacted, plan the training and comms around that impact, and track whether people actually adopted the change, not just whether they clicked through a training module.

So we built the platform. Then we noticed something. Most organisations aren't running one change. They're running five or six at once, landing on the same people, and nobody is looking at all of them together.

## Why we became a service too

Software alone doesn't get change done. People do. Someone has to run the sessions, write the comms, sit with the team that's worried and spot when one group is carrying too much.

That's why ChangeView now comes with a change lead. We work inside your business, use the platform to see every change at once, and stay until the change is how you work. You get the person and the system, so you're never carrying it alone.

## Still want to run it yourself?

Independent consultants and in-house change teams can still use the ChangeView platform on its own, with a 1-week free trial. And experienced change managers can deliver ChangeView programs with us as delivery partners.

[Book an impact sprint](/contact?type=sprint) or [become a delivery partner](/contact?type=partner).`;

export default function AboutPage() {
  return (
    <SiteShell title="About ChangeView | Change Management Services and Software">
      <main className="page">
        <div className="wrap narrow">
          <MarkdownBody source={ABOUT_MD} />
        </div>
      </main>
    </SiteShell>
  );
}
