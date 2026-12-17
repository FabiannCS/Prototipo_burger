# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS plus a single vanilla JS file (no framework, no build step) served next to a small API in `backend/` (Node.js + Express + PostgreSQL). Products, photos, sales and users live on the server; see BACKEND.md.

## Users

Cashiers at a small Bolivian fast-food business (StopBurger), working at the counter with a customer in front and a queue behind. They use a 10" tablet by touch and a desktop PC with mouse and keyboard. They need to take an order, charge it, and hand over a printed receipt in seconds.

## Product Purpose

StopBurger's point of sale turns a counter order into a priced ticket, records the sale, and reports the business's sales. Success is a 4-item order charged in under 30 seconds without touching the keyboard, with a correct receipt and a sale that survives a reload.

## Positioning

The ticket is the interface: the order panel behaves like the receipt strip being filled, sealed at payment, and printed at 80 mm. Reports are computed from the real recorded sales, not from decorative sample numbers.

## Operating Context

Counter service. Order types: mesa/local (with table number), para llevar, domicilio (with address). Payment in cash (with change), card, or QR. Receipts print on 80 mm thermal paper. Data lives on the server (PostgreSQL); the first run seeds demo sales across the last seven days so reports are not empty. Only the order in progress stays in the browser.

## Capabilities and Constraints

Confirmed: menu of 16 products in 5 categories, surfaced through a "Todo" filter that reveals all 16 at once; cart with quantities; order type; payment method; change calculation; auto-incrementing folio; printable 80 mm ticket; product images (illustration by default, photo upload per product, cropped square and stored in the browser); create, edit and delete custom products (name, category, price, optional description and photo; admin only, factory menu stays fixed); sales history with today / 7 days / all filters; reports with KPIs, 7-day bars, top products, payment mix and order-type split; reset demo data (admin only); login with two roles (admin, cajero); server-side prices, totals and folios shared by every till. Currency Bs (es-BO), no tax breakdown. No inventory, no user-management screen (users via CLI), no fiscal printer, no invoicing. Spanish (Bolivia).

## Brand Commitments

Name: StopBurger. Wordmark built in CSS only. Product images: one flat SVG illustration per product in `assets/img/productos/` (synthetic, drawn for the prototype), replaceable per product with a photo uploaded from the Productos page and stored on the server. Barlow Condensed is self-hosted in `assets/fonts/` so the prototype stays offline with no network font request.

## Evidence on Hand

No real logo, photography, menu, or sales data. All menu items, prices and demo sales are authored for the prototype and labeled synthetic.

## Product Principles

- Speed at the counter beats completeness of features.
- One visible path from order to printed receipt.
- Numbers must be legible at arm's length and trustworthy.
- Every till sees the same menu, prices and sales; the server is the source of truth.

## Accessibility & Inclusion

WCAG AA contrast, 48 px minimum touch targets, visible keyboard focus, reduced-motion support.
