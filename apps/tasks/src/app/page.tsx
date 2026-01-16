import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { headers } from 'next/headers'
import { DemoContainer } from '@/components/demo'

// Main Kaziki landing page (kaziki.app) - shows all products
function KazikiMainLanding() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 h-16 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold text-gray-900">
            Kaziki
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="https://tasks.kaziki.app/login" className="text-slate-600 hover:text-slate-900">
              Log in
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 mb-6 leading-tight">
            Simple tools for<br />
            <span className="text-blue-600">small businesses.</span>
          </h1>
        </div>

        {/* Products */}
        <section className="mt-8 max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Kaziki Tasks */}
            <Link
              href="https://tasks.kaziki.app"
              className="bg-white p-6 rounded-xl border shadow-sm hover:shadow-lg transition-all group"
            >
              <svg className="w-10 h-10 text-blue-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Kaziki Tasks</h3>
              <p className="text-slate-600 mb-4">
                Recurring task management with routines. Group tasks, toggle them on and off, and track completions.
              </p>
              <span className="text-blue-600 font-medium group-hover:underline">
                Learn more →
              </span>
            </Link>

            {/* Kaziki Social */}
            <Link
              href="https://social.kaziki.app"
              className="bg-white p-6 rounded-xl border shadow-sm hover:shadow-lg transition-all group"
            >
              <svg className="w-10 h-10 text-purple-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
              </svg>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Kaziki Social</h3>
              <p className="text-slate-600 mb-4">
                Send a photo, get ready-to-publish posts for Instagram, Facebook, and TikTok — powered by AI.
              </p>
              <span className="text-purple-600 font-medium group-hover:underline">
                Learn more →
              </span>
            </Link>

            {/* Kaziki Gate */}
            <Link
              href="https://gate.kaziki.app"
              className="bg-white p-6 rounded-xl border shadow-sm hover:shadow-lg transition-all group"
            >
              <svg className="w-10 h-10 text-amber-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Kaziki Gate</h3>
              <p className="text-slate-600 mb-4">
                Visitor management and package receiving for properties, estates, and organizations.
              </p>
              <span className="text-amber-600 font-medium group-hover:underline">
                Learn more →
              </span>
            </Link>
          </div>
        </section>

        {/* About */}
        <section className="mt-24 max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Built for small teams</h2>
          <p className="text-slate-600">
            Every Kaziki tool is designed with small businesses in mind. Simple pricing,
            easy setup, and no enterprise complexity. Just the features you need.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 mt-24 border-t border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-slate-600">
            <span className="font-semibold text-gray-900">Kaziki</span>
            <span className="ml-2">— Simple tools for small businesses</span>
          </div>
          <div className="flex gap-6 text-slate-500">
            <Link href="https://tasks.kaziki.app" className="hover:text-slate-900">Tasks</Link>
            <Link href="https://social.kaziki.app" className="hover:text-slate-900">Social</Link>
            <Link href="https://gate.kaziki.app" className="hover:text-slate-900">Gate</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

// Kaziki Tasks landing page (tasks.kaziki.app)
function KazikiTasksLanding() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Header - glass effect */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 h-16 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold">
            <span className="text-gray-900">Kaziki</span>
            <span className="text-blue-600">Tasks</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/login" className="text-slate-600 hover:text-slate-900">
              Log in
            </Link>
            <Button asChild>
              <Link href="/signup">Get started free</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 mb-6 leading-tight">
            Stop chasing staff.<br />
            <span className="text-blue-600">Start running operations.</span>
          </h1>
          <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
            Kaziki gives hospitality teams and facilities managers a simple way to assign recurring tasks,
            track who did what, and switch between operational modes. No training required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" asChild>
              <Link href="/signup">Get started for free</Link>
            </Button>
          </div>
        </div>

        {/* Demo + Features Side by Side */}
        <section className="mt-16 max-w-5xl mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-start justify-center">
            {/* Phone Demo on Left */}
            <div className="shrink-0">
              <DemoContainer />
            </div>

            {/* Features stacked on Right - same width as phone (320px) and same height */}
            <div className="flex flex-col gap-4 lg:h-[696px] justify-between w-full max-w-[320px] lg:w-[320px]">
              <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
                <svg className="w-7 h-7 text-blue-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <h3 className="text-base font-semibold text-slate-900 mb-1">Set it and forget it</h3>
                <p className="text-sm text-slate-600">
                  Daily, weekly, monthly — tasks repeat whenever you need them to.
                </p>
              </div>

              <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
                <svg className="w-7 h-7 text-green-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <h3 className="text-base font-semibold text-slate-900 mb-1">Group tasks into routines</h3>
                <p className="text-sm text-slate-600">
                  Create routines. Toggle them on and off. Staff only see tasks from active routines.
                </p>
              </div>

              <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
                <svg className="w-7 h-7 text-amber-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <h3 className="text-base font-semibold text-slate-900 mb-1">Zero friction login</h3>
                <p className="text-sm text-slate-600">
                  Staff sign in with a name and a PIN. Works on personal devices or a shared tablet.
                </p>
              </div>

              <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
                <svg className="w-7 h-7 text-purple-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <h3 className="text-base font-semibold text-slate-900 mb-1">Works on any device</h3>
                <p className="text-sm text-slate-600">
                  Staff use their phones, or set up a shared tablet.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="mt-24 text-center px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
            Simple, fair pricing
          </h2>
          <p className="text-slate-600 mb-8">
            Pay per user or go unlimited. Both include everything.
          </p>

          <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6 justify-items-center">
            <div className="w-full max-w-[320px] sm:max-w-none bg-white rounded-2xl border shadow-sm p-8 hover:shadow-md transition-shadow">
              <div className="text-sm font-medium text-slate-500 mb-2">Pay as you grow</div>
              <div className="text-4xl font-bold text-slate-900 mb-1">
                KES 200
              </div>
              <div className="text-slate-500 mb-6">per user / month</div>
              <ul className="space-y-3 text-left text-slate-600 mb-8">
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  One organization
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Unlimited tasks
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  14-day free trial
                </li>
              </ul>
              <Button size="lg" className="w-full" asChild>
                <Link href="/signup">Get started free</Link>
              </Button>
            </div>

            <div className="w-full max-w-[320px] sm:max-w-none bg-white rounded-2xl border-2 border-blue-600 shadow-sm p-8 relative hover:shadow-md transition-shadow">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                Most Popular
              </div>
              <div className="text-sm font-medium text-slate-500 mb-2">Unlimited users</div>
              <div className="text-4xl font-bold text-slate-900 mb-1">
                KES 3,000
              </div>
              <div className="text-slate-500 mb-6">per month</div>
              <ul className="space-y-3 text-left text-slate-600 mb-8">
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  One organization
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Unlimited tasks
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  14-day free trial
                </li>
                <li className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Unlimited users
                </li>
              </ul>
              <Button size="lg" className="w-full" asChild>
                <Link href="/signup">Get started free</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 mt-24 border-t border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-slate-600">
            <span className="font-semibold text-gray-900">Kaziki</span>
            <span className="font-semibold text-blue-600">Tasks</span>
            <span className="ml-2">— Task management for teams</span>
          </div>
          <div className="flex gap-6 text-slate-500">
            <Link href="/login" className="hover:text-slate-900">Log in</Link>
            <Link href="/signup" className="hover:text-slate-900">Sign up</Link>
            <Link href="https://kaziki.app" className="hover:text-slate-900">Kaziki</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default async function Home() {
  const headersList = await headers()
  const host = headersList.get('host') || ''

  // Show main landing page for kaziki.app, tasks landing for tasks.kaziki.app
  if (host === 'kaziki.app' || host === 'www.kaziki.app') {
    return <KazikiMainLanding />
  }

  // Default to tasks landing (for tasks.kaziki.app or localhost)
  return <KazikiTasksLanding />
}
