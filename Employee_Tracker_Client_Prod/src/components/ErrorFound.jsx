import React from 'react'
import Errorimg from "../assets/errorimg.png"

function ErrorFound() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <img
        src={Errorimg}
        alt="404 Page Not Found"
        className="w-full max-w-md sm:max-w-lg md:max-w-xl lg:max-w-2xl px-4"
      />
    </div>
  )
}

export default ErrorFound
