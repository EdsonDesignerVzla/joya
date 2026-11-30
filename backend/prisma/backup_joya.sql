--
-- PostgreSQL database dump
--

\restrict eS5OhlLE9TTCVRtqccg3KAArgDx295UQrhKosl0VthdTABJileu4hqQDElQUqJZ

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accounts_receivable; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts_receivable (
    id text NOT NULL,
    "deliveryNoteId" text NOT NULL,
    "customerId" text NOT NULL,
    "originalAmount" numeric(12,2) NOT NULL,
    "paidAmount" numeric(12,2) DEFAULT 0 NOT NULL,
    balance numeric(12,2) NOT NULL,
    status text DEFAULT 'PENDIENTE'::text NOT NULL,
    "dueDate" timestamp(3) without time zone NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id text NOT NULL,
    "userId" text,
    action text NOT NULL,
    entity text NOT NULL,
    "entityId" text,
    "previousValues" jsonb,
    "newValues" jsonb,
    reason text,
    "ipAddress" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: company_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.company_settings (
    id text DEFAULT 'default'::text NOT NULL,
    "companyName" text DEFAULT 'Innova Group, C.A.'::text NOT NULL,
    "brandName" text DEFAULT 'Joya Colonial'::text NOT NULL,
    rif text DEFAULT ''::text NOT NULL,
    "fiscalAddress" text DEFAULT ''::text NOT NULL,
    phone text DEFAULT ''::text NOT NULL,
    email text DEFAULT ''::text NOT NULL,
    "logoPath" text,
    "taxRatePercent" numeric(5,2) DEFAULT 0 NOT NULL,
    "noteCorrelativePrefix" text DEFAULT 'ND-'::text NOT NULL,
    "nextNoteCorrelative" integer DEFAULT 1 NOT NULL,
    "paymentMethods" jsonb DEFAULT '["Transferencia bancaria", "Pago móvil", "Efectivo", "Zelle", "Binance", "Depósito"]'::jsonb NOT NULL,
    "joyascoreConfig" jsonb DEFAULT '{"volumeWeight": 20, "frequencyWeight": 20, "complianceWeight": 10, "punctualityWeight": 50, "volumeTarget90Days": 60, "frequencyTarget90Days": 3}'::jsonb NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "nextOrderCorrelative" integer DEFAULT 1 NOT NULL,
    "orderCorrelativePrefix" text DEFAULT 'PED-'::text NOT NULL
);


--
-- Name: customer_locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_locations (
    id text NOT NULL,
    "customerId" text NOT NULL,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    "recordedById" text NOT NULL,
    notes text,
    "recordedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: customer_marketing; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_marketing (
    id text NOT NULL,
    "customerId" text NOT NULL,
    "materialId" text NOT NULL,
    "exists" boolean DEFAULT false NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'PENDIENTE_INSTALACION'::text NOT NULL,
    "installationDate" timestamp(3) without time zone,
    observations text,
    "updatedById" text,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: customer_reputation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_reputation (
    id text NOT NULL,
    "customerId" text NOT NULL,
    score double precision,
    classification text DEFAULT 'SIN_HISTORIAL'::text NOT NULL,
    "punctualityScore" double precision,
    "frequencyScore" double precision,
    "volumeScore" double precision,
    "complianceScore" double precision,
    "lastCalculatedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: customer_visits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_visits (
    id text NOT NULL,
    "customerId" text NOT NULL,
    "userId" text NOT NULL,
    "visitType" text DEFAULT 'MERCADEO'::text NOT NULL,
    latitude double precision,
    longitude double precision,
    observations text,
    "visitedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    id text NOT NULL,
    "businessName" text NOT NULL,
    rif text NOT NULL,
    "fiscalAddress" text NOT NULL,
    "commercialAddress" text,
    phone text NOT NULL,
    email text,
    "contactPerson" text,
    "sellerId" text,
    "creditDays" integer DEFAULT 0 NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "deletedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "customerType" text DEFAULT 'LOCAL_COMERCIAL'::text NOT NULL
);


--
-- Name: delivery_note_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_note_items (
    id text NOT NULL,
    "deliveryNoteId" text NOT NULL,
    "productId" text NOT NULL,
    "quantityBoxes" integer DEFAULT 0 NOT NULL,
    "quantityBottles" integer DEFAULT 0 NOT NULL,
    "equivalentBottles" integer NOT NULL,
    "priceType" text DEFAULT 'MAYOR'::text NOT NULL,
    "unitPrice" numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL
);


--
-- Name: delivery_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_notes (
    id text NOT NULL,
    correlative text NOT NULL,
    uuid text NOT NULL,
    "customerId" text NOT NULL,
    "sellerId" text NOT NULL,
    status text DEFAULT 'CONFIRMADA'::text NOT NULL,
    "paymentCondition" text NOT NULL,
    "creditDays" integer DEFAULT 0 NOT NULL,
    "issuedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "dueDate" timestamp(3) without time zone NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    "taxRate" numeric(5,2) DEFAULT 0 NOT NULL,
    "taxAmount" numeric(12,2) DEFAULT 0 NOT NULL,
    total numeric(12,2) NOT NULL,
    observations text,
    "pdfPath" text,
    "customerSnapshot" jsonb NOT NULL,
    "cancellationReason" text,
    "cancelledById" text,
    "cancelledAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "discountAmount" numeric(12,2) DEFAULT 0 NOT NULL
);


--
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: inventory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventory (
    id text NOT NULL,
    "productId" text NOT NULL,
    boxes integer DEFAULT 0 NOT NULL,
    "looseBottles" integer DEFAULT 0 NOT NULL,
    "totalEquivalentBottles" integer DEFAULT 0 NOT NULL,
    "minStockAlert" integer DEFAULT 24 NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: inventory_movements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventory_movements (
    id text NOT NULL,
    "productId" text NOT NULL,
    "movementType" text NOT NULL,
    "boxesDelta" integer DEFAULT 0 NOT NULL,
    "looseBottlesDelta" integer DEFAULT 0 NOT NULL,
    "equivalentBottlesDelta" integer NOT NULL,
    "supplierOrOrigin" text,
    "relatedDocument" text,
    "deliveryNoteId" text,
    reason text,
    "userId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: marketing_materials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.marketing_materials (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text
);


--
-- Name: marketing_photos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.marketing_photos (
    id text NOT NULL,
    "customerId" text NOT NULL,
    "visitId" text,
    "customerMarketingId" text,
    category text DEFAULT 'VISITA'::text NOT NULL,
    "filePath" text NOT NULL,
    "fileName" text NOT NULL,
    "uploadedById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id text NOT NULL,
    "userId" text,
    "targetRoleCode" text,
    type text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    "entityType" text,
    "entityId" text,
    "isRead" boolean DEFAULT false NOT NULL,
    "readAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: payment_evidence; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_evidence (
    id text NOT NULL,
    "paymentId" text NOT NULL,
    "filePath" text NOT NULL,
    "fileName" text NOT NULL,
    "mimeType" text NOT NULL,
    "uploadedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id text NOT NULL,
    "accountReceivableId" text NOT NULL,
    "deliveryNoteId" text NOT NULL,
    "customerId" text NOT NULL,
    "registeredById" text NOT NULL,
    amount numeric(12,2) NOT NULL,
    "paymentMethod" text NOT NULL,
    "paymentDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "bankReference" text,
    notes text,
    status text DEFAULT 'CONFIRMADO'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    module text NOT NULL,
    description text
);


--
-- Name: price_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.price_history (
    id text NOT NULL,
    "productId" text NOT NULL,
    "previousWholesale" numeric(12,2) NOT NULL,
    "newWholesale" numeric(12,2) NOT NULL,
    "previousRetail" numeric(12,2) NOT NULL,
    "newRetail" numeric(12,2) NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    reason text NOT NULL,
    "changedById" text NOT NULL,
    "changedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: price_lists; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.price_lists (
    id text NOT NULL,
    "productId" text NOT NULL,
    "wholesalePrice" numeric(12,2) NOT NULL,
    "retailPrice" numeric(12,2) NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    "effectiveDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedById" text,
    reason text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: product_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_images (
    id text NOT NULL,
    "productId" text NOT NULL,
    "filePath" text NOT NULL,
    "fileName" text NOT NULL,
    "isPrimary" boolean DEFAULT false NOT NULL,
    "uploadedById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: product_technical_sheets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_technical_sheets (
    id text NOT NULL,
    "productId" text NOT NULL,
    "commercialName" text,
    brand text,
    "rumType" text,
    presentation text,
    "netContent" text,
    "bottlesPerBox" text,
    "alcoholGrade" text,
    "originCountry" text,
    manufacturer text,
    description text,
    ingredients text,
    "labelingInfo" text,
    "storageConditions" text,
    "containerFeatures" text,
    barcode text,
    sku text,
    observations text,
    "pdfPath" text,
    "updatedById" text,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id text NOT NULL,
    sku text NOT NULL,
    name text NOT NULL,
    brand text DEFAULT 'Joya Colonial'::text NOT NULL,
    "rumType" text NOT NULL,
    presentation text NOT NULL,
    "netContentMl" integer DEFAULT 700 NOT NULL,
    "bottlesPerBox" integer DEFAULT 1 NOT NULL,
    description text,
    "isActive" boolean DEFAULT true NOT NULL,
    "isInitial" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: reputation_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reputation_history (
    id text NOT NULL,
    "customerId" text NOT NULL,
    score double precision,
    classification text NOT NULL,
    details jsonb,
    "recordedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_permissions (
    "roleId" text NOT NULL,
    "permissionId" text NOT NULL
);


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    "departmentId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: sales_order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sales_order_items (
    id text NOT NULL,
    "salesOrderId" text NOT NULL,
    "productId" text NOT NULL,
    "quantityBoxes" integer DEFAULT 0 NOT NULL,
    "quantityBottles" integer DEFAULT 0 NOT NULL,
    "equivalentBottles" integer NOT NULL,
    "priceType" text DEFAULT 'MAYOR'::text NOT NULL,
    "unitPrice" numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL
);


--
-- Name: sales_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sales_orders (
    id text NOT NULL,
    correlative text NOT NULL,
    uuid text NOT NULL,
    "customerId" text NOT NULL,
    "sellerId" text NOT NULL,
    status text DEFAULT 'PENDIENTE'::text NOT NULL,
    "paymentCondition" text NOT NULL,
    "creditDays" integer DEFAULT 0 NOT NULL,
    "issuedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "dueDate" timestamp(3) without time zone NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    "taxRate" numeric(5,2) DEFAULT 0 NOT NULL,
    "taxAmount" numeric(12,2) DEFAULT 0 NOT NULL,
    total numeric(12,2) NOT NULL,
    observations text,
    "pdfPath" text,
    "customerSnapshot" jsonb NOT NULL,
    "deliveryNoteId" text,
    "approvedById" text,
    "approvedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "discountAmount" numeric(12,2) DEFAULT 0 NOT NULL
);


--
-- Name: user_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_permissions (
    "userId" text NOT NULL,
    "permissionId" text NOT NULL,
    granted boolean DEFAULT true NOT NULL
);


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    id text NOT NULL,
    "userId" text NOT NULL,
    "refreshTokenHash" text NOT NULL,
    "userAgent" text,
    "ipAddress" text,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id text NOT NULL,
    username text NOT NULL,
    email text,
    "passwordHash" text NOT NULL,
    "fullName" text NOT NULL,
    phone text,
    "isActive" boolean DEFAULT true NOT NULL,
    "departmentId" text NOT NULL,
    "roleId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Data for Name: accounts_receivable; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.accounts_receivable (id, "deliveryNoteId", "customerId", "originalAmount", "paidAmount", balance, status, "dueDate", "createdAt", "updatedAt") FROM stdin;
bd5e0d8f-8af0-45c2-9b02-01d76f83cc61	260c43e5-ca20-4caa-914a-3d80588dff85	ae54069e-9585-48b7-8d31-92742014f009	520.00	520.00	0.00	PAGADA	2026-12-29 03:13:44.145	2026-11-29 03:13:44.214	2026-11-29 03:53:20.786
ddc635ad-2a6d-489d-a681-6b3968c85590	9443f4b8-9698-4730-b0e8-a72565041776	ae54069e-9585-48b7-8d31-92742014f009	1448.00	0.00	1448.00	PENDIENTE	2026-12-29 14:57:17.797	2026-11-29 14:57:17.892	2026-11-29 14:57:17.892
c82481a7-12e2-4a45-a817-e4da1d0f1591	b2c6e03b-c186-4923-bb7c-03c850305bf0	ae54069e-9585-48b7-8d31-92742014f009	960.00	0.00	960.00	PENDIENTE	2026-12-29 15:44:31.138	2026-11-29 15:44:31.203	2026-11-29 15:44:31.203
534f869c-8a7d-4900-9b44-76d0362261b0	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	d7e08ddc-fa35-4d02-b63d-0949608281d0	360.00	0.00	360.00	VENCIDA	2026-11-29 16:43:45.764	2026-11-29 16:43:45.833	2026-11-29 16:54:17.884
c72d4086-deca-48e4-9311-7f9faf0505ae	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	240.00	0.00	240.00	VENCIDA	2026-11-29 16:54:00.495	2026-11-29 16:54:00.55	2026-11-29 16:54:17.884
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.audit_logs (id, "userId", action, entity, "entityId", "previousValues", "newValues", reason, "ipAddress", "createdAt") FROM stdin;
4d9a4fcd-09fc-4373-a7c1-d9af456b5668	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::1	2026-11-29 02:11:43.361
568032c5-cca1-4b80-8e40-b88281427c7d	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 02:14:29.592
2a09c477-a0a9-45e0-877d-d08a41ba0812	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_CUSTOMER	customers	ae54069e-9585-48b7-8d31-92742014f009	null	{"id": "ae54069e-9585-48b7-8d31-92742014f009", "rif": "12414134", "email": null, "phone": "0412498673", "isActive": true, "sellerId": "f7caf804-979b-4ae8-8501-b7bd6bddfd51", "createdAt": "2026-11-29T02:19:58.467Z", "deletedAt": null, "updatedAt": "2026-11-29T02:19:58.467Z", "creditDays": 30, "businessName": "Ricardo Sanchez", "contactPerson": "RICARDO", "fiscalAddress": "Caracas", "commercialAddress": "Caracas"}	\N	\N	2026-11-29 02:19:58.504
ef96d2b0-6731-4ba8-b5b9-37f00f472f99	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 02:22:30.732
e28e71d2-5ce8-49b7-914a-4372b8ffe1e4	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::1	2026-11-29 02:22:51.635
03d524ff-7bf4-4cf4-9742-3beecd6c30d6	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 02:23:47.452
d5e599b5-153d-4fba-b500-50d6906af4f1	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::1	2026-11-29 02:23:52.391
73403aa4-eb53-4c38-8d0f-ab2c8cecb162	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 02:25:26.789
d95c7d33-605d-4e08-9042-6b883a379ca6	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::1	2026-11-29 02:25:43.826
21fbf446-4122-4e9c-9ee1-24690f38631e	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 02:26:31.334
4b29af00-9f34-4967-af94-2cbf27c3b3cd	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::1	2026-11-29 02:30:37.101
c030ef4c-6c33-4aed-b25e-1f59662324ab	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 02:30:52.116
3dfb7434-dfef-46f6-987e-60949475ef43	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::1	2026-11-29 02:31:20.163
a9d0349e-ed9b-4185-95d8-9716a6e72989	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	{"roleId": "2fa6eeaf-f66b-40e9-88ec-9b194c973c68", "fullName": "Andrés López", "isActive": true}	{"roleId": "2fa6eeaf-f66b-40e9-88ec-9b194c973c68", "fullName": "Ricardo Sanchez", "isActive": true}	\N	\N	2026-11-29 02:43:06.713
4d3f4823-a0ec-4e81-9840-bdeb2deb325f	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	{"roleId": "28f5028a-e868-4061-b3bf-a7ed163e6312", "fullName": "Carlos Pérez", "isActive": true}	{"roleId": "28f5028a-e868-4061-b3bf-a7ed163e6312", "fullName": "Edgar Solorzano", "isActive": true}	\N	\N	2026-11-29 02:44:20.71
41dc2c83-75c9-4bcf-a0ce-1f85e506cb09	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	80820f01-9d26-4308-839a-17b950aa3095	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Sofía Ramírez", "isActive": true}	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": true}	\N	\N	2026-11-29 02:45:36.023
4f6aedd7-07ff-48ea-8824-bc8bfa318ac0	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	{"roleId": "4025e2cf-bfb3-4ece-b6b3-111184dd25ed", "fullName": "Ana Torres", "isActive": true}	{"roleId": "4025e2cf-bfb3-4ece-b6b3-111184dd25ed", "fullName": "Luiggy Silva", "isActive": true}	\N	\N	2026-11-29 02:46:03.239
9ab3dce6-3789-4b59-9a45-c04e8a3f6f9a	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	{"roleId": "eec5952a-ae0a-44a9-9682-f70e6148575f", "fullName": "Luis Martínez", "isActive": true}	{"roleId": "eec5952a-ae0a-44a9-9682-f70e6148575f", "fullName": "Luiggy Silva", "isActive": true}	\N	\N	2026-11-29 02:46:13.612
eb2adac0-e2a3-4aa9-a2e5-7e41ec0d045b	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	{"roleId": "eec5952a-ae0a-44a9-9682-f70e6148575f", "fullName": "Luiggy Silva", "isActive": true}	{"roleId": "eec5952a-ae0a-44a9-9682-f70e6148575f", "fullName": "Luiggy Silva", "isActive": true}	\N	\N	2026-11-29 02:46:23.157
fa13730f-413b-4af0-a284-4ab7a052e49a	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	{"roleId": "4025e2cf-bfb3-4ece-b6b3-111184dd25ed", "fullName": "Luiggy Silva", "isActive": true}	{"roleId": "4025e2cf-bfb3-4ece-b6b3-111184dd25ed", "fullName": "Luiggy Silva", "isActive": true}	\N	\N	2026-11-29 02:46:28.388
089872fe-10be-4287-9b22-a2894730a60f	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	80820f01-9d26-4308-839a-17b950aa3095	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": true}	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": true}	\N	\N	2026-11-29 02:46:33.474
815fa2dd-ebcd-4569-ab83-a8cd6b1ef590	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	{"roleId": "28f5028a-e868-4061-b3bf-a7ed163e6312", "fullName": "Edgar Solorzano", "isActive": true}	{"roleId": "28f5028a-e868-4061-b3bf-a7ed163e6312", "fullName": "Edgar Solorzano", "isActive": true}	\N	\N	2026-11-29 02:46:37.779
7fd3a6a1-6609-47d8-835c-5bc44063d5fd	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	66866955-b23d-4637-8e4d-548f523f9eee	{"roleId": "9ea1411e-7209-4b05-bef5-c41de733d5d9", "fullName": "Administrador Master", "isActive": true}	{"roleId": "9ea1411e-7209-4b05-bef5-c41de733d5d9", "fullName": "Administrador Master", "isActive": true}	\N	\N	2026-11-29 02:46:48.144
3035fb68-b17e-4c47-8b4e-cf20b2157c64	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 02:46:58.715
951ff758-f9fd-4155-a5b6-f5c286a43b9a	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 02:48:27.512
751b8c2d-0aa3-4aa3-887c-0549b6e05df4	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::1	2026-11-29 02:51:30.5
f9e4fdbe-db30-4afc-9cca-d757024e51f7	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 02:55:49.416
22b74bc0-3128-41fc-b4f8-c9eb9832e066	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::1	2026-11-29 03:05:44.629
fa85818f-2399-4827-bc34-9931413eb909	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 03:09:29.889
137cfcab-efd6-4173-9a32-edf3ab7e8f64	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::1	2026-11-29 03:11:18.556
b9acd2a5-0113-4efc-a4ea-71f772f07d0b	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 03:11:23.332
1a9e4cb1-e0d1-4af2-8c46-7ffc1d02aec4	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::1	2026-11-29 03:11:41.315
dcaf25ab-0245-4c18-afe5-e5c6aec80b31	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ENTRY	inventory	bec5731e-d334-4c5d-b00d-25c93b8e51e1	null	{"boxes": 2000, "productId": "dcfc4d82-5633-476b-810b-4dca8bd38825", "looseBottles": 0}	Entrada de mercancía	\N	2026-11-29 03:12:07.722
133f2915-1593-4fa2-b275-a7fcfac24b13	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ENTRY	inventory	44e95d7e-c985-4a92-ab94-6be2456a30f4	null	{"boxes": 0, "productId": "2ffa84f0-c1de-4789-8341-2a86142769b3", "looseBottles": 5}	Entrada de mercancía	\N	2026-11-29 03:12:13.756
e3cebca3-15c2-4e74-81da-cc7248c06631	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ENTRY	inventory	062b0441-b0e0-4107-8763-24abdb197dac	null	{"boxes": 10, "productId": "ae5095a6-ed4e-48df-b6a8-07d5a7ea6490", "looseBottles": 0}	Entrada de mercancía	\N	2026-11-29 03:12:35.144
da0a6488-3ae8-46c6-8bad-6da7b29b1960	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 03:13:14.697
ddb4b8ae-3437-49b8-840f-9b052949e354	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 03:13:19.417
6df93726-03bd-4a7c-bc24-6edd0fa4a0ea	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_DELIVERY_NOTE	delivery_notes	260c43e5-ca20-4caa-914a-3d80588dff85	null	{"total": 520, "customerId": "ae54069e-9585-48b7-8d31-92742014f009", "correlative": "ND-000001"}	\N	\N	2026-11-29 03:13:44.37
73a8a1cd-f110-48fe-89d3-ed392c3fc000	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 03:19:10.251
d79b383d-dba2-4719-96bb-67b423b5aaf6	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::1	2026-11-29 03:19:28.627
d099211d-b506-4e32-9144-a6790e9895e4	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 03:27:18.896
cf30a6e9-2c13-44e7-bda2-2caad8886971	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::1	2026-11-29 03:29:21.886
39755bec-bac8-40d1-8c52-cc4c89a1803b	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 03:32:45.242
61254cbc-d960-4c28-836b-9505c18bf338	80820f01-9d26-4308-839a-17b950aa3095	LOGIN	users	80820f01-9d26-4308-839a-17b950aa3095	null	null	\N	::1	2026-11-29 03:32:56.796
a79e474f-3849-4391-a3b8-4efd484a8aac	80820f01-9d26-4308-839a-17b950aa3095	LOGOUT	users	80820f01-9d26-4308-839a-17b950aa3095	null	null	\N	\N	2026-11-29 03:34:25.407
5cb4dbf7-3fe6-47fc-a5f8-8c15c0a13e98	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 03:34:31.796
97d3e866-1e6c-4c24-8cad-cd98367b3561	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 03:36:14.991
6541714e-8227-4ff7-85b2-caa5518427de	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 03:38:31.646
b37a576e-27cd-41f6-8587-7aceaf6dd70d	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 03:40:11.302
bec39522-1a30-4ba4-bbe9-80add535b068	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::1	2026-11-29 03:40:57.506
cd9f5957-606c-4985-b801-ac79c8169f43	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 03:41:13.884
c2d61031-798c-4c95-a298-554b8b4e9c67	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 03:43:07.247
73e64f1e-0a43-431e-9067-935601f58fdf	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 03:50:26.189
99d9f6c3-10f6-4928-a9a8-d392fb87b823	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::1	2026-11-29 03:50:36.325
489f15b3-a12d-4017-ae62-7109ae4e045e	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 03:50:43.271
f3c14071-174b-4365-9cee-e3ac44ee2f33	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::1	2026-11-29 03:52:19.501
240519fd-43cb-4d9a-981f-8d816b994703	f7caf804-979b-4ae8-8501-b7bd6bddfd51	REGISTER_PAYMENT	payments	23dae54a-b0c5-4975-aaf5-5e7499316843	null	{"amount": 520, "newStatus": "PAGADA", "newBalance": 0, "correlative": "ND-000001"}	\N	\N	2026-11-29 03:53:20.838
7999e49c-9d42-4317-b016-d8f173953c39	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 03:54:12.678
18665282-3280-4f6d-b08f-5a821b93de49	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::1	2026-11-29 03:54:19.573
e4c5c3c9-3178-41a6-85ce-7646741a0a59	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 03:57:57.236
6cc92f95-be4d-4b57-a90c-e97734f4e8e6	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::1	2026-11-29 04:00:19.733
ce03455f-1608-4e9e-88f8-33924b9a9ee9	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::1	2026-11-29 14:12:21.494
0f84f648-17dc-4baa-a941-681bd6795cda	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	80820f01-9d26-4308-839a-17b950aa3095	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": true}	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": false}	\N	\N	2026-11-29 14:12:42.064
c76bc468-9106-4c55-b59b-be1647deea07	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	80820f01-9d26-4308-839a-17b950aa3095	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": false}	{"roleId": "bd0b19a2-e873-4ad0-9f79-1609de4e5cf3", "fullName": "Samuel", "isActive": true}	\N	\N	2026-11-29 14:12:46.481
0ee6fd74-3a6b-4270-858f-f76ece31e702	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:18:43.097
872bb4f7-960c-4b0c-b39b-124d7b8b775b	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 14:19:20.215
fe76893a-a886-4b38-8f5f-fe2da73caed1	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:19:29.693
641b9533-ef97-49a1-8c89-302f3d5e6176	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ENTRY	inventory	2fb43165-c60c-4e09-9a61-bf5f122e6753	null	{"boxes": 0, "productId": "de9743bf-9721-4d45-84fb-924967a76047", "looseBottles": 4}	Entrada de mercancía	\N	2026-11-29 14:20:12.595
d63932fb-054c-46e0-a5f4-18468e836d66	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 14:21:06.411
3ae6f5f6-c9aa-467f-97a8-651861f38942	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:21:13.443
4b7d28b8-1bad-44f0-8f30-789445b25f45	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 14:26:30.654
fe8d8dce-5e2e-41a3-bea6-59dbc785aff0	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:26:35.039
7ab0c53f-4ba3-4d01-88d4-04902c27fb39	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:44:13.701
9eb0d553-d409-4164-a4b1-73222b48a146	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_DELIVERY_NOTE	delivery_notes	b2c6e03b-c186-4923-bb7c-03c850305bf0	null	{"total": 960, "customerId": "ae54069e-9585-48b7-8d31-92742014f009", "correlative": "ND-000004"}	\N	\N	2026-11-29 15:44:31.312
ff119bc1-aa19-466e-8e42-952253bef499	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_SETTINGS	company_settings	default	{"id": "default", "rif": "", "email": "", "phone": "", "logoPath": null, "brandName": "Joya Colonial", "updatedAt": "2026-11-29T03:13:44.156Z", "companyName": "Innova Group, C.A.", "fiscalAddress": "", "paymentMethods": ["Transferencia bancaria", "Pago móvil", "Efectivo", "Zelle", "Binance", "Depósito"], "taxRatePercent": 0, "joyascoreConfig": {"volumeWeight": 20, "frequencyWeight": 20, "complianceWeight": 10, "punctualityWeight": 50, "volumeTarget90Days": 60, "frequencyTarget90Days": 3}, "nextNoteCorrelative": 2, "noteCorrelativePrefix": "ND-"}	{"id": "default", "rif": "J412213784", "email": "", "phone": "", "logoPath": null, "brandName": "Joya Colonial", "updatedAt": "2026-11-29T14:27:15.754Z", "companyName": "Innova Group, C.A.", "fiscalAddress": "CALLE NORTE-SUR CC CONJUNTO COMERCIAL INDUSTRIAL  \\"LD CENTER\\" NIVEL  PB LOCAL B5 ZONA ZONA INDUSTRIAL MUNICIPAL NORTE (ZIM) VALENCIA CARABOBO ZONA POSTAL 2003", "paymentMethods": ["Transferencia bancaria", "Pago móvil", "Efectivo", "Zelle", "Binance", "Depósito"], "taxRatePercent": 0, "joyascoreConfig": {"volumeWeight": 20, "frequencyWeight": 20, "complianceWeight": 10, "punctualityWeight": 50, "volumeTarget90Days": 60, "frequencyTarget90Days": 3}, "nextNoteCorrelative": 2, "noteCorrelativePrefix": "ND-"}	\N	\N	2026-11-29 14:27:15.77
27c3a4b9-fa57-4405-aac0-1df65a5973bd	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 14:55:15.488
8eb20884-7a00-4257-98b2-03e896c87925	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:55:25.419
1feb75dd-6fe5-4a01-975a-edf6f0d3c440	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_SALES_ORDER	sales_orders	af1bbe5c-88eb-4e78-ab46-770622edcd2b	null	{"total": 1448, "correlative": "PED-000001"}	\N	\N	2026-11-29 14:56:23.265
57454046-8a42-4fd1-a15d-d953b6d1554e	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 14:56:36.586
9b090e36-1f70-42a7-a796-54c0416bbfd1	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:56:41.424
31b2eeb6-905f-4fd1-8534-06035a2a4bba	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_DELIVERY_NOTE	delivery_notes	9443f4b8-9698-4730-b0e8-a72565041776	null	{"total": 1448, "customerId": "ae54069e-9585-48b7-8d31-92742014f009", "correlative": "ND-000002"}	\N	\N	2026-11-29 14:57:17.959
8a45a160-d30f-45e1-a6f4-bfec5832cb5b	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	APPROVE_SALES_ORDER	sales_orders	af1bbe5c-88eb-4e78-ab46-770622edcd2b	null	{"orderCorrelative": "PED-000001", "deliveryNoteCorrelative": "ND-000002"}	\N	\N	2026-11-29 14:57:18.004
7b787049-3b96-4d8a-85f3-b694e48d838d	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 14:58:21.17
78466837-dac7-46ba-b709-b10519b5be01	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 14:58:25.744
a54d49c0-1e81-4cec-999f-67325df7dd24	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 15:12:27.135
8b240ca1-2122-4213-a76a-8012905b4d5b	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:12:53.714
c1eb497d-e15a-4b5f-884e-298cb5866c9a	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_SALES_ORDER	sales_orders	d645d50f-809d-4b1f-b1bd-e5cd58f9107d	null	{"total": 0, "correlative": "PED-000002"}	\N	\N	2026-11-29 15:14:17.697
a7be7694-f36f-49ec-84fc-12b9cd411b17	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 15:15:30.273
9ad2ea85-5f18-45a9-971a-1283db784e80	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:15:35.337
cdfb6a69-c960-4400-a1b5-6b7875f6e686	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_DELIVERY_NOTE	delivery_notes	063fdc54-86d2-462a-831d-d4aa9d5f6da5	null	{"total": 0, "customerId": "ae54069e-9585-48b7-8d31-92742014f009", "correlative": "ND-000003"}	\N	\N	2026-11-29 15:15:53.324
c1036f2e-96c8-4754-a168-72cfd1d29340	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	APPROVE_SALES_ORDER	sales_orders	d645d50f-809d-4b1f-b1bd-e5cd58f9107d	null	{"orderCorrelative": "PED-000002", "deliveryNoteCorrelative": "ND-000003"}	\N	\N	2026-11-29 15:15:53.369
b3ac9c6c-6b5a-47cb-bbb6-2f6d82c40490	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 15:16:13.781
5b62e458-87a5-4f11-8ffb-d866deaced64	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:16:17.841
b404f73d-417a-46ed-9142-74ef5e0817a9	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 15:20:46.332
49d74ff0-c32c-414d-a2f7-12fe8149e267	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:20:59.088
06976a65-b081-44b0-8974-7d374b527e7b	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 15:22:14.281
50c30733-f04f-4856-aeaa-773c75bd4406	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:23:43.452
6c1a1703-9d1d-4487-b2ce-7604c1a6041b	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 15:29:53.285
45425822-8124-4aa1-9f0a-739d38c08b47	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:30:00.868
b89cf0ce-f017-424e-b9a0-63035dabe040	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 15:32:44.901
f2a8644d-d5d7-4a8f-961a-0b46f82f9fe6	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:33:01.329
cb61b7e1-b85f-4397-85b0-99b1d160e510	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 15:42:48.832
a91273dc-0d1c-4c53-9104-6ce4b693d898	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:42:56.999
e7efead5-6742-47be-92b7-fadb7fa11282	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CREATE_SALES_ORDER	sales_orders	5c62badb-9934-4517-932d-9f90e2c4d3d3	null	{"total": 960, "correlative": "PED-000003"}	\N	\N	2026-11-29 15:43:23.14
9e45972f-0fbb-4402-88a4-4a04f7457084	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 15:44:09.385
126b5ab3-d7fc-4937-b7f5-3e77ebcb0e19	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	APPROVE_SALES_ORDER	sales_orders	5c62badb-9934-4517-932d-9f90e2c4d3d3	null	{"orderCorrelative": "PED-000003", "deliveryNoteCorrelative": "ND-000004"}	\N	\N	2026-11-29 15:44:31.355
0eb09427-983d-4582-8c6d-165e04eb35f1	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 15:51:49.757
f080455d-e16e-45fd-af94-ee752da367f5	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:51:53.035
be94d471-8647-4b39-bd15-6d2e9ffc7e82	66866955-b23d-4637-8e4d-548f523f9eee	UPDATE_USER	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	{"roleId": "2fa6eeaf-f66b-40e9-88ec-9b194c973c68", "fullName": "Ricardo Sanchez", "isActive": true}	{"roleId": "2fa6eeaf-f66b-40e9-88ec-9b194c973c68", "fullName": "Ricardo Sanchez", "isActive": true}	\N	\N	2026-11-29 15:53:39.931
0afbc6a4-6ea5-4069-9008-3d31604246ca	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 15:53:50.924
5d7a8640-d1b8-4972-a2f3-c5d40541f9ad	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 15:53:55.657
fe5ec8e4-eddc-4c0a-bb1b-a427a017233f	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 16:10:46.6
426b36d7-3dfa-4c8b-8d7c-cbe53e5fbe2d	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:10:55.321
9db84716-4cbf-47a4-af5c-2b261adc4111	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 16:13:56.26
85e4ea03-b6a2-404e-a134-5d55af771ddb	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:14:21.287
9e56053c-aebc-441a-94a1-aecba452b12d	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 16:24:46.768
429455a0-ecd5-4fc5-a435-2d0106cb5393	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:33:07.846
b9392534-263b-44bb-95ee-b3db93698e2d	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 16:39:12.452
f96fad95-b392-468c-ade9-38dc1ca9f57b	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:39:21.619
f013414c-dcbb-4ea5-a96c-9a8b2fc44d78	66866955-b23d-4637-8e4d-548f523f9eee	CREATE_USER	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	{"roleId": "28f5028a-e868-4061-b3bf-a7ed163e6312", "fullName": "Ricardo Jose", "username": "vendedor2"}	\N	\N	2026-11-29 16:40:15.335
27bdaf8e-3f8a-4c13-99a5-201fad8cae77	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 16:40:20.336
33d4cd7a-27ee-428b-b82e-3b8941450e52	9d783cb8-5d3d-4560-8af9-08406ac07ee1	LOGIN	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:40:28.88
33977900-1d51-46b6-a481-99ee4da03c24	9d783cb8-5d3d-4560-8af9-08406ac07ee1	LOGOUT	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	null	\N	\N	2026-11-29 16:40:46.967
8019373c-3098-409a-91dc-8bde4c10250a	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:40:49.126
a6b93c68-fec1-47cf-a490-d3794c1056e7	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 16:40:58.017
8d1ed0ad-5682-42fd-9258-0e4bb83f2859	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:41:23.688
a2c68a93-2699-4932-aae1-fde247685f3b	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 16:41:40.869
b7fe7040-dcd5-4ff3-a4c7-883cff758e2c	9d783cb8-5d3d-4560-8af9-08406ac07ee1	LOGIN	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:41:46.239
a1da2488-aeee-4ca6-bd4f-564a1cbd38c6	9d783cb8-5d3d-4560-8af9-08406ac07ee1	LOGOUT	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	null	\N	\N	2026-11-29 16:41:53.518
65106581-856d-4ce7-8846-2c4906f2ab2c	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:41:56.055
d85cbd95-3031-4e12-aada-7fb3d371c753	66866955-b23d-4637-8e4d-548f523f9eee	CREATE_USER	users	206c9fb6-f53f-4860-b5fb-d164f0c4469a	null	{"roleId": "28f5028a-e868-4061-b3bf-a7ed163e6312", "fullName": "Luiggy Silva", "username": "vendedor3"}	\N	\N	2026-11-29 16:42:26.329
6448088d-6c50-4c29-8913-7029e726c7a7	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 16:42:29.398
5e382984-789d-4ccd-b87b-8f2cdd1fbc1e	206c9fb6-f53f-4860-b5fb-d164f0c4469a	LOGIN	users	206c9fb6-f53f-4860-b5fb-d164f0c4469a	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:42:34.207
6855b769-0261-445d-9176-f96fca5afea0	206c9fb6-f53f-4860-b5fb-d164f0c4469a	LOGOUT	users	206c9fb6-f53f-4860-b5fb-d164f0c4469a	null	null	\N	\N	2026-11-29 16:42:40.194
36977e8b-584c-4781-95b9-812274dbf63e	206c9fb6-f53f-4860-b5fb-d164f0c4469a	LOGIN	users	206c9fb6-f53f-4860-b5fb-d164f0c4469a	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:42:41.634
28a19eab-2177-48ec-82fc-b7399ff2b210	206c9fb6-f53f-4860-b5fb-d164f0c4469a	CREATE_CUSTOMER	customers	d7e08ddc-fa35-4d02-b63d-0949608281d0	null	{"id": "d7e08ddc-fa35-4d02-b63d-0949608281d0", "rif": "GFDFDFH", "email": null, "phone": "r2353454543346", "isActive": true, "sellerId": "206c9fb6-f53f-4860-b5fb-d164f0c4469a", "createdAt": "2026-11-29T16:43:06.363Z", "deletedAt": null, "updatedAt": "2026-11-29T16:43:06.363Z", "creditDays": 0, "businessName": "sdgdfgdf", "customerType": "LOCAL_COMERCIAL", "contactPerson": "64346634", "fiscalAddress": "sdsdgsgsdsgs", "commercialAddress": null}	\N	\N	2026-11-29 16:43:06.394
60bf3d7c-4bbc-46ef-9e5e-61fb191608b0	206c9fb6-f53f-4860-b5fb-d164f0c4469a	CREATE_SALES_ORDER	sales_orders	d10517ed-61f9-4866-9a3a-24e9a1e2c38f	null	{"total": 360, "correlative": "PED-000004"}	\N	\N	2026-11-29 16:43:29.473
2ec8558e-0608-4977-943b-f86dc9e27a3e	206c9fb6-f53f-4860-b5fb-d164f0c4469a	LOGOUT	users	206c9fb6-f53f-4860-b5fb-d164f0c4469a	null	null	\N	\N	2026-11-29 16:43:34.572
16b0951e-e527-48ba-a265-5413849967d7	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:43:38.046
1f851dba-4a7b-4f92-9915-357108694299	206c9fb6-f53f-4860-b5fb-d164f0c4469a	CREATE_DELIVERY_NOTE	delivery_notes	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	null	{"total": 360, "customerId": "d7e08ddc-fa35-4d02-b63d-0949608281d0", "correlative": "ND-000005"}	\N	\N	2026-11-29 16:43:45.899
199d63c3-2daa-4bd0-8816-0ab6edc78ecb	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 18:47:31.288
4eaf8259-2b85-44c3-8f35-8f2933fb012f	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	APPROVE_SALES_ORDER	sales_orders	d10517ed-61f9-4866-9a3a-24e9a1e2c38f	null	{"orderCorrelative": "PED-000004", "deliveryNoteCorrelative": "ND-000005"}	\N	\N	2026-11-29 16:43:45.939
e7b2ed96-7a85-4fb6-b4fd-69077831c1df	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 16:46:35.429
99ebe4f3-386d-41af-9ff4-6b8886f969c2	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:46:50.36
177316f0-016e-4a41-899b-db2999213985	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 16:52:39.063
57fe6dc1-ecb9-4ef3-bdc6-7c671d47bdd8	9d783cb8-5d3d-4560-8af9-08406ac07ee1	LOGIN	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:52:48.609
2f99969b-4675-469e-b06a-be812b1b5653	9d783cb8-5d3d-4560-8af9-08406ac07ee1	CREATE_CUSTOMER	customers	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	null	{"id": "4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2", "rif": "DSFSDSDDSSDG", "email": null, "phone": "543345", "isActive": true, "sellerId": "9d783cb8-5d3d-4560-8af9-08406ac07ee1", "createdAt": "2026-11-29T16:53:04.375Z", "deletedAt": null, "updatedAt": "2026-11-29T16:53:04.375Z", "creditDays": 0, "businessName": "dgsd", "customerType": "PERSONA_NATURAL", "contactPerson": null, "fiscalAddress": "dsgsdgdsgsdgsdgsdg", "commercialAddress": null}	\N	\N	2026-11-29 16:53:04.404
ff73b957-bb7c-4d33-a489-8fa7a371e690	9d783cb8-5d3d-4560-8af9-08406ac07ee1	CREATE_SALES_ORDER	sales_orders	765dae40-43e9-4a62-837b-6def85359640	null	{"total": 240, "correlative": "PED-000005"}	\N	\N	2026-11-29 16:53:21.737
414c4b40-d7ca-41cf-a1f3-9cdbfc300aaf	9d783cb8-5d3d-4560-8af9-08406ac07ee1	LOGOUT	users	9d783cb8-5d3d-4560-8af9-08406ac07ee1	null	null	\N	\N	2026-11-29 16:53:34.095
b8b8e548-f12f-43cd-b69e-ab8d48a2c72a	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:53:38.533
10c7f305-c32c-4126-a36c-3b9aa6daa8e6	9d783cb8-5d3d-4560-8af9-08406ac07ee1	CREATE_DELIVERY_NOTE	delivery_notes	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	null	{"total": 240, "customerId": "4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2", "correlative": "ND-000006"}	\N	\N	2026-11-29 16:54:00.615
6b0ff5bc-e826-47d5-915e-7b5943eb4177	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	APPROVE_SALES_ORDER	sales_orders	765dae40-43e9-4a62-837b-6def85359640	null	{"orderCorrelative": "PED-000005", "deliveryNoteCorrelative": "ND-000006"}	\N	\N	2026-11-29 16:54:00.667
632de0af-9a44-4250-910b-0b4bec4e0084	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 16:54:31.579
70308110-a54d-452a-86fd-c7a552da1c7b	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 16:54:35.021
4465dd76-80a9-43c4-97dc-0ccd01523df0	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 17:06:33.948
59c92334-f821-49e9-9af9-1265de99d105	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 17:06:43.524
20814013-d550-4704-bc83-b3785ef17187	f7caf804-979b-4ae8-8501-b7bd6bddfd51	RECORD_GPS	customer_locations	c18ae485-1228-4260-a87b-0bb86638402b	null	{"latitude": 10.2543505670395, "longitude": -68.02516710788618, "customerId": "ae54069e-9585-48b7-8d31-92742014f009"}	\N	\N	2026-11-29 17:07:16.004
f70eabd9-247c-48b8-9ae2-e8b49ff75c88	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGOUT	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	\N	2026-11-29 17:07:36.121
806b7376-15e2-4167-af3e-591d4503c541	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::ffff:127.0.0.1	2026-11-29 17:07:43.373
d894533c-0497-4a13-90b0-4c1901c05cf4	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 17:08:48.91
e9f1e063-f04a-4120-9cfd-65a64915e26c	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 17:08:51.665
55b4f6f3-9600-4e26-a860-a39a306fa2b9	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 17:08:56.259
5b9e7177-abdf-449e-aa6d-a9e7dbf4a089	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::ffff:127.0.0.1	2026-11-29 17:09:09.089
243d13dc-2c9e-41ac-8031-424cb79ea846	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ADJUST	inventory	bec5731e-d334-4c5d-b00d-25c93b8e51e1	{"boxes": 1974, "looseBottles": 0}	{"boxes": 1974, "looseBottles": 0}	robo	\N	2026-11-29 17:09:49.811
804f5309-651e-426b-bb43-89763621495f	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ADJUST	inventory	bec5731e-d334-4c5d-b00d-25c93b8e51e1	{"boxes": 1974, "looseBottles": 0}	{"boxes": 1975, "looseBottles": 0}	robo	\N	2026-11-29 17:09:59.884
ffa850d8-33d5-40cc-94e6-e92474816a7b	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ADJUST	inventory	bec5731e-d334-4c5d-b00d-25c93b8e51e1	{"boxes": 1975, "looseBottles": 0}	{"boxes": 1980, "looseBottles": 0}	adicion	\N	2026-11-29 17:10:38.648
c8db557a-e206-4317-a6d2-36b9bead48ed	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	INVENTORY_ADJUST	inventory	bec5731e-d334-4c5d-b00d-25c93b8e51e1	{"boxes": 1980, "looseBottles": 0}	{"boxes": 80, "looseBottles": 0}	robo	\N	2026-11-29 17:10:52.573
d5e18d62-50bb-411c-8d33-6950aee145c7	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 17:11:38.128
23bd1b4b-ebdd-449d-90a4-cdaf1e16bf66	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::ffff:127.0.0.1	2026-11-29 17:38:23.285
a4993877-a73a-406b-b26b-21fe0f696bd9	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 17:38:33.237
c315cf19-d405-438d-865d-13eafbea4673	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:20:48.701
6023bcda-f115-498e-86f5-4f098cfcc421	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 18:21:05.211
4a2fdde7-2809-4282-ad6c-3f980c4ef298	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGIN	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:35:47.316
9c87b56e-c217-4d8e-8789-9c85ad273fd7	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	LOGOUT	users	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	null	null	\N	\N	2026-11-29 18:35:51.22
b58c1a59-e0ba-4613-ba28-0d562f85da16	f7caf804-979b-4ae8-8501-b7bd6bddfd51	LOGIN	users	f7caf804-979b-4ae8-8501-b7bd6bddfd51	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:46:35.247
5c54860b-378f-4d3a-846f-a622aa19330a	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:47:36.861
e64799f2-d29d-4311-8d6e-21c0262b8edf	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 18:48:52.525
7e6f18fc-9f32-4006-a9b1-22e8bb71335d	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGIN	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:48:56.616
6abe6b08-d8ee-48b3-b884-81586b9a066f	864b9b2d-eeeb-4d2b-9372-3266169a117c	LOGOUT	users	864b9b2d-eeeb-4d2b-9372-3266169a117c	null	null	\N	\N	2026-11-29 18:49:49.186
6f133dd6-c467-4486-b3e5-4b8bcd384179	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:49:52.066
430f574c-67f5-4cc6-9d94-a0b9387b073d	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 18:50:11.095
f6d7b5e9-45b4-41b1-8fcf-72b86adf28de	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGIN	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:50:14.578
d84ca578-57b6-4bf6-b045-71f2087dfdda	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	LOGOUT	users	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	null	null	\N	\N	2026-11-29 18:50:36.465
2315187b-3f0a-481c-8455-e859eb9ce2f2	66866955-b23d-4637-8e4d-548f523f9eee	LOGIN	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:50:38.856
6541d563-028e-4277-a908-c418def42515	66866955-b23d-4637-8e4d-548f523f9eee	LOGOUT	users	66866955-b23d-4637-8e4d-548f523f9eee	null	null	\N	\N	2026-11-29 18:50:54.072
877fe5f4-e756-42e0-8488-a913e17fa08e	206c9fb6-f53f-4860-b5fb-d164f0c4469a	LOGIN	users	206c9fb6-f53f-4860-b5fb-d164f0c4469a	null	null	\N	::ffff:127.0.0.1	2026-11-29 18:50:58.01
1d001eb3-282b-40cd-ba1f-8363c24e8ca3	206c9fb6-f53f-4860-b5fb-d164f0c4469a	RECORD_GPS	customer_locations	180c8919-1514-40e8-9048-d69ea0cc81f9	null	{"latitude": 10.25424578846154, "longitude": -68.02470759615385, "customerId": "d7e08ddc-fa35-4d02-b63d-0949608281d0"}	\N	\N	2026-11-29 18:51:16.346
94e7a5a3-83b8-444e-a6af-ef69cc8e5e9d	206c9fb6-f53f-4860-b5fb-d164f0c4469a	RECORD_GPS	customer_locations	0f17c23d-16b0-43d8-ad05-d88d23c8a69b	null	{"latitude": 10.25424578846154, "longitude": -68.02470759615385, "customerId": "d7e08ddc-fa35-4d02-b63d-0949608281d0"}	\N	\N	2026-11-29 18:51:16.355
\.


--
-- Data for Name: company_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.company_settings (id, "companyName", "brandName", rif, "fiscalAddress", phone, email, "logoPath", "taxRatePercent", "noteCorrelativePrefix", "nextNoteCorrelative", "paymentMethods", "joyascoreConfig", "updatedAt", "nextOrderCorrelative", "orderCorrelativePrefix") FROM stdin;
default	Innova Group, C.A.	Joya Colonial	J412213784	CALLE NORTE-SUR CC CONJUNTO COMERCIAL INDUSTRIAL  "LD CENTER" NIVEL  PB LOCAL B5 ZONA ZONA INDUSTRIAL MUNICIPAL NORTE (ZIM) VALENCIA CARABOBO ZONA POSTAL 2003			\N	0.00	ND-	7	["Transferencia bancaria", "Pago móvil", "Efectivo", "Zelle", "Binance", "Depósito"]	{"volumeWeight": 20, "frequencyWeight": 20, "complianceWeight": 10, "punctualityWeight": 50, "volumeTarget90Days": 60, "frequencyTarget90Days": 3}	2026-11-29 16:54:00.506	6	PED-
\.


--
-- Data for Name: customer_locations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customer_locations (id, "customerId", latitude, longitude, "recordedById", notes, "recordedAt") FROM stdin;
e432206a-d3c2-4575-b9e2-74021cbc3cf9	ae54069e-9585-48b7-8d31-92742014f009	10.270545	-68.022026	f7caf804-979b-4ae8-8501-b7bd6bddfd51	Ubicación inicial al registrar cliente	2026-11-29 02:19:58.49
85e081d6-e6ab-4a47-b6ef-593abd7e59ab	d7e08ddc-fa35-4d02-b63d-0949608281d0	0	0	206c9fb6-f53f-4860-b5fb-d164f0c4469a	Ubicación inicial al registrar cliente	2026-11-29 16:43:06.38
e171746d-461d-4847-b61d-4cfbbfa8946e	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	0	0	9d783cb8-5d3d-4560-8af9-08406ac07ee1	Ubicación inicial al registrar cliente	2026-11-29 16:53:04.392
c18ae485-1228-4260-a87b-0bb86638402b	ae54069e-9585-48b7-8d31-92742014f009	10.2543505670395	-68.02516710788618	f7caf804-979b-4ae8-8501-b7bd6bddfd51	Actualización en visita	2026-11-29 17:07:15.994
180c8919-1514-40e8-9048-d69ea0cc81f9	d7e08ddc-fa35-4d02-b63d-0949608281d0	10.25424578846154	-68.02470759615385	206c9fb6-f53f-4860-b5fb-d164f0c4469a	Actualización en visita	2026-11-29 18:51:16.325
0f17c23d-16b0-43d8-ad05-d88d23c8a69b	d7e08ddc-fa35-4d02-b63d-0949608281d0	10.25424578846154	-68.02470759615385	206c9fb6-f53f-4860-b5fb-d164f0c4469a	Actualización en visita	2026-11-29 18:51:16.336
\.


--
-- Data for Name: customer_marketing; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customer_marketing (id, "customerId", "materialId", "exists", quantity, status, "installationDate", observations, "updatedById", "updatedAt") FROM stdin;
\.


--
-- Data for Name: customer_reputation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customer_reputation (id, "customerId", score, classification, "punctualityScore", "frequencyScore", "volumeScore", "complianceScore", "lastCalculatedAt") FROM stdin;
d90a0d78-2498-46de-b646-f7d272f85121	ae54069e-9585-48b7-8d31-92742014f009	92.5	EXCELENTE	100	100	100	25	2026-11-29 15:44:31.258
53fc3c81-991d-4291-9cae-f43a74b8faa6	d7e08ddc-fa35-4d02-b63d-0949608281d0	52.7	REGULAR	80	33.3	30	0	2026-11-29 16:43:45.883
823d04d7-f92b-4e47-b426-741159c85c14	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	50.7	REGULAR	80	33.3	20	0	2026-11-29 16:54:00.599
\.


--
-- Data for Name: customer_visits; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customer_visits (id, "customerId", "userId", "visitType", latitude, longitude, observations, "visitedAt") FROM stdin;
\.


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.customers (id, "businessName", rif, "fiscalAddress", "commercialAddress", phone, email, "contactPerson", "sellerId", "creditDays", "isActive", "deletedAt", "createdAt", "updatedAt", "customerType") FROM stdin;
ae54069e-9585-48b7-8d31-92742014f009	Ricardo Sanchez	12414134	Caracas	Caracas	0412498673	\N	RICARDO	f7caf804-979b-4ae8-8501-b7bd6bddfd51	30	t	\N	2026-11-29 02:19:58.467	2026-11-29 02:19:58.467	LOCAL_COMERCIAL
d7e08ddc-fa35-4d02-b63d-0949608281d0	sdgdfgdf	GFDFDFH	sdsdgsgsdsgs	\N	r2353454543346	\N	64346634	206c9fb6-f53f-4860-b5fb-d164f0c4469a	0	t	\N	2026-11-29 16:43:06.363	2026-11-29 16:43:06.363	LOCAL_COMERCIAL
4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	dgsd	DSFSDSDDSSDG	dsgsdgdsgsdgsdgsdg	\N	543345	\N	\N	9d783cb8-5d3d-4560-8af9-08406ac07ee1	0	t	\N	2026-11-29 16:53:04.375	2026-11-29 16:53:04.375	PERSONA_NATURAL
\.


--
-- Data for Name: delivery_note_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_note_items (id, "deliveryNoteId", "productId", "quantityBoxes", "quantityBottles", "equivalentBottles", "priceType", "unitPrice", subtotal) FROM stdin;
04f1393b-6d58-4f92-9b6c-68e1521ce8ea	260c43e5-ca20-4caa-914a-3d80588dff85	dcfc4d82-5633-476b-810b-4dca8bd38825	3	0	18	MAYOR	120.00	360.00
929b2fd8-020f-4aa8-91ef-3243dc8717d5	260c43e5-ca20-4caa-914a-3d80588dff85	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	1	0	4	MAYOR	160.00	160.00
25650ede-1a38-448f-b6a7-ad1931edd223	9443f4b8-9698-4730-b0e8-a72565041776	dcfc4d82-5633-476b-810b-4dca8bd38825	2	0	12	MAYOR	120.00	240.00
c07b8cfa-79c9-49e3-8070-91b55be517ec	9443f4b8-9698-4730-b0e8-a72565041776	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	7	0	28	MAYOR	160.00	1120.00
92b0d387-c672-48b7-a928-78f71ab758a5	9443f4b8-9698-4730-b0e8-a72565041776	de9743bf-9721-4d45-84fb-924967a76047	0	4	4	MAYOR	22.00	88.00
72e7a508-9ee2-41ff-8c8f-a71c8fbd4c1c	063fdc54-86d2-462a-831d-d4aa9d5f6da5	dcfc4d82-5633-476b-810b-4dca8bd38825	8	0	48	MAYOR	120.00	960.00
b4917256-3922-4aaa-8d90-ef02651d6486	063fdc54-86d2-462a-831d-d4aa9d5f6da5	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	2	0	8	EXONERADO	0.00	0.00
669bcdfc-496e-410b-82d4-712362be4148	b2c6e03b-c186-4923-bb7c-03c850305bf0	dcfc4d82-5633-476b-810b-4dca8bd38825	8	0	48	MAYOR	120.00	960.00
3d6f7b3b-23bf-48db-8908-ca93ba546f0d	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	dcfc4d82-5633-476b-810b-4dca8bd38825	3	0	18	MAYOR	120.00	360.00
e2da72f7-2bf1-420c-8e74-7770a1a21164	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	dcfc4d82-5633-476b-810b-4dca8bd38825	2	0	12	MAYOR	120.00	240.00
\.


--
-- Data for Name: delivery_notes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_notes (id, correlative, uuid, "customerId", "sellerId", status, "paymentCondition", "creditDays", "issuedAt", "dueDate", subtotal, "taxRate", "taxAmount", total, observations, "pdfPath", "customerSnapshot", "cancellationReason", "cancelledById", "cancelledAt", "createdAt", "updatedAt", "discountAmount") FROM stdin;
260c43e5-ca20-4caa-914a-3d80588dff85	ND-000001	d63716c9-5b4f-4c4b-a5a0-2ed0e8b422d5	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CONFIRMADA	CREDITO	30	2026-11-29 03:13:44.145	2026-12-29 03:13:44.145	520.00	0.00	0.00	520.00	\N	/uploads/notes/ND-000001.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	\N	\N	\N	2026-11-29 03:13:44.182	2026-11-29 03:13:44.324	0.00
9443f4b8-9698-4730-b0e8-a72565041776	ND-000002	b72bf183-37c6-4f14-a2d3-1c3cbb893fe5	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CONFIRMADA	CREDITO	30	2026-11-29 14:57:17.797	2026-12-29 14:57:17.797	1448.00	0.00	0.00	1448.00	Generada desde Pedido PED-000001	/uploads/notes/ND-000002.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	\N	\N	\N	2026-11-29 14:57:17.856	2026-11-29 14:57:17.92	0.00
063fdc54-86d2-462a-831d-d4aa9d5f6da5	ND-000003	a9cc47fe-909f-4fa8-ae9e-4640a29c8443	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CONFIRMADA	CREDITO	30	2026-11-29 15:15:53.154	2026-12-29 15:15:53.154	960.00	0.00	0.00	0.00	Generada desde Pedido PED-000002	/uploads/notes/ND-000003.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	\N	\N	\N	2026-11-29 15:15:53.21	2026-11-29 15:15:53.28	960.00
b2c6e03b-c186-4923-bb7c-03c850305bf0	ND-000004	d986ba76-5523-4e4e-8495-6e83d906b81a	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	CONFIRMADA	CREDITO	30	2026-11-29 15:44:31.138	2026-12-29 15:44:31.138	960.00	0.00	0.00	960.00	Generada desde Pedido PED-000003	/uploads/notes/ND-000004.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	\N	\N	\N	2026-11-29 15:44:31.177	2026-11-29 15:44:31.231	0.00
03fcf752-3336-42b3-a1ee-40e7c0c8f15d	ND-000005	421324e3-06af-4353-b5b3-22c871a4f6b8	d7e08ddc-fa35-4d02-b63d-0949608281d0	206c9fb6-f53f-4860-b5fb-d164f0c4469a	CONFIRMADA	CREDITO	0	2026-11-29 16:43:45.764	2026-11-29 16:43:45.764	360.00	0.00	0.00	360.00	Generada desde Pedido PED-000004	/uploads/notes/ND-000005.pdf	{"rif": "GFDFDFH", "phone": "r2353454543346", "businessName": "sdgdfgdf", "fiscalAddress": "sdsdgsgsdsgs"}	\N	\N	\N	2026-11-29 16:43:45.797	2026-11-29 16:43:45.864	0.00
b4ff3e6c-748e-4057-83ef-8643e7bad8fa	ND-000006	801fdfb9-5637-4cc6-ac76-7e787e68ada0	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	9d783cb8-5d3d-4560-8af9-08406ac07ee1	CONFIRMADA	CONTADO	0	2026-11-29 16:54:00.495	2026-11-29 16:54:00.495	240.00	0.00	0.00	240.00	Generada desde Pedido PED-000005	/uploads/notes/ND-000006.pdf	{"rif": "DSFSDSDDSSDG", "phone": "543345", "businessName": "dgsd", "fiscalAddress": "dsgsdgdsgsdgsdgsdg"}	\N	\N	\N	2026-11-29 16:54:00.528	2026-11-29 16:54:00.579	0.00
\.


--
-- Data for Name: departments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.departments (id, code, name, description, "createdAt") FROM stdin;
ca810e16-d0c7-4916-8455-8a985016101d	VENTAS	Departamento de Ventas	Fuerza de ventas y supervisión comercial	2026-11-29 02:08:46.015
1bce1927-a2f2-4568-bdce-53e5f935bf13	INFORMATICA	Departamento de Informática	Administración Master y sistemas	2026-11-29 02:08:46.045
fe5f0c4c-c083-4c82-81d9-6c3be0fbf886	MERCADEO	Departamento de Mercadeo	Presencia de marca y material POP	2026-11-29 02:08:46.05
00267369-7c4b-4256-be37-fcd6489cff22	ALMACEN	Departamento de Almacén	Control de inventario, catálogo y despachos	2026-11-29 02:08:46.055
1d9b6f80-f964-4acc-bd93-42237af5ae89	DIRECCION_GENERAL	Dirección General	Presidencia y análisis ejecutivo	2026-11-29 02:08:46.06
\.


--
-- Data for Name: inventory; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inventory (id, "productId", boxes, "looseBottles", "totalEquivalentBottles", "minStockAlert", "updatedAt") FROM stdin;
44e95d7e-c985-4a92-ab94-6be2456a30f4	2ffa84f0-c1de-4789-8341-2a86142769b3	0	5	5	12	2026-11-29 03:12:13.747
2fb43165-c60c-4e09-9a61-bf5f122e6753	de9743bf-9721-4d45-84fb-924967a76047	0	0	0	12	2026-11-29 14:57:17.853
062b0441-b0e0-4107-8763-24abdb197dac	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	0	0	0	24	2026-11-29 15:15:53.206
bec5731e-d334-4c5d-b00d-25c93b8e51e1	dcfc4d82-5633-476b-810b-4dca8bd38825	80	0	480	24	2026-11-29 17:10:52.56
\.


--
-- Data for Name: inventory_movements; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inventory_movements (id, "productId", "movementType", "boxesDelta", "looseBottlesDelta", "equivalentBottlesDelta", "supplierOrOrigin", "relatedDocument", "deliveryNoteId", reason, "userId", "createdAt") FROM stdin;
22ec3ed2-78ae-43b7-a04f-600dc2c43fce	dcfc4d82-5633-476b-810b-4dca8bd38825	ENTRADA	2000	0	12000	\N	\N	\N	Entrada de mercancía	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 03:12:07.704
9d5cfe13-2acf-4884-abe7-27c5c2411b05	2ffa84f0-c1de-4789-8341-2a86142769b3	ENTRADA	0	5	5	\N	\N	\N	Entrada de mercancía	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 03:12:13.75
324b5ba8-5e13-4dcc-99ea-88343f2308b4	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	ENTRADA	10	0	40	\N	\N	\N	Entrada de mercancía	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 03:12:35.138
40e2cc4f-fb47-4771-9c43-8e4284d01bca	dcfc4d82-5633-476b-810b-4dca8bd38825	SALIDA	-3	0	-18	\N	ND-000001	260c43e5-ca20-4caa-914a-3d80588dff85	Salida por Nota de Entrega ND-000001 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 03:13:44.207
04fedc70-d9b2-4c75-824d-c681de231b90	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	SALIDA	-1	0	-4	\N	ND-000001	260c43e5-ca20-4caa-914a-3d80588dff85	Salida por Nota de Entrega ND-000001 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 03:13:44.211
71051575-c844-40f5-8edf-0402708eb33a	de9743bf-9721-4d45-84fb-924967a76047	ENTRADA	0	4	4	\N	\N	\N	Entrada de mercancía	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 14:20:12.584
d354e717-a750-4ad7-89c4-d5857a742dfd	dcfc4d82-5633-476b-810b-4dca8bd38825	SALIDA	-2	0	-12	\N	ND-000002	9443f4b8-9698-4730-b0e8-a72565041776	Salida por Nota de Entrega ND-000002 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 14:57:17.877
2f8cbcd2-acf0-446c-9415-10ddd3b7d62f	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	SALIDA	-7	0	-28	\N	ND-000002	9443f4b8-9698-4730-b0e8-a72565041776	Salida por Nota de Entrega ND-000002 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 14:57:17.885
aab5c1cb-5a95-4ac7-8014-90f4539316ba	de9743bf-9721-4d45-84fb-924967a76047	SALIDA	0	-4	-4	\N	ND-000002	9443f4b8-9698-4730-b0e8-a72565041776	Salida por Nota de Entrega ND-000002 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 14:57:17.889
b1b5ee2b-56ec-4801-8b8c-e1f04417aa33	dcfc4d82-5633-476b-810b-4dca8bd38825	SALIDA	-8	0	-48	\N	ND-000003	063fdc54-86d2-462a-831d-d4aa9d5f6da5	Salida por Nota de Entrega ND-000003 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 15:15:53.231
21cc29db-c592-4e7f-9d4b-900c18caf90c	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	SALIDA	-2	0	-8	\N	ND-000003	063fdc54-86d2-462a-831d-d4aa9d5f6da5	Salida por Nota de Entrega ND-000003 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 15:15:53.239
b03dbe7c-2fe1-4591-80f8-e4f3fb2781c9	dcfc4d82-5633-476b-810b-4dca8bd38825	SALIDA	-8	0	-48	\N	ND-000004	b2c6e03b-c186-4923-bb7c-03c850305bf0	Salida por Nota de Entrega ND-000004 - Ricardo Sanchez	f7caf804-979b-4ae8-8501-b7bd6bddfd51	2026-11-29 15:44:31.196
493262fe-debf-4db5-a4dc-8616d5818130	dcfc4d82-5633-476b-810b-4dca8bd38825	SALIDA	-3	0	-18	\N	ND-000005	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	Salida por Nota de Entrega ND-000005 - sdgdfgdf	206c9fb6-f53f-4860-b5fb-d164f0c4469a	2026-11-29 16:43:45.827
5f20262b-0479-4533-9569-1253e993e06f	dcfc4d82-5633-476b-810b-4dca8bd38825	SALIDA	-2	0	-12	\N	ND-000006	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	Salida por Nota de Entrega ND-000006 - dgsd	9d783cb8-5d3d-4560-8af9-08406ac07ee1	2026-11-29 16:54:00.544
8e81206f-4b85-43df-87f0-2a8929dfe2ef	dcfc4d82-5633-476b-810b-4dca8bd38825	AJUSTE	0	0	0	\N	\N	\N	robo	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 17:09:49.799
d16a3a99-83d6-4a00-9d11-332967f34c58	dcfc4d82-5633-476b-810b-4dca8bd38825	AJUSTE	1	0	6	\N	\N	\N	robo	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 17:09:59.875
420e85c6-cecc-4bdd-bc95-d28bad7c260c	dcfc4d82-5633-476b-810b-4dca8bd38825	AJUSTE	5	0	30	\N	\N	\N	adicion	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 17:10:38.641
79763f39-681a-4f60-8e18-8ff057fe2ef0	dcfc4d82-5633-476b-810b-4dca8bd38825	AJUSTE	-1900	0	-11400	\N	\N	\N	robo	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	2026-11-29 17:10:52.562
\.


--
-- Data for Name: marketing_materials; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.marketing_materials (id, code, name, description) FROM stdin;
1422862d-13fd-445e-a23a-565ac83d6110	HABLADORES	Habladores	Material POP de mostrador o mesa
04a87aa5-e3ae-411c-b262-30e5480a2244	BANDERINES	Banderines	Banderines colgantes de marca
34c375a8-0438-4a38-812e-3f8874863fb0	PANTALLAS	Pantallas	Pantallas digitales o luminosas
15dbaa16-d209-48da-905e-a0b76e4204ad	ROMPETRAFICOS	Rompetráficos	Exhibidores de piso o pasillo
890c6f01-4686-4f83-908d-f06232e5a92c	CENEFAS	Cenefas	Tiras de anaquel para exhibición
e8741555-8f11-4a4b-be7a-9e79852772ea	GLORIFICADORES	Glorificadores	Bases iluminadas o destacadas para botellas
f1a1e9c4-463d-4bdd-a587-3e997a253f7d	EXHIBIDORES	Exhibidores	Muebles o racks exhibidores Joya Colonial
\.


--
-- Data for Name: marketing_photos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.marketing_photos (id, "customerId", "visitId", "customerMarketingId", category, "filePath", "fileName", "uploadedById", "createdAt") FROM stdin;
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, "userId", "targetRoleCode", type, title, message, "entityType", "entityId", "isRead", "readAt", "createdAt") FROM stdin;
0e956650-3c33-47a9-9c3a-2198d5cfb024	\N	SUPERVISOR	NEW_CUSTOMER	Nuevo cliente registrado	Ricardo Sanchez (12414134) registrado por Carlos Pérez	customers	ae54069e-9585-48b7-8d31-92742014f009	f	\N	2026-11-29 02:19:58.529
b6b5d0ae-fcdb-455d-aac4-1c38c3651b89	\N	SUPERVISOR	INVENTORY_ENTRY	Entrada de mercancía	Ingreso de 2000 cajas y 0 botellas de Caja de Ron Añejo	inventory	bec5731e-d334-4c5d-b00d-25c93b8e51e1	f	\N	2026-11-29 03:12:07.731
18eee6e9-1f5b-4e25-9d8a-a33e97fa0d86	\N	SUPERVISOR	INVENTORY_ENTRY	Entrada de mercancía	Ingreso de 0 cajas y 5 botellas de Botella de Ron Ultra Añejo	inventory	44e95d7e-c985-4a92-ab94-6be2456a30f4	f	\N	2026-11-29 03:12:13.762
3a84aab5-1ce5-4e2a-9c14-8ad7320bca18	\N	SUPERVISOR	INVENTORY_ENTRY	Entrada de mercancía	Ingreso de 10 cajas y 0 botellas de Caja de Ron Ultra Añejo	inventory	062b0441-b0e0-4107-8763-24abdb197dac	f	\N	2026-11-29 03:12:35.149
de508c50-b37e-4cd2-bb0b-c196db55b19b	\N	SUPERVISOR	NEW_NOTE	Nueva Nota ND-000001	Edgar Solorzano emitió nota por $520.00 a Ricardo Sanchez	delivery_notes	260c43e5-ca20-4caa-914a-3d80588dff85	f	\N	2026-11-29 03:13:44.375
74b34787-105a-4df6-81d6-04ece86d3253	\N	SUPERVISOR	INVENTORY_ENTRY	Entrada de mercancía	Ingreso de 0 cajas y 4 botellas de Botella de Ron Añejo	inventory	2fb43165-c60c-4e09-9a61-bf5f122e6753	t	2026-11-29 14:21:20.09	2026-11-29 14:20:12.6
7488e23b-cdff-4a16-aede-422ad9d130ee	\N	SUPERVISOR	PAYMENT_FULL	Nota ND-000001 pagada	Edgar Solorzano registró pago de $520.00 (Ricardo Sanchez). Saldo: $0.00	payments	23dae54a-b0c5-4975-aaf5-5e7499316843	t	2026-11-29 14:21:21.429	2026-11-29 03:53:20.846
de652620-d582-4faf-a6f8-c07ed3587f7a	\N	SUPERVISOR	NEW_ORDER	Nuevo Pedido PED-000001	Edgar Solorzano envió pedido por $1448.00 para Ricardo Sanchez (pendiente en Flujo Comercial)	sales_orders	af1bbe5c-88eb-4e78-ab46-770622edcd2b	f	\N	2026-11-29 14:56:23.272
f26c8e00-e586-4222-9190-ec08b5d93370	\N	SUPERVISOR	NEW_NOTE	Nueva Nota ND-000002	Edgar Solorzano emitió nota por $1448.00 a Ricardo Sanchez	delivery_notes	9443f4b8-9698-4730-b0e8-a72565041776	f	\N	2026-11-29 14:57:17.965
268a6e96-cb20-45f1-9466-ec43c4c254df	\N	ALMACEN	LOW_STOCK	Alerta de stock bajo	Productos con stock bajo: Caja de Ron Ultra Añejo (8 bot. eq.), Botella de Ron Añejo (0 bot. eq.)	inventory	\N	f	\N	2026-11-29 14:57:17.97
c36949f4-aa4a-4a95-87ab-40b96326e354	f7caf804-979b-4ae8-8501-b7bd6bddfd51	\N	ORDER_APPROVED	Pedido PED-000001 aprobado	Se generó la Nota de Entrega ND-000002	delivery_notes	9443f4b8-9698-4730-b0e8-a72565041776	f	\N	2026-11-29 14:57:18.008
918626c6-1776-491c-b1d0-ca09e93329e1	\N	SUPERVISOR	NEW_ORDER	Nuevo Pedido PED-000002	Edgar Solorzano envió pedido por $0.00 para Ricardo Sanchez (pendiente en Flujo Comercial)	sales_orders	d645d50f-809d-4b1f-b1bd-e5cd58f9107d	f	\N	2026-11-29 15:14:17.707
5e9a9fa7-4221-42d5-a917-ff3baed46971	\N	SUPERVISOR	NEW_NOTE	Nueva Nota ND-000003	Edgar Solorzano emitió nota por $0.00 a Ricardo Sanchez	delivery_notes	063fdc54-86d2-462a-831d-d4aa9d5f6da5	f	\N	2026-11-29 15:15:53.331
49107c40-c6af-40d9-abad-6c02060a8c0f	\N	ALMACEN	LOW_STOCK	Alerta de stock bajo	Productos con stock bajo: Caja de Ron Ultra Añejo (0 bot. eq.)	inventory	\N	f	\N	2026-11-29 15:15:53.336
6174b780-5e91-4f71-a23c-98a373ddf52c	f7caf804-979b-4ae8-8501-b7bd6bddfd51	\N	ORDER_APPROVED	Pedido PED-000002 aprobado	Se generó la Nota de Entrega ND-000003	delivery_notes	063fdc54-86d2-462a-831d-d4aa9d5f6da5	f	\N	2026-11-29 15:15:53.373
aebb71be-37d1-4606-a8db-835023b402cb	\N	SUPERVISOR	NEW_ORDER	Nuevo Pedido PED-000003	Edgar Solorzano envió pedido por $960.00 para Ricardo Sanchez (pendiente en Flujo Comercial)	sales_orders	5c62badb-9934-4517-932d-9f90e2c4d3d3	f	\N	2026-11-29 15:43:23.152
f7fe52f7-a893-4794-a7e0-e4f256ad1d4e	\N	SUPERVISOR	NEW_NOTE	Nueva Nota ND-000004	Edgar Solorzano emitió nota por $960.00 a Ricardo Sanchez	delivery_notes	b2c6e03b-c186-4923-bb7c-03c850305bf0	f	\N	2026-11-29 15:44:31.319
45d53035-e7c9-4dd4-b597-d59487a10e2a	f7caf804-979b-4ae8-8501-b7bd6bddfd51	\N	ORDER_APPROVED	Pedido PED-000003 aprobado	Se generó la Nota de Entrega ND-000004	delivery_notes	b2c6e03b-c186-4923-bb7c-03c850305bf0	f	\N	2026-11-29 15:44:31.39
88d1aa71-febc-4fd1-a7af-a52183f1ca5a	\N	SUPERVISOR	NEW_CUSTOMER	Nuevo cliente registrado	sdgdfgdf (GFDFDFH) registrado por Luiggy Silva	customers	d7e08ddc-fa35-4d02-b63d-0949608281d0	f	\N	2026-11-29 16:43:06.403
8e8fc079-da10-4507-80a7-d61aa9ec0535	\N	SUPERVISOR	NEW_ORDER	Nuevo Pedido PED-000004	Luiggy Silva envió pedido por $360.00 para sdgdfgdf (pendiente en Flujo Comercial)	sales_orders	d10517ed-61f9-4866-9a3a-24e9a1e2c38f	f	\N	2026-11-29 16:43:29.477
3b42c166-867d-4ad2-9ac8-289e74fd2e51	\N	SUPERVISOR	NEW_NOTE	Nueva Nota ND-000005	Luiggy Silva emitió nota por $360.00 a sdgdfgdf	delivery_notes	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	f	\N	2026-11-29 16:43:45.903
17154d0a-1191-4890-8301-2a42b9103510	206c9fb6-f53f-4860-b5fb-d164f0c4469a	\N	ORDER_APPROVED	Pedido PED-000004 aprobado	Se generó la Nota de Entrega ND-000005	delivery_notes	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	f	\N	2026-11-29 16:43:45.945
2380835d-08f9-4152-9cdc-f1e269a97aa8	\N	SUPERVISOR	NEW_CUSTOMER	Nuevo cliente registrado	dgsd (DSFSDSDDSSDG) registrado por Ricardo Jose	customers	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	f	\N	2026-11-29 16:53:04.412
81f1075e-7fa2-4af3-af7a-d325767a1729	\N	SUPERVISOR	NEW_ORDER	Nuevo Pedido PED-000005	Ricardo Jose envió pedido por $240.00 para dgsd (pendiente en Flujo Comercial)	sales_orders	765dae40-43e9-4a62-837b-6def85359640	f	\N	2026-11-29 16:53:21.743
65cf687e-a295-451c-9e44-d23e8ed5dbbc	\N	SUPERVISOR	NEW_NOTE	Nueva Nota ND-000006	Ricardo Jose emitió nota por $240.00 a dgsd	delivery_notes	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	f	\N	2026-11-29 16:54:00.623
ab2c3d20-7617-4548-8e2a-b8d228820249	9d783cb8-5d3d-4560-8af9-08406ac07ee1	\N	ORDER_APPROVED	Pedido PED-000005 aprobado	Se generó la Nota de Entrega ND-000006	delivery_notes	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	f	\N	2026-11-29 16:54:00.671
\.


--
-- Data for Name: payment_evidence; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.payment_evidence (id, "paymentId", "filePath", "fileName", "mimeType", "uploadedAt") FROM stdin;
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.payments (id, "accountReceivableId", "deliveryNoteId", "customerId", "registeredById", amount, "paymentMethod", "paymentDate", "bankReference", notes, status, "createdAt") FROM stdin;
23dae54a-b0c5-4975-aaf5-5e7499316843	bd5e0d8f-8af0-45c2-9b02-01d76f83cc61	260c43e5-ca20-4caa-914a-3d80588dff85	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	520.00	Transferencia bancaria	2026-11-29 03:53:20.772	3567	\N	CONFIRMADO	2026-11-29 03:53:20.774
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.permissions (id, code, name, module, description) FROM stdin;
a44610f3-45f3-4ac4-b07f-4ee036eb4d9d	customers.read	Consultar clientes	clientes	\N
f0f6b4b8-34f5-45ff-88a3-a390bcaeb26e	customers.create	Crear clientes	clientes	\N
084018eb-0d9e-432e-a40b-92d8f159eb9b	customers.edit	Editar clientes	clientes	\N
ccc6dcd7-5fe3-4ad8-a5a7-57aa20fa1a87	customers.delete	Dar de baja clientes	clientes	\N
1a16d3fc-5cde-4641-a6bb-4fcc32f43141	customers.assign_seller	Asignar vendedores a clientes	clientes	\N
eb30cd6e-e1ab-4d07-bf24-2e937dcccc62	customers.credit_config	Configurar días de crédito	clientes	\N
42ef3a68-a298-45bd-b2d4-fc5ef6ee40ba	notes.read	Consultar notas de entrega	ventas	\N
12f7e22a-9d69-417b-873a-ee97b4451fc1	notes.create	Generar notas de entrega	ventas	\N
dc1edbcf-ad32-417e-9893-3b870578a446	notes.cancel	Anular notas de entrega	ventas	\N
5e7fe20e-3373-4444-9fd8-37d46273aa50	payments.read	Consultar cobranzas y CxC	cobranzas	\N
70ff933c-f676-4a55-b554-171702d89db2	payments.create	Registrar pagos y abonos	cobranzas	\N
75b40a44-9557-414b-b41d-4e7a9a5deed9	prices.read	Consultar lista de precios	precios	\N
abd066a5-23dd-48f1-935e-3698caf436f5	prices.edit	Modificar lista de precios	precios	\N
8c97071c-11c1-4996-866c-3b329208e383	products.read	Consultar catálogo y fichas técnicas	productos	\N
72399abb-f267-44c7-b440-af438a64d9fb	products.manage	Administrar catálogo, fotos y fichas	productos	\N
9be984dd-f219-43b6-b6ed-0fa21d1f8bf0	inventory.read	Consultar inventario y movimientos	inventario	\N
f9d156da-1721-4a25-a48e-faf8a97ca4e6	inventory.entry	Registrar entradas y devoluciones	inventario	\N
f9c325ee-4fd1-41a6-82d3-3da468f50cc6	inventory.open_box	Abrir cajas en inventario	inventario	\N
48a1a865-78fe-4c52-ba4b-f5cdc1eda1b2	inventory.adjust	Realizar ajustes de inventario	inventario	\N
68e617ff-fe3c-4159-a781-4c5ca9ace65d	marketing.read	Consultar presencia de marca y POP	mercadeo	\N
597c82ae-8b50-4016-aa92-5c71becaaa7d	marketing.write	Registrar visitas, POP y fotos	mercadeo	\N
afc22941-c98f-4e2d-8ede-eccd8222d375	reports.read	Consultar y exportar reportes	reportes	\N
c8d7821f-9d34-4122-9459-241931f23c57	intelligence.read	Consultar Joya Intelligence	inteligencia	\N
f54fd398-2eb2-42e4-a0bc-73b95eb4430c	users.manage	Administrar usuarios, roles y permisos	seguridad	\N
1a9fb4a0-3b9c-4a62-a5fc-38bcd93bcc4f	audit.read	Consultar bitácora de auditoría	auditoria	\N
182ece78-7eb9-4c32-ad6e-b1ab4c530406	settings.manage	Configuración general del sistema	configuracion	\N
\.


--
-- Data for Name: price_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.price_history (id, "productId", "previousWholesale", "newWholesale", "previousRetail", "newRetail", currency, reason, "changedById", "changedAt") FROM stdin;
\.


--
-- Data for Name: price_lists; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.price_lists (id, "productId", "wholesalePrice", "retailPrice", currency, "effectiveDate", "updatedById", reason, "isActive", "createdAt") FROM stdin;
46b78459-696b-454b-a6f3-933d18ce3f44	dcfc4d82-5633-476b-810b-4dca8bd38825	120.00	135.00	USD	2026-11-29 02:08:46.608	\N	Precio inicial de referencia del sistema	t	2026-11-29 02:08:46.608
fbc7d600-859c-45c4-9acf-658e78baaa24	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	160.00	180.00	USD	2026-11-29 02:08:46.661	\N	Precio inicial de referencia del sistema	t	2026-11-29 02:08:46.661
0cecfc93-fdf7-4ad0-95d2-d02794b831c2	de9743bf-9721-4d45-84fb-924967a76047	22.00	25.00	USD	2026-11-29 02:08:46.709	\N	Precio inicial de referencia del sistema	t	2026-11-29 02:08:46.709
2f4972da-92f2-4ab2-86e4-2fd9faee0fb1	2ffa84f0-c1de-4789-8341-2a86142769b3	42.00	48.00	USD	2026-11-29 02:08:46.802	\N	Precio inicial de referencia del sistema	t	2026-11-29 02:08:46.802
\.


--
-- Data for Name: product_images; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.product_images (id, "productId", "filePath", "fileName", "isPrimary", "uploadedById", "createdAt") FROM stdin;
\.


--
-- Data for Name: product_technical_sheets; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.product_technical_sheets (id, "productId", "commercialName", brand, "rumType", presentation, "netContent", "bottlesPerBox", "alcoholGrade", "originCountry", manufacturer, description, ingredients, "labelingInfo", "storageConditions", "containerFeatures", barcode, sku, observations, "pdfPath", "updatedById", "updatedAt") FROM stdin;
635b6d59-9b64-476f-9813-63238c3bf6f0	dcfc4d82-5633-476b-810b-4dca8bd38825	Caja de Ron Añejo	Joya Colonial	Ron Añejo	Caja (6 botellas)	700 ml	6	\N	\N	\N	\N	\N	\N	\N	\N	\N	JC-CAJA-ANEJO	\N	\N	\N	2026-11-29 02:08:46.559
b0d217cb-6fe8-4f79-99ee-fd132eeffb3b	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	Caja de Ron Ultra Añejo	Joya Colonial	Ron Ultra Añejo	Caja (4 botellas)	700 ml	4	\N	\N	\N	\N	\N	\N	\N	\N	\N	JC-CAJA-ULTRA	\N	\N	\N	2026-11-29 02:08:46.631
bce27ba6-8ad6-4ec2-af36-4e2bc01c7b0f	de9743bf-9721-4d45-84fb-924967a76047	Botella de Ron Añejo	Joya Colonial	Ron Añejo	Botella individual	700 ml	1	\N	\N	\N	\N	\N	\N	\N	\N	\N	JC-BOT-ANEJO	\N	\N	\N	2026-11-29 02:08:46.68
78e5a1be-fcfa-44e7-b7e2-5a97c1aa9f82	2ffa84f0-c1de-4789-8341-2a86142769b3	Botella de Ron Ultra Añejo	Joya Colonial	Ron Ultra Añejo	Botella individual	700 ml	1	\N	\N	\N	\N	\N	\N	\N	\N	\N	JC-BOT-ULTRA	\N	\N	\N	2026-11-29 02:08:46.733
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (id, sku, name, brand, "rumType", presentation, "netContentMl", "bottlesPerBox", description, "isActive", "isInitial", "createdAt", "updatedAt") FROM stdin;
dcfc4d82-5633-476b-810b-4dca8bd38825	JC-CAJA-ANEJO	Caja de Ron Añejo	Joya Colonial	Ron Añejo	CAJA	700	6	Caja de Ron Añejo Joya Colonial (6 botellas de 700 ml)	t	t	2026-11-29 02:08:46.539	2026-11-29 02:08:46.539
ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	JC-CAJA-ULTRA	Caja de Ron Ultra Añejo	Joya Colonial	Ron Ultra Añejo	CAJA	700	4	Caja de Ron Ultra Añejo Joya Colonial (4 botellas de 700 ml)	t	t	2026-11-29 02:08:46.619	2026-11-29 02:08:46.619
de9743bf-9721-4d45-84fb-924967a76047	JC-BOT-ANEJO	Botella de Ron Añejo	Joya Colonial	Ron Añejo	BOTELLA	700	1	Botella individual de Ron Añejo Joya Colonial (700 ml)	t	t	2026-11-29 02:08:46.666	2026-11-29 02:08:46.666
2ffa84f0-c1de-4789-8341-2a86142769b3	JC-BOT-ULTRA	Botella de Ron Ultra Añejo	Joya Colonial	Ron Ultra Añejo	BOTELLA	700	1	Botella individual de Ron Ultra Añejo Joya Colonial (700 ml)	t	t	2026-11-29 02:08:46.715	2026-11-29 02:08:46.715
\.


--
-- Data for Name: reputation_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reputation_history (id, "customerId", score, classification, details, "recordedAt") FROM stdin;
58bad3b7-976c-4a67-9e74-f05f12f08681	ae54069e-9585-48b7-8d31-92742014f009	64	BUENO	{"paidCount": 0, "totalNotes": 1, "volumeScore": 36.7, "recentBottles": 22, "frequencyScore": 33.3, "complianceScore": 0, "punctualityScore": 100, "recentNotesCount": 1}	2026-11-29 03:13:44.359
ff0567a4-c979-4897-aa61-2a7c8226b46c	ae54069e-9585-48b7-8d31-92742014f009	74	BUENO	{"paidCount": 1, "totalNotes": 1, "volumeScore": 36.7, "recentBottles": 22, "frequencyScore": 33.3, "complianceScore": 100, "punctualityScore": 100, "recentNotesCount": 1}	2026-11-29 03:53:20.827
89dcc8a1-d9e9-434c-be0d-e10255fe04f8	ae54069e-9585-48b7-8d31-92742014f009	88.3	MUY_BUENO	{"paidCount": 1, "totalNotes": 2, "volumeScore": 100, "recentBottles": 66, "frequencyScore": 66.7, "complianceScore": 50, "punctualityScore": 100, "recentNotesCount": 2}	2026-11-29 14:57:17.951
4eb08dc7-3626-4910-87f3-1069cea899ba	ae54069e-9585-48b7-8d31-92742014f009	93.3	EXCELENTE	{"paidCount": 1, "totalNotes": 3, "volumeScore": 100, "recentBottles": 122, "frequencyScore": 100, "complianceScore": 33.3, "punctualityScore": 100, "recentNotesCount": 3}	2026-11-29 15:15:53.316
947fc688-8968-4606-8466-0cbec99cfad8	ae54069e-9585-48b7-8d31-92742014f009	92.5	EXCELENTE	{"paidCount": 1, "totalNotes": 4, "volumeScore": 100, "recentBottles": 170, "frequencyScore": 100, "complianceScore": 25, "punctualityScore": 100, "recentNotesCount": 4}	2026-11-29 15:44:31.301
ac1b8505-9b7c-4bbc-bc21-8400ba3a0932	d7e08ddc-fa35-4d02-b63d-0949608281d0	52.7	REGULAR	{"paidCount": 0, "totalNotes": 1, "volumeScore": 30, "recentBottles": 18, "frequencyScore": 33.3, "complianceScore": 0, "punctualityScore": 80, "recentNotesCount": 1}	2026-11-29 16:43:45.892
98d697db-d988-4474-be86-acbbb11703ea	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	50.7	REGULAR	{"paidCount": 0, "totalNotes": 1, "volumeScore": 20, "recentBottles": 12, "frequencyScore": 33.3, "complianceScore": 0, "punctualityScore": 80, "recentNotesCount": 1}	2026-11-29 16:54:00.608
\.


--
-- Data for Name: role_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.role_permissions ("roleId", "permissionId") FROM stdin;
28f5028a-e868-4061-b3bf-a7ed163e6312	a44610f3-45f3-4ac4-b07f-4ee036eb4d9d
28f5028a-e868-4061-b3bf-a7ed163e6312	f0f6b4b8-34f5-45ff-88a3-a390bcaeb26e
28f5028a-e868-4061-b3bf-a7ed163e6312	084018eb-0d9e-432e-a40b-92d8f159eb9b
28f5028a-e868-4061-b3bf-a7ed163e6312	42ef3a68-a298-45bd-b2d4-fc5ef6ee40ba
28f5028a-e868-4061-b3bf-a7ed163e6312	12f7e22a-9d69-417b-873a-ee97b4451fc1
28f5028a-e868-4061-b3bf-a7ed163e6312	5e7fe20e-3373-4444-9fd8-37d46273aa50
28f5028a-e868-4061-b3bf-a7ed163e6312	70ff933c-f676-4a55-b554-171702d89db2
28f5028a-e868-4061-b3bf-a7ed163e6312	75b40a44-9557-414b-b41d-4e7a9a5deed9
28f5028a-e868-4061-b3bf-a7ed163e6312	8c97071c-11c1-4996-866c-3b329208e383
28f5028a-e868-4061-b3bf-a7ed163e6312	9be984dd-f219-43b6-b6ed-0fa21d1f8bf0
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	a44610f3-45f3-4ac4-b07f-4ee036eb4d9d
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	f0f6b4b8-34f5-45ff-88a3-a390bcaeb26e
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	084018eb-0d9e-432e-a40b-92d8f159eb9b
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	ccc6dcd7-5fe3-4ad8-a5a7-57aa20fa1a87
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	1a16d3fc-5cde-4641-a6bb-4fcc32f43141
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	eb30cd6e-e1ab-4d07-bf24-2e937dcccc62
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	42ef3a68-a298-45bd-b2d4-fc5ef6ee40ba
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	12f7e22a-9d69-417b-873a-ee97b4451fc1
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	dc1edbcf-ad32-417e-9893-3b870578a446
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	5e7fe20e-3373-4444-9fd8-37d46273aa50
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	70ff933c-f676-4a55-b554-171702d89db2
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	75b40a44-9557-414b-b41d-4e7a9a5deed9
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	abd066a5-23dd-48f1-935e-3698caf436f5
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	8c97071c-11c1-4996-866c-3b329208e383
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	9be984dd-f219-43b6-b6ed-0fa21d1f8bf0
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	afc22941-c98f-4e2d-8ede-eccd8222d375
9ea1411e-7209-4b05-bef5-c41de733d5d9	a44610f3-45f3-4ac4-b07f-4ee036eb4d9d
9ea1411e-7209-4b05-bef5-c41de733d5d9	f0f6b4b8-34f5-45ff-88a3-a390bcaeb26e
9ea1411e-7209-4b05-bef5-c41de733d5d9	084018eb-0d9e-432e-a40b-92d8f159eb9b
9ea1411e-7209-4b05-bef5-c41de733d5d9	ccc6dcd7-5fe3-4ad8-a5a7-57aa20fa1a87
9ea1411e-7209-4b05-bef5-c41de733d5d9	1a16d3fc-5cde-4641-a6bb-4fcc32f43141
9ea1411e-7209-4b05-bef5-c41de733d5d9	eb30cd6e-e1ab-4d07-bf24-2e937dcccc62
9ea1411e-7209-4b05-bef5-c41de733d5d9	42ef3a68-a298-45bd-b2d4-fc5ef6ee40ba
9ea1411e-7209-4b05-bef5-c41de733d5d9	12f7e22a-9d69-417b-873a-ee97b4451fc1
9ea1411e-7209-4b05-bef5-c41de733d5d9	dc1edbcf-ad32-417e-9893-3b870578a446
9ea1411e-7209-4b05-bef5-c41de733d5d9	5e7fe20e-3373-4444-9fd8-37d46273aa50
9ea1411e-7209-4b05-bef5-c41de733d5d9	70ff933c-f676-4a55-b554-171702d89db2
9ea1411e-7209-4b05-bef5-c41de733d5d9	75b40a44-9557-414b-b41d-4e7a9a5deed9
9ea1411e-7209-4b05-bef5-c41de733d5d9	abd066a5-23dd-48f1-935e-3698caf436f5
9ea1411e-7209-4b05-bef5-c41de733d5d9	8c97071c-11c1-4996-866c-3b329208e383
9ea1411e-7209-4b05-bef5-c41de733d5d9	72399abb-f267-44c7-b440-af438a64d9fb
9ea1411e-7209-4b05-bef5-c41de733d5d9	9be984dd-f219-43b6-b6ed-0fa21d1f8bf0
9ea1411e-7209-4b05-bef5-c41de733d5d9	f9d156da-1721-4a25-a48e-faf8a97ca4e6
9ea1411e-7209-4b05-bef5-c41de733d5d9	f9c325ee-4fd1-41a6-82d3-3da468f50cc6
9ea1411e-7209-4b05-bef5-c41de733d5d9	48a1a865-78fe-4c52-ba4b-f5cdc1eda1b2
9ea1411e-7209-4b05-bef5-c41de733d5d9	68e617ff-fe3c-4159-a781-4c5ca9ace65d
9ea1411e-7209-4b05-bef5-c41de733d5d9	597c82ae-8b50-4016-aa92-5c71becaaa7d
9ea1411e-7209-4b05-bef5-c41de733d5d9	afc22941-c98f-4e2d-8ede-eccd8222d375
9ea1411e-7209-4b05-bef5-c41de733d5d9	c8d7821f-9d34-4122-9459-241931f23c57
9ea1411e-7209-4b05-bef5-c41de733d5d9	f54fd398-2eb2-42e4-a0bc-73b95eb4430c
9ea1411e-7209-4b05-bef5-c41de733d5d9	1a9fb4a0-3b9c-4a62-a5fc-38bcd93bcc4f
9ea1411e-7209-4b05-bef5-c41de733d5d9	182ece78-7eb9-4c32-ad6e-b1ab4c530406
bd0b19a2-e873-4ad0-9f79-1609de4e5cf3	a44610f3-45f3-4ac4-b07f-4ee036eb4d9d
bd0b19a2-e873-4ad0-9f79-1609de4e5cf3	68e617ff-fe3c-4159-a781-4c5ca9ace65d
bd0b19a2-e873-4ad0-9f79-1609de4e5cf3	597c82ae-8b50-4016-aa92-5c71becaaa7d
eec5952a-ae0a-44a9-9682-f70e6148575f	8c97071c-11c1-4996-866c-3b329208e383
eec5952a-ae0a-44a9-9682-f70e6148575f	72399abb-f267-44c7-b440-af438a64d9fb
eec5952a-ae0a-44a9-9682-f70e6148575f	9be984dd-f219-43b6-b6ed-0fa21d1f8bf0
eec5952a-ae0a-44a9-9682-f70e6148575f	f9d156da-1721-4a25-a48e-faf8a97ca4e6
eec5952a-ae0a-44a9-9682-f70e6148575f	f9c325ee-4fd1-41a6-82d3-3da468f50cc6
eec5952a-ae0a-44a9-9682-f70e6148575f	48a1a865-78fe-4c52-ba4b-f5cdc1eda1b2
eec5952a-ae0a-44a9-9682-f70e6148575f	afc22941-c98f-4e2d-8ede-eccd8222d375
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	a44610f3-45f3-4ac4-b07f-4ee036eb4d9d
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	42ef3a68-a298-45bd-b2d4-fc5ef6ee40ba
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	5e7fe20e-3373-4444-9fd8-37d46273aa50
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	75b40a44-9557-414b-b41d-4e7a9a5deed9
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	8c97071c-11c1-4996-866c-3b329208e383
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	9be984dd-f219-43b6-b6ed-0fa21d1f8bf0
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	68e617ff-fe3c-4159-a781-4c5ca9ace65d
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	afc22941-c98f-4e2d-8ede-eccd8222d375
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	c8d7821f-9d34-4122-9459-241931f23c57
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.roles (id, code, name, description, "departmentId", "createdAt") FROM stdin;
28f5028a-e868-4061-b3bf-a7ed163e6312	VENDEDOR	Vendedor	Fuerza de ventas en campo (móvil)	ca810e16-d0c7-4916-8455-8a985016101d	2026-11-29 02:08:46.179
4025e2cf-bfb3-4ece-b6b3-111184dd25ed	SUPERVISOR	Supervisor de Ventas	Supervisión comercial, precios y créditos	ca810e16-d0c7-4916-8455-8a985016101d	2026-11-29 02:08:46.203
9ea1411e-7209-4b05-bef5-c41de733d5d9	ADMIN_MASTER	Administrador Master	Acceso administrativo global al sistema	1bce1927-a2f2-4568-bdce-53e5f935bf13	2026-11-29 02:08:46.217
bd0b19a2-e873-4ad0-9f79-1609de4e5cf3	MERCADERISTA	Mercaderista	Presencia de marca y material POP (sin acceso financiero)	fe5f0c4c-c083-4c82-81d9-6c3be0fbf886	2026-11-29 02:08:46.232
eec5952a-ae0a-44a9-9682-f70e6148575f	ALMACEN	Encargado de Almacén	Control de inventario, catálogo y fichas técnicas	00267369-7c4b-4256-be37-fcd6489cff22	2026-11-29 02:08:46.246
2fa6eeaf-f66b-40e9-88ec-9b194c973c68	DUENO	Dueño de la Marca	Dirección General — perfil exclusivamente de consulta	1d9b6f80-f964-4acc-bd93-42237af5ae89	2026-11-29 02:08:46.262
\.


--
-- Data for Name: sales_order_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sales_order_items (id, "salesOrderId", "productId", "quantityBoxes", "quantityBottles", "equivalentBottles", "priceType", "unitPrice", subtotal) FROM stdin;
5ea3d7f4-9954-48da-a0b5-bd8180e386e1	af1bbe5c-88eb-4e78-ab46-770622edcd2b	dcfc4d82-5633-476b-810b-4dca8bd38825	2	0	12	MAYOR	120.00	240.00
a654a554-8490-425d-9828-013bbce28fad	af1bbe5c-88eb-4e78-ab46-770622edcd2b	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	7	0	28	MAYOR	160.00	1120.00
c623e3b1-9718-4bd5-be79-5dbe2251b875	af1bbe5c-88eb-4e78-ab46-770622edcd2b	de9743bf-9721-4d45-84fb-924967a76047	0	4	4	MAYOR	22.00	88.00
a2f7c070-b8fb-4dc3-985f-f4b4cf413db6	d645d50f-809d-4b1f-b1bd-e5cd58f9107d	dcfc4d82-5633-476b-810b-4dca8bd38825	8	0	48	MAYOR	120.00	960.00
025d8ee7-a47c-49dc-9cde-4ee54ee611f0	d645d50f-809d-4b1f-b1bd-e5cd58f9107d	ae5095a6-ed4e-48df-b6a8-07d5a7ea6490	2	0	8	EXONERADO	0.00	0.00
8aa49277-a461-4f8d-ae02-bdcedbd7d08d	5c62badb-9934-4517-932d-9f90e2c4d3d3	dcfc4d82-5633-476b-810b-4dca8bd38825	8	0	48	MAYOR	120.00	960.00
8bc28b8d-bb46-43c4-9008-514812834a92	d10517ed-61f9-4866-9a3a-24e9a1e2c38f	dcfc4d82-5633-476b-810b-4dca8bd38825	3	0	18	MAYOR	120.00	360.00
f3b26af8-3ab0-498c-99b2-820cb3a09561	765dae40-43e9-4a62-837b-6def85359640	dcfc4d82-5633-476b-810b-4dca8bd38825	2	0	12	MAYOR	120.00	240.00
\.


--
-- Data for Name: sales_orders; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sales_orders (id, correlative, uuid, "customerId", "sellerId", status, "paymentCondition", "creditDays", "issuedAt", "dueDate", subtotal, "taxRate", "taxAmount", total, observations, "pdfPath", "customerSnapshot", "deliveryNoteId", "approvedById", "approvedAt", "createdAt", "updatedAt", "discountAmount") FROM stdin;
af1bbe5c-88eb-4e78-ab46-770622edcd2b	PED-000001	21ee1306-6eab-49d3-82c6-f3e18c1a2493	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	APROBADO	CREDITO	30	2026-11-29 14:56:23.097	2026-12-29 14:56:23.097	1448.00	0.00	0.00	1448.00	\N	/uploads/orders/PED-000001.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	9443f4b8-9698-4730-b0e8-a72565041776	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	2026-11-29 14:57:17.989	2026-11-29 14:56:23.143	2026-11-29 14:57:17.991	0.00
d645d50f-809d-4b1f-b1bd-e5cd58f9107d	PED-000002	a5837fe5-2b20-4773-aa7a-e5537f5afc7c	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	APROBADO	CREDITO	30	2026-11-29 15:14:17.507	2026-12-29 15:14:17.507	960.00	0.00	0.00	0.00	\N	/uploads/orders/PED-000002.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	063fdc54-86d2-462a-831d-d4aa9d5f6da5	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	2026-11-29 15:15:53.36	2026-11-29 15:14:17.566	2026-11-29 15:15:53.361	960.00
5c62badb-9934-4517-932d-9f90e2c4d3d3	PED-000003	6439d25d-7f3c-40e3-9bab-3bf2a23fdc82	ae54069e-9585-48b7-8d31-92742014f009	f7caf804-979b-4ae8-8501-b7bd6bddfd51	APROBADO	CREDITO	30	2026-11-29 15:43:22.852	2026-12-29 15:43:22.852	960.00	0.00	0.00	960.00	\N	/uploads/orders/PED-000003.pdf	{"rif": "12414134", "phone": "0412498673", "businessName": "Ricardo Sanchez", "fiscalAddress": "Caracas"}	b2c6e03b-c186-4923-bb7c-03c850305bf0	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	2026-11-29 15:44:31.345	2026-11-29 15:43:22.922	2026-11-29 15:44:31.346	0.00
d10517ed-61f9-4866-9a3a-24e9a1e2c38f	PED-000004	77590c59-2a67-4e77-8b84-ebebe82db9a8	d7e08ddc-fa35-4d02-b63d-0949608281d0	206c9fb6-f53f-4860-b5fb-d164f0c4469a	APROBADO	CREDITO	0	2026-11-29 16:43:29.296	2026-11-29 16:43:29.296	360.00	0.00	0.00	360.00	\N	/uploads/orders/PED-000004.pdf	{"rif": "GFDFDFH", "phone": "r2353454543346", "businessName": "sdgdfgdf", "fiscalAddress": "sdsdgsgsdsgs"}	03fcf752-3336-42b3-a1ee-40e7c0c8f15d	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	2026-11-29 16:43:45.929	2026-11-29 16:43:29.322	2026-11-29 16:43:45.93	0.00
765dae40-43e9-4a62-837b-6def85359640	PED-000005	affe4f1c-3c6a-434e-acbf-c7d7ab472a9c	4e12a0cc-5d87-457c-a52e-a0d56f7ba2c2	9d783cb8-5d3d-4560-8af9-08406ac07ee1	APROBADO	CONTADO	0	2026-11-29 16:53:21.591	2026-11-29 16:53:21.591	240.00	0.00	0.00	240.00	\N	/uploads/orders/PED-000005.pdf	{"rif": "DSFSDSDDSSDG", "phone": "543345", "businessName": "dgsd", "fiscalAddress": "dsgsdgdsgsdgsdgsdg"}	b4ff3e6c-748e-4057-83ef-8643e7bad8fa	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	2026-11-29 16:54:00.646	2026-11-29 16:53:21.623	2026-11-29 16:54:00.647	0.00
\.


--
-- Data for Name: user_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_permissions ("userId", "permissionId", granted) FROM stdin;
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_sessions (id, "userId", "refreshTokenHash", "userAgent", "ipAddress", "expiresAt", "revokedAt", "createdAt") FROM stdin;
ee645688-a372-4c0d-8820-424cc368f0ef	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$qKNtFDv7piFFVi09yrOvwOR8oQhaqnTZ17Gy90XZEnDAGmtyDrBdu	Mozilla/5.0 (Windows NT; Windows NT 10.0; es-EC) WindowsPowerShell/5.1.26100.9818	::1	2026-12-06 02:11:43.345	\N	2026-11-29 02:11:43.347
b3748de3-d0ea-415e-9db8-e9072479de8e	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$0mPkA7aNUVgjMVCMsqUWVeI3LrKFE2wqI95Au27UC64G/i33UwNFS	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:14:29.582	2026-11-29 02:22:30.718	2026-11-29 02:14:29.583
0de6d098-b678-4534-81bc-81e90c6fde28	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$S/F8Lf.9dyIloni5XEnh4e8fql9j3hF3s/HRmHmUWq9dZqd5LadL2	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:22:51.58	2026-11-29 02:23:47.442	2026-11-29 02:22:51.581
bcb19d78-82ff-4e4c-b826-31ed85209988	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$84JnyGaQ6rU0yYu4M2TK4OIVhpe9ulGonrReYDHCs3MCEDSIDuU1K	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:23:52.381	2026-11-29 02:25:26.765	2026-11-29 02:23:52.382
3b8bfe0c-07a7-48c7-828d-685341bed629	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$acA42DR5OcWqQeeVQ6AbDesnaD5IZnlPeP2UZhs5tahgNi2VPPtwG	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:25:43.815	2026-11-29 02:26:31.313	2026-11-29 02:25:43.816
c040ccf8-e471-49fc-88a6-debe3ac55c69	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$bqeKymv0cfSRt4F0GRwXU.k.sKMoSQSeYPk0ADT12gGKtNpR6pI5a	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:30:37.087	2026-11-29 02:30:52.103	2026-11-29 02:30:37.089
504e254e-620e-4179-b971-8a41c1b9680b	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$pO2W0XsfVpMISPWBXWK7I.mfVsvNaGdubHagKCpe/4RhwzU/RTCEC	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:31:20.154	2026-11-29 02:46:58.675	2026-11-29 02:31:20.156
0ba56536-8d14-4e09-bb10-59a63d920295	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$yJ/fIDNjE0Nav9IwY13lneAtn2WvBsR6kgREkZPrk1A2t/pqP4V5W	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:48:27.502	\N	2026-11-29 02:48:27.503
b496d2c6-ca13-45d6-a8a0-7928ae4b1d7f	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$dGKGpnfQtIzZYNRqbcWYrucb3enA273OrILQ9qCs4uPUOzB/pXtIG	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 02:51:30.478	2026-11-29 02:55:49.391	2026-11-29 02:51:30.479
14f438fb-49bc-489e-82fa-f20654a2a681	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$2fKWt4TD9GK2zoZlcEA2beMX5DpJEj.9jQqP58MlsktolSlQ7e31K	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:05:44.608	2026-11-29 03:09:29.86	2026-11-29 03:05:44.611
49832074-95ef-49be-809d-bb2fb90e6862	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$jJgrcGX205K1JbCFk/OlgOjqCRK/oVnn77GfIAcJnnhK05VpmfLym	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:11:18.544	2026-11-29 03:11:23.322	2026-11-29 03:11:18.546
7732a8a4-556a-4ca4-a4ca-79e6286ba492	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$6zfpJFLKucug4J9.CEOeZOrMzW8tCqagA6dtpuRunFw6qm/qffPim	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:11:41.302	2026-11-29 03:13:14.689	2026-11-29 03:11:41.304
e582036a-6cc6-498b-bc6c-b1da6157136b	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$6kEDqH.bzfD0LJ18gteqluGC6NImGvWrgvqucaNIy81wnCeppxN8u	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:13:19.409	2026-11-29 03:19:10.238	2026-11-29 03:13:19.41
9d891e39-7308-42f1-9832-5c46697219ab	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$aeyVgjDrG0LHj6mYyQmOUusF9wVJP.tsPw3Mce1g5ikIr3aNXUBF.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:19:28.617	2026-11-29 03:27:18.867	2026-11-29 03:19:28.619
060f9913-27dc-4b08-ba8f-42277d0a9f5b	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$5cpLwQEN1TBLD8gIkLYJPefsfn5Yk4F/dsvdehh1HAN0lg4gef0em	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:29:21.867	2026-11-29 03:32:45.225	2026-11-29 03:29:21.869
f22cf8c0-3dba-46fe-9057-f6cf0c1d726d	80820f01-9d26-4308-839a-17b950aa3095	$2b$08$r/pDdM5pdHQUA1YAbZDcweVwCpKeSBVl2NNGbsydNQhbFkP6lT4Qq	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:32:56.788	2026-11-29 03:34:25.391	2026-11-29 03:32:56.79
217ffe1e-799e-4ef7-8d91-9bf0cd07a756	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$XngRGR67afWOFVXN3i1HZua9jvGxWYVQwKDll8iBCo4S4Nf7V1d.a	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:34:31.783	2026-11-29 03:36:14.967	2026-11-29 03:34:31.784
a836edca-2414-4919-9164-42af977edefe	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$.YcbAfsoG/9MFvQNTzz/4eMH27rra8kE0Jv482DC.Xlbq8DVYu.12	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:38:31.632	2026-11-29 03:40:11.292	2026-11-29 03:38:31.634
fadf37de-dad3-44c7-9339-d42b2cd78f34	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$YC32tYstfn1nosGatgkOwuinH7fq5UjacG25qz5z4wZ.JLvW.fz3K	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:40:57.498	2026-11-29 03:41:13.858	2026-11-29 03:40:57.499
e6c443f3-05af-47ed-afb5-d9d1a9e65cad	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$tn6jaICYWg5DGOUM0aHpseyo6EN8nf2csrs8.zzmTUURZaWPH2NLa	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:43:07.235	2026-11-29 03:50:26.157	2026-11-29 03:43:07.236
6aa19921-9c89-477e-bc49-9163563548a9	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$amUwKLWsTprapEHZB2UGpOGblih7QceupKrI6T5hIeVuMcFS6xx/i	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:50:36.315	2026-11-29 03:50:43.256	2026-11-29 03:50:36.317
45e9a1df-3848-4cd5-b03e-9c2084bc974e	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$xbs3wuczDv3UO./6OoFRT.9zhM.pnE35gF0Bkd0HynVTFksjWF.ue	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:52:19.486	2026-11-29 03:54:12.655	2026-11-29 03:52:19.488
bee99b35-a2ea-4e29-a178-905845adbd40	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$jQeLNtVc/QtT2QZoXQuek.WOadoedEwTBN2kipoOQTKkyZlxCBRKC	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 03:54:19.549	2026-11-29 03:57:57.204	2026-11-29 03:54:19.551
2b99f19a-32c7-44b0-aede-aac2b7474a70	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$VaCZ7oS.COAHc6JU.v9h6.sORZelaMkRuKIk7Rbvb62a6xLhKCmz.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 04:00:19.692	\N	2026-11-29 04:00:19.695
f7c9b610-f0d2-4da3-a8d3-c1c374f9681a	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$GHPn09DbJMEXZINDM7sUlutPEltNmBuGQB4yZWubvLWfBnxLJE8lu	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:18:43.061	2026-11-29 14:19:20.195	2026-11-29 14:18:43.065
3fa0eb89-4bbc-464a-a78d-7570924b5b9e	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$FAxTL8OIP1a4hMyWI./Wg.RqU45DK5ZQK/zfvU/7W5tQuSHIzFYL6	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:19:29.683	2026-11-29 14:21:06.396	2026-11-29 14:19:29.685
190616b6-a0c7-4db3-b7a0-3884ca47afe8	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$WD/4R3R6c8bUnPX6LYAQJ.YsPrNE.ctwYKKjITTVCQHckZmHxwe8i	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:21:13.432	2026-11-29 14:26:30.172	2026-11-29 14:21:13.434
5543572a-2879-4531-bc58-ad3d21246bd5	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$Vt9e6CskaH65XaKg/LZJVeIwdnZKv8dR1VQa022wF/lEVRTQEpv.W	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:26:35.014	2026-11-29 14:55:15.462	2026-11-29 14:26:35.019
99531827-c7e2-4e74-8643-f2e89e389e05	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$Nc6xV1NNjQQ.PRCmfwjLAuWDxioscebGuNKe0T/LAWrUXfGvFGRcm	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:55:25.408	2026-11-29 14:56:36.572	2026-11-29 14:55:25.41
cfb198ed-9de3-49b1-89b2-eb30b0ecb5bd	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$3g9iPnoHt7Hny/2/GgGr/OVNiuZJHBqKwfehqcMozCk7pXEOF5aTW	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:56:41.414	2026-11-29 14:58:21.138	2026-11-29 14:56:41.416
f37df230-e58a-4899-8656-b7b77a762432	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$6z18uAEkmbuF0F0I5BjaxuT9lWv6/RruvHannjVZAFiz/1QXj46Ym	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 14:58:25.735	\N	2026-11-29 14:58:25.737
76d7bb4e-8d07-4e70-87e1-45df81506c99	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$HqYbhk7xSgbEgjknlnoBE.hw3pMc.ZcBMuJdeQsfTf7e2PnXDcTTW	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::1	2026-12-06 14:12:21.452	2026-11-29 15:12:27.09	2026-11-29 14:12:21.455
4bd0127b-70a6-4a4c-861a-cabbce628bcf	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$T3VCs.js34J.UzJBuU.10uypLb6DX8M58c/c3NQebRci9261G929K	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:12:53.703	2026-11-29 15:15:30.258	2026-11-29 15:12:53.706
6827d6d5-8c0e-45b3-8b8f-ba535b98311e	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$lel7vaaVckZ7jHtvpGNtBO7HbqCGWjBeBA7nQYBKNkVYuHrv9nPWq	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:15:35.326	2026-11-29 15:16:13.768	2026-11-29 15:15:35.328
90826f21-9c5e-4ea8-a578-c236b06b90ad	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$rMyH3yb92xl8m22Skdkis.m7nCOZbZ1Pg2WFUbkxxvzc2nWnKQXzK	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:16:17.834	2026-11-29 15:20:46.31	2026-11-29 15:16:17.835
cfe4c285-ce5e-4fd3-a2e8-ecbc0d3ea319	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$aRZyCHsNC3WFrBeunN09Aej.8RMYPuTNP7dyyDd8QREfeLDFBixQe	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:20:59.077	2026-11-29 15:22:14.256	2026-11-29 15:20:59.079
06cf7d0c-725b-43ba-ab6f-4de51b744a90	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$NMAMLQR7PwCQ3sHT/Xw3VuA7qC2y9jdgP1.Qn7eubIwGRIr3jYeZS	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:23:43.439	2026-11-29 15:29:53.269	2026-11-29 15:23:43.44
fa163827-5359-478f-8416-48c44171a1a5	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$dWpTvqLG2B69gV/yi6/Cm.x.u5eGha4K3OHyQ/XyoLOz1cjr9OfPe	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:30:00.851	2026-11-29 15:32:44.891	2026-11-29 15:30:00.852
b97e8719-c6c1-415d-a02a-7ba69e0feb15	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$vgLkmaWySJFJhIsGFg.xj.4Te0fkcTsSXfFdmO.8RsY6EJXtKOBae	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:33:01.322	2026-11-29 15:42:48.807	2026-11-29 15:33:01.323
d3dfa1e9-79f2-4c14-aa46-762c41e6e947	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$kEAn16KQUbC3GtnLxBoBv.gNMCvit/2drv9q7eLCO2jmnnLm52zeK	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:42:56.986	2026-11-29 15:44:09.355	2026-11-29 15:42:56.987
f2438140-8a72-430d-9b87-73c73b8640fe	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$J063j1vDdywIQgqb6RRc.eeYO9C7YfBLApYQOyzOKvNryBrXOKRcS	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:44:13.675	2026-11-29 15:51:49.738	2026-11-29 15:44:13.676
393a2e07-ba1e-41dc-8d1b-7550a3eb4476	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$DhtVRc8p2cphrtlkireabOLI4es2X3clwwXk929Vit0HTpAPAnX6m	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:51:53.028	2026-11-29 15:53:50.907	2026-11-29 15:51:53.029
92d37bbd-2de2-4390-8df6-925c569a1d2a	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$v3xS8MtuthyGhbeevxr0..Ea55IT9VHMchARzGMrmdGCE8G/tN4ra	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 15:53:55.647	2026-11-29 16:10:46.567	2026-11-29 15:53:55.648
587e31e0-422a-4b47-8fc5-0233d0ca7359	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$LkLtDQO2yL33esZsHxeuHuXhFEJbmX9r3kpmAAWG46cRmQ0o3Put6	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:10:55.311	2026-11-29 16:13:56.239	2026-11-29 16:10:55.312
0ef9b13b-9017-4232-a17e-ce19b7c04416	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$4RelvnuFD8hF.NJOBOCGBO7Bqg4KUcVvf0DxqyXYJSwvDjCHsMEeW	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:14:21.272	2026-11-29 16:24:46.738	2026-11-29 16:14:21.274
7943620f-7388-4ee2-a6a2-5f1478f1fc28	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$xkqE8gVhvC6FbKZ4zJIuTOh5OazYCb.12G6cxEKFLEpYWs5Ovd8ua	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:33:07.802	2026-11-29 16:39:12.428	2026-11-29 16:33:07.807
d027f6c7-6a1a-46c2-b2b7-175b72cf6840	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$LoT688Q41FqEoJ0hULVFkOLGgJrgmXr7KGxIj0u.QIcwwKd9a5E9S	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:39:21.606	2026-11-29 16:40:20.327	2026-11-29 16:39:21.607
76cd2135-b85c-49ee-b3d3-e528e2e58b50	9d783cb8-5d3d-4560-8af9-08406ac07ee1	$2b$08$sEyvwNerrH1Ge8DV3IjJr.jy4JEIlqO6E267ATUUUc1WcIlzlCshu	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:40:28.872	2026-11-29 16:40:46.959	2026-11-29 16:40:28.874
79b00bc2-3768-4385-81e1-a6973078cc24	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$ncFqxC./ArU8b0UP9sBcPeqL1M8/s1/N765gexL2z5TKa5BoEx27q	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:40:49.115	2026-11-29 16:40:58.002	2026-11-29 16:40:49.117
e74afa2c-a031-433c-88e8-ecb907779ae8	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$CNJ53wvQw7VR1bh.KjVcBexcmo2gHdjMRFxyV31/HSeCE9gbDJLka	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:41:23.679	2026-11-29 16:41:40.854	2026-11-29 16:41:23.68
ef9ed009-93df-4229-8b22-f1ce8c8a08f2	9d783cb8-5d3d-4560-8af9-08406ac07ee1	$2b$08$A.DNwy0nN2TE3K.DOTuwKe2VKNZAQztD04JTszvwDYK1RRLczqx9q	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:41:46.225	2026-11-29 16:41:53.508	2026-11-29 16:41:46.227
917162f8-431f-41ad-b1d6-e769ba9a2a59	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$QgkH949fq8KszRag/v9pzexTzh2vJSq6EpL7qvAxwaPdj.pC3KxRC	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:41:56.04	2026-11-29 16:42:29.389	2026-11-29 16:41:56.042
dca687e0-a875-48c6-8d45-5b5e33b9886a	206c9fb6-f53f-4860-b5fb-d164f0c4469a	$2b$08$jE7SaTSIaXdWfL3cwg4u5eNPaY9nmCwpfZqKtw5luC4qLX3zW9IZ.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:42:34.199	2026-11-29 16:42:40.186	2026-11-29 16:42:34.201
ad49b7ce-5fa1-46b2-b01b-f22d8a2ab154	206c9fb6-f53f-4860-b5fb-d164f0c4469a	$2b$08$vWTMdE3yRHzMUnQdTrXGBOP.p.3RJXc2xbOtsbIP7sU9Sk0N5pKTW	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:42:41.626	2026-11-29 16:43:34.559	2026-11-29 16:42:41.628
14a81714-5e55-4dfc-b771-5553c55a45ff	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$75GFWuOi8LKBDhmElgCzpOByQyp2cCqBaH5bfkvD1HeARsZHc7hCu	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:43:38.04	2026-11-29 16:46:35.401	2026-11-29 16:43:38.041
4d6dd86d-350f-415c-999d-55d0df84d3b6	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$yMqUJVVJdQJI09bzgp6Ar.ODxQzoCe13gHJ5yjCMBu2six.TrqsDS	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:46:50.316	2026-11-29 16:52:39.046	2026-11-29 16:46:50.318
5f974821-5ddb-4d9b-b72d-8b48f8ac6671	9d783cb8-5d3d-4560-8af9-08406ac07ee1	$2b$08$ANPfznd9QZHvE6UWvCbJ7eVV0/4SYdFiNPrtBNV6UgPSwgackB8q6	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:52:48.601	2026-11-29 16:53:34.083	2026-11-29 16:52:48.602
31e03a7d-3122-4733-a1fa-85351f15525a	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$R7Ypc9KygOHqgPR1Z/mP9uMoARhJIh.9FuzuU3JH7vM8SNqynD8cC	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:53:38.525	2026-11-29 16:54:31.568	2026-11-29 16:53:38.526
9ceb13de-1f7f-4d56-a198-2d2ee57bbe5c	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$9aw7u17TsucOe2dyhd8Q2uLp5N23PhuDdH7q6rlUTDiZcyWoZ7WsC	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 16:54:34.981	2026-11-29 17:06:33.916	2026-11-29 16:54:34.983
3feff5c0-758f-4359-9456-992b483ed838	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$MXOm99WA9HO9xArpdoYHTe12uQrh4zx81Woywacn8DKcaEO2LkXxy	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 17:06:43.516	2026-11-29 17:07:36.11	2026-11-29 17:06:43.517
669cb2cf-2087-44c1-909e-7efbb083c8f3	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$jUO1dLkTLEn4ARvSAS9/c.SPkSPxOicmeK.bWjNf2FhpzIGcSYe46	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 17:07:43.352	2026-11-29 17:08:48.898	2026-11-29 17:07:43.354
c76be840-6d8b-473d-8bed-5e21d85ad506	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$kTWj.MJuGTdOLaOJSscH7ui/kQPUPhQyAtwd9z5rGDz.Sk7VXztJK	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 17:08:51.657	2026-11-29 17:08:56.247	2026-11-29 17:08:51.658
f79a4dd8-16c0-4d6c-8c39-798a01c5fc7a	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$HYNsHykBqr2x/cJ.Vib4FOvuACs2kSr7aKFGHSjdhZVfrQ/LxgZqy	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 17:09:08.969	2026-11-29 17:11:38.116	2026-11-29 17:09:08.97
a8fa0596-98ed-4d09-b2c0-68e026c385f6	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$oeYABnd9PUZcm4JuMDLfDedZqN2/UyXg935yZj/kmenNuoHzhvMdq	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 17:38:23.263	2026-11-29 17:38:33.221	2026-11-29 17:38:23.267
c741c469-dd9a-4e7d-8c50-bf77d93d5fc8	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$i27zJZQF12GFV6qEVpoFxuyRZc7jvUjFQH.b9oLxXT98.kt7./slW	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:20:48.673	2026-11-29 18:21:05.195	2026-11-29 18:20:48.676
599db4e0-0460-4f17-b38a-ac031ca0f2e6	ef7e5e1c-48ad-4ad0-b803-fc35fd549845	$2b$08$zDlj/DJwbfMXGbwZsPAVouEMT8jyczectIKFM4ja1n5pgM1G9bV.a	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:35:47.301	2026-11-29 18:35:51.208	2026-11-29 18:35:47.302
71785035-d180-4407-a138-b6802cc96558	f7caf804-979b-4ae8-8501-b7bd6bddfd51	$2b$08$8o2BkLYlVzvwVzky53vKb.DsGkjMob.Uxxdz28mJnyiwRAFMWQOD.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:46:35.209	2026-11-29 18:47:31.257	2026-11-29 18:46:35.215
dce0d986-61cb-4bb6-b38f-112f95d17012	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$FcwFRv31DJ.LoNNBrqPFPOQliud4WTUu1hfqRoBqnjQrq4BBzRTZ.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:47:36.84	2026-11-29 18:48:52.499	2026-11-29 18:47:36.841
e3b82915-50a1-4ef4-9fbd-351af17241ef	864b9b2d-eeeb-4d2b-9372-3266169a117c	$2b$08$rpYWPBu.VfwrQ.byALJmneB1884ZP98nrhPqGSitiYwH37MWRvuqC	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:48:56.595	2026-11-29 18:49:49.161	2026-11-29 18:48:56.596
d1c98ce5-6da0-4f9b-abf0-4ae76cb594bf	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$fcofpG7VqPd.9kX0Dp3QR.mc9VylgLZ7KpX30YnUDWtSsUe8RF8h.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:49:52.045	2026-11-29 18:50:11.088	2026-11-29 18:49:52.047
63a3c00e-2a58-4895-ab4c-53f37ac0521c	8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	$2b$08$l6674WBE3qTv2qXeRhghEOwcHZEo9O1OFweDcxKl.AzYJCke1Op9.	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:50:14.567	2026-11-29 18:50:36.445	2026-11-29 18:50:14.569
bb52a663-0e5c-4208-9ff8-368ad1d35d8d	66866955-b23d-4637-8e4d-548f523f9eee	$2b$08$EdpGWRQenzTcnU5sWLa1NuwmrQodwwkt3P2NRrTmXfg2EKn8a3.EO	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:50:38.846	2026-11-29 18:50:53.857	2026-11-29 18:50:38.847
6a9c8217-ddb8-44cd-9a08-75cbbf8e4dc0	206c9fb6-f53f-4860-b5fb-d164f0c4469a	$2b$08$VM2Sj.GuuUwXyTFt08iLeOGWayxg5r5GsA7.ZiJIR2bF0Kxag87Ta	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.35.2	::ffff:127.0.0.1	2026-12-06 18:50:57.99	\N	2026-11-29 18:50:57.992
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, username, email, "passwordHash", "fullName", phone, "isActive", "departmentId", "roleId", "createdAt", "updatedAt") FROM stdin;
ef7e5e1c-48ad-4ad0-b803-fc35fd549845	almacen	\N	$2b$10$OACLe0l/VVLw.ZZ.Mp0h1ulQUIxtE/XCiPkQUTPPnsGqdFJy7Xv8.	Luiggy Silva	04123360936	t	00267369-7c4b-4256-be37-fcd6489cff22	eec5952a-ae0a-44a9-9682-f70e6148575f	2026-11-29 02:08:46.489	2026-11-29 02:46:23.143
8380bd7f-e78d-49c4-9a4a-2e29c6c9257c	supervisor	\N	$2b$10$OACLe0l/VVLw.ZZ.Mp0h1ulQUIxtE/XCiPkQUTPPnsGqdFJy7Xv8.	Luiggy Silva	04123360936	t	ca810e16-d0c7-4916-8455-8a985016101d	4025e2cf-bfb3-4ece-b6b3-111184dd25ed	2026-11-29 02:08:46.47	2026-11-29 02:46:28.367
f7caf804-979b-4ae8-8501-b7bd6bddfd51	vendedor1	\N	$2b$10$OACLe0l/VVLw.ZZ.Mp0h1ulQUIxtE/XCiPkQUTPPnsGqdFJy7Xv8.	Edgar Solorzano	04125943289	t	ca810e16-d0c7-4916-8455-8a985016101d	28f5028a-e868-4061-b3bf-a7ed163e6312	2026-11-29 02:08:46.415	2026-11-29 02:46:37.765
66866955-b23d-4637-8e4d-548f523f9eee	admin	\N	$2b$10$OACLe0l/VVLw.ZZ.Mp0h1ulQUIxtE/XCiPkQUTPPnsGqdFJy7Xv8.	Administrador Master	\N	t	1bce1927-a2f2-4568-bdce-53e5f935bf13	9ea1411e-7209-4b05-bef5-c41de733d5d9	2026-11-29 02:08:46.39	2026-11-29 02:46:48.132
80820f01-9d26-4308-839a-17b950aa3095	mercadeo	\N	$2b$10$OACLe0l/VVLw.ZZ.Mp0h1ulQUIxtE/XCiPkQUTPPnsGqdFJy7Xv8.	Samuel	04242065099	t	fe5f0c4c-c083-4c82-81d9-6c3be0fbf886	bd0b19a2-e873-4ad0-9f79-1609de4e5cf3	2026-11-29 02:08:46.512	2026-11-29 14:12:46.445
864b9b2d-eeeb-4d2b-9372-3266169a117c	ricardo	ricardojsanchez2022@gmail.com	$2b$10$OACLe0l/VVLw.ZZ.Mp0h1ulQUIxtE/XCiPkQUTPPnsGqdFJy7Xv8.	Ricardo Sanchez	04120870294	t	1d9b6f80-f964-4acc-bd93-42237af5ae89	2fa6eeaf-f66b-40e9-88ec-9b194c973c68	2026-11-29 02:08:46.527	2026-11-29 15:53:39.905
9d783cb8-5d3d-4560-8af9-08406ac07ee1	vendedor2	\N	$2b$10$t/4g6wbpzqPGEGmV3Torz.KiAokQ3U7OvW4iMz4BLPRa9adSs/WxS	Ricardo Jose	\N	t	ca810e16-d0c7-4916-8455-8a985016101d	28f5028a-e868-4061-b3bf-a7ed163e6312	2026-11-29 16:40:15.313	2026-11-29 16:40:15.313
206c9fb6-f53f-4860-b5fb-d164f0c4469a	vendedor3	\N	$2b$10$5.92ZsKT8vt7qOywF6i0g.t.OoqY9tP3SOCeAE1mRyOMI3GJYkk9a	Luiggy Silva	\N	t	ca810e16-d0c7-4916-8455-8a985016101d	28f5028a-e868-4061-b3bf-a7ed163e6312	2026-11-29 16:42:26.314	2026-11-29 16:42:26.314
\.


--
-- Name: accounts_receivable accounts_receivable_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_receivable
    ADD CONSTRAINT accounts_receivable_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: company_settings company_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.company_settings
    ADD CONSTRAINT company_settings_pkey PRIMARY KEY (id);


--
-- Name: customer_locations customer_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_locations
    ADD CONSTRAINT customer_locations_pkey PRIMARY KEY (id);


--
-- Name: customer_marketing customer_marketing_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_marketing
    ADD CONSTRAINT customer_marketing_pkey PRIMARY KEY (id);


--
-- Name: customer_reputation customer_reputation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_reputation
    ADD CONSTRAINT customer_reputation_pkey PRIMARY KEY (id);


--
-- Name: customer_visits customer_visits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_visits
    ADD CONSTRAINT customer_visits_pkey PRIMARY KEY (id);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: delivery_note_items delivery_note_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_note_items
    ADD CONSTRAINT delivery_note_items_pkey PRIMARY KEY (id);


--
-- Name: delivery_notes delivery_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_notes
    ADD CONSTRAINT delivery_notes_pkey PRIMARY KEY (id);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: inventory_movements inventory_movements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT inventory_movements_pkey PRIMARY KEY (id);


--
-- Name: inventory inventory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory
    ADD CONSTRAINT inventory_pkey PRIMARY KEY (id);


--
-- Name: marketing_materials marketing_materials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_materials
    ADD CONSTRAINT marketing_materials_pkey PRIMARY KEY (id);


--
-- Name: marketing_photos marketing_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_photos
    ADD CONSTRAINT marketing_photos_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: payment_evidence payment_evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_evidence
    ADD CONSTRAINT payment_evidence_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: price_history price_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT price_history_pkey PRIMARY KEY (id);


--
-- Name: price_lists price_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_lists
    ADD CONSTRAINT price_lists_pkey PRIMARY KEY (id);


--
-- Name: product_images product_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_images
    ADD CONSTRAINT product_images_pkey PRIMARY KEY (id);


--
-- Name: product_technical_sheets product_technical_sheets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_technical_sheets
    ADD CONSTRAINT product_technical_sheets_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: reputation_history reputation_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reputation_history
    ADD CONSTRAINT reputation_history_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY ("roleId", "permissionId");


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: sales_order_items sales_order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_order_items
    ADD CONSTRAINT sales_order_items_pkey PRIMARY KEY (id);


--
-- Name: sales_orders sales_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_orders
    ADD CONSTRAINT sales_orders_pkey PRIMARY KEY (id);


--
-- Name: user_permissions user_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT user_permissions_pkey PRIMARY KEY ("userId", "permissionId");


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: accounts_receivable_customerId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "accounts_receivable_customerId_status_idx" ON public.accounts_receivable USING btree ("customerId", status);


--
-- Name: accounts_receivable_deliveryNoteId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "accounts_receivable_deliveryNoteId_key" ON public.accounts_receivable USING btree ("deliveryNoteId");


--
-- Name: accounts_receivable_dueDate_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "accounts_receivable_dueDate_idx" ON public.accounts_receivable USING btree ("dueDate");


--
-- Name: audit_logs_entity_entityId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "audit_logs_entity_entityId_idx" ON public.audit_logs USING btree (entity, "entityId");


--
-- Name: audit_logs_userId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "audit_logs_userId_createdAt_idx" ON public.audit_logs USING btree ("userId", "createdAt");


--
-- Name: customer_locations_customerId_recordedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "customer_locations_customerId_recordedAt_idx" ON public.customer_locations USING btree ("customerId", "recordedAt");


--
-- Name: customer_marketing_customerId_materialId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "customer_marketing_customerId_materialId_key" ON public.customer_marketing USING btree ("customerId", "materialId");


--
-- Name: customer_reputation_customerId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "customer_reputation_customerId_key" ON public.customer_reputation USING btree ("customerId");


--
-- Name: customer_visits_customerId_visitedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "customer_visits_customerId_visitedAt_idx" ON public.customer_visits USING btree ("customerId", "visitedAt");


--
-- Name: customers_rif_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX customers_rif_idx ON public.customers USING btree (rif);


--
-- Name: customers_rif_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX customers_rif_key ON public.customers USING btree (rif);


--
-- Name: customers_sellerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "customers_sellerId_idx" ON public.customers USING btree ("sellerId");


--
-- Name: delivery_note_items_deliveryNoteId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "delivery_note_items_deliveryNoteId_idx" ON public.delivery_note_items USING btree ("deliveryNoteId");


--
-- Name: delivery_notes_correlative_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX delivery_notes_correlative_key ON public.delivery_notes USING btree (correlative);


--
-- Name: delivery_notes_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "delivery_notes_customerId_idx" ON public.delivery_notes USING btree ("customerId");


--
-- Name: delivery_notes_issuedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "delivery_notes_issuedAt_idx" ON public.delivery_notes USING btree ("issuedAt");


--
-- Name: delivery_notes_sellerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "delivery_notes_sellerId_idx" ON public.delivery_notes USING btree ("sellerId");


--
-- Name: delivery_notes_uuid_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX delivery_notes_uuid_key ON public.delivery_notes USING btree (uuid);


--
-- Name: departments_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX departments_code_key ON public.departments USING btree (code);


--
-- Name: inventory_movements_movementType_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "inventory_movements_movementType_idx" ON public.inventory_movements USING btree ("movementType");


--
-- Name: inventory_movements_productId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "inventory_movements_productId_createdAt_idx" ON public.inventory_movements USING btree ("productId", "createdAt");


--
-- Name: inventory_productId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "inventory_productId_key" ON public.inventory USING btree ("productId");


--
-- Name: marketing_materials_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX marketing_materials_code_key ON public.marketing_materials USING btree (code);


--
-- Name: marketing_photos_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "marketing_photos_customerId_idx" ON public.marketing_photos USING btree ("customerId");


--
-- Name: notifications_targetRoleCode_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "notifications_targetRoleCode_createdAt_idx" ON public.notifications USING btree ("targetRoleCode", "createdAt");


--
-- Name: notifications_userId_isRead_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "notifications_userId_isRead_idx" ON public.notifications USING btree ("userId", "isRead");


--
-- Name: payment_evidence_paymentId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "payment_evidence_paymentId_idx" ON public.payment_evidence USING btree ("paymentId");


--
-- Name: payments_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "payments_customerId_idx" ON public.payments USING btree ("customerId");


--
-- Name: payments_deliveryNoteId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "payments_deliveryNoteId_idx" ON public.payments USING btree ("deliveryNoteId");


--
-- Name: payments_paymentDate_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "payments_paymentDate_idx" ON public.payments USING btree ("paymentDate");


--
-- Name: permissions_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX permissions_code_key ON public.permissions USING btree (code);


--
-- Name: price_history_productId_changedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "price_history_productId_changedAt_idx" ON public.price_history USING btree ("productId", "changedAt");


--
-- Name: price_lists_productId_isActive_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "price_lists_productId_isActive_idx" ON public.price_lists USING btree ("productId", "isActive");


--
-- Name: product_images_productId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "product_images_productId_idx" ON public.product_images USING btree ("productId");


--
-- Name: product_technical_sheets_productId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "product_technical_sheets_productId_key" ON public.product_technical_sheets USING btree ("productId");


--
-- Name: products_sku_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX products_sku_key ON public.products USING btree (sku);


--
-- Name: reputation_history_customerId_recordedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "reputation_history_customerId_recordedAt_idx" ON public.reputation_history USING btree ("customerId", "recordedAt");


--
-- Name: roles_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX roles_code_key ON public.roles USING btree (code);


--
-- Name: sales_order_items_salesOrderId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "sales_order_items_salesOrderId_idx" ON public.sales_order_items USING btree ("salesOrderId");


--
-- Name: sales_orders_correlative_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX sales_orders_correlative_key ON public.sales_orders USING btree (correlative);


--
-- Name: sales_orders_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "sales_orders_customerId_idx" ON public.sales_orders USING btree ("customerId");


--
-- Name: sales_orders_deliveryNoteId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "sales_orders_deliveryNoteId_key" ON public.sales_orders USING btree ("deliveryNoteId");


--
-- Name: sales_orders_sellerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "sales_orders_sellerId_idx" ON public.sales_orders USING btree ("sellerId");


--
-- Name: sales_orders_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sales_orders_status_idx ON public.sales_orders USING btree (status);


--
-- Name: sales_orders_uuid_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX sales_orders_uuid_key ON public.sales_orders USING btree (uuid);


--
-- Name: user_sessions_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "user_sessions_userId_idx" ON public.user_sessions USING btree ("userId");


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_username_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username);


--
-- Name: accounts_receivable accounts_receivable_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_receivable
    ADD CONSTRAINT "accounts_receivable_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: accounts_receivable accounts_receivable_deliveryNoteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts_receivable
    ADD CONSTRAINT "accounts_receivable_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES public.delivery_notes(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: audit_logs audit_logs_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: customer_locations customer_locations_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_locations
    ADD CONSTRAINT "customer_locations_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: customer_locations customer_locations_recordedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_locations
    ADD CONSTRAINT "customer_locations_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: customer_marketing customer_marketing_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_marketing
    ADD CONSTRAINT "customer_marketing_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: customer_marketing customer_marketing_materialId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_marketing
    ADD CONSTRAINT "customer_marketing_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES public.marketing_materials(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: customer_reputation customer_reputation_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_reputation
    ADD CONSTRAINT "customer_reputation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: customer_visits customer_visits_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_visits
    ADD CONSTRAINT "customer_visits_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: customer_visits customer_visits_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_visits
    ADD CONSTRAINT "customer_visits_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: customers customers_sellerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT "customers_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: delivery_note_items delivery_note_items_deliveryNoteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_note_items
    ADD CONSTRAINT "delivery_note_items_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES public.delivery_notes(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: delivery_note_items delivery_note_items_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_note_items
    ADD CONSTRAINT "delivery_note_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: delivery_notes delivery_notes_cancelledById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_notes
    ADD CONSTRAINT "delivery_notes_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: delivery_notes delivery_notes_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_notes
    ADD CONSTRAINT "delivery_notes_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: delivery_notes delivery_notes_sellerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_notes
    ADD CONSTRAINT "delivery_notes_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory_movements inventory_movements_deliveryNoteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT "inventory_movements_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES public.delivery_notes(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: inventory_movements inventory_movements_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT "inventory_movements_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory_movements inventory_movements_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT "inventory_movements_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory inventory_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory
    ADD CONSTRAINT "inventory_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: marketing_photos marketing_photos_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_photos
    ADD CONSTRAINT "marketing_photos_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: marketing_photos marketing_photos_customerMarketingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_photos
    ADD CONSTRAINT "marketing_photos_customerMarketingId_fkey" FOREIGN KEY ("customerMarketingId") REFERENCES public.customer_marketing(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: marketing_photos marketing_photos_visitId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_photos
    ADD CONSTRAINT "marketing_photos_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES public.customer_visits(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: notifications notifications_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: payment_evidence payment_evidence_paymentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_evidence
    ADD CONSTRAINT "payment_evidence_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES public.payments(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: payments payments_accountReceivableId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT "payments_accountReceivableId_fkey" FOREIGN KEY ("accountReceivableId") REFERENCES public.accounts_receivable(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: payments payments_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT "payments_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: payments payments_deliveryNoteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT "payments_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES public.delivery_notes(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: payments payments_registeredById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT "payments_registeredById_fkey" FOREIGN KEY ("registeredById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: price_history price_history_changedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT "price_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: price_history price_history_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT "price_history_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: price_lists price_lists_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_lists
    ADD CONSTRAINT "price_lists_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_images product_images_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_images
    ADD CONSTRAINT "product_images_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_technical_sheets product_technical_sheets_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_technical_sheets
    ADD CONSTRAINT "product_technical_sheets_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reputation_history reputation_history_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reputation_history
    ADD CONSTRAINT "reputation_history_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_permissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT "role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES public.permissions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_roleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT "role_permissions_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES public.roles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: roles roles_departmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT "roles_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES public.departments(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: sales_order_items sales_order_items_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_order_items
    ADD CONSTRAINT "sales_order_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: sales_order_items sales_order_items_salesOrderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_order_items
    ADD CONSTRAINT "sales_order_items_salesOrderId_fkey" FOREIGN KEY ("salesOrderId") REFERENCES public.sales_orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sales_orders sales_orders_approvedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_orders
    ADD CONSTRAINT "sales_orders_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: sales_orders sales_orders_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_orders
    ADD CONSTRAINT "sales_orders_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customers(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: sales_orders sales_orders_deliveryNoteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_orders
    ADD CONSTRAINT "sales_orders_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES public.delivery_notes(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: sales_orders sales_orders_sellerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sales_orders
    ADD CONSTRAINT "sales_orders_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: user_permissions user_permissions_permissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT "user_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES public.permissions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_permissions user_permissions_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT "user_permissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_sessions user_sessions_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: users users_departmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES public.departments(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: users users_roleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES public.roles(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict eS5OhlLE9TTCVRtqccg3KAArgDx295UQrhKosl0VthdTABJileu4hqQDElQUqJZ

