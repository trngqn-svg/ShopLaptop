const YEAR = new Date().getFullYear()

// Sample store details: placeholder contact info, replace with the real shop's before launch.
export function Footer() {
  return (
    <footer className="border-t border-border bg-surface text-sm text-ink-muted">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
        <section aria-labelledby="footer-about">
          <h2 id="footer-about" className="mb-2 font-semibold text-ink">
            Laptopia
          </h2>
          <p>Genuine laptops with official warranty and fast nationwide delivery.</p>
        </section>
        <section aria-labelledby="footer-contact">
          <h2 id="footer-contact" className="mb-2 font-semibold text-ink">
            Contact
          </h2>
          <address className="space-y-1 not-italic">
            <p>123 Nguyen Hue Street, District 1, Ho Chi Minh City</p>
            <p>
              Hotline: <a href="tel:+842812345678" className="hover:text-primary">028 1234 5678</a>
            </p>
            <p>
              Email:{' '}
              <a href="mailto:support@laptopia.example" className="hover:text-primary">
                support@laptopia.example
              </a>
            </p>
          </address>
        </section>
        <section aria-labelledby="footer-hours">
          <h2 id="footer-hours" className="mb-2 font-semibold text-ink">
            Opening hours
          </h2>
          <p>Mon – Sat: 8:30 – 21:30</p>
          <p>Sunday: 9:00 – 18:00</p>
        </section>
      </div>
      <p className="border-t border-border py-4 text-center">© {YEAR} Laptopia. All rights reserved.</p>
    </footer>
  )
}
