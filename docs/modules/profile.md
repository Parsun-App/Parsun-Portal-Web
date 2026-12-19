# Portal Profile

Route: `/profile`.

Displays the authenticated customer profile and opens the change-password dialog. Profile reads use `/api/portal/profile`; authentication state is provided by the portal auth application service.

`currentBalance` represents the customer's saldo a favor and is rendered as "Saldo a Favor" with green emphasis when greater than zero.
