export const PRODUCTS_MESSAGES = {
  loadError: {
    severity: 'error' as const,
    summary: 'Error',
    detail: 'No se pudieron cargar los productos',
  },
  catalogDownloadError: {
    severity: 'error' as const,
    summary: 'Error',
    detail: 'No se pudo generar el listado de productos',
  },
};
