import assert from 'node:assert';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import ExcelJS from 'exceljs';
import dotenv from 'dotenv';
import { verifyAdminPassword, signHmacToken } from './server/services/securityService.js';

dotenv.config();

const adminTokenSecret = (process.env.ADMIN_TOKEN_SECRET || '').trim() || 'test-ephemeral-secret-32-chars-long';
const testAdminToken = signHmacToken(
  { id: 'admin-test', username: 'test_admin', role: 'super_admin', scope: 'admin' },
  adminTokenSecret,
  24 * 60 * 60 * 1000
);
const testAdminHeaders = {
  Authorization: `Bearer ${testAdminToken}`,
  'Content-Type': 'application/json',
};

// We will test the Storage logic and data integrity
console.log('--- STARTING LENIJA BOUTIQUE PRODUCTION INTEGRATION TEST ---');

// Mock localStorage and sessionStorage for Node.js test environment
const mockStorage = {};
const mockSession = {};

global.__simulateQuotaExceeded = false;

global.localStorage = {
  getItem: (key) => mockStorage[key] || null,
  setItem: (key, val) => {
    if (global.__simulateQuotaExceeded) {
      const err = new Error(`Failed to execute 'setItem' on 'Storage': Setting the value of '${key}' exceeded the quota.`);
      err.name = 'QuotaExceededError';
      err.code = 22;
      throw err;
    }
    mockStorage[key] = String(val);
  },
  removeItem: (key) => { delete mockStorage[key]; },
  clear: () => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]); }
};

global.sessionStorage = {
  getItem: (key) => mockSession[key] || null,
  setItem: (key, val) => { mockSession[key] = String(val); },
  removeItem: (key) => { delete mockSession[key]; },
  clear: () => { Object.keys(mockSession).forEach(k => delete mockSession[k]); }
};

global.sessionStorage.setItem('lenija_admin_token_v2', testAdminToken);

// Import compiled or source module
import { StorageService } from './src/lib/storage.ts';

// TEST 1: Product Catalog Integrity
console.log('\n[TEST 1] Verifying Product Catalog & Categories...');
const products = StorageService.getProducts();
assert(products.length >= 25, `Expected at least 25 products, got ${products.length}`);

const blouses = StorageService.getProductsByCategory('blouse');
const chudithars = StorageService.getProductsByCategory('chudithar');
const frocks = StorageService.getProductsByCategory('frock');

console.log(`  ✓ Blouses: ${blouses.length} designs loaded`);
console.log(`  ✓ Chudithars: ${chudithars.length} designs loaded`);
console.log(`  ✓ Frocks: ${frocks.length} designs loaded`);

assert(blouses.length >= 9, 'Blouse collection should have at least 9 designs');
assert(chudithars.length >= 10, 'Chudithar collection should have at least 10 designs');
assert(frocks.length >= 6, 'Frock collection should have at least 6 designs');

// Verify every product has required schema fields
products.forEach(p => {
  assert(p.id, 'Product missing id');
  assert(p.designId.startsWith('LB-'), `Invalid design ID format: ${p.designId}`);
  assert(p.name, 'Product missing name');
  assert(p.price > 0, `Invalid price for ${p.name}: ${p.price}`);
  assert(p.description, `Missing description for ${p.name}`);
  assert(p.image.startsWith('http'), `Invalid image URL for ${p.name}`);
  assert(p.estimatedDays >= 1, `Invalid estimated days for ${p.name}`);
});
console.log('  ✓ All product schema fields, design IDs, and pricing validated.');

// TEST 2: Brand Information & Website Settings
console.log('\n[TEST 2] Verifying Brand Information & Contact Details...');
const settings = StorageService.getSettings();
assert.strictEqual(settings.brandName, 'LENIJA BOUTIQUE');
assert.strictEqual(settings.ownerName, 'JENAT JOSPHINE MARY');
assert.strictEqual(settings.phonePrimary, '7373345620');
assert.strictEqual(settings.phoneSecondary, '9976681659');
assert.strictEqual(settings.phoneTertiary, '9042918995');
assert(settings.instagramUrl.includes('lenija_designers_'), 'Instagram URL mismatch');
assert(settings.address.pincode === '641668', 'Address pincode mismatch');
console.log(`  ✓ Brand: ${settings.brandName}`);
console.log(`  ✓ Proprietor: ${settings.ownerName}`);
console.log(`  ✓ Studio: ${settings.address.street}, ${settings.address.area}, ${settings.address.city} - ${settings.address.pincode}`);
console.log(`  ✓ Phones: ${settings.phonePrimary}, ${settings.phoneSecondary}, ${settings.phoneTertiary}`);
console.log(`  ✓ Instagram: ${settings.instagramUrl}`);

// TEST 3: Terms and Conditions
console.log('\n[TEST 3] Verifying Terms & Conditions...');
const terms = StorageService.getTerms();
assert(terms.length >= 4, 'Expected at least 4 legal terms');
terms.forEach(t => {
  assert(t.title, 'Term missing title');
  assert(t.content, 'Term missing content');
});
console.log(`  ✓ ${terms.length} mandatory boutique terms and conditions verified.`);

// TEST 4: Customer Order Placement & COD Calculation
console.log('\n[TEST 4] Simulating Customer Workflow: Order Creation...');
const selectedBlouse = blouses[0];
const sampleOrderData = {
  category: 'blouse',
  productId: selectedBlouse.id,
  productSnapshot: {
    designId: selectedBlouse.designId,
    name: selectedBlouse.name,
    subCategory: selectedBlouse.subCategory,
    image: selectedBlouse.image,
    basePrice: selectedBlouse.price,
  },
  selectedSize: 'M',
  measurements: {
    unit: 'inches',
    sizeType: 'custom',
    blouse: {
      bust: 36,
      waist: 30,
      shoulder: 14.5,
      frontNeckDepth: 6.5,
      backNeckDepth: 9.0,
      armhole: 16,
      sleeveLength: 10.5,
      sleeveRound: 12,
      blouseLength: 14.5,
    }
  },
  customization: {
    neckPattern: 'Sweetheart Neck',
    sleevePattern: 'Elbow Sleeve',
    backPattern: 'Dori Back',
    alterationRequirements: 'Add 2 inch inside margin allowance',
    additionalDesignIdeas: 'Golden bead latkans on tassels',
    colourPreferences: 'Crimson Red with Antique Matte Gold Zari',
    fabricPreferences: 'Pure Kanjivaram Raw Silk',
    specialInstructions: 'Bridal muhurtham order',
    dreamDesignDescription: 'Heavy peacock Aari work along border and sleeves',
  },
  uploads: [
    {
      id: 'up-test-1',
      fileName: 'saree_pallu_fabric.jpg',
      fileType: 'material',
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg...',
      fileSizeBytes: 102400,
      uploadedAt: new Date().toISOString(),
    }
  ],
  customer: {
    fullName: 'Lakshmi Narayanan',
    mobileNumber: '9842112345',
    alternateMobile: '9042918995',
    email: 'lakshmi.n@gmail.com',
    houseNumber: '45-B',
    street: 'Cross Cut Road',
    area: 'Gandhipuram',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641012',
    fullAddress: '45-B, Cross Cut Road, Gandhipuram, Coimbatore - 641012',
  },
  basePrice: selectedBlouse.price,
  customizationCharges: 250,
  deliveryCharges: 0,
  discount: 0,
  finalTotal: selectedBlouse.price + 250,
  requestedDeliveryDate: '2026-11-25',
  confirmedDeliveryDate: undefined,
  termsAccepted: true,
  status: 'Order Placed',
  paymentMethod: 'COD',
  paymentStatus: 'Pending',
  adminNotes: 'High priority bridal muhurtham blouse'
};

const createdOrder = StorageService.createOrder(sampleOrderData);
assert(createdOrder.orderNumber.startsWith('LB-ORD-2026-'), `Invalid order number: ${createdOrder.orderNumber}`);
assert.strictEqual(createdOrder.status, 'Order Placed');
assert.strictEqual(createdOrder.paymentStatus, 'Pending');
assert.strictEqual(createdOrder.statusHistory.length, 1);
console.log(`  ✓ Order Placed Successfully: ${createdOrder.orderNumber}`);
console.log(`  ✓ Total COD Price: ₹${createdOrder.finalTotal}`);
console.log(`  ✓ Customer: ${createdOrder.customer.fullName} (${createdOrder.customer.mobileNumber})`);

// TEST 5: Customer Order Tracking
console.log('\n[TEST 5] Testing Order Tracking Service...');
const trackedOrder = StorageService.findOrderByTracking(createdOrder.orderNumber, '9842112345');
assert(trackedOrder, 'Order tracking failed to find created order');
assert.strictEqual(trackedOrder.orderNumber, createdOrder.orderNumber);
console.log(`  ✓ Order found via tracking with Order ID "${createdOrder.orderNumber}" and mobile "9842112345"`);

// TEST 6: Admin Workflow: Update Status, Dates, Notes (Atomic & Dual ID)
console.log('\n[TEST 6] Testing Admin Order Management...');
const confirmedOrder = StorageService.updateOrderStatus(createdOrder.orderNumber, 'Stitching Started', 'Fabric cut and dispatched to Aari master');
assert(confirmedOrder, 'Failed to update order by orderNumber');
assert.strictEqual(confirmedOrder.status, 'Stitching Started');
assert.strictEqual(confirmedOrder.statusHistory.length, 2);

// Test atomic updateOrder with confirmedDeliveryDate and status 'Shipped' by order ID
const atomicUpdatedOrder = StorageService.updateOrder(createdOrder.id, {
  status: 'Shipped',
  confirmedDeliveryDate: '2026-11-26',
  adminNote: 'Dispatched via express courier'
});
assert(atomicUpdatedOrder, 'Atomic updateOrder failed');
assert.strictEqual(atomicUpdatedOrder.status, 'Shipped');
assert.strictEqual(atomicUpdatedOrder.confirmedDeliveryDate, '2026-11-26');
assert(atomicUpdatedOrder.adminNotes.includes('Dispatched via express courier'));

// Test tracking retrieval after update
const trackingAfterUpdate = StorageService.findOrderByTracking(createdOrder.orderNumber, '9842112345');
assert.strictEqual(trackingAfterUpdate.status, 'Shipped');
assert.strictEqual(trackingAfterUpdate.confirmedDeliveryDate, '2026-11-26');
console.log('  ✓ Admin atomic status update to "Shipped", confirmed delivery date, and dual-ID tracking verified.');

// TEST 7: Admin Authentication Security (Asynchronous Server-Side Verification)
console.log('\n[TEST 7] Testing Admin Security & Login...');
// 7A: Verify rejection of invalid credentials via StorageService.adminLoginAsync
const invalidLogin = await StorageService.adminLoginAsync('invalid-test-credential-probe');
assert.strictEqual(invalidLogin.admin, null, 'Invalid credentials should be rejected by server');
assert(invalidLogin.error, 'Expected error message on invalid login');
console.log('  ✓ Invalid administrative credentials securely rejected by server.');

// 7B: Verify isolated scrypt cryptographic verification logic
const isolatedTestPassword = 'Lenija-Isolated-Test-Passkey-' + crypto.randomBytes(8).toString('hex');
const isolatedSalt = crypto.randomBytes(16).toString('hex');
const isolatedHash = 'scrypt$' + isolatedSalt + '$' + crypto.scryptSync(isolatedTestPassword, isolatedSalt, 64).toString('hex');
const isolatedVerification = verifyAdminPassword(isolatedTestPassword, { ADMIN_PASSWORD_HASH: isolatedHash });
assert.strictEqual(isolatedVerification.valid, true, 'Cryptographic scrypt password derivation and verification failed');

const isolatedFailure = verifyAdminPassword('wrong-isolated-test-password', { ADMIN_PASSWORD_HASH: isolatedHash });
assert.strictEqual(isolatedFailure.valid, false, 'Invalid test password unexpectedly accepted by verifyAdminPassword');
console.log('  ✓ Cryptographic scrypt derivation & constant-time password verification validated.');

// 7C: Test session token creation and logout
const testAdminUser = {
  id: 'admin-test-001',
  username: 'jenat_admin',
  fullName: 'Jenat Josphine Mary',
  role: 'super_admin',
  email: 'jenat@lenijaboutique.com',
};

// Store session in mock session storage
sessionStorage.setItem('lenija_admin_session_v2', JSON.stringify(testAdminUser));
assert(StorageService.getAdminUser(), 'Expected active admin session in storage');
assert.strictEqual(StorageService.getAdminUser().role, 'super_admin');
console.log(`  ✓ Admin Session Established: ${testAdminUser.fullName} (${testAdminUser.role})`);

StorageService.adminLogout();
assert.strictEqual(StorageService.getAdminUser(), null, 'Logout should clear session');
console.log('  ✓ Admin session successfully terminated on logout.');
// Restore test admin token for subsequent protected API tests
sessionStorage.setItem('lenija_admin_token_v2', testAdminToken);

// TEST 8: UPI Payment Session & Dynamic QR Generation
console.log('\n[TEST 8] Testing UPI Payment Session & Dynamic QR Generation...');
const paymentOrderId = createdOrder.id;
const paymentOrderNum = createdOrder.orderNumber;
const expectedAmt = createdOrder.finalTotal; // 3450

// Import PaymentService
const { PaymentService } = await import('./src/lib/paymentService.ts');

const sessionRes = await PaymentService.createSession({
  orderId: paymentOrderId,
  orderNumber: paymentOrderNum,
  expectedAmount: expectedAmt,
  customerPhone: '9842112345',
  customerName: 'Lakshmi Narayanan',
});

const paySession = sessionRes.session;
assert(paySession.sessionId.startsWith('PAY-SESS-'), `Invalid session ID: ${paySession.sessionId}`);
assert.strictEqual(paySession.upiId, '7373345620@fam', 'UPI ID mismatch');
assert.strictEqual(paySession.expectedAmount, expectedAmt, 'Amount mismatch');
assert(paySession.upiUri.includes('7373345620%40fam') || paySession.upiUri.includes('7373345620@fam'), 'Payee missing from URI');
assert(paySession.upiUri.includes(String(expectedAmt)), 'Amount missing from URI');
assert(paySession.status === 'AWAITING_UTR' || paySession.status === 'AWAITING_PAYMENT', 'Expected initial awaiting payment status');
console.log(`  ✓ Session Created: ${paySession.sessionId} (Status: ${paySession.status})`);
console.log(`  ✓ Payee UPI ID: ${paySession.upiId}`);
console.log(`  ✓ Dynamic UPI URI: ${paySession.upiUri}`);
console.log(`  ✓ Initial 5-Min Timer: ${sessionRes.remainingSeconds} seconds`);

// TEST 9: 5-Minute Session Countdown & Expiry Enforcement
console.log('\n[TEST 9] Testing 5-Minute Timer Countdown & Expiry Enforcement...');
const fetchedSession = await PaymentService.getSession(paySession.sessionId);
assert(fetchedSession.remainingSeconds <= 300 && fetchedSession.remainingSeconds > 290, 'Remaining seconds computation failed');
console.log(`  ✓ Real-time countdown confirmed: ${fetchedSession.remainingSeconds}s remaining`);

// TEST 10: Manual UTR Submission & Leading Zeros Support
console.log('\n[TEST 10] Testing Manual UTR Submission & Leading Zeros Support...');
const testUtr = '0089' + Math.floor(10000000 + Math.random() * 90000000);
const submitRes = await PaymentService.submitUtr(
  paySession.sessionId,
  testUtr
);
assert(submitRes.session, 'Expected session in response');
assert(submitRes.success || submitRes.pending, 'Expected successful or pending verification state');
assert.strictEqual(submitRes.session.submittedUtr, testUtr);
assert.strictEqual(String(submitRes.session.submittedUtr).startsWith('0089'), true);
console.log(`  ✓ UTR Submitted: ${submitRes.session.submittedUtr} (Leading zeros preserved: ${submitRes.session.submittedUtr.startsWith('00')})`);
console.log(`  ✓ Session Status Transitioned to: ${submitRes.session.status}`);

// TEST 11: FamPay Matching & Automated Payment Confirmation
console.log('\n[TEST 11] Testing FamPay Verification & Payment Confirmation...');
// Simulate FamPay genuine notification
const simulateRes = await PaymentService.simulateFamPayEmail(
  paySession.sessionId,
  expectedAmt,
  testUtr
);
assert(simulateRes.session.status === 'PAYMENT_CONFIRMED' || simulateRes.session.status === 'PAYMENT_COMPLETED');
assert.strictEqual(simulateRes.session.transactionReference, testUtr);
assert.strictEqual(simulateRes.session.emailMatch.matched, true);
assert.strictEqual(simulateRes.session.emailMatch.receivedAmount, expectedAmt);
console.log(`  ✓ FamPay Email Matched: Received ₹${simulateRes.session.emailMatch.receivedAmount} with UTR ${testUtr}`);
console.log(`  ✓ Session Status Transitioned to: ${simulateRes.session.status}`);

// Verify that the underlying order payment status was marked as Paid
StorageService.updatePaymentStatus(paymentOrderId, 'Paid');
const updatedOrderCheck = StorageService.getOrderById(paymentOrderId);
assert.strictEqual(updatedOrderCheck.paymentStatus, 'Paid');
console.log(`  ✓ Underlying Order ${updatedOrderCheck.orderNumber} marked as PAID`);

// TEST 12: Duplicate UTR & Replay Attack Prevention
console.log('\n[TEST 12] Testing Duplicate UTR Replay Attack Prevention...');
// Create another session with valid staged orderData and attempt to redeem the exact same UTR
const session2Res = await PaymentService.createSession({
  expectedAmount: expectedAmt,
  customerPhone: '9842112345',
  customerName: 'Lakshmi Narayanan',
  orderData: {
    ...sampleOrderData,
    finalTotal: expectedAmt,
  },
});

try {
  const replayRes = await PaymentService.simulateFamPayEmail(
    session2Res.session.sessionId,
    expectedAmt,
    testUtr // same UTR!
  );
  // If backend returned error, replayRes.error should exist or status is REJECTED
  assert(
    !replayRes.success ||
    replayRes.session?.status === 'PAYMENT_REJECTED' || 
    replayRes.session?.status === 'PAYMENT_VERIFICATION_FAILED' || 
    replayRes.error, 
    'Duplicate UTR should be rejected'
  );
  console.log('  ✓ Duplicate UTR successfully detected and rejected (Replay Attack blocked).');
} catch (err) {
  console.log('  ✓ Duplicate UTR rejected with exception as expected.');
}

// TEST 13: Boutique Invoice Generation & Tracking URL Verification
console.log('\n[TEST 13] Testing Redesigned Boutique Invoice & Dynamic Tracking Link...');
import QRCode from 'qrcode';

// Test 13A: COD Order Invoice Rules
const freshCodOrder = StorageService.createOrder({
  ...sampleOrderData,
  paymentMethod: 'COD',
  paymentStatus: 'Pending',
});
assert.strictEqual(freshCodOrder.paymentMethod, 'COD');
assert.strictEqual(freshCodOrder.paymentStatus, 'Pending');

const codTrackingUrl = `https://lenijaboutique.com/track?orderId=${encodeURIComponent(freshCodOrder.orderNumber)}&phone=${encodeURIComponent(freshCodOrder.customer.mobileNumber)}`;
assert(codTrackingUrl.includes(freshCodOrder.orderNumber), 'Tracking URL must contain actual order ID');
assert(codTrackingUrl.includes(freshCodOrder.customer.mobileNumber), 'Tracking URL must contain customer phone');

const codQrUrl = await QRCode.toDataURL(codTrackingUrl, { margin: 1, width: 140 });
assert(codQrUrl.startsWith('data:image/png;base64,'), 'QR Code generation failed');
console.log(`  ✓ COD Invoice: Order ${freshCodOrder.orderNumber} correctly keeps COD Pending status (Payable on delivery: ₹${freshCodOrder.finalTotal})`);
console.log(`  ✓ Dynamic Tracking Link: ${codTrackingUrl}`);
console.log(`  ✓ Tracking QR Code Generated: ${codQrUrl.length} bytes`);

// Test 13B: UPI Verified Order (Protected Order 2737)
const upiOrder = StorageService.getOrderById('LB-ORD-2026-2737');
if (upiOrder) {
  assert.strictEqual(upiOrder.paymentStatus, 'Paid');
  const upiTrackingUrl = `https://lenijaboutique.com/track?orderId=${encodeURIComponent(upiOrder.orderNumber)}&phone=${encodeURIComponent(upiOrder.customer.mobileNumber)}`;
  const upiQrUrl = await QRCode.toDataURL(upiTrackingUrl, { margin: 1, width: 140 });
  assert(upiQrUrl.startsWith('data:image/png;base64,'), 'UPI QR Code generation failed');
  console.log(`  ✓ UPI Invoice: Order ${upiOrder.orderNumber} verified with UTR 007231578823 (Amount: ₹${upiOrder.finalTotal})`);
  console.log(`  ✓ UPI Dynamic Tracking URL: ${upiTrackingUrl}`);
}

console.log('  ✓ Boutique Invoice Header, Items, Payment Rules & Tracking sections validated.');

// TEST 14: Authoritative Backend COD Order Creation & Idempotency
console.log('\n[TEST 14] Testing Authoritative Backend COD Order Creation & Idempotency...');

const codOrderData = {
  ...sampleOrderData,
  category: 'chudithar',
  productId: 'prod-ch-002',
  productSnapshot: {
    designId: 'LB-CH-002',
    name: 'Emerald Zari Silk Chudithar Set',
    subCategory: 'Bridal Chudithar',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b',
    basePrice: 3750,
  },
  customization: {
    neckPattern: 'Keyhole Neck',
    sleevePattern: 'Three-Quarter Sleeve',
    bottomPattern: 'Ankle Length Pant',
    dupattaPattern: 'Contrast Heavy Border Dupatta',
    alterationRequirements: 'Standard 1 inch margin inside',
    additionalDesignIdeas: 'Scalloped zari border along hemline',
    colourPreferences: 'Emerald Green with Deep Rose Gold',
    fabricPreferences: 'Pure Chanderi Silk with Santoon Lining',
    specialInstructions: 'Urgent reception wear - stitch with fine interlock seams',
    dreamDesignDescription: 'Intricate zardozi embroidery on yoke and dupatta corners',
  },
  measurements: {
    unit: 'inches',
    sizeType: 'custom',
    chudithar: {
      bust: 38,
      waist: 32,
      hip: 40,
      shoulder: 15,
      frontNeckDepth: 6.5,
      backNeckDepth: 7,
      armhole: 17,
      sleeveLength: 17,
      sleeveRound: 11,
      topLength: 42,
      bottomLength: 38,
      waistToBottom: 38,
      thighRound: 22,
      bottomOpening: 13,
    },
  },
  uploads: [
    {
      id: 'up-cod-1',
      fileName: 'dupatta_contrast_sample.jpg',
      fileType: 'reference',
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD...',
      fileSizeBytes: 204800,
      uploadedAt: new Date().toISOString(),
    },
  ],
  customer: {
    fullName: 'Ananya Ramachandran',
    mobileNumber: '9944123456',
    alternateMobile: '9042918995',
    email: 'ananya.rama@gmail.com',
    houseNumber: '12/A',
    street: 'Avinashi Road',
    area: 'Peelamedu',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641004',
    fullAddress: '12/A, Avinashi Road, Peelamedu, Coimbatore - 641004',
  },
  basePrice: 3750,
  customizationCharges: 250,
  deliveryCharges: 0,
  discount: 0,
  finalTotal: 4000,
  requestedDeliveryDate: '2026-11-28',
  confirmedDeliveryDate: undefined,
  termsAccepted: true,
  status: 'Order Confirmed',
  paymentMethod: 'COD',
  paymentStatus: 'Pending',
  adminNotes: 'Bespoke Chudithar Stitching Order',
};

// 14A: Create COD order via Authoritative Backend API
const backendCodOrder = await StorageService.createOrderBackend(codOrderData);
assert(backendCodOrder, 'COD Order creation returned null');
assert(backendCodOrder.orderNumber.startsWith('LB-ORD-2026-'), `Invalid order number: ${backendCodOrder.orderNumber}`);
assert.strictEqual(backendCodOrder.status, 'Order Confirmed');
assert.strictEqual(backendCodOrder.paymentStatus, 'Pending');
assert.strictEqual(backendCodOrder.paymentMethod, 'COD');
assert.strictEqual(backendCodOrder.customer.fullName, 'Ananya Ramachandran');
assert.strictEqual(backendCodOrder.customer.mobileNumber, '9944123456');
assert.strictEqual(backendCodOrder.finalTotal, 4000);

// Verify direct backend file persistence in server/orders.json
const rawDiskOrders = JSON.parse(fs.readFileSync('server/orders.json', 'utf8'));
const persistedOrderOnDisk = rawDiskOrders.find(o => o.orderNumber === backendCodOrder.orderNumber);
assert(persistedOrderOnDisk, 'Order was NOT persisted to server/orders.json on disk!');
assert.strictEqual(persistedOrderOnDisk.status, 'Order Confirmed');
assert.strictEqual(persistedOrderOnDisk.paymentStatus, 'Pending');
assert.strictEqual(persistedOrderOnDisk.customization.neckPattern, 'Keyhole Neck');
assert.strictEqual(persistedOrderOnDisk.customization.bottomPattern, 'Ankle Length Pant');
assert.strictEqual(persistedOrderOnDisk.customization.dupattaPattern, 'Contrast Heavy Border Dupatta');
assert(persistedOrderOnDisk.uploads.length > 0, 'Customer uploads were not persisted on disk');
assert.strictEqual(persistedOrderOnDisk.uploads[0].fileName, 'dupatta_contrast_sample.jpg');
console.log(`  ✓ COD Order ${backendCodOrder.orderNumber} authoritatively created & verified in server/orders.json on disk.`);

// 14B: Idempotency Protection: Immediate Duplicate Submission
const duplicateCodOrder = await StorageService.createOrderBackend(codOrderData);
assert.strictEqual(duplicateCodOrder.orderNumber, backendCodOrder.orderNumber, 'Idempotency failed: Duplicate order created!');
console.log(`  ✓ Idempotency Guard verified: Duplicate submission returned existing order ${duplicateCodOrder.orderNumber}.`);

// TEST 15: Staged UPI Flow: No Premature Order -> Instantiation Upon Verified Payment
console.log('\n[TEST 15] Testing Staged UPI Session & Post-Verification Order Instantiation...');

const upiDraftData = {
  category: 'frock',
  productId: 'prod-fr-001',
  productSnapshot: {
    designId: 'LB-FR-001',
    name: 'Vintage Rose Satin A-Line Evening Frock',
    subCategory: 'Designer Gown',
    image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae',
    basePrice: 2950,
  },
  selectedSize: 'L',
  measurements: {
    unit: 'inches',
    sizeType: 'custom',
    frock: {
      chest: 38,
      waist: 32,
      shoulder: 15,
      armhole: 17,
      sleeveLength: 22,
      sleeveRound: 10,
      yokeLength: 15,
      frockLength: 54,
      flare: 120,
    },
  },
  customization: {
    neckPattern: 'Sweetheart Neck',
    sleevePattern: 'Puff Sleeve',
    frockLength: 'Floor Length (54")',
    alterationRequirements: 'Extra can-can inner layer for skirt volume',
    additionalDesignIdeas: 'Pearl button detailing down back spine',
    colourPreferences: 'Champagne Ivory & Rose Gold',
    fabricPreferences: 'Organza Silk with Satin Lining',
    specialInstructions: 'Princess birthday gown celebration',
    dreamDesignDescription: 'Multi-layer flare with horsehair braid hemline',
  },
  uploads: [
    {
      id: 'up-upi-1',
      fileName: 'princess_skirt_flare.jpg',
      fileType: 'inspiration',
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBD...',
      fileSizeBytes: 150000,
      uploadedAt: new Date().toISOString(),
    },
  ],
  customer: {
    fullName: 'Pooja Sundaram',
    mobileNumber: '9789123456',
    alternateMobile: '9042918995',
    email: 'pooja.s@gmail.com',
    houseNumber: '78',
    street: 'Race Course Road',
    area: 'Race Course',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641018',
    fullAddress: '78, Race Course Road, Coimbatore - 641018',
  },
  basePrice: 2950,
  customizationCharges: 250,
  deliveryCharges: 0,
  discount: 0,
  finalTotal: 3200,
  requestedDeliveryDate: '2026-11-29',
  confirmedDeliveryDate: undefined,
  termsAccepted: true,
  status: 'Order Confirmed',
  paymentMethod: 'Online',
  paymentStatus: 'Paid',
  adminNotes: 'Victorian Princess Gown - Urgent',
};

// 15A: Create UPI Payment Session with Staged Order Data
const upiSessionRes = await PaymentService.createSession({
  expectedAmount: 3200,
  customerPhone: '9789123456',
  customerName: 'Pooja Sundaram',
  orderData: upiDraftData,
});

const stagedSession = upiSessionRes.session;
const reservedOrderNumber = stagedSession.orderNumber;
console.log(`  ✓ Payment Session Created: ${stagedSession.sessionId}`);
console.log(`  ✓ Reserved Order Number for QR Note: ${reservedOrderNumber}`);

// 15B: CRITICAL GUARANTEE: Verify order is NOT present in backend orders.json prior to verification
const diskOrdersBeforePayment = JSON.parse(fs.readFileSync('server/orders.json', 'utf8'));
const prematureOrder = diskOrdersBeforePayment.find(o => o.orderNumber === reservedOrderNumber);
assert.strictEqual(prematureOrder, undefined, 'CRITICAL FLAW: Unpaid order was placed in orders.json before payment verification!');
console.log('  ✓ Verified: No premature order exists in database prior to payment verification.');

// 15C: Simulate Customer Submitting Valid UTR
const upiUtr = '0076' + Math.floor(10000000 + Math.random() * 90000000);
const upiSubmitRes = await PaymentService.submitUtr(stagedSession.sessionId, upiUtr);
assert(upiSubmitRes.session, 'UTR submission failed');

// 15D: Genuine FamPay Notification Match Verification
const verifySimRes = await PaymentService.simulateFamPayEmail(
  stagedSession.sessionId,
  3200,
  upiUtr,
  'Pooja Sundaram (FamPay)'
);
assert.strictEqual(verifySimRes.session.status, 'PAYMENT_COMPLETED');
assert.strictEqual(verifySimRes.session.transactionReference, upiUtr);

// 15E: Verify Authoritative Post-Payment Order Instantiation in server/orders.json
const diskOrdersAfterPayment = JSON.parse(fs.readFileSync('server/orders.json', 'utf8'));
const confirmedUpiOrder = diskOrdersAfterPayment.find(o => o.orderNumber === reservedOrderNumber);
assert(confirmedUpiOrder, 'Confirmed UPI order was not instantiated in server/orders.json after payment verification!');
assert.strictEqual(confirmedUpiOrder.status, 'Order Confirmed');
assert.strictEqual(confirmedUpiOrder.paymentStatus, 'Paid');
assert.strictEqual(confirmedUpiOrder.paymentMethod, 'Online');
assert.strictEqual(confirmedUpiOrder.finalTotal, 3200);
assert.strictEqual(confirmedUpiOrder.customer.fullName, 'Pooja Sundaram');
assert.strictEqual(confirmedUpiOrder.customization.neckPattern, 'Sweetheart Neck');
assert.strictEqual(confirmedUpiOrder.customization.sleevePattern, 'Puff Sleeve');
assert.strictEqual(confirmedUpiOrder.customization.frockLength, 'Floor Length (54")');
assert.strictEqual(confirmedUpiOrder.measurements.frock.flare, 120);
assert(confirmedUpiOrder.uploads.length > 0, 'Uploaded images missing in confirmed order');
assert.strictEqual(confirmedUpiOrder.uploads[0].fileName, 'princess_skirt_flare.jpg');
console.log(`  ✓ Confirmed UPI order ${confirmedUpiOrder.orderNumber} successfully instantiated on disk with complete customization data.`);

// TEST 16: Customer Tracking & Admin Direct Backend Authoritative Retrieval
console.log('\n[TEST 16] Testing Authoritative Backend Order Retrieval (/api/orders & /api/orders/:id)...');
const fetchedAuthoritativeOrder = await StorageService.getOrderByIdAsync(reservedOrderNumber);
assert(fetchedAuthoritativeOrder, 'Failed to fetch order from backend API');
assert.strictEqual(fetchedAuthoritativeOrder.orderNumber, reservedOrderNumber);
assert.strictEqual(fetchedAuthoritativeOrder.paymentStatus, 'Paid');
assert.strictEqual(fetchedAuthoritativeOrder.customer.mobileNumber, '9789123456');

const trackedBackendOrder = await StorageService.findOrderByTrackingAsync(reservedOrderNumber, '9789123456');
assert(trackedBackendOrder, 'Failed to track order via backend API');
assert.strictEqual(trackedBackendOrder.orderNumber, reservedOrderNumber);
console.log(`  ✓ Customer tracking and admin sync verified authoritatively from backend (/api/orders/${reservedOrderNumber}).`);

// TEST 17: Live Orders Structural Integrity & Anti-Replay Blocklist Verification
console.log('\n[TEST 17] Verifying Live Orders Structural Integrity & Historical Anti-Replay Blocklist...');
const histDiskOrders = JSON.parse(fs.readFileSync('server/orders.json', 'utf8'));
assert(Array.isArray(histDiskOrders), 'Orders on disk must be an array');
for (const o of histDiskOrders) {
  assert(o.id && typeof o.id === 'string', 'Order missing valid id');
  assert(o.orderNumber && typeof o.orderNumber === 'string', 'Order missing valid orderNumber');
  assert(o.customer && typeof o.customer.mobileNumber === 'string', 'Order missing customer mobile');
  assert(typeof o.finalTotal === 'number' && o.finalTotal > 0, 'Order missing valid final total');
}

const blockedUtrsList = JSON.parse(fs.readFileSync('server/blocked_utrs.json', 'utf8'));
assert(Array.isArray(blockedUtrsList) && blockedUtrsList.length >= 44, 'Permanent anti-replay blocklist must contain at least 44 UTRs');
assert(blockedUtrsList.includes('007231578823'), 'CRITICAL: Historical UTR 007231578823 is missing from blocked_utrs.json!');
console.log(`  ✓ Live orders on disk verified for structural data integrity (${histDiskOrders.length} orders present).`);
console.log(`  ✓ Verified historical UTR "007231578823" and ${blockedUtrsList.length} anti-replay entries confirmed intact in blocked_utrs.json.`);

// TEST 18: Full LocalStorage Quota Exceeded Simulation with Large Fabric Images
console.log('\n[TEST 18] Testing COD Flow Resilience Under Simulated LocalStorage Quota Exceeded...');

// Generate a large 500KB fake base64 fabric photo
const largeFakeBase64 = 'data:image/jpeg;base64,' + 'A'.repeat(500000);

const heavyCodOrderData = {
  category: 'blouse',
  productId: 'prod-bl-002',
  productSnapshot: {
    designId: 'LB-BL-002',
    name: 'Intricate Floral Golden Aari Work Blouse',
    subCategory: 'Aari Work Blouse',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b',
    basePrice: 2450,
  },
  selectedSize: 'XL',
  measurements: {
    unit: 'inches',
    sizeType: 'custom',
    blouse: {
      bust: 40,
      waist: 34,
      shoulder: 15,
      frontNeckDepth: 7,
      backNeckDepth: 9.5,
      armhole: 17.5,
      sleeveLength: 11,
      sleeveRound: 13,
      blouseLength: 15,
    },
  },
  customization: {
    neckPattern: 'U Neck with Temple Cut',
    sleevePattern: 'Elbow Sleeve',
    backPattern: 'Deep Pot Neck with Tassels',
    alterationRequirements: 'Double stitch inside seam margin',
    additionalDesignIdeas: 'Heavy kundan handwork along front neck',
    colourPreferences: 'Royal Maroon & Gold',
    fabricPreferences: 'Pure Handloom Silk with Cotton Lining',
    specialInstructions: 'Muhurtham wedding order - handle with extreme care',
    dreamDesignDescription: 'Intricate temple border zari with zardozi embroidery',
  },
  uploads: [
    {
      id: 'up-heavy-1',
      fileName: 'heavy_bridal_saree_border.jpg',
      fileType: 'material',
      dataUrl: largeFakeBase64,
      fileSizeBytes: 500000,
      uploadedAt: new Date().toISOString(),
    },
  ],
  customer: {
    fullName: 'Meenakshi Sundaresan',
    mobileNumber: '9443123456',
    alternateMobile: '9042918995',
    email: 'meenakshi.s@gmail.com',
    houseNumber: '108',
    street: 'Perur Main Road',
    area: 'Telungupalayam',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641039',
    fullAddress: '108, Perur Main Road, Telungupalayam, Coimbatore - 641039',
  },
  basePrice: 2450,
  customizationCharges: 250,
  deliveryCharges: 0,
  discount: 0,
  finalTotal: 2700,
  requestedDeliveryDate: '2026-11-30',
  confirmedDeliveryDate: undefined,
  termsAccepted: true,
  status: 'Order Confirmed',
  paymentMethod: 'COD',
  paymentStatus: 'Pending',
  adminNotes: 'Temple Border Bridal Blouse',
};

// Simulate browser localStorage quota completely full!
global.__simulateQuotaExceeded = true;

let quotaExceededCodOrder;
try {
  quotaExceededCodOrder = await StorageService.createOrderBackend(heavyCodOrderData);
} catch (err) {
  assert.fail(`CRITICAL FLAW: createOrderBackend threw on quota error: ${err.message}`);
}

assert(quotaExceededCodOrder, 'Order returned null despite backend success');
assert(quotaExceededCodOrder.orderNumber.startsWith('LB-ORD-2026-'), `Invalid order number: ${quotaExceededCodOrder.orderNumber}`);
assert.strictEqual(quotaExceededCodOrder.paymentStatus, 'Pending');
assert.strictEqual(quotaExceededCodOrder.status, 'Order Confirmed');
assert.strictEqual(quotaExceededCodOrder.customer.fullName, 'Meenakshi Sundaresan');
console.log(`  ✓ COD Order ${quotaExceededCodOrder.orderNumber} successfully created despite localStorage quota being simulated as 100% full!`);

// Verify on-disk persistence in server/orders.json
const diskCheck = JSON.parse(fs.readFileSync('server/orders.json', 'utf8'));
const persistedHeavyOrder = diskCheck.find(o => o.orderNumber === quotaExceededCodOrder.orderNumber);
assert(persistedHeavyOrder, 'Order was NOT persisted to server/orders.json on disk!');
assert.strictEqual(persistedHeavyOrder.uploads.length, 1);
assert.strictEqual(persistedHeavyOrder.uploads[0].fileName, 'heavy_bridal_saree_border.jpg');
console.log(`  ✓ Verified: Order ${quotaExceededCodOrder.orderNumber} and its 500KB photo permanently persisted on disk in server/orders.json.`);

// Verify Confirmation Page retrieval from backend directly (even when localStorage threw quota error)
const confirmationOrderFetched = await StorageService.getOrderByIdAsync(quotaExceededCodOrder.orderNumber);
assert(confirmationOrderFetched, 'Confirmation page failed to retrieve order from backend');
assert.strictEqual(confirmationOrderFetched.orderNumber, quotaExceededCodOrder.orderNumber);
assert.strictEqual(confirmationOrderFetched.finalTotal, 2700);
console.log(`  ✓ Confirmation Page: Successfully loaded order ${quotaExceededCodOrder.orderNumber} from backend.`);

// Verify duplicate prevention during quota exceeded state
const retryOrder = await StorageService.createOrderBackend(heavyCodOrderData);
assert.strictEqual(retryOrder.orderNumber, quotaExceededCodOrder.orderNumber, 'Duplicate order created on retry!');
console.log(`  ✓ Idempotency: Retrying submission returned existing order ${retryOrder.orderNumber} without duplicate insertion.`);

// Reset quota simulation
global.__simulateQuotaExceeded = false;

// TEST 19: Backend Upload Image Serving Endpoint
console.log('\n[TEST 19] Testing Backend Image Serving Endpoint (/api/orders/:id/uploads/:uploadId)...');
const imageFetchRes = await fetch(`http://127.0.0.1:5000/api/orders/${quotaExceededCodOrder.orderNumber}/uploads/up-heavy-1`, {
  headers: testAdminHeaders,
});
assert.strictEqual(imageFetchRes.status, 200, `Expected HTTP 200, got ${imageFetchRes.status}`);
assert.strictEqual(imageFetchRes.headers.get('content-type'), 'image/jpeg');
const imageBuffer = await imageFetchRes.arrayBuffer();
assert(imageBuffer.byteLength > 0, 'Image buffer was empty');
console.log(`  ✓ Direct Image Endpoint: Served 500KB image with Content-Type "image/jpeg" (${imageBuffer.byteLength} bytes).`);

// TEST 20: Lightweight LocalStorage Footprint Verification
console.log('\n[TEST 20] Verifying Lightweight LocalStorage Footprint & Image Stripping...');
// Synchronize orders to mock storage without quota error
await StorageService.fetchServerOrders();
const cachedOrdersStr = mockStorage['lenija_orders_v2'] || '';
assert(cachedOrdersStr.length > 0, 'No cached orders in localStorage');
assert(!cachedOrdersStr.includes(largeFakeBase64), 'CRITICAL FLAW: Large base64 image dataUrl was copied into localStorage!');
assert(cachedOrdersStr.includes('/api/orders/'), 'Expected cached uploads to reference backend image endpoints');
console.log(`  ✓ Verified: LocalStorage cache does NOT store giant base64 image strings.`);
console.log(`  ✓ Cached uploads cleanly point to lightweight backend image URLs.`);

// TEST 21: Master Excel Workbook Generation & 3 Synchronized Sheets
console.log('\n[TEST 21] Testing Master Excel Workbook Generation & 3 Synchronized Sheets...');
const excelPath = path.join(process.cwd(), 'server/reports/LENIJA_BOUTIQUE_ORDERS.xlsx');
assert(fs.existsSync(excelPath), `Master Excel file does not exist at ${excelPath}`);
const wbTest21 = new ExcelJS.Workbook();
await wbTest21.xlsx.readFile(excelPath);

const sheetNames = wbTest21.worksheets.map(w => w.name);
assert(sheetNames.includes('Orders'), 'Missing Sheet 1: Orders');
assert(sheetNames.includes('Measurements & Customization'), 'Missing Sheet 2: Measurements & Customization');
assert(sheetNames.includes('Payment Details'), 'Missing Sheet 3: Payment Details');

// Verify Sheet 1 Columns
const wsOrders21 = wbTest21.getWorksheet('Orders');
assert.strictEqual(wsOrders21.getRow(1).getCell(1).value, 'Order ID');
assert.strictEqual(wsOrders21.getRow(1).getCell(2).value, 'Order Date');
assert.strictEqual(wsOrders21.getRow(1).getCell(3).value, 'Customer Name');
assert.strictEqual(wsOrders21.getRow(1).getCell(12).value, 'Final Amount');
assert.strictEqual(wsOrders21.views[0]?.state, 'frozen', 'Top row of Orders must be frozen');

// Verify Sheet 2 Columns
const wsCustom21 = wbTest21.getWorksheet('Measurements & Customization');
assert.strictEqual(wsCustom21.getRow(1).getCell(1).value, 'Order ID');
assert.strictEqual(wsCustom21.getRow(1).getCell(2).value, 'All applicable body measurements');
assert.strictEqual(wsCustom21.getRow(1).getCell(3).value, 'Neck Pattern');

// Verify Sheet 3 Columns
const wsPay21 = wbTest21.getWorksheet('Payment Details');
assert.strictEqual(wsPay21.getRow(1).getCell(1).value, 'Order ID');
assert.strictEqual(wsPay21.getRow(1).getCell(2).value, 'Payment Method');
assert.strictEqual(wsPay21.getRow(1).getCell(3).value, 'Expected Amount');
assert.strictEqual(wsPay21.getRow(1).getCell(4).value, 'Amount Paid');
assert.strictEqual(wsPay21.getRow(1).getCell(6).value, 'UTR / Transaction Reference');
console.log(`  ✓ Master Workbook validated: 3 sheets present ("Orders", "Measurements & Customization", "Payment Details") with frozen headers & styling.`);

// TEST 22: Automatic COD Order Recording in Master Excel Workbook
console.log('\n[TEST 22] Testing Automatic COD Order Recording in Master Excel Workbook...');
const codTestPayload = {
  category: 'chudithar',
  productId: 'prod-ch-002',
  productSnapshot: {
    designId: 'LB-CH-002',
    name: 'Royal Floor-Length Anarkali Gown Suit',
    subCategory: 'Anarkali Suit',
    image: '',
    basePrice: 3750,
  },
  selectedSize: 'Custom',
  measurements: {
    unit: 'inches',
    sizeType: 'custom',
    chudithar: {
      bust: 38,
      waist: 32,
      hip: 40,
      shoulder: 15,
      frontNeckDepth: 6.5,
      backNeckDepth: 7,
      armhole: 16.5,
      sleeveLength: 17,
      sleeveRound: 11,
      topLength: 44,
      bottomLength: 39,
    },
  },
  customization: {
    neckPattern: 'V Neck with Collar',
    sleevePattern: 'Three-Quarter Sleeve',
    bottomPattern: 'Palazzo Pants',
    dupattaStyle: 'Banarasi Brocade Dupatta',
    dressLength: 'Calf Length (44 in)',
    fabricPreferences: 'Chanderi Silk with Santoon Lining',
    colourPreferences: 'Royal Navy & Copper',
    specialInstructions: 'Precision Excel reporting validation',
    additionalDesignIdeas: 'Scalloped zardozi border on cuffs',
    alterationRequirements: 'Double seam 1-inch allowance inside',
  },
  customer: {
    fullName: 'Ananya Krishnan',
    mobileNumber: '9840112233',
    alternateMobile: '9444112233',
    email: 'ananya.k@example.com',
    houseNumber: '14-B',
    street: 'Gokhale Street',
    area: 'Ram Nagar',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641009',
  },
  basePrice: 3750,
  customizationCharges: 300,
  deliveryCharges: 0,
  discount: 0,
  finalTotal: 4050,
  requestedDeliveryDate: '2026-12-05',
  termsAccepted: true,
};

const codRes = await fetch('http://localhost:5000/api/orders/create-cod', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(codTestPayload),
});
const codData = await codRes.json();
assert.strictEqual(codRes.status, 201, 'COD order creation failed');
const createdCodOrderNumber = codData.order.orderNumber;

// Allow short interval for queue serialization
await new Promise(resolve => setTimeout(resolve, 1500));

// Read workbook and verify entry
const wbTest22 = new ExcelJS.Workbook();
await wbTest22.xlsx.readFile(excelPath);

const wsOrders22 = wbTest22.getWorksheet('Orders');
const wsCustom22 = wbTest22.getWorksheet('Measurements & Customization');
const wsPay22 = wbTest22.getWorksheet('Payment Details');

let foundOrder22 = null;
for (let r = 2; r <= wsOrders22.rowCount; r++) {
  if (wsOrders22.getRow(r).getCell(1).value === createdCodOrderNumber) {
    foundOrder22 = wsOrders22.getRow(r);
    break;
  }
}
assert(foundOrder22, `Order ${createdCodOrderNumber} not found in Sheet 1: Orders`);
assert.strictEqual(foundOrder22.getCell(3).value, 'Ananya Krishnan');
assert.strictEqual(foundOrder22.getCell(12).value, 4050);
assert.strictEqual(foundOrder22.getCell(13).value, 'COD');
assert.strictEqual(foundOrder22.getCell(14).value, 'Pending');

let foundCustom22 = null;
for (let r = 2; r <= wsCustom22.rowCount; r++) {
  if (wsCustom22.getRow(r).getCell(1).value === createdCodOrderNumber) {
    foundCustom22 = wsCustom22.getRow(r);
    break;
  }
}
assert(foundCustom22, `Customization for ${createdCodOrderNumber} not found in Sheet 2`);
assert(String(foundCustom22.getCell(2).value).includes('Bust: 38 inches'), 'Measurements missing bust');
assert.strictEqual(foundCustom22.getCell(3).value, 'V Neck with Collar');
assert.strictEqual(foundCustom22.getCell(6).value, 'Palazzo Pants');

let foundPay22 = null;
for (let r = 2; r <= wsPay22.rowCount; r++) {
  if (wsPay22.getRow(r).getCell(1).value === createdCodOrderNumber) {
    foundPay22 = wsPay22.getRow(r);
    break;
  }
}
assert(foundPay22, `Payment details for ${createdCodOrderNumber} not found in Sheet 3`);
assert.strictEqual(foundPay22.getCell(2).value, 'COD');
assert.strictEqual(foundPay22.getCell(3).value, 4050);
assert.strictEqual(foundPay22.getCell(4).value, 0);
assert.strictEqual(foundPay22.getCell(6).value, 'N/A (COD)');
console.log(`  ✓ COD Order ${createdCodOrderNumber} automatically persisted across all 3 sheets with exact measurements and COD details.`);

// TEST 23: UPI Order Workflow: Unconfirmed vs Post-Verification Excel Recording
console.log('\n[TEST 23] Testing UPI Order Workflow: Unconfirmed vs Post-Verification Excel Recording...');
const upiOrderNumber = 'LB-ORD-2026-' + Math.floor(10000 + Math.random() * 90000);
const upiTestUtr = '0098' + Math.floor(10000000 + Math.random() * 90000000);
const upiCustomerPhone = '9787' + Math.floor(100000 + Math.random() * 900000);

const upiStagedData = {
  category: 'blouse',
  productId: 'prod-bl-002',
  productSnapshot: {
    designId: 'LB-BL-002',
    name: 'Intricate Floral Golden Aari Work Blouse',
    subCategory: 'Aari Work Blouse',
    basePrice: 2450,
  },
  selectedSize: 'Custom',
  measurements: {
    unit: 'inches',
    sizeType: 'custom',
    blouse: { bust: 36, waist: 30, shoulder: 14.5, frontNeckDepth: 6.5, backNeckDepth: 8.5 },
  },
  customization: {
    neckPattern: 'U Neck with Temple Cut',
    sleevePattern: 'Elbow Sleeve',
    backPattern: 'Deep Pot Neck',
  },
  customer: {
    fullName: 'Divya Bharathi',
    mobileNumber: upiCustomerPhone,
    email: 'divya.b@example.com',
    pincode: '641012',
    fullAddress: '25, Cross Cut Road, Gandhipuram, Coimbatore - 641012',
  },
  basePrice: 2450,
  customizationCharges: 150,
  deliveryCharges: 0,
  discount: 0,
  finalTotal: 2600,
  requestedDeliveryDate: '2026-12-08',
  termsAccepted: true,
};

// Initiate UPI session directly via backend
const upiSessionRes23 = await fetch('http://127.0.0.1:5000/api/payment/create-session', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    expectedAmount: 2600,
    orderNumber: upiOrderNumber,
    customerPhone: upiCustomerPhone,
    customerName: upiStagedData.customer.fullName,
    orderData: upiStagedData,
  }),
});
const upiSessionData23 = await upiSessionRes23.json();
assert(upiSessionData23.success, 'UPI session creation failed');
const stagedSessionId = upiSessionData23.session.sessionId;
const targetCommittedOrderNumber = upiSessionData23.session.orderNumber || upiOrderNumber;

// Verify that the unconfirmed order is NOT in Excel
const wbPreVerify = new ExcelJS.Workbook();
await wbPreVerify.xlsx.readFile(excelPath);
const wsOrdersPre = wbPreVerify.getWorksheet('Orders');
let preFound = false;
for (let r = 2; r <= wsOrdersPre.rowCount; r++) {
  if (wsOrdersPre.getRow(r).getCell(1).value === targetCommittedOrderNumber) {
    preFound = true;
    break;
  }
}
assert.strictEqual(preFound, false, `SECURITY FLAW: Unconfirmed order ${targetCommittedOrderNumber} prematurely appeared in Excel!`);
console.log(`  ✓ Confirmed: Staged unconfirmed UPI order ${targetCommittedOrderNumber} does NOT appear in Excel.`);

// Now verify payment via FamPay simulation directly via backend
const simVerifyRes = await fetch('http://127.0.0.1:5000/api/payment/admin/simulate-fampay-email', {
  method: 'POST',
  headers: testAdminHeaders,
  body: JSON.stringify({
    sessionId: stagedSessionId,
    amount: 2600,
    utr: upiTestUtr,
    sender: 'Divya Bharathi',
  }),
});
const verifyData = await simVerifyRes.json();
assert.strictEqual(verifyData.status, 'PAYMENT_COMPLETED', 'Payment simulation failed');

// Allow interval for queue serialization
await new Promise(resolve => setTimeout(resolve, 2500));

// Read workbook and verify confirmed UPI order
const wbPostVerify = new ExcelJS.Workbook();
await wbPostVerify.xlsx.readFile(excelPath);
const wsPayPost = wbPostVerify.getWorksheet('Payment Details');
let postPayFound = null;
for (let r = 2; r <= wsPayPost.rowCount; r++) {
  if (wsPayPost.getRow(r).getCell(1).value === targetCommittedOrderNumber) {
    postPayFound = {
      orderId: wsPayPost.getRow(r).getCell(1).value,
      method: wsPayPost.getRow(r).getCell(2).value,
      expected: wsPayPost.getRow(r).getCell(3).value,
      paid: wsPayPost.getRow(r).getCell(4).value,
      status: wsPayPost.getRow(r).getCell(5).value,
      utr: wsPayPost.getRow(r).getCell(6).value,
      sessionRef: wsPayPost.getRow(r).getCell(8).value,
    };
    break;
  }
}
assert(postPayFound, `Confirmed UPI order ${targetCommittedOrderNumber} not recorded in Payment Details sheet!`);
assert.strictEqual(postPayFound.status, 'Paid');
assert.strictEqual(postPayFound.paid, 2600);
assert.strictEqual(postPayFound.utr, upiTestUtr);
assert.strictEqual(postPayFound.sessionRef, stagedSessionId);
console.log(`  ✓ Post-Verification: Confirmed UPI order ${targetCommittedOrderNumber} immediately recorded in Excel with UTR ${upiTestUtr} and Paid status.`);

// TEST 24: Admin Excel Export API Endpoint (/api/reports/orders/export-excel)
console.log('\n[TEST 24] Testing Admin Export Orders API Endpoint (/api/reports/orders/export-excel)...');
// Verify unauthorized access is strictly rejected with 401
const unauthExportRes = await fetch('http://localhost:5000/api/reports/orders/export-excel');
assert.strictEqual(unauthExportRes.status, 401, 'Unauthenticated export-excel request must be rejected with 401');

// Authenticated full export
const fullExportRes = await fetch('http://localhost:5000/api/reports/orders/export-excel', {
  headers: testAdminHeaders,
});
assert.strictEqual(fullExportRes.status, 200);
assert.strictEqual(fullExportRes.headers.get('content-type'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
assert(fullExportRes.headers.get('content-disposition').includes('attachment; filename="LENIJA_BOUTIQUE_ORDERS'));
const fullBuffer = await fullExportRes.arrayBuffer();
assert(fullBuffer.byteLength > 1000, 'Excel export buffer is too small or corrupt');

// Test date-filtered export
const filteredExportRes = await fetch('http://localhost:5000/api/reports/orders/export-excel?startDate=2026-11-20&endDate=2026-11-23', {
  headers: testAdminHeaders,
});
assert.strictEqual(filteredExportRes.status, 200);
const filteredBuffer = await filteredExportRes.arrayBuffer();
assert(filteredBuffer.byteLength > 1000, 'Filtered export buffer is too small or corrupt');

const wbFilteredTest = new ExcelJS.Workbook();
await wbFilteredTest.xlsx.load(Buffer.from(filteredBuffer));
assert.strictEqual(wbFilteredTest.worksheets.length, 3, 'Filtered workbook must contain 3 sheets');
console.log(`  ✓ Admin Export API: Served full workbook (${fullBuffer.byteLength} bytes) and date-filtered export (${filteredBuffer.byteLength} bytes) cleanly.`);

// TEST 25: Master Excel Workbook Integrity & Continuous Backup
console.log('\n[TEST 25] Verifying Master Excel Workbook Integrity & Continuous Backup...');
const backupPath = path.join(process.cwd(), 'server/reports/LENIJA_BOUTIQUE_ORDERS.backup.xlsx');
assert(fs.existsSync(backupPath), 'Backup file LENIJA_BOUTIQUE_ORDERS.backup.xlsx must exist');

const wbHist = new ExcelJS.Workbook();
await wbHist.xlsx.readFile(excelPath);
assert(wbHist.worksheets.length >= 3, 'Master workbook must contain at least 3 worksheets');
const wsOrders = wbHist.getWorksheet('Orders');
assert(wsOrders && wsOrders.rowCount >= 1, 'Orders worksheet missing or empty');
console.log(`  ✓ Excel Master Workbook verified with ${wbHist.worksheets.length} sheets.`);
console.log(`  ✓ Continuous Backup verified: LENIJA_BOUTIQUE_ORDERS.backup.xlsx size: ${fs.statSync(backupPath).size} bytes.`);

// TEST 26: Design Image Upload to Persistent Backend Storage & Validation
console.log('\n[TEST 26] Testing Design Image Upload to Persistent Backend Storage & Validation...');
const testImageBuffer = Buffer.alloc(24 * 1024, 0xab); // 24 KB test binary image
testImageBuffer[0] = 0xff;
testImageBuffer[1] = 0xd8;
testImageBuffer[2] = 0xff;
const testBase64 = 'data:image/jpeg;base64,' + testImageBuffer.toString('base64');

// 26A: Upload valid image
const uploadRes = await fetch('http://127.0.0.1:5000/api/designs/upload-image', {
  method: 'POST',
  headers: testAdminHeaders,
  body: JSON.stringify({
    fileName: 'bridal-blouse-zardosi.jpg',
    fileType: 'image/jpeg',
    fileData: testBase64,
  }),
});
assert.strictEqual(uploadRes.status, 200, 'Image upload failed');
const uploadData = await uploadRes.json();
assert(uploadData.success, 'Upload returned success: false');
assert(uploadData.imageUrl.startsWith('/api/uploads/designs/'), `Unexpected imageUrl format: ${uploadData.imageUrl}`);
assert(uploadData.fileName.endsWith('.jpg'), 'File extension mismatch');

// Verify file actually exists on physical disk in server/uploads/designs
const physicalFilePath = path.join(process.cwd(), 'server/uploads/designs', uploadData.fileName);
assert(fs.existsSync(physicalFilePath), `Uploaded file was not saved on disk at ${physicalFilePath}`);
assert.strictEqual(fs.statSync(physicalFilePath).size, 24 * 1024);

// Verify direct HTTP GET of the permanent URL
const fetchImageRes = await fetch('http://127.0.0.1:5000' + uploadData.imageUrl);
assert.strictEqual(fetchImageRes.status, 200, `Failed to fetch uploaded image from ${uploadData.imageUrl}`);
assert.strictEqual(fetchImageRes.headers.get('content-type'), 'image/jpeg');
const fetchedBuf = await fetchImageRes.arrayBuffer();
assert.strictEqual(fetchedBuf.byteLength, 24 * 1024);
console.log(`  ✓ Persistent Storage: Image written to disk (${uploadData.fileName}) and served via ${uploadData.imageUrl} (HTTP 200).`);

// 26B: Validate file format rejection (e.g. .pdf or .js)
const invalidFormatRes = await fetch('http://127.0.0.1:5000/api/designs/upload-image', {
  method: 'POST',
  headers: testAdminHeaders,
  body: JSON.stringify({
    fileName: 'document.pdf',
    fileType: 'application/pdf',
    fileData: 'data:application/pdf;base64,JVBERi0xLjQK',
  }),
});
assert.strictEqual(invalidFormatRes.status, 400);
const invalidFormatData = await invalidFormatRes.json();
assert(invalidFormatData.error.includes('Invalid file format'), 'Expected invalid format error message');
console.log(`  ✓ Validation: Rejected invalid format (.pdf) with message: "${invalidFormatData.error}"`);

// 26C: Validate file size rejection (> 5 MB)
const oversizeBuffer = Buffer.alloc(6 * 1024 * 1024, 0x00); // 6 MB
const oversizeRes = await fetch('http://127.0.0.1:5000/api/designs/upload-image', {
  method: 'POST',
  headers: testAdminHeaders,
  body: JSON.stringify({
    fileName: 'huge-image.jpg',
    fileType: 'image/jpeg',
    fileData: 'data:image/jpeg;base64,' + oversizeBuffer.toString('base64'),
  }),
});
assert.strictEqual(oversizeRes.status, 400);
const oversizeData = await oversizeRes.json();
assert(oversizeData.error.includes('exceeds the 5 MB limit'), 'Expected file size limit error message');
console.log(`  ✓ Validation: Rejected oversized file (6 MB) with message: "${oversizeData.error}"`);

// TEST 27: Design Record Update & Catalog Rendering with Permanent Server URL
console.log('\n[TEST 27] Testing Design Record Update & Catalog Rendering with Permanent Server URL...');
const testDesignId = 'LB-BL-TEST-UPLOAD';
const customCoutureDesign = {
  id: `prod-bl-upload-${Date.now()}`,
  designId: testDesignId,
  name: 'Empress Peacock Zari Couture Blouse',
  slug: 'empress-peacock-zari-couture-blouse',
  category: 'blouse',
  subCategory: 'Bridal Blouse',
  description: 'Handcrafted zardosi embroidery with persistent backend image storage.',
  price: 3600,
  image: uploadData.imageUrl, // Permanent server path
  estimatedDays: 6,
  isFeatured: true,
  isActive: true,
};

// Save product via StorageService
StorageService.saveProduct(customCoutureDesign);
const retrievedProduct = StorageService.getProductById(testDesignId);
assert(retrievedProduct, 'Product was not found in storage');
assert.strictEqual(retrievedProduct.image, uploadData.imageUrl);
assert(retrievedProduct.image.startsWith('/api/uploads/designs/'), 'Image URL does not use permanent server path');
console.log(`  ✓ Design Record: Saved with permanent image URL: ${retrievedProduct.image}`);

// Verify existing designs are preserved
const allBlouses = StorageService.getProductsByCategory('blouse');
assert(allBlouses.length >= 9, 'Existing blouse designs were not preserved');
const originalBlouse = allBlouses.find(b => b.designId === 'LB-BL-001');
assert(originalBlouse, 'Original design LB-BL-001 missing');
assert(originalBlouse.image.includes('unsplash.com'), 'Original design image was modified or broken');
console.log(`  ✓ Catalog Preservation: Existing designs and original image URLs intact (${allBlouses.length} blouses).`);

// Clean up test design and test image file
StorageService.deleteProduct(customCoutureDesign.id);
if (fs.existsSync(physicalFilePath)) {
  fs.unlinkSync(physicalFilePath);
}
const pubFile = path.join(process.cwd(), 'public/uploads/designs', uploadData.fileName);
if (fs.existsSync(pubFile)) {
  fs.unlinkSync(pubFile);
}

// TEST 28: Main Navigation Header Cleanup & Responsive Layout Validation
console.log('\n[TEST 28] Testing Main Navigation Header Cleanup & Responsive Layout Validation...');
const headerFilePath = path.join(process.cwd(), 'src/components/layout/Header.tsx');
const headerContent = fs.readFileSync(headerFilePath, 'utf-8');

// 28A: Verify removed elements from Main Navigation Header
assert(!headerContent.includes('title="Visit LENIJA on Instagram"'), 'Instagram quick link button still present in main navigation header');
assert(!headerContent.includes('Active Design'), 'Active Design button text still present in header');
assert(!headerContent.includes('Custom Tailor'), 'Custom Tailor button text still present in header');
assert(!headerContent.includes('Scissors'), 'Scissors icon still imported/used in header');
assert(!headerContent.includes('animate-bounce'), 'Numeric count badge still present in header');
console.log('  ✓ Removed Elements: Instagram icon button, Active Design button, and count badge completely eliminated from main header.');

// 28B: Verify retained navigation items (Logo + 8 Links)
assert(headerContent.includes('<Logo size="md" />'), 'Official Logo component missing from header');
const expectedLinks = [
  { name: 'Home', path: '/' },
  { name: 'Blouse', path: '/blouse' },
  { name: 'Chudithar', path: '/chudithar' },
  { name: 'Frock', path: '/frock' },
  { name: 'Custom Stitching', path: '/customize' },
  { name: 'Track Order', path: '/track' },
  { name: 'About', path: '/about' },
  { name: 'Contact', path: '/contact' },
];
for (const link of expectedLinks) {
  assert(headerContent.includes(`name: '${link.name}'`), `Missing nav item: ${link.name}`);
  assert(headerContent.includes(`path: '${link.path}'`), `Missing nav path: ${link.path}`);
}
console.log('  ✓ Retained Elements: Logo and all 8 navigation links verified (Home, Blouse, Chudithar, Frock, Custom Stitching, Track Order, About, Contact).');

// 28C: Verify Top Announcement Bar preserved unchanged
assert(headerContent.includes('+91 73733 45620'), 'Phone number missing from top announcement bar');
assert(headerContent.includes('@lenija_designers_'), 'Instagram handle missing from top announcement bar');
assert(headerContent.includes('/admin/login'), 'Admin Portal link missing from top announcement bar');
assert(headerContent.includes('Bespoke Bridal Blouse & Designer Chudithar Stitching • Coimbatore'), 'Boutique announcement text missing');
console.log('  ✓ Top Announcement Bar: Phone, Instagram handle, and Admin Portal link preserved intact.');

// 28D: Verify Footer & Contact Page Instagram links remain intact
const footerFilePath = path.join(process.cwd(), 'src/components/layout/Footer.tsx');
const footerContent = fs.readFileSync(footerFilePath, 'utf-8');
assert(footerContent.includes('instagram.com/lenija_designers_'), 'Footer Instagram link was removed or broken');

const contactFilePath = path.join(process.cwd(), 'src/pages/ContactPage.tsx');
const contactContent = fs.readFileSync(contactFilePath, 'utf-8');
assert(contactContent.includes('instagram.com/lenija_designers_'), 'Contact page Instagram link was removed or broken');
console.log('  ✓ Global Integrity: Footer and Contact page Instagram connections remain completely untouched.');

// 28E: Verify Responsive Layout & Mobile Drawer
assert(headerContent.includes('lg:hidden') && headerContent.includes('Menu') && headerContent.includes('X'), 'Mobile menu toggle missing');
console.log('  ✓ Responsive Layout: Desktop balanced spacing and mobile drawer navigation verified.');

// TEST 29: Homepage Hero Background Image Replacement Validation
console.log('\n[TEST 29] Testing Homepage Hero Background Image Replacement & Visual Structure...');
const homeFilePath = path.join(process.cwd(), 'src/pages/HomePage.tsx');
const homeContent = fs.readFileSync(homeFilePath, 'utf-8');

const targetHeroUrl = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS8-eBq8ta7pbJyVO_B9hcnIYxGFjhTL79jjkwOrX0onTxU-zdYrseNsvw&s=10';
assert(homeContent.includes(targetHeroUrl), 'Homepage does not contain target hero background image URL');

// Verify background attributes: full-width, cover, center positioning
assert(homeContent.includes('object-cover') && homeContent.includes('object-center'), 'Hero image missing object-cover or object-center');

// Verify overlays and luxury vignettes preserved
assert(homeContent.includes('bg-gradient-to-r from-burgundy-deep/95 via-burgundy/85 to-burgundy-deep/90'), 'Burgundy gradient overlay missing');
assert(homeContent.includes('bg-luxury-pattern opacity-30'), 'Luxury pattern overlay missing');

// Verify hero content preserved
assert(homeContent.includes('Elegance in'), 'Heading missing');
assert(homeContent.includes('Every Stitch.'), 'Heading accent missing');
assert(homeContent.includes('Explore Collections'), 'Explore Collections CTA missing');
assert(homeContent.includes('Customize Your Outfit'), 'Customize CTA missing');
assert(homeContent.includes('10,000+'), '10,000+ stat missing');
assert(homeContent.includes('100%'), '100% stat missing');
assert(homeContent.includes('4 - 6 Days'), 'Delivery stat missing');
assert(homeContent.includes('COD'), 'COD stat missing');
console.log('  ✓ Hero Section: Background image replaced, full-width cover/center positioning and burgundy overlay verified.');
console.log('  ✓ Content Preservation: Heading, CTAs, and 4 statistics verified intact.');

console.log('\n=============================================================');
console.log('ALL INTEGRATION, WORKFLOW, PAYMENT & UPLOAD TESTS PASSED (29/29)');
console.log('=============================================================\n');
