# MediPath Pharmacy Portal

The pharmacy portal is a standalone Next.js workspace prototype built with the same React, TypeScript, and visual design language as `websites/clinic-portal`.

## Run locally

```powershell
npm install
npm.cmd run dev
```

From this directory, the available checks are:

```powershell
npm.cmd run typecheck
npm.cmd run build:webpack
```

## Current scope

- Synthetic dashboard metrics, pharmacy order and quote queues, inventory management, alerts, counter reservations, delivery-partner status, and analytics.
- Pharmacy review can prepare a local quote or flag an item for prescriber clarification.
- Inventory supports catalog search, category filters, grid/table views, item add/edit, sample batch receipts, expiry checks, and safe archiving. Items with batch quantities cannot be archived.
- Low-stock and expiry alerts are derived from sample batches; manual acknowledgement only hides an alert for the session and does not change stock.
- Counter collection and courier handoff actions update only local sample workflow state.
- Facility readings, activity history, courier updates, and six-month analytics are clearly synthetic. A sample CSV export contains aggregate fixture data only.
- Quote totals use integer minor currency units internally.
- A quote remains pending until patient approval; pharmacy users cannot approve on the patient's behalf.
- The fulfilment example requires both a patient-approved quote reference and a stock-reservation reference.
- No API, authentication provider, notification service, patient approval action, inventory ledger, telemetry, payment provider, courier integration, or real handoff is connected.

Do not enter real patient, prescription, or medicine data. This prototype does not prescribe, recommend medicines, authorize substitutions, reserve real stock, validate cold-chain compliance, process payments, contact a courier, or perform fulfilment. It does not provide verified quality, trust, performance, or compliance scores.

## Structure

- `src/domain/types.ts`: pharmacy workflow and DTO shapes.
- `src/domain/order-workflow.ts`: quote construction, INR minor-unit calculations, and guarded status transitions.
- `src/domain/inventory.ts`: batch-derived stock and expiry signals plus order-availability guards.
- `src/domain/demo-data.ts`: clearly synthetic UI fixtures.
- `src/components/`: shell, operational pages, inventory workflows, order review, and shared presentation components.
- `src/App.tsx`: page composition and local demo state.

The next integration step is to replace local demo state with shared, server-authoritative contracts and transactional pharmacy inventory/quote APIs. Patient approval must be recorded by the patient-facing workflow, and stock reservation must commit atomically before fulfilment. Sensor, payment, and courier integrations require explicit ownership and permissions before they are enabled.
