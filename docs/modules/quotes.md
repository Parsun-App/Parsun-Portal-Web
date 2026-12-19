# Portal Quotes

Route: `/quotes`.

Customers can list, inspect, create, update, cancel, and convert quotes to orders. API calls use `/api/portal/quotes`; conversion and cancellation are state-guarded by the backend.

Each quote exposes a "Ver PDF" action in list rows and the detail dialog, opening `GET /api/portal/quotes/{id}/pdf` in the shared PDF viewer dialog with ownership enforced by the API.
