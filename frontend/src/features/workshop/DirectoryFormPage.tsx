import { useEffect } from 'react';
import { Alert, Button, Paper, Stack, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FormMobileField,
  FormPasswordField,
  FormSelectField,
  FormTextField,
} from '../../components/common/FormFields';
import { SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useWorkshopText } from '../../i18n/workshop';
import { getApiErrorMessage } from '../../services/api';
import { workshopApi } from '../../services/garageApi';
import { VALIDATION_RULES } from '../../types';

type DirectoryFormValues = {
  kind: 'CUSTOMER' | 'MECHANIC';
  name: string;
  mobile: string;
  username: string;
  password: string;
  specialization: string;
  address: string;
  assignedMechanicId: string;
  active: string;
};

const DEFAULT_VALUES: DirectoryFormValues = {
  kind: 'CUSTOMER',
  name: '',
  mobile: '',
  username: '',
  password: '',
  specialization: '',
  address: '',
  assignedMechanicId: '',
  active: 'true',
};

export default function DirectoryFormPage() {
  const { id, kind } = useParams();
  const editing = Boolean(id);
  const w = useWorkshopText();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const directoryQuery = useQuery({
    queryKey: ['directory'],
    queryFn: workshopApi.listDirectory,
    enabled: editing,
  });

  const mechanicsQuery = useQuery({
    queryKey: ['mechanics'],
    queryFn: workshopApi.listMechanics,
  });

  const { control, handleSubmit, reset, watch } = useForm<DirectoryFormValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
  });

  const selectedKind = watch('kind');

  useEffect(() => {
    if (!editing || !directoryQuery.data) return;
    const match = directoryQuery.data.find((x) => x.id === id && x.kind === kind);
    if (!match) return;
    reset({
      kind: match.kind,
      name: match.name,
      mobile: match.mobile,
      username: match.username || '',
      password: '',
      specialization: match.specialization,
      address: match.address,
      assignedMechanicId: match.assigned_mechanic_id || '',
      active: String(match.active),
    });
  }, [directoryQuery.data, editing, id, kind, reset]);

  const saveMutation = useMutation({
    mutationFn: async (values: DirectoryFormValues) => {
      const mechanicId = values.assignedMechanicId
        ? Number(values.assignedMechanicId)
        : null;

      if (!editing) {
        return workshopApi.addDirectoryUser({
          kind: values.kind,
          name: values.name.trim(),
          mobile: values.mobile.trim(),
          address: values.address.trim(),
          specialization: values.specialization.trim(),
          ...(values.kind === 'CUSTOMER'
            ? { assignedMechanicId: mechanicId }
            : {
                username: values.username.trim(),
                password: values.password,
              }),
        });
      }

      if (kind === 'MECHANIC') {
        return workshopApi.updateMechanic(id!, {
          fullName: values.name.trim(),
          mobile: values.mobile.trim(),
          username: values.username.trim(),
          specialization: values.specialization.trim(),
          isActive: values.active === 'true',
        });
      }

      return workshopApi.updateDirectoryCustomer(id!, {
        name: values.name.trim(),
        mobile: values.mobile.trim(),
        address: values.address.trim(),
        assignedMechanicId: mechanicId,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['directory'] }),
        queryClient.invalidateQueries({ queryKey: ['mechanics'] }),
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
      ]);
      navigate('/users');
    },
  });

  const activeMechanics = (mechanicsQuery.data ?? []).filter((m) => m.is_active);
  const mechanicOptions = activeMechanics.map((m) => ({
    value: m.user_id,
    label: `${m.full_name} (${m.mobile})`,
  }));

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 760 }}>
      <Button component={Link} to="/users" sx={{ alignSelf: 'flex-start' }}>
        {'← '}
        {w('userDirectory')}
      </Button>
      <Typography variant="h2">{w(editing ? 'edit' : 'addUser')}</Typography>

      <Paper
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => {
          saveMutation.reset();
          saveMutation.mutate(values);
        })}
        sx={{ p: { xs: 2.5, md: 4 }, border: '1px solid #dce3e7' }}
      >
        <Stack spacing={2.25}>
          <FormSelectField
            name="kind"
            control={control}
            label={w('kind')}
            disabled={editing}
            options={[
              { value: 'CUSTOMER', label: t('customer') },
              { value: 'MECHANIC', label: w('mechanic') },
            ]}
          />

          <FormTextField
            name="name"
            control={control}
            required
            label={w('fullName')}
            inputProps={{ maxLength: 150 }}
            rules={{
              validate: (value) => {
                const trimmed = value.trim();
                return (
                  (trimmed.length >= 2 && trimmed.length <= 150) ||
                  t('nameRequired')
                );
              },
            }}
          />

          <FormMobileField
            name="mobile"
            control={control}
            label={w('mobile')}
          />

          {selectedKind === 'CUSTOMER' ? (
            <>
              <FormTextField
                name="address"
                control={control}
                label={w('address')}
                inputProps={{ maxLength: 500 }}
              />

              <FormSelectField
                name="assignedMechanicId"
                control={control}
                label={t('assignedMechanic')}
                emptyLabel={t('unassigned')}
                options={mechanicOptions}
              />
            </>
          ) : (
            <>
              <FormTextField
                name="username"
                control={control}
                required
                label={w('username')}
                inputProps={{ maxLength: 60 }}
                rules={{
                  validate: (value) =>
                    VALIDATION_RULES.USERNAME_REGEX.test(value.trim()) ||
                    t('error'),
                }}
              />

              <FormTextField
                name="specialization"
                control={control}
                label={w('specialization')}
                inputProps={{ maxLength: 150 }}
              />

              {!editing && (
                <FormPasswordField
                  name="password"
                  control={control}
                  required
                  label={w('password')}
                  helperText={w('setupInfo')}
                  inputProps={{
                    minLength: VALIDATION_RULES.MIN_PASSWORD_LENGTH,
                    maxLength: 100,
                  }}
                  rules={{
                    validate: (value) =>
                      value.length >= VALIDATION_RULES.MIN_PASSWORD_LENGTH ||
                      w('setupInfo'),
                  }}
                />
              )}

              {editing && (
                <FormSelectField
                  name="active"
                  control={control}
                  label={t('status')}
                  options={[
                    { value: 'true', label: w('active') },
                    { value: 'false', label: w('disabled') },
                  ]}
                />
              )}
            </>
          )}

          {saveMutation.isError && (
            <Alert severity="error">
              {getApiErrorMessage(saveMutation.error, t('error'))}
            </Alert>
          )}

          <SubmitButton loading={saveMutation.isPending} label={w('save')} />
        </Stack>
      </Paper>
    </Stack>
  );
}
