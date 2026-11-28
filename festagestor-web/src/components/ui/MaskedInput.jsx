import { IMaskInput } from "react-imask";

const classesBase =
  "h-10 w-full rounded-md border border-input bg-surface px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Input genérico com máscara visual.
 * Pensado para uso com o Controller do React Hook Form:
 * <Controller render={({ field }) => <MaskedInput mask={MASCARAS.cpf} {...field} />} />
 * (as máscaras prontas ficam em utils/mascaras.js)
 */
export function MaskedInput({
  mask,
  value,
  onChange,
  onBlur,
  name,
  id,
  inputRef,
  ref,
  className = "",
  ...rest
}) {
  return (
    <IMaskInput
      mask={mask}
      value={value ?? ""}
      unmask={false}
      onAccept={(valorMascarado) => onChange?.(valorMascarado)}
      onBlur={onBlur}
      name={name}
      id={id ?? name}
      inputRef={inputRef ?? ref}
      className={`${classesBase} ${className}`}
      {...rest}
    />
  );
}
