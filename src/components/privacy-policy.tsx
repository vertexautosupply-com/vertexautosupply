import { ChevronLeftIcon } from 'lucide-react'

const UPDATED = 'July 8, 2026'

/**
 * Plain-language privacy policy. Content is written to accurately reflect what
 * the quote form on this site actually collects and does — if the form fields
 * or backend behavior change, update the "Information we collect" and "How we
 * use it" sections to match.
 */
export function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:px-8">
      <a href="#top" className="mb-8 inline-flex items-center gap-1.5 text-sm text-white/55 transition-colors hover:text-white">
        <ChevronLeftIcon className="size-4" /> Back to Vertex Auto Supply
      </a>

      <h1 className="font-display text-4xl font-extrabold uppercase tracking-wide sm:text-5xl">Privacy Policy</h1>
      <p className="mt-3 text-sm text-white/45">Last updated: {UPDATED}</p>

      <div className="mt-10 space-y-9 text-[15px] font-light leading-relaxed text-white/75 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:tracking-wider [&_h2]:text-white [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_strong]:font-medium [&_strong]:text-white">
        <section>
          <p>
            This Privacy Policy explains how <strong>Vertex Auto Supply</strong> (&ldquo;Vertex,&rdquo; &ldquo;we,&rdquo;
            &ldquo;us&rdquo;) collects, uses, and protects the information you provide when you request a quote or
            otherwise contact us through vertexautosupply.com. We&apos;ve written it in plain language on purpose — if
            anything here is unclear, call us at +1 (332) 250-6823 and we&apos;ll walk you through it.
          </p>
        </section>

        <section>
          <h2>Information we collect</h2>
          <p>When you submit the quote form on this site, we collect only what we need to price your part and call you back:</p>
          <ul>
            <li><strong>Your name</strong></li>
            <li><strong>Your phone number</strong></li>
            <li><strong>Your email address</strong> (optional)</li>
            <li><strong>Vehicle and part details</strong> — the year, make, and model you select, the part you need (engine, transmission, alternator, or starter), and your VIN if you choose to enter one</li>
          </ul>
          <p>
            Our server also automatically records basic technical information with each submission — your IP address
            and browser user-agent — to help prevent spam and abuse. We do not ask for and do not want payment card
            numbers, Social Security numbers, or other sensitive personal data through this form.
          </p>
        </section>

        <section>
          <h2>How we use your information</h2>
          <p>We use the information you give us for one purpose: to respond to your request. Specifically, to —</p>
          <ul>
            <li>prepare an accurate price estimate for the part you asked about;</li>
            <li>contact you by phone or email to confirm exact fitment and finalize your quote or order;</li>
            <li>fulfill, ship, and warranty any order you decide to place; and</li>
            <li>keep a record of our communication with you for customer service.</li>
          </ul>
          <p>We do not use your details for unrelated marketing, and we do not send recurring promotional messages you didn&apos;t ask for.</p>
        </section>

        <section>
          <h2>We do not sell your data</h2>
          <p>
            <strong>Vertex Auto Supply does not sell, rent, or trade your personal information to third parties.</strong>{' '}
            The details you submit are used by our own team to serve you. We share them only with service providers who
            help us operate — for example, a shipping carrier to deliver your part — and only to the extent needed to
            complete your request. Those providers are not permitted to use your information for their own purposes. We
            may also disclose information if required by law or to protect our legal rights.
          </p>
        </section>

        <section>
          <h2>Cookies &amp; advertising</h2>
          <p>
            This site uses minimal cookies needed to function. If you reached us through a Google Ads or other online
            advertising campaign, our advertising partners may set cookies to measure ad performance and conversions.
            You can control cookies through your browser settings; blocking them will not prevent you from using the
            quote form.
          </p>
        </section>

        <section>
          <h2>How long we keep it</h2>
          <p>
            We retain quote and order records for as long as needed to serve you and to meet legal, accounting, and
            warranty obligations. You may ask us to delete your information at any time (see below), and we will do so
            unless we&apos;re required to keep it.
          </p>
        </section>

        <section>
          <h2>How we protect it</h2>
          <p>
            Lead submissions are stored on a secured server and are accessible only to authorized Vertex staff through a
            password-protected admin view. They are never exposed publicly on this website. No method of transmission or
            storage is perfectly secure, but we take reasonable measures to safeguard your information.
          </p>
        </section>

        <section>
          <h2>Your choices &amp; rights</h2>
          <p>You may contact us at any time to —</p>
          <ul>
            <li>ask what information we hold about you;</li>
            <li>correct inaccurate details;</li>
            <li>request deletion of your information; or</li>
            <li>ask us not to contact you further.</li>
          </ul>
          <p>
            Email <a href="mailto:info@vertexautosupply.com" className="text-accent hover:underline">info@vertexautosupply.com</a>{' '}
            or call +1 (332) 250-6823 and we&apos;ll take care of it.
          </p>
        </section>

        <section>
          <h2>Children</h2>
          <p>This site and our services are intended for adults. We do not knowingly collect information from anyone under 18.</p>
        </section>

        <section>
          <h2>Changes to this policy</h2>
          <p>
            We may update this policy from time to time. When we do, we&apos;ll revise the &ldquo;Last updated&rdquo;
            date above. Continued use of the site after changes means you accept the updated policy.
          </p>
        </section>

        <section>
          <h2>Contact us</h2>
          <p>
            Vertex Auto Supply<br />
            200 Bangor Street, Lindenhurst, NY 11757<br />
            78 John Miller Way, Suite 326, Kearny, NJ 07032<br />
            Phone: <a href="tel:+13322506823" className="text-accent hover:underline">+1 (332) 250-6823</a><br />
            Email: <a href="mailto:info@vertexautosupply.com" className="text-accent hover:underline">info@vertexautosupply.com</a>
          </p>
        </section>
      </div>
    </main>
  )
}
