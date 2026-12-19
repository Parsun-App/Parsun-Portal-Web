# Portal Orders

Route: `/orders`.

Customers can list, inspect, create, update, confirm, and cancel their orders. `OrdersApiService` uses `/api/portal/orders`; cancellation requires a reason and all ownership/state rules are server-side.

Each order exposes a "Ver PDF" action in list rows and the detail dialog, opening `GET /api/portal/orders/{id}/pdf` in the shared PDF viewer dialog with ownership enforced by the API.
