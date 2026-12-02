export type SampleSpecKey = 'ecommerce' | 'fintech' | 'healthcare';

export interface SampleSpecEntry {
  key: SampleSpecKey;
  label: string;
  domain: string;
  yaml: string;
}

export const SAMPLE_SPECS: Record<SampleSpecKey, SampleSpecEntry> = {
  ecommerce: {
    key: 'ecommerce',
    label: 'SwiftCart Commerce',
    domain: 'Retail & Fulfillment',
    yaml: `openapi: 3.0.3
info:
  title: SwiftCart Order & Inventory API
  version: 2.4.0
  description: Core fulfillment, catalog inventory, and automated refund endpoints for Acme Commerce.
servers:
  - url: https://api.swiftcart.example.com/v2
paths:
  /orders/{order_id}:
    get:
      operationId: getOrderStatus
      summary: Retrieve live order shipping, tracking, and line-item status
      parameters:
        - name: order_id
          in: path
          required: true
          schema:
            type: string
            example: ORD-9042
      responses:
        "200":
          description: Order tracking details
  /inventory/{sku}:
    get:
      operationId: checkProductInventory
      summary: Check warehouse stock availability and restock ETA
      parameters:
        - name: sku
          in: path
          required: true
          schema:
            type: string
            example: SKU-AIRPODS-PRO
        - name: warehouse
          in: query
          required: false
          schema:
            type: string
            example: US-EAST
      responses:
        "200":
          description: Stock count
  /orders/{order_id}/refund:
    post:
      operationId: initiateOrderRefund
      summary: Issue a refund to the customer's original payment method
      parameters:
        - name: order_id
          in: path
          required: true
          schema:
            type: string
            example: ORD-9042
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                reason:
                  type: string
                  example: Delayed shipment beyond 48 hours
                amount:
                  type: number
                  example: 79.5
      responses:
        "200":
          description: Refund processed`,
  },
  fintech: {
    key: 'fintech',
    label: 'FinPulse Banking',
    domain: 'Banking & Cards',
    yaml: `openapi: 3.0.3
info:
  title: FinPulse Core Banking & Ledger API
  version: 1.8.0
  description: Real-time account balances, settled ledger entries, and instant card security controls.
servers:
  - url: https://sandbox.finpulse.example.com/v1
paths:
  /accounts/{account_id}/balance:
    get:
      operationId: getAccountBalance
      summary: Fetch available and pending account balances
      parameters:
        - name: account_id
          in: path
          required: true
          schema:
            type: string
            example: ACC-7741
      responses:
        "200":
          description: Balance summary
  /accounts/{account_id}/transactions:
    get:
      operationId: listRecentTransactions
      summary: List recent settled and pending account transactions
      parameters:
        - name: account_id
          in: path
          required: true
          schema:
            type: string
            example: ACC-7741
        - name: limit
          in: query
          required: false
          schema:
            type: integer
            example: 5
      responses:
        "200":
          description: Transaction list
  /cards/{card_id}/freeze:
    post:
      operationId: freezeDebitCard
      summary: Temporarily freeze a lost or compromised payment card
      parameters:
        - name: card_id
          in: path
          required: true
          schema:
            type: string
            example: CARD-4242
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                reason:
                  type: string
                  example: Unrecognized merchant charge
      responses:
        "200":
          description: Card frozen`,
  },
  healthcare: {
    key: 'healthcare',
    label: 'CareSync Health',
    domain: 'Clinic Scheduling',
    yaml: `openapi: 3.0.3
info:
  title: CareSync Clinic & Appointment API
  version: 3.1.0
  description: Outpatient specialist slot search and confirmed patient appointment booking.
servers:
  - url: https://api.caresync.example.com/v3
paths:
  /doctors/{specialty}/slots:
    get:
      operationId: findDoctorSlots
      summary: Search available clinic appointment slots by medical specialty
      parameters:
        - name: specialty
          in: path
          required: true
          schema:
            type: string
            example: cardiology
        - name: date
          in: query
          required: false
          schema:
            type: string
            example: 2026-12-03
      responses:
        "200":
          description: Available time slots
  /appointments:
    post:
      operationId: bookAppointment
      summary: Reserve a clinic appointment slot for a patient
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                patient_name:
                  type: string
                  example: Jordan Lee
                slot_id:
                  type: string
                  example: SLOT-1030AM
      responses:
        "201":
          description: Appointment confirmed`,
  },
};
