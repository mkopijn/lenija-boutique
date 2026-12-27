# LENIJA BOUTIQUE – Luxury Custom Fashion E-Commerce Platform

> **"Elegance in Every Stitch."**  
> *Your Style. Your Design. Your Perfect Fit.*

**LENIJA BOUTIQUE** is a production-ready, full-stack luxury fashion designing and custom stitching platform built for proprietor **JENAT JOSPHINE MARY** based in Somanur, Coimbatore, Tamil Nadu.

Unlike generic shopping platforms, **LENIJA BOUTIQUE** is a bespoke tailoring and couture system allowing customers to choose exclusive blouse, chudithar, and frock designs, select custom neck/sleeve/back patterns, input precise body measurements in inches, upload their own fabric or inspiration photos, agree to tailoring policies, and place orders with Cash on Delivery (COD).

---

## 🎨 Visual Brand Identity System

Derived directly from the reference luxury monogram branding:
- **Primary Burgundy:** `#4B2032` (Royal background for major editorial sections)
- **Dark Plum:** `#25121D` (Deep contrast card surfaces & canvas)
- **Secondary Burgundy:** `#612D43` (Interactive elements & accents)
- **Muted Mauve:** `#805166` (Subtle borders & secondary text)
- **Champagne Gold:** `#E8BD79` (Logos, headings, borders, CTA buttons, and badges)
- **Light Gold:** `#F2D7A4` (Highlights & shimmer effects)
- **Warm Ivory:** `#F8F1E8` (Readable high-contrast body typography)

### Royal Monogram Logo
Features an interlocking serif monogram **L & B** crowned with a royal tiara emblem in champagne gold finish, accompanied by the brand typography `LENIJA BOUTIQUE` and the luxury subline `DESIGN YOUR STYLE`.

---

## 🏛️ Brand & Business Information

- **Brand Name:** LENIJA BOUTIQUE
- **Owner / Proprietor:** JENAT JOSPHINE MARY
- **Atelier Address:**  
  33, KR Mill Road, Somanur,  
  Coimbatore, Tamil Nadu,  
  India – 641668.
- **Telephone / WhatsApp:**  
  - +91 73733 45620 (Primary / WhatsApp)  
  - +91 99766 81659  
  - +91 90429 18995  
- **Official Instagram Profile:**  
  [@lenija_designers_](https://www.instagram.com/lenija_designers_/)  
  *(All Instagram links throughout the website open this official profile)*

---

## 🛠️ Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v3, Framer Motion, Lucide Icons, Canvas Confetti
- **Forms & Validation:** React Hook Form, Zod schema validation
- **Backend & Database:** Supabase PostgreSQL with Row Level Security (RLS) policies
- **Storage:** Supabase Storage (Multi-image fabric uploads with local Base64/IndexedDB fallback)
- **State Management & Persistence:** LocalStorage synced Customization Context and Storage Service ensuring zero data loss on page refreshes

---

## 👗 Couture Categories & Collections

### 1. Designer Blouse Collection (`/blouse`)
- **Subcategories:** Bridal Blouse, Aari Work Blouse, Maggam Work Blouse, Simple Blouse, Designer Blouse, Princess Cut, Katori Cut, Traditional Blouse, Modern Blouse.
- **Neck Designs:** Round Neck, Boat Neck, Square Neck, V Neck, High Neck, Sweetheart Neck, Custom Neck.
- **Sleeve Patterns:** Sleeveless, Short Sleeve, Elbow Sleeve, Full Sleeve, Puff Sleeve, Designer Sleeve.
- **Back Patterns:** Deep Back, Dori Back, U Back, Square Back, Designer Back.

### 2. Designer Chudithar Collection (`/chudithar`)
- **Subcategories:** Straight Cut, Anarkali, A-Line, Umbrella Cut, Princess Cut, Pakistani Style, Palazzo Set, Designer Chudithar, Party Wear, Traditional Chudithar.
- **Customization:** Neck designs, sleeve styles, bottom pant patterns (Cigarette, Palazzo, Churidar, Salwar, Patiala, Dhoti), dupatta preferences, garment lengths.

### 3. Designer Frock Collection (`/frock`)
- **Subcategories:** A-Line Frock, Anarkali Frock, Party Wear Frock, Layered Frock, Designer Frock, Custom Frock.
- **Customization:** Neck patterns, sleeve variations, bust/waist dimensions, total length, custom flared tier adjustments.

---

## 📐 The 7-Step Customization & Ordering Flow

1. **Step 1 – Select Garment & Design:** Switch between Blouse, Chudithar, and Frock collections and pick your silhouette.
2. **Step 2 – Select Patterns:** Pick necklines, sleeve lengths, back cutouts, and bottom trousers.
3. **Step 3 – Size & Measurements (Inches):** Choose standard sizing (`XS`, `S`, `M`, `L`, `XL`, `XXL`) or enter exact body measurements with live inch inputs:
   - *Blouse:* Bust, Waist, Shoulder, Front Neck Depth, Back Neck Depth, Armhole, Sleeve Length, Sleeve Round, Blouse Length.
   - *Chudithar:* Bust, Waist, Hip, Shoulder, Armhole, Sleeve Length, Kurta Length, Pant Length, Bottom Round.
   - *Frock:* Chest, Waist, Shoulder, Sleeve Length, Armhole, Total Frock Length.
4. **Step 4 – "Make It Your Own":** Dedicated bespoke text fields for alteration requirements, additional design ideas, colour preferences, fabric preferences, special instructions, and dream design description.
5. **Step 5 – "Your Fabric, Your Design":** Multi-image drag & drop uploader for fabric photos, saree borders, and reference screenshots with thumbnail previews and removal.
6. **Step 6 – Delivery Date & Terms:** Date picker preventing past dates, full policy reader, and **mandatory acceptance checkbox** for tailoring terms and conditions.
7. **Step 7 – Customer Details & Checkout:** Form for Name, Mobile (10-digit Indian), Alternate Mobile, Email, House No, Street, Area, City, District, State, Pincode (6-digit) and Cash on Delivery (COD) confirmation.

---

## 📦 Order Tracking (`/track`)

Customers can track their orders using their **Order ID** (e.g., `LB-ORD-2026-8941`) and verified **Mobile Number**.

### 10 Tailoring Status Milestones:
1. `Order Placed`
2. `Order Confirmed`
3. `Design Review`
4. `Stitching Started`
5. `Stitching in Progress`
6. `Quality Check`
7. `Ready for Dispatch`
8. `Shipped`
9. `Delivered`
10. `Cancelled`

---

## 🔐 Administrative Control Center (`/admin/dashboard`)

Access is strictly restricted to authorized administrators via `/admin/login` (Admin Password: `Lenija@2026` or `admin123`).

### Admin Capabilities:
- **Executive Overview:** Real-time metrics for total orders, pending orders, in-progress stitching, completed deliveries, revenue, and pending COD collections.
- **Order Management:** Filter and search orders, inspect customer measurements, inspect attached fabric photos, read dream design descriptions, change status (all 10 milestones), approve or adjust confirmed delivery dates, update payment status, and record internal tailor master notes.
- **Product Management:** Add new blouse, chudithar, and frock designs, upload images, update base stitching prices, and toggle visibility.
- **Pricing & Delivery Rules:** Manage standard delivery fees, express delivery fees, free delivery thresholds, and minimum days required.
- **Website Content:** Edit hero headings, descriptions, studio telephone numbers, and Instagram links.
- **Customer Directory:** View customer order history, total spent, and contact details.
- **Store Settings:** Toggle Cash on Delivery availability and maintenance mode.

---

## 🗄️ Database Schema (`supabase/schema.sql`)

The PostgreSQL schema defines all 17 required tables:
1. `profiles`
2. `admin_users`
3. `categories`
4. `products`
5. `product_images`
6. `product_patterns`
7. `orders`
8. `order_items`
9. `customer_details`
10. `order_measurements`
11. `order_customizations`
12. `order_uploads`
13. `payments`
14. `delivery_settings`
15. `order_status_history`
16. `website_settings`
17. `terms_and_conditions`

Includes Row Level Security (RLS) policies, foreign key cascades, and indexes on `order_number`, `customer_phone`, and `design_id`.

---

## 🚀 Running the Project Locally

```bash
# 1. Install dependencies
npm install

# 2. Run automated integration & workflow test suite
npm test

# 3. Build for production
npm run build

# 4. Start local development server
npm run dev
```

Visit [http://127.0.0.1:5173](http://127.0.0.1:5173) to view the live platform.
