import { useState } from 'react';
import { Search } from '@mui/icons-material';
import { Button, Paper, Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../app/providers/AuthProvider';
import { AddCustomerCard, CustomerTable } from '../../components/common/CustomerSection';
import { FormTextField } from '../../components/common/FormFields';
import { Feedback, Page } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { customerApi, workshopApi } from '../../services/garageApi';

type SearchForm = {
  q: string;
};

export default function CustomersPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';
  const [searchTerm, setSearchTerm] = useState('');

  const searchForm = useForm<SearchForm>({
    defaultValues: { q: '' },
  });

  const listQuery = useQuery({
    queryKey: ['customers', 'list'],
    queryFn: customerApi.list,
    enabled: searchTerm.length < 2,
  });

  const searchQuery = useQuery({
    queryKey: ['customers', 'search', searchTerm],
    queryFn: () => customerApi.search(searchTerm),
    enabled: searchTerm.length >= 2,
  });

  const mechanicsQuery = useQuery({
    queryKey: ['mechanics'],
    queryFn: workshopApi.listMechanics,
    enabled: isOwner,
  });

  const activeQuery = searchTerm.length >= 2 ? searchQuery : listQuery;
  const customers = activeQuery.data ?? [];

  return (
    <Page title="customers">
      <Stack spacing={2.5}>
        <Paper
          component="form"
          noValidate
          onSubmit={searchForm.handleSubmit((values) => {
            setSearchTerm(values.q.trim());
          })}
          sx={{ p: 2.5 }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormTextField
              name="q"
              control={searchForm.control}
              label={t('searchHint')}
              onValueChange={(value) => {
                if (!value.trim()) setSearchTerm('');
              }}
            />
            <Button type="submit" variant="contained" startIcon={<Search />}>
              {t('search')}
            </Button>
          </Stack>
        </Paper>

        <AddCustomerCard isOwner={isOwner} mechanics={mechanicsQuery.data} />

        <Feedback
          loading={activeQuery.isFetching}
          error={activeQuery.isError}
          empty={activeQuery.isSuccess && customers.length === 0}
        />

        <CustomerTable customers={customers} showAssignedMechanic={isOwner} />
      </Stack>
    </Page>
  );
}
