import React, {useId} from 'react'

function Input({
    label,
    className = '',
    type,
    ref,
    ...props
}) {

  const id = useId()
  return (
    <>
      {label && <label htmlFor={id}>{label}</label>}
      <input
       type={type}
       className={`${className} py-1 px-2 rounded-sm`}
       {...props}
       id={id}
       ref={ref}
        />
    </>
  )
}

export default Input
