const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5000;
const API_KEY = 'dectify_api_key_secret_2026';
let jwtToken = '';
let createdLeadId = '';

const request = (method, pathUrl, headers, body) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path: pathUrl,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          // ignore
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsed,
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      if (typeof body === 'string') {
        req.write(body);
      } else {
        req.write(JSON.stringify(body));
      }
    }
    req.end();
  });
};

const uploadCsv = (filePath) => {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const filename = path.basename(filePath);
    const fileContent = fs.readFileSync(filePath);

    const postData = Buffer.concat([
      Buffer.from(`--${boundary}\r\n`),
      Buffer.from(`Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`),
      Buffer.from('Content-Type: text/csv\r\n\r\n'),
      fileContent,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: '/api/leads/import',
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': postData.length,
        'X-API-Key': API_KEY,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          // ignore
        }
        resolve({
          statusCode: res.statusCode,
          body: parsed,
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(postData);
    req.end();
  });
};

async function runTests() {
  console.log('🏁 Starting End-to-End API Verification...');

  try {
    // 1. Health check
    console.log('\n🏥 1. Testing Health Check...');
    const health = await request('GET', '/health');
    console.log(`Status: ${health.statusCode}`, health.body);
    if (health.statusCode !== 200 || health.body.status !== 'healthy') {
      throw new Error('Health check failed');
    }

    // 2. Auth: POST /api/auth/login
    console.log('\n🔑 2. Testing JWT Login...');
    const login = await request(
      'POST',
      '/api/auth/login',
      {},
      { username: 'admin', password: 'admin123' },
    );
    console.log(`Status: ${login.statusCode}`, login.body);
    if (login.statusCode !== 200 || !login.body.token) {
      throw new Error('JWT Login failed');
    }
    jwtToken = login.body.token;

    // 3. Security: Missing Credentials / Invalid Token
    console.log('\n🔒 3. Testing Security Guard...');
    const secure1 = await request('GET', '/api/leads');
    console.log(`Unauthenticated GET leads: Status: ${secure1.statusCode} (Expected: 401)`);
    if (secure1.statusCode !== 401) {
      throw new Error('Security check failed: unauthenticated access allowed');
    }

    const secure2 = await request('GET', '/api/leads', {
      Authorization: 'Bearer invalid_token',
    });
    console.log(`Bad JWT GET leads: Status: ${secure2.statusCode} (Expected: 401)`);
    if (secure2.statusCode !== 401) {
      throw new Error('Security check failed: invalid JWT accepted');
    }

    // 4. CRUD: POST /api/leads
    console.log('\n📝 4. Testing Lead Creation...');
    const newLead = {
      name: 'E2E Test Lead',
      email: 'e2etest@example.com',
      phone: '+919900990099',
      source: 'Referral',
      budgetInr: 10000000,
      location: 'Ahmedabad',
      propertyType: '3 BHK Villa',
      inquiryDate: new Date().toISOString(),
      message: 'Self test message',
    };
    const create = await request('POST', '/api/leads', { 'X-API-Key': API_KEY }, newLead);
    console.log(`Status: ${create.statusCode}`, create.body);
    if (create.statusCode !== 201 || !create.body.data.id) {
      throw new Error('Lead creation failed');
    }
    createdLeadId = create.body.data.id;
    console.log(
      `Created Lead ID: ${createdLeadId}, Score: ${create.body.data.score} (Expected score: 100)`,
    );
    if (create.body.data.score !== 100) {
      throw new Error('Incorrect score calculation');
    }

    // 5. CRUD: GET /api/leads/:id
    console.log('\n🔍 5. Testing Retrieve Lead by ID...');
    const retrieve = await request('GET', `/api/leads/${createdLeadId}`, {
      Authorization: `Bearer ${jwtToken}`,
    });
    console.log(`Status: ${retrieve.statusCode}`, retrieve.body);
    if (retrieve.statusCode !== 200 || retrieve.body.data.id !== createdLeadId) {
      throw new Error('Retrieve lead by ID failed');
    }

    // 6. CRUD: PUT /api/leads/:id (Recalculate score)
    console.log('\n✏️ 6. Testing Update Lead (Triggers recalculation)...');
    // Change budget from 10M (preferred, fit score 100) to 1M (below 2.5M, fit score 0)
    // Formula weight: budget fit goes from 100 to 0 (reduces total score by 40 points, so new score should be 60)
    const update = await request(
      'PUT',
      `/api/leads/${createdLeadId}`,
      { 'X-API-Key': API_KEY },
      { budgetInr: 1000000 },
    );
    console.log(`Status: ${update.statusCode}`, update.body);
    if (update.statusCode !== 200 || update.body.data.score !== 60) {
      throw new Error(`Update lead failed. Expected score 60, got ${update.body.data.score}`);
    }

    // 7. Filters & Pagination: GET /api/leads
    console.log('\n📊 7. Testing Filters, Sorts, and Pagination...');
    const query = await request(
      'GET',
      `/api/leads?source=Referral&minScore=50&sortBy=score&order=desc&page=1&pageSize=5`,
      { 'X-API-Key': API_KEY },
    );
    console.log(`Status: ${query.statusCode}`, {
      count: query.body.data.length,
      pagination: query.body.pagination,
    });
    if (query.statusCode !== 200 || query.body.data.length === 0) {
      throw new Error('Filtering query failed');
    }

    // 8. Bulk CSV Import: POST /api/leads/import
    console.log('\n📥 8. Testing CSV Bulk Import...');
    const csvPath = path.join(__dirname, 'sample_leads.csv');
    const bulkImport = await uploadCsv(csvPath);
    console.log(`Status: ${bulkImport.statusCode}`, bulkImport.body);
    if (bulkImport.statusCode !== 200 || bulkImport.body.successCount === 0) {
      throw new Error('CSV Bulk Import failed');
    }

    // 9. CRUD: DELETE /api/leads/:id
    console.log('\n🗑️ 9. Testing Delete Lead...');
    const del = await request('DELETE', `/api/leads/${createdLeadId}`, { 'X-API-Key': API_KEY });
    console.log(`Status: ${del.statusCode}`, del.body);
    if (del.statusCode !== 200) {
      throw new Error('Delete lead failed');
    }

    console.log('\n🎉 ALL E2E END-TO-END TESTS PASSED SUCCESSFULLY! 🚀');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ E2E Verification failed:', error);
    process.exit(1);
  }
}

// Wait 1.5 seconds to start requests (assuming server is already up)
setTimeout(runTests, 1500);
