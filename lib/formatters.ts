export const formatRupiah = (value: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

export const formatNumber = (value: number | null | undefined, suffix = '') => {
  if (value === null || value === undefined || isNaN(value) || !isFinite(value)) return '-';
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(2));
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(rounded) + suffix;
};
