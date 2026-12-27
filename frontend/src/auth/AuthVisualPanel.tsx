export function AuthVisualPanel({ registration }: { registration: boolean }) {
  return (
    <aside className="relative hidden min-w-0 items-center overflow-hidden bg-primary-hover text-white lg:grid">
      <div className="relative mx-auto grid w-full max-w-lg gap-8 px-10 py-12 xl:px-14">
        <svg viewBox="0 0 420 320" className="w-full" aria-hidden="true" focusable="false">
          <defs>
            <pattern id="interview-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0H0V24" fill="none" stroke="var(--primary-light)" strokeOpacity=".16" />
            </pattern>
            <clipPath id="interview-portrait">
              <rect x="38" y="77" width="224" height="157" rx="8" />
            </clipPath>
          </defs>
          <rect x="2" y="4" width="416" height="310" rx="32" fill="url(#interview-grid)" />
          <circle cx="210" cy="154" r="141" fill="var(--secondary)" opacity=".18" />
          <circle cx="210" cy="154" r="141" fill="none" stroke="var(--primary-light)" strokeOpacity=".24" />
          <rect x="23" y="45" width="375" height="232" rx="12" fill="var(--foreground)" opacity=".23" />
          <rect x="20" y="38" width="376" height="232" rx="12" fill="var(--card)" />
          <path d="M20 63h376" stroke="var(--border)" />
          <g fill="var(--secondary)">
            <circle cx="39" cy="51" r="3" /><circle cx="50" cy="51" r="3" /><circle cx="61" cy="51" r="3" />
          </g>
          <g clipPath="url(#interview-portrait)">
            <rect x="38" y="77" width="224" height="157" fill="var(--primary-light)" />
            <path d="M56 100h56v91H56z" fill="var(--card)" opacity=".7" />
            <path d="M84 100v91m-28-47h56" stroke="var(--border)" />
            <path d="M220 184v-43m0 26c-16-5-20-15-16-24 12 2 15 10 16 24m0 5c15-5 20-15 17-24-10 2-15 9-17 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
            <path d="M212 182h16l-3 17h-10z" fill="var(--secondary)" />
            <path d="M93 236c3-26 13-40 45-46h27c33 8 43 22 47 46z" fill="var(--primary-hover)" />
            <path d="M140 177h25v18l-12 11-13-11z" fill="#ba876b" />
            <path d="M125 143c0-20 10-29 28-29 17 0 27 12 27 27l-4 21c-4 16-15 23-23 23s-20-7-24-22z" fill="#d7a185" />
            <path d="M126 153c-9-16-4-36 9-43 12-8 32-6 39 5 9 1 11 13 6 28l-5 8-3-18c-14 1-23-2-32-9-2 11-5 17-13 23z" fill="var(--foreground)" />
            <path d="M141 151h4m15 0h4" stroke="var(--foreground)" strokeWidth="2" strokeLinecap="round" />
            <path d="M149 169c3 2 6 2 9 0" fill="none" stroke="#8c5142" strokeWidth="1.7" strokeLinecap="round" />
            <path d="m139 190 14 16-9 12-12-23m34-5-13 16 9 12 12-23" fill="var(--card)" />
          </g>
          <rect x="274" y="77" width="104" height="76" rx="8" fill="var(--primary-light)" />
          <circle cx="326" cy="115" r="21" fill="var(--secondary)" opacity=".32" />
          <circle cx="326" cy="109" r="8" fill="var(--primary-hover)" />
          <path d="M311 128c1-8 7-12 15-12s14 4 15 12" fill="var(--primary-hover)" />
          <rect x="274" y="162" width="104" height="72" rx="8" fill="var(--background)" stroke="var(--border)" />
          <rect x="286" y="176" width="36" height="4" rx="2" fill="var(--secondary)" />
          <path d="M286 191h73m-73 10h59m-59 10h64" stroke="var(--border)" strokeWidth="4" strokeLinecap="round" />
          <path d="M47 251h27" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
          <path d="M85 251h16" stroke="var(--border)" strokeWidth="4" strokeLinecap="round" />
          <rect x="288" y="247" width="72" height="7" rx="3.5" fill="var(--primary-light)" />
          <path d="M28 292h71m231 0h50" stroke="var(--primary-light)" strokeOpacity=".4" strokeLinecap="round" />
        </svg>
        <div className="grid gap-4">
          <p className="max-w-sm text-4xl font-semibold leading-tight tracking-tight xl:text-[2.75rem]">
            {registration ? 'Kariyer yolculuğun bugün başlıyor.' : 'Kariyerine güvenle hazırlan.'}
          </p>
          <p className="max-w-sm leading-relaxed text-primary-light">
            {registration
              ? 'Mülakat becerilerini geliştir ve bir sonraki görüşmene daha hazırlıklı ol.'
              : 'Gerçekçi mülakat deneyimleriyle pratik yap, geri bildirim al ve kendini geliştir.'}
          </p>
        </div>
      </div>
    </aside>
  )
}
