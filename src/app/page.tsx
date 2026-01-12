import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="text-2xl font-bold text-slate-900">Kaziki</div>
        <nav className="flex items-center gap-4">
          <Link href="/login" className="text-slate-600 hover:text-slate-900">
            Log in
          </Link>
          <Button asChild>
            <Link href="/signup">Start free trial</Link>
          </Button>
        </nav>
      </header>

      {/* Hero */}
      <main className="container mx-auto px-4 py-16 md:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
            Task management for teams that just need to get things done
          </h1>
          <p className="text-xl text-slate-600 mb-8">
            Kaziki helps hospitality teams, facilities managers, and small businesses
            manage recurring tasks, track completion, and stay organized — without the complexity.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild>
              <Link href="/signup">Start your 14-day free trial</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#features">See how it works</Link>
            </Button>
          </div>
        </div>

        {/* Features */}
        <section id="features" className="mt-24 grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200">
            <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Zero Friction Login</h3>
            <p className="text-slate-600">
              Your team signs in with a name and PIN. No email address needed.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Recurring Tasks</h3>
            <p className="text-slate-600">
              Set up tasks that repeat daily, weekly, or monthly. Tasks appear automatically on the right days.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Team Departments</h3>
            <p className="text-slate-600">
              Organize your team into departments. Assign tasks to departments so anyone available can complete them.
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Simple Check-off</h3>
            <p className="text-slate-600">
              Staff tap to complete tasks. Managers see who completed what and when. No training required.
            </p>
          </div>
        </section>

        {/* Routines */}
        <section className="mt-24 bg-white rounded-2xl border border-slate-200 p-8 md:p-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
              Routines that adapt to your operations
            </h2>
            <p className="text-slate-600 mb-6">
              Create different routines for different situations — guest stays, maintenance periods, special events.
              Toggle routines on and off to show your team exactly what needs doing right now.
            </p>
            <ul className="space-y-3 text-slate-600">
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Multiple routines can run simultaneously
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Staff only see tasks from active routines
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Switch between operational modes with one tap
              </li>
            </ul>
          </div>
        </section>

        {/* Pricing */}
        <section className="mt-24 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
            Simple, fair pricing
          </h2>
          <p className="text-slate-600 mb-8">
            Pay only for what you use, capped so you never pay too much.
          </p>

          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8">
            <div className="text-4xl font-bold text-slate-900 mb-2">
              KES 200 <span className="text-lg font-normal text-slate-500">/ user / month</span>
            </div>
            <div className="text-slate-600 mb-6">
              Capped at KES 3,000/month (15+ users = same price)
            </div>
            <ul className="space-y-3 text-left text-slate-600 mb-8">
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                14-day free trial
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Unlimited tasks and routines
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Works on any device
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                No setup fees
              </li>
            </ul>
            <Button size="lg" className="w-full" asChild>
              <Link href="/signup">Start free trial</Link>
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 mt-24 border-t border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-slate-600">
            Kaziki - Task management for teams
          </div>
          <div className="flex gap-6 text-slate-500">
            <Link href="/login" className="hover:text-slate-900">Log in</Link>
            <Link href="/signup" className="hover:text-slate-900">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
