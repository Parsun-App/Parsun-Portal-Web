# Portal Dashboard

Route: `/dashboard`.

`DashboardApiService` calls `/api/portal/dashboard` and the application service exposes customer-scoped invoice, order, payment, and balance summaries. The response includes `availableBalance` (saldo a favor), shown as a currency summary card. The page is display-only and redirects unauthenticated users through the portal guard.
