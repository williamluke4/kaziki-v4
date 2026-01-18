'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-foreground mb-4">Error</h1>
            <p className="text-muted-foreground mb-8">Something went wrong</p>
            <button
              onClick={() => reset()}
              className="px-4 py-2 bg-foreground text-background rounded-lg hover:bg-foreground/90"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
