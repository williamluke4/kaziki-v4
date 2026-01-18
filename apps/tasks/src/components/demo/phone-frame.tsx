interface PhoneFrameProps {
  children: React.ReactNode
}

export function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div className="relative">
      {/* Outer bezel - matches dark mode background */}
      <div className="bg-[hsl(222,47%,7%)] rounded-[2rem] p-2 shadow-2xl">
        {/* Inner screen area */}
        <div className="bg-card rounded-[1.5rem] overflow-hidden">
          {/* Screen content */}
          <div className="h-[680px] w-[320px] overflow-hidden flex flex-col">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
