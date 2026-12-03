import { Warning } from "@phosphor-icons/react/ssr";

/** An error under a field or a form: a 16px warning triangle and the message in sentence case. Usage: <FieldError id="x">Wrong password.</FieldError> (point aria-describedby at the id). */
export function FieldError({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <p id={id} role="alert" className={`field-error ${className}`}>
      <Warning size={16} weight="fill" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
