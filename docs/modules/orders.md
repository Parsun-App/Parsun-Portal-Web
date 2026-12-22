# Portal Orders

Route: `/orders`.

Customers can list, inspect, create, update, confirm, and cancel their orders. `OrdersApiService` uses `/api/portal/orders`; cancellation requires a reason and all ownership/state rules are server-side.

Each order exposes a "Ver PDF" action in list rows and the detail dialog, opening `GET /api/portal/orders/{id}/pdf` in the shared PDF viewer dialog with ownership enforced by the API.

## Credit limit and attached payments

The order form shows the customer credit panel from `GET /api/portal/orders/credit`:

- `creditLimit`
- `balanceInFavor`
- `currentDebt`
- `pendingOrdersAmount` (confirmed orders not yet invoiced, net of attached payments)
- `availableCredit = max(0, creditLimit + balanceInFavor - currentDebt - pendingOrdersAmount)`

Only confirmed orders consume credit; drafts do not. When the order total exceeds `availableCredit`, the form shows the shortfall and requires attaching a payment for at least that amount. The attached payment can be greater than the shortfall but never greater than the order total, and uses the same split payment dialog (saldo a favor, multiple methods, per-split references/proofs).

`POST /api/portal/orders/{id}/payment` creates a `PENDING` payment with `targetOrderId`. Order detail responses include `creditLimit`, `availableCredit`, `balanceInFavor`, `currentDebt`, `pendingOrdersAmount` and `attachedPaymentAmount`. Confirming an order validates that attached payments cover the credit shortfall. When finance approves the attached payment it remains an anticipation of the order and is applied to the invoice when the order is converted to an invoice.
