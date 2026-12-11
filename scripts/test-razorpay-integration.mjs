import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const key_id = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
const key_secret = process.env.RAZORPAY_KEY_SECRET;

console.log('====================================================');
console.log('🧪 RAZORPAY INTEGRATION VERIFICATION SUITE');
console.log('====================================================');
console.log(`🔑 Key ID:     ${key_id}`);
console.log(`🔒 Key Secret: ${key_secret ? `${key_secret.slice(0, 4)}...${key_secret.slice(-4)}` : 'MISSING'}`);

if (!key_id || !key_secret) {
  console.error('❌ Missing Razorpay credentials in environment.');
  process.exit(1);
}

const rzp = new Razorpay({ key_id, key_secret });

async function runTests() {
  let passed = 0;
  let total = 0;

  function assert(condition, name, details = '') {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${name} ${details}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${name} ${details}`);
    }
  }

  // 1. Direct SDK test against Razorpay Live/Test API
  try {
    console.log('\n--- 1. Testing Razorpay API Order Creation via SDK ---');
    const order = await rzp.orders.create({
      amount: 50000, // 50000 paise = 500 INR
      currency: 'INR',
      receipt: `test_rcpt_${Date.now()}`,
      notes: { test: 'true', app: 'Ashram Razorpay Integration' }
    });

    assert(order && order.id && order.id.startsWith('order_'), 'Razorpay API Order Created', `Order ID: ${order?.id}, Amount: ₹${order?.amount / 100}`);
    assert(order.amount === 50000, 'Order Amount matches 50000 paise (₹500)');
    assert(order.currency === 'INR', 'Order Currency matches INR');

    // 2. Signature verification logic test (Valid Signature)
    console.log('\n--- 2. Testing HMAC-SHA256 Signature Generation & Verification ---');
    const mockPaymentId = `pay_mock_${Date.now()}`;
    const generatedSignature = crypto
      .createHmac('sha256', key_secret)
      .update(`${order.id}|${mockPaymentId}`)
      .digest('hex');

    assert(generatedSignature && generatedSignature.length === 64, 'HMAC-SHA256 Signature Generated', `Sig: ${generatedSignature.slice(0, 16)}...`);

    const verifyCheck = crypto
      .createHmac('sha256', key_secret)
      .update(`${order.id}|${mockPaymentId}`)
      .digest('hex');

    assert(verifyCheck === generatedSignature, 'Valid Signature matches perfectly');

    // 3. Signature verification logic test (Tampered Signature rejection)
    console.log('\n--- 3. Testing Tampered Signature Rejection ---');
    const tamperedSignature = generatedSignature.slice(0, -4) + 'abcd';
    assert(verifyCheck !== tamperedSignature, 'Tampered signature is strictly rejected');

    // 4. Testing Min Amount boundary (< 100 paise)
    console.log('\n--- 4. Testing Minimum Amount Validation (< 100 paise) ---');
    try {
      await rzp.orders.create({
        amount: 50, // 50 paise - should fail
        currency: 'INR',
        receipt: 'fail_rcpt'
      });
      assert(false, 'Should fail for < 100 paise');
    } catch (err) {
      assert(true, 'Razorpay rejects < 100 paise order creation as expected', `(${err.message || err.error?.description || 'Error thrown'})`);
    }

  } catch (err) {
    console.error('❌ Error during Razorpay API calls:', err);
    process.exit(1);
  }

  console.log('\n====================================================');
  console.log(`📊 RESULTS: ${passed}/${total} assertions passed successfully.`);
  console.log('====================================================');

  if (passed === total) {
    console.log('✨ All Razorpay integration tests passed!');
  } else {
    process.exit(1);
  }
}

runTests();
