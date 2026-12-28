import { useState } from 'react';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import {
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
  type TextFieldProps,
} from '@mui/material';
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
  type RegisterOptions,
} from 'react-hook-form';
import { useLanguage } from '../../i18n/LanguageProvider';
import { VALIDATION_RULES } from '../../types';

export interface SelectOption {
  value: string;
  label: string;
}

interface BaseFieldProps<T extends FieldValues> {
  name: FieldPath<T>;
  control: Control<T>;
  label: string;
  rules?: RegisterOptions<T, FieldPath<T>>;
}

export function FormTextField<T extends FieldValues>({
  name,
  control,
  label,
  rules,
  uppercase = false,
  helperText,
  onValueChange,
  ...textFieldProps
}: BaseFieldProps<T> &
  Omit<TextFieldProps, 'name' | 'label' | 'onChange'> & {
    uppercase?: boolean;
    onValueChange?: (value: string) => void;
  }) {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          {...textFieldProps}
          label={label}
          onChange={(event) => {
            const nextValue = uppercase
              ? event.target.value.toUpperCase()
              : event.target.value;
            field.onChange(nextValue);
            onValueChange?.(nextValue);
          }}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
        />
      )}
    />
  );
}

export function FormPasswordField<T extends FieldValues>({
  name,
  control,
  label,
  rules,
  helperText,
  ...textFieldProps
}: BaseFieldProps<T> & Omit<TextFieldProps, 'name' | 'label' | 'type'>) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          {...textFieldProps}
          type={visible ? 'text' : 'password'}
          label={label}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
          InputProps={{
            ...textFieldProps.InputProps,
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  edge="end"
                  onClick={() => setVisible((prev) => !prev)}
                  aria-label={visible ? t('hidePassword') : t('showPassword')}
                >
                  {visible ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      )}
    />
  );
}

export function formatBikePlate(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (clean.length <= 2) return clean;

  const state = clean.slice(0, 2);
  const rto = clean.slice(2, 4);
  const rest = clean.slice(4);

  if (!rest) return `${state} - ${rto}`;

  const match = rest.match(/^([A-Z]{1,3})(\d{1,4})?$/);
  if (match) {
    const series = match[1];
    const num = match[2];
    return num
      ? `${state} - ${rto} - ${series} - ${num}`
      : `${state} - ${rto} - ${series}`;
  }

  return `${state} - ${rto} - ${rest}`;
}

export function FormBikePlateField<T extends FieldValues>({
  name,
  control,
  label,
  rules,
  ...textFieldProps
}: BaseFieldProps<T> & Omit<TextFieldProps, 'name' | 'label' | 'onChange'>) {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          {...textFieldProps}
          label={label}
          placeholder="GJ - 01 - AB - 1234"
          onChange={(event) => {
            field.onChange(formatBikePlate(event.target.value));
          }}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          inputProps={{ maxLength: 20 }}
        />
      )}
    />
  );
}

export function FormMobileField<T extends FieldValues>({
  name,
  control,
  label,
  required = true,
  ...textFieldProps
}: BaseFieldProps<T> & Omit<TextFieldProps, 'name' | 'label' | 'type'>) {
  const { t } = useLanguage();

  return (
    <Controller
      name={name}
      control={control}
      rules={{
        validate: (value) =>
          VALIDATION_RULES.MOBILE_REGEX.test(String(value ?? '').trim()) ||
          t('mobileInvalid'),
      }}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          {...textFieldProps}
          required={required}
          type="tel"
          label={label}
          onChange={(event) => {
            const digitsOnly = event.target.value.replace(/\D/g, '').slice(0, 10);
            field.onChange(digitsOnly);
          }}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          inputProps={{ inputMode: 'numeric', maxLength: 10 }}
        />
      )}
    />
  );
}

export function FormSelectField<T extends FieldValues>({
  name,
  control,
  label,
  options,
  emptyLabel,
  rules,
  helperText,
  ...textFieldProps
}: BaseFieldProps<T> &
  Omit<TextFieldProps, 'name' | 'label' | 'select'> & {
    options: readonly SelectOption[];
    emptyLabel?: string;
  }) {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          {...textFieldProps}
          select
          label={label}
          InputLabelProps={
            emptyLabel ? { shrink: true } : textFieldProps.InputLabelProps
          }
          SelectProps={
            emptyLabel
              ? { displayEmpty: true, ...textFieldProps.SelectProps }
              : textFieldProps.SelectProps
          }
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
        >
          {emptyLabel !== undefined && (
            <MenuItem value="">{emptyLabel}</MenuItem>
          )}
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}
