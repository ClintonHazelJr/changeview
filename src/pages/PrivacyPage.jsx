import SiteShell from '../components/landing/SiteShell';
import MarkdownBody from '../components/landing/MarkdownBody';

const PRIVACY_MD = `# Privacy Policy

**Last updated: December 29, 2026**

This Privacy Policy explains how ChangeView ("we," "us," "our") collects, uses, and protects information when you use our website and application (the "Service") or work with us on a change management engagement.

## 1. Information we collect

**Account information**: name, email address, password (encrypted), and company name when you sign up.

**Billing information**: payment details are collected and processed directly by our payment processor, Stripe. We do not store your full card number on our own servers.

**Usage data**: how you interact with the Service, pages visited, features used, and similar technical data (browser type, IP address, device information).

**Content you provide**: information you or your team enter into the Service, including Initiatives, Impacts, Stakeholders, comments, and any documents you upload.

**Enquiries and sprint requests**: when you contact us or request an impact sprint, we receive the details you choose to send, such as your name, work email, organisation, role, the changes you are running and your key dates. We use these only to respond to you and prepare a proposal.

**Service engagements**: when a ChangeView change lead or delivery partner works with your organisation, they may access your workspace and the information in it, and may collect information through sessions, surveys and interviews with your people. We use it only to deliver the engagement.

## 2. Data you process about your own clients

If you use ChangeView to manage change programs for your own clients or employer, you may enter personal information about people who are not ChangeView account holders themselves, for example, names, departments, titles, or contact details of stakeholders affected by a change program.

**You are responsible for having a lawful basis to collect and store that information**, and for complying with any obligations you have to those individuals (such as notice or consent requirements). ChangeView acts as a data processor for this information, storing and processing it on your instructions, not as the party responsible for the underlying collection.

When we deliver change management services to your organisation, we process the information about your people on your behalf and according to your instructions. Our delivery partners are bound to the same confidentiality and privacy obligations as we are.

## 3. How we use information

We use the information we collect to:

- Provide, maintain, and improve the Service
- Process payments and manage subscriptions
- Send you service-related communications (confirmations, billing notices, product updates)
- Respond to support requests, enquiries and sprint requests
- Deliver change management services you have engaged us for
- Detect and prevent fraud or misuse
- Comply with legal obligations

## 4. Third-party service providers

We use the following third-party services to operate ChangeView, and may share engagement information with our delivery partners when they work on your engagement, each of which processes data on our behalf under their own privacy and security terms:

- **Supabase**: database hosting and authentication
- **Stripe**: payment processing
- **Resend**: transactional email delivery
- **Vercel**: application hosting, and counting visits to our public web pages
- **Apollo.io**: shows us which companies visit our public website (see Section 7)
- **Anthropic**: AI-generated communications drafting (the AI Comms Generator feature)

## 5. Data security

We use industry-standard security practices, including encrypted connections, row-level access controls scoping every customer's data to their own account and workspace, and restricted access to production systems. No system is completely secure, and we cannot guarantee absolute security.

## 6. Data retention

We retain your information for as long as your account is active, plus a limited period afterward to allow for account recovery, unless a longer retention period is required by law. You may request deletion of your account and data at any time (see Section 8).

## 7. Cookies

We use cookies and similar technologies necessary for authentication and basic Service functionality. We do not use cookies for third-party advertising.

**Visitor tracking by Apollo.io.** On our public website we use Apollo.io, a sales tool based in the United States, to see which companies visit and which pages they look at, so we can follow up with them about our services. Apollo may set a cookie, store an anonymous ID in your browser, and use details such as your IP address to work out which company you are visiting from. Apollo handles this information under its own [privacy policy](https://www.apollo.io/privacy-policy). It does not load on our sign-in pages or inside your account.

You can say no when you first visit, or change your mind at any time with the "Visitor tracking" link at the bottom of our website. If you are in the UK or Europe, it does not load unless you say yes.

We count visits to our public pages with Vercel Web Analytics. It does not use cookies. It records the page, the site you came from, your approximate location, and your device and browser type. It does not identify you, and it is not used on the pages inside your account.

## 8. Your rights

Depending on your location, you may have rights to access, correct, export, or delete your personal information. You can manage most of this directly from your account, or contact us at privacy@changeview.app to make a request.

## 9. Children's privacy

ChangeView is a business tool not directed at or intended for use by children. We do not knowingly collect information from anyone under 18.

## 10. International data transfers

Our service providers may process data in countries other than your own. Where required, we rely on appropriate safeguards for such transfers.

## 11. Changes to this policy

We may update this policy from time to time. We'll notify you of material changes by email or through the Service.

## 12. Contact

Questions about this policy: privacy@changeview.app
`;

export default function PrivacyPage() {
  return (
    <SiteShell title="Privacy Policy | ChangeView">
      <main className="page">
        <div className="wrap narrow">
          <MarkdownBody source={PRIVACY_MD} />
        </div>
      </main>
    </SiteShell>
  );
}
