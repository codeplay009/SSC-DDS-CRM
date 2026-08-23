const http = require('http');

// Helper to make API requests
const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          if (res.statusCode >= 400) {
            reject(`Error ${res.statusCode}: ${data}`);
          } else {
            resolve(JSON.parse(data));
          }
        } catch (e) {
          resolve(data);
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

async function runE2E() {
  console.log('--- STARTING E2E API TEST ---');
  try {
    // 1. Admin Login
    console.log('1. Admin Logging in...');
    const adminRes = await request('POST', '/auth/login', { username: 'admin', password: 'admin123' });
    const adminToken = adminRes.token;
    console.log('✅ Admin Login Successful');

    // 2. Create New Member
    console.log('\n2. Admin creating a new member...');
    const uniqueId = Date.now().toString().slice(-6);
    const newMemberBody = {
      memberId: `M-${uniqueId}`,
      name: `Test User ${uniqueId}`,
      username: `testuser_${uniqueId}`,
      password: 'password123',
      email: `test_${uniqueId}@example.com`,
      phone: '1234567890'
    };
    const memberRes = await request('POST', '/admin/members', newMemberBody, adminToken);
    console.log(`✅ Member created successfully: ${memberRes.username}`);

    // 3. Member Login
    console.log('\n3. Member Logging in...');
    const memLoginRes = await request('POST', '/auth/login', { username: newMemberBody.username, password: 'password123' });
    const memberToken = memLoginRes.token;
    console.log('✅ Member Login Successful');

    // 4. Member Reports Deposit
    console.log('\n4. Member reporting a deposit of ₹5000...');
    const utr = `UTR${Date.now()}`;
    const depositRes = await request('POST', '/deposits', { amount: 5000, utr }, memberToken);
    const depositId = depositRes._id;
    console.log(`✅ Deposit Reported. Deposit ID: ${depositId}`);

    // 5. Admin Confirms Deposit
    console.log('\n5. Admin confirming the deposit...');
    await request('PUT', `/deposits/${depositId}/confirm`, null, adminToken);
    console.log('✅ Deposit Confirmed successfully');

    // 6. Check Member Balance
    console.log('\n6. Checking Member Balance...');
    const profileRes = await request('GET', '/members/me', null, memberToken);
    console.log(`✅ Member Balance is now: ₹${profileRes.currentBalance}`);
    if (profileRes.currentBalance !== 5000) throw new Error('Balance mismatch!');

    // 7. Member Requests Withdrawal
    console.log('\n7. Member requesting a withdrawal of ₹2000...');
    const withdrawRes = await request('POST', '/withdrawals', { requestedAmount: 2000, memberId: memberRes._id }, memberToken);
    const withdrawId = withdrawRes._id;
    console.log(`✅ Withdrawal Requested. ID: ${withdrawId}`);

    // 8. Admin Approves Withdrawal
    console.log('\n8. Admin approving withdrawal with expected payment date...');
    const expectedDate = new Date(Date.now() + 86400000).toISOString(); // Tomorrow
    const approveRes = await request('PUT', `/withdrawals/${withdrawId}/approve`, { expectedPaymentDate: expectedDate }, adminToken);
    console.log(`✅ Withdrawal Approved. Net Payout calculated as: ₹${approveRes.withdrawal.netPayout}`);

    // 9. Admin Marks Paid
    console.log('\n9. Admin marking withdrawal as paid...');
    const paidRes = await request('PUT', `/withdrawals/${withdrawId}/paid`, null, adminToken);
    console.log(`✅ Withdrawal Paid. Member final balance: ₹${paidRes.balance}`);

    // 10. Admin checks Audit Log
    console.log('\n10. Admin checking Audit Logs...');
    const logsRes = await request('GET', '/admin/audit', null, adminToken);
    console.log(`✅ Audit Logs retrieved successfully. Found ${logsRes.length} total logs.`);

    console.log('\n--- E2E TEST COMPLETED SUCCESSFULLY ---');
  } catch (error) {
    console.error('\n❌ E2E TEST FAILED:', error);
  }
}

runE2E();
