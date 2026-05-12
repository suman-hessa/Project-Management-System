import React from 'react'

function Button({children,
                 type="Button",
                 bgColor = 'bg-blue-400',
                 textColor = 'text-white',
                 className = '',
                 ...props
                }) {
  return (
      <button 
      className={`${className} ${bgColor} ${textColor} py-1 px-2 rounded-sm`}
      {...props}
      >{children}
      </button>
  )
}

export default Button
