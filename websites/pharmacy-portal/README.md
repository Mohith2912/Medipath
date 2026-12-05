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

- Synthetic pharmacy orders, quote states, inventory snapshots, and fulfilment examples.
- Pharmacy review can prepare a local quote or flag an item for prescriber clarification.
- Quote totals use integer minor currency units internally.
- A quote remains pending until patient approval; pharmacy users cannot approve on the patient's behalf.
- The fulfilment example requires both a patient-approved quote reference and a stock-reservation reference.
- Inventory is read-only. No API, authentication provider, notification service, patient approval action, stock ledger, or real handoff is connected.

Do not enter real patient, prescription, or medicine data. This prototype does not prescribe, recommend medicines, authorize substitutions, reserve real stock, or process fulfilment.

## Structure

- `src/domain/types.ts`: pharmacy workflow and DTO shapes.
- `src/domain/order-workflow.ts`: quote construction, INR minor-unit calculations, and guarded status transitions.
- `src/domain/demo-data.ts`: clearly synthetic UI fixtures.
- `src/components/`: independent shell, page, order-review, and shared presentation components.
- `src/App.tsx`: page composition and local demo state.

The next integration step is to replace local demo state with shared, server-authoritative contracts and transactional pharmacy inventory/quote APIs. Patient approval must be recorded by the patient-facing workflow, and stock reservation must commit atomically before fulfilment.
