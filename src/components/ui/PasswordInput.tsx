import { useState, type InputHTMLAttributes } from 'react'
import Icon from '../Icon'
import { Input } from './form'

export default function PasswordInput({ invalid, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { invalid?: boolean }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input {...rest} invalid={invalid} type={show ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted transition hover:text-snow"
      >
        <Icon name={show ? 'eye-off' : 'eye'} className="size-[18px]" />
      </button>
    </div>
  )
}
