# Portal Payments

Route: `/payments` and payment dialogs embedded in invoice views.

The module lists payments, loads methods, registers invoice/debt/partial payments, and uploads optional proof files. Requests use multipart form data (`request` JSON part plus optional `justificante` file part) against `/api/portal/invoices/{id}/pay`, `/debt/pay`, `/debt/pay-partial`, and `/payments/register`.

Customers can apply their available balance in favor (`useBalance` + `balanceAmount`) to invoice and debt payments. The balance portion is applied immediately as a `CUSTOMER_BALANCE` payment and the remaining cash portion stays `PENDING` until finance approval. When the balance covers the full amount, no payment method, reference, or voucher is required and the invoice is settled directly.

The invoice summary exposes `availableBalance`, which the invoices page and payment dialogs use to show available saldo a favor and calculate the amount to apply.

Portal payments are pending until a finance user approves them. `pending-check` prevents duplicate pending payments for the same invoice.

## Payment splits

Payments can be split into multiple `paymentSplits`. Each split contains `paymentMethodId` (`null` for `CUSTOMER_BALANCE`), `amount`, optional `referenceNumber`, and optional `voucherIndex` pointing to a `justificantes[]` multipart file. Payment responses, pending checks and payment detail include `paymentSplits`. The payment detail dialog renders each split with its method, amount, reference and voucher URL when present.
