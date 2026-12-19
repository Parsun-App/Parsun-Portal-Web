# Portal Invoices

Route: `/invoices`.

The module lists invoices, loads invoice details and summary data, and opens the payment dialog. API calls use `/api/portal/invoices` and `/api/portal/invoices/{id}`. Invoice ownership is enforced by the API.

`GET /api/portal/invoices/summary` returns `totalDebt`, `pendingCount`, `paidThisMonth`, `pendingApprovalAmount` and `availableBalance` (customer saldo a favor). The page displays the available balance as a metric and both invoice/debt payment dialogs accept applying it to the payment.

Each invoice exposes a "Ver PDF" action in list rows and the detail dialog, opening `GET /api/portal/invoices/{id}/pdf` in the shared PDF viewer dialog with ownership enforced by the API.
