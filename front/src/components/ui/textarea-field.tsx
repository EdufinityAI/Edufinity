import { Label, Text, TextArea, TextField } from "react-aria-components";
import { cx } from "@/utils/cx";

type TextAreaFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  description?: string;
  isDisabled?: boolean;
  rows?: number;
  className?: string;
};

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  description,
  isDisabled,
  rows = 4,
  className,
}: TextAreaFieldProps) {
  return (
    <TextField
      value={value}
      onChange={onChange}
      isDisabled={isDisabled}
      className={cx("flex flex-col gap-1.5", className)}
    >
      <Label className="text-sm font-semibold text-gray-700">{label}</Label>
      <TextArea
        rows={rows}
        placeholder={placeholder}
        className={cx(
          "w-full resize-none rounded-xl border border-gray-300 bg-white px-3.5 py-3 text-md text-gray-900 shadow-xs outline-hidden transition",
          "placeholder:text-gray-400 hover:border-gray-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100",
          "disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500",
        )}
      />
      {description ? (
        <Text slot="description" className="text-sm text-gray-500">
          {description}
        </Text>
      ) : null}
    </TextField>
  );
}
