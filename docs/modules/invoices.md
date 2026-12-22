# Portal Invoices

Route: `/invoices`.

The module lists invoices, loads invoice details and summary data, and opens the payment dialog. API calls use `/api/portal/invoices` and `/api/portal/invoices/{id}`. Invoice ownership is enforced by the API.

`GET /api/portal/invoices/summary` returns `totalDebt`, `pendingCount`, `paidThisMonth`, `pendingApprovalAmount` and `availableBalance` (customer saldo a favor). The page displays the available balance as a metric and both invoice/debt payment dialogs accept applying it to the payment.

Each invoice exposes a "Ver PDF" action in list rows and the detail dialog, opening `GET /api/portal/invoices/{id}/pdf` in the shared PDF viewer dialog with ownership enforced by the API.

## Split payments

Invoice and full-debt payment dialogs use `PaymentSplitDialogComponent`, which supports one payment split across multiple payment methods and saldo a favor:

- Saldo a favor is shown whenever `availableBalance > 0` and its applied amount is editable up to `min(availableBalance, amount)`.
- Each additional payment method has its own amount, reference and proof file.
- The sum of all splits must equal the payment amount.
- Every method split requires either a reference or its own proof file.
- Requests send `paymentSplits` in the JSON `request` part and one `justificantes[]` file part per split that carries a proof, indexed by `voucherIndex`.

Backend validation enforces the sum, available balance, active payment methods, and reference-or-proof per split. Payment responses include `paymentSplits` with method, source, amount, reference and voucher URL.
