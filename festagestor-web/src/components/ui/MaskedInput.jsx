import { IMaskInput } from "react-imask";

/**
 * Máscaras reutilizáveis da aplicação.
 * Telefone aceita fixo (8 dígitos) e celular (9 dígitos) automaticamente.
 */
export const MASCARAS = {
  cpf: "000.000.000-00",
  telefone: [{ mask: "(00) 0000-0000" }, { mask: "(00) 00000-0000" }],
  cep: "00000-000",
};

const classesBase =
  "h-10 w-full rounded-md border border-input bg-surface px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Input genérico com máscara visual.
 * Pensado para uso com o Controller do React Hook Form:
 * <Controller render={({ field }) => <MaskedInput mask={MASCARAS.cpf} {...field} />} />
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
