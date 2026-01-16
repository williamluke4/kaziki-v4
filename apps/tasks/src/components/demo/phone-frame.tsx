interface PhoneFrameProps {
  children: React.ReactNode
}

export function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div className="relative">
      {/* Outer bezel - dark gray */}
      <div className="bg-gray-800 rounded-[2rem] p-2 shadow-2xl">
        {/* Inner screen area */}
        <div className="bg-white rounded-[1.5rem] overflow-hidden">
          {/* Screen content */}
          <div className="h-[680px] w-[320px] overflow-hidden flex flex-col">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
