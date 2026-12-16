import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personal Data Protection Notice | Housus Real Estate",
  description:
    "How Housus Real Estate collects, uses, discloses, and protects your personal data under Malaysia's Personal Data Protection Act 2010 (PDPA).",
  alternates: { canonical: "/privacy" },
};

const DATA_CATEGORIES = [
  {
    category: "Identity",
    examples: "Full name, NRIC or passport number and copy, nationality, date of birth, gender, photograph",
  },
  {
    category: "Contact",
    examples: "Phone number, WhatsApp, email, residential and correspondence address",
  },
  {
    category: "Property requirements",
    examples: "Budget, preferred locations, property type, purpose (own stay or investment), viewing history",
  },
  {
    category: "Transaction",
    examples:
      "Booking forms, offer letters, tenancy agreements, sale and purchase details, payment and booking-fee records, commission records",
  },
  {
    category: "Financial",
    examples:
      "Income documents, bank statements, employment details and loan eligibility information, where needed for financing or developer requirements",
  },
  {
    category: "Due diligence",
    examples:
      "Source of funds and wealth, beneficial ownership of corporate buyers, politically exposed person and sanctions screening results",
  },
  {
    category: "Eligibility",
    examples: "Bumiputera status or foreign-buyer status, where a developer or state authority requires it",
  },
  {
    category: "Relocation",
    examples: "Visa or residency programme interest, where you ask us to introduce a migration services partner",
  },
  {
    category: "Online and device",
    examples: "IP address, browser and device type, pages visited, cookie identifiers, ad and campaign data, form submissions",
  },
  {
    category: "Communications",
    examples: "Call notes, messages, emails, and recordings of events or viewings where you are told in advance",
  },
  {
    category: "Recruitment",
    examples: "CV, qualifications, REN registration and tag details, references",
  },
];

const RETENTION_RECORDS = [
  { type: "Enquiries with no transaction", period: "24 months after our last contact with you" },
  {
    type: "Transaction, due diligence and commission records",
    period: "At least 7 years after the transaction completes, as required for anti-money laundering and tax records",
  },
  { type: "Marketing list", period: "Until you unsubscribe or withdraw consent" },
  { type: "Recruitment applications that do not proceed", period: "24 months" },
];

export default function PrivacyPage() {
  return (
    <article className="bg-paper pb-20 pt-28 lg:pb-28 lg:pt-36">
      <div className="container-site max-w-3xl">
        <p className="eyebrow text-oxblood">PDPA</p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-ink lg:text-5xl">
          Personal Data Protection Notice
        </h1>
        <p className="mt-3 text-sm text-muted">Effective date: 1 Dec 2026</p>

        <div className="mt-10 space-y-10 text-[15px] leading-relaxed text-ink/90">
          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">1. Who we are and what this notice covers</h2>
            <p>
              This notice explains how Housus Real Estate (Registration No. 202603256757 (003894554-U)), a registered
              estate agency firm (E (3) 2171), collects, uses, discloses and protects your personal data. It is issued
              under the Personal Data Protection Act 2010 (PDPA). In this notice, &ldquo;Housus&rdquo;, &ldquo;we&rdquo;,
              &ldquo;us&rdquo; and &ldquo;our&rdquo; mean Housus Real Estate Sdn. Bhd. and, where stated, its related
              company Housus Holdings Sdn. Bhd.
            </p>
            <p>Our office is at 43-2, Jalan Telawi 3, Bangsar, 59100 Kuala Lumpur.</p>
            <p>This notice applies to anyone whose personal data we process in our real estate business, including:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>buyers, sellers, landlords and tenants, and their representatives</li>
              <li>people who enquire through housus.co, social media, lead forms, WhatsApp, phone or email</li>
              <li>people who attend our project launches, viewings and sales events</li>
              <li>referrers, co-broking agents, developer and business contacts</li>
              <li>candidates applying to join us as real estate negotiators (RENs) or staff</li>
            </ul>
            <p>Our RENs act for Housus when they handle your personal data, and they must follow this notice.</p>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-ink">2. Personal data we collect</h2>
            <p>What we collect depends on how you deal with us. It may include:</p>
            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/60 text-xs uppercase tracking-wider text-muted">
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Examples</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {DATA_CATEGORIES.map((row) => (
                    <tr key={row.category}>
                      <td className="px-4 py-3 align-top font-medium text-ink whitespace-nowrap">{row.category}</td>
                      <td className="px-4 py-3 text-ink/85">{row.examples}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              <strong>Sensitive personal data.</strong> We collect sensitive personal data only where needed and with
              your explicit consent, or where the law allows. This may include information on alleged or proven offences
              arising from anti-money laundering screening. If we ever use biometric data, such as for office access, we
              will ask you separately first.
            </p>
            <p>
              <strong>Other people&apos;s data.</strong> If you give us data about another person, such as a co-buyer,
              spouse, guarantor or tenant, please make sure they have seen this notice and agree to it.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">3. Where we get your personal data</h2>
            <p>
              We collect most of your personal data from you directly, when you fill in a form, message us, attend an
              event or sign a document. We may also receive it from:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>our RENs, referrers and co-broking agents</li>
              <li>property developers, landlords, sellers and their agents</li>
              <li>lawyers, banks, valuers and mortgage brokers involved in your transaction</li>
              <li>
                advertising and lead-generation platforms, such as Meta, Google and property portals, when you submit an
                enquiry there
              </li>
              <li>public sources and screening databases used for due diligence</li>
              <li>cookies and similar technologies on our website (see section 10)</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">4. Why we use your personal data</h2>
            <p>We process your personal data for these purposes:</p>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Responding to your enquiries and arranging viewings, consultations and project briefings.</li>
              <li>Matching you with properties that fit your requirements, including new launches and subsale or rental listings.</li>
              <li>
                Registering your interest, bookings and purchases with developers, and helping prepare booking forms,
                offer letters and tenancy agreements.
              </li>
              <li>Coordinating with lawyers, banks, valuers and other parties to complete your transaction.</li>
              <li>
                Carrying out customer due diligence, screening and record keeping required of estate agents under
                anti-money laundering and counter-terrorism financing laws.
              </li>
              <li>
                Meeting our duties under the Valuers, Appraisers, Estate Agents and Property Managers Act 1981, tax laws
                and other laws, and responding to lawful requests from authorities.
              </li>
              <li>Calculating and paying commissions, issuing receipts and invoices, and keeping accounts.</li>
              <li>Sending you property updates, launch invitations and market news, if you have agreed to receive them (see section 10).</li>
              <li>Running and improving our website, CRM, ads and services, including analytics.</li>
              <li>Introducing you to partners you ask about, such as mortgage, legal, interior or migration services.</li>
              <li>Assessing applications from people who want to join Housus.</li>
              <li>Protecting our legal rights, handling complaints and disputes, and preventing fraud.</li>
            </ol>
            <p>We will ask for your consent before we use your personal data for any purpose not listed here.</p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">5. Do you have to give us your data?</h2>
            <p>
              Personal data marked as required on our forms, and identity and due diligence data needed for a booking,
              purchase or tenancy, is obligatory. If you do not provide it, we may be unable to:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>respond to your enquiry or arrange viewings</li>
              <li>register your booking or interest with a developer, landlord or seller</li>
              <li>complete your transaction, or meet our legal duties for it</li>
            </ul>
            <p>
              All other personal data, including marketing preferences, is voluntary. Withholding it will not stop us from
              serving you.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">6. Who we share your personal data with</h2>
            <p>We share your personal data only as far as each purpose in section 4 needs. The recipients may include:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>property developers, landlords, sellers, buyers, tenants and their agents or representatives</li>
              <li>co-broking estate agents and our RENs</li>
              <li>solicitors, banks and financial institutions, mortgage brokers, valuers and insurers</li>
              <li>related companies in the Housus group</li>
              <li>
                service providers acting for us, such as cloud hosting, CRM, email, messaging, e-signature, payment, IT
                support, advertising and analytics providers
              </li>
              <li>partners you ask us to introduce you to, such as interior design or migration services</li>
              <li>our auditors, accountants, tax agents and legal advisers</li>
              <li>
                regulators and authorities, such as the Board of Valuers, Appraisers, Estate Agents and Property
                Managers, Bank Negara Malaysia, the Inland Revenue Board, the Personal Data Protection Commissioner, the
                police and the courts, where the law requires or allows
              </li>
              <li>
                a buyer or investor in our business, or their advisers, in a merger, acquisition, listing or
                restructuring, subject to confidentiality
              </li>
            </ul>
            <p>
              We do not sell your personal data. Service providers acting for us may use it only on our instructions and
              must protect it.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">7. Transfers outside Malaysia</h2>
            <p>Your personal data may be stored or processed outside Malaysia. This happens when:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                our cloud, CRM, email and messaging providers host data on servers abroad, such as in the United States
              </li>
              <li>
                you are based overseas, for example in Taiwan, Singapore or Hong Kong, and we work with you or your
                representatives there
              </li>
              <li>you ask us to introduce you to partners outside Malaysia</li>
            </ul>
            <p>
              We transfer personal data abroad only where the PDPA allows it. Either the destination has a law
              substantially similar to the PDPA or ensures an adequate level of protection, or another legal basis
              applies, such as your consent or a transfer needed for your transaction. Where possible, we put contractual
              safeguards in place with recipients.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-ink">8. How we protect and keep your personal data</h2>
            <p>
              <strong>Security.</strong> We take practical steps to protect your personal data from loss, misuse,
              unauthorised access, change or disclosure. These include access controls and individual logins for our
              systems, limiting access to people who need it, and confidentiality obligations on our staff, RENs and
              service providers.
            </p>
            <p>
              <strong>Data breaches.</strong> If a personal data breach occurs, we will act promptly to contain it. We
              will notify the Personal Data Protection Commissioner, and you where the breach is likely to cause you
              significant harm, as the PDPA requires.
            </p>
            <p>
              <strong>Retention.</strong> We keep personal data only as long as each purpose needs, or as long as the
              law requires:
            </p>
            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/60 text-xs uppercase tracking-wider text-muted">
                    <th className="px-4 py-3 font-medium">Type of record</th>
                    <th className="px-4 py-3 font-medium">How long we keep it</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {RETENTION_RECORDS.map((row) => (
                    <tr key={row.type}>
                      <td className="px-4 py-3 align-top font-medium text-ink">{row.type}</td>
                      <td className="px-4 py-3 text-ink/85">{row.period}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>After that, we securely delete, destroy or anonymise the data.</p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">9. Your rights</h2>
            <p>Under the PDPA, you may:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Access</strong> the personal data we hold about you and get a copy of it.
              </li>
              <li>
                <strong>Correct</strong> personal data that is inaccurate, incomplete, misleading or out of date.
              </li>
              <li>
                <strong>Withdraw your consent</strong>, in whole or in part, to our processing of your personal data.
              </li>
              <li>
                <strong>Limit processing.</strong> Ask us to stop or limit processing that is likely to cause you
                substantial damage or distress, or to stop direct marketing to you.
              </li>
              <li>
                <strong>Data portability.</strong> Ask us to send your personal data to another data controller, where
                technically feasible.
              </li>
            </ul>
            <p>
              To make a request, write to us using the details in section 11. We may need to verify your identity first.
              We will respond within 21 days, as the PDPA requires. We may charge the fee allowed by the regulations for
              access requests.
            </p>
            <p>
              We may refuse a request where the PDPA allows, for example where we must keep records by law. If we
              refuse, we will tell you why.
            </p>
            <p>
              If you withdraw consent or limit processing, we may be unable to continue some services, such as an ongoing
              booking or transaction. We will tell you what that means for you before we act on it.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">10. Marketing, cookies, CCTV and photos</h2>
            <p>
              <strong>Marketing.</strong> With your consent, we may send you property listings, launch invitations and
              market updates by WhatsApp, SMS, email or phone. You can opt out at any time by replying &ldquo;STOP&rdquo;,
              using the unsubscribe link, or contacting us. Opting out does not affect messages about a transaction in
              progress.
            </p>
            <p>
              <strong>Cookies and analytics.</strong> Our website uses cookies and similar technologies to make the site
              work, to understand how visitors use it, and to measure and target our advertising. These may include
              analytics and advertising tools such as Google Analytics and the Meta Pixel. You can block or delete
              cookies in your browser settings, though some parts of the site may then not work properly.
            </p>
            <p>
              <strong>CCTV, photos and video.</strong> Our office and some events may use CCTV for security. We may take
              photos and videos at launches and events for marketing. We will tell you at the event, and you may ask not
              to be featured. We will get your consent before publishing images that identify you as a client, such as
              handover or testimonial posts.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-ink">11. Contact us and our Data Protection Officer</h2>
            <p>For requests, questions or complaints about your personal data, contact our Data Protection Officer:</p>
            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full border-collapse text-left text-sm">
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="w-48 px-4 py-3 font-medium text-ink">Data Protection Officer</td>
                    <td className="px-4 py-3 text-ink/85">TBC</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-ink">Email</td>
                    <td className="px-4 py-3 text-ink/85">
                      <a href="mailto:support@housus.co" className="underline hover:text-oxblood">
                        support@housus.co
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-ink">Phone</td>
                    <td className="px-4 py-3 text-ink/85">
                      <a href="tel:+60377708861" className="underline hover:text-oxblood">
                        +603-7770 8861
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-ink">Address</td>
                    <td className="px-4 py-3 text-ink/85">
                      Housus Real Estate, 43-2, Jalan Telawi 3, Bangsar, 59100 Kuala Lumpur
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              If you are not satisfied with our response, you may complain to the Personal Data Protection Commissioner
              of Malaysia.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">12. Changes, language and your consent</h2>
            <p>
              <strong>Changes.</strong> We may update this notice from time to time. The latest version will always be on
              housus.co with its effective date. We will tell you directly about material changes.
            </p>
            <p>
              <strong>Language.</strong> This notice is available in English and Bahasa Malaysia. If the two versions
              differ, the English version prevails.
            </p>
            <p>
              <strong>Your consent.</strong> By giving us your personal data, submitting an enquiry, or continuing to
              deal with us after reading this notice, you consent to the processing of your personal data as described
              here. Where the PDPA requires explicit consent, such as for sensitive personal data, we will ask for it
              separately.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
