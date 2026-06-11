const fs = require('fs');
const path = require('path');

const names = [
  'Aarav Sharma', 'Aditya Patel', 'Amit Verma', 'Ananya Iyer', 'Devendra Singh',
  'Deepika Rao', 'Gaurav Mehta', 'Ishaan Gupta', 'Karan Johar', 'Neha Deshmukh',
  'Pooja Reddy', 'Rahul Nair', 'Rohan Das', 'Siddharth Sen', 'Sneha Kapoor',
  'Vikram Joshi', 'Yash Wardhan', 'Zoya Khan', 'Michael Smith', 'Emily Johnson',
  'David Brown', 'Sarah Davis', 'James Wilson', 'Jessica Taylor', 'Robert Jones',
  'Linda Miller'
];

const locations = [
  'Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Hyderabad',
  'Chennai', 'Ahmedabad', 'Gurugram', 'Noida', 'Kolkata'
];

const propertyTypes = [
  '1 BHK Apartment', '2 BHK Apartment', '3 BHK Apartment', '4 BHK Apartment',
  'Penthouse', 'Studio Apartment', 'Row House', 'Luxury Villa', 'Plot of Land'
];

const sources = [
  'Referral', 'Google', 'Walk-in', 'Facebook', 'Other',
  'Unknown', 'Instagram', 'LinkedIn', 'YouTube'
];

const messages = [
  'Interested in a 2 BHK near metro station.',
  'Looking for a ready-to-move-in villa.',
  'Want to know about home loan options.',
  'Please call me in the evening.',
  'Send project brochure and pricing details.',
  'Looking for investment options with high ROI.',
  'Is it close to IT parks?',
  'Interested in amenities like swimming pool and gym.',
  '',
  null
];

const records = [];

for (let i = 1; i <= 200; i++) {
  const name = names[Math.floor(Math.random() * names.length)] + ' ' + i;
  const email = `lead${i}@example.com`;
  const phone = `+9199${String(Math.floor(10000000 + Math.random() * 90000000))}`;
  
  const source = sources[Math.floor(Math.random() * sources.length)];
  
  let budgetInr;
  const r = Math.random();
  if (r < 0.50) {
    // 50% preferred: 5M to 20M
    budgetInr = Math.floor(5000000 + Math.random() * 15000000);
  } else if (r < 0.70) {
    // 20% below preferred: 1M to 5M
    budgetInr = Math.floor(1000000 + Math.random() * 4000000);
  } else if (r < 0.85) {
    // 15% above preferred: 20M to 40M
    budgetInr = Math.floor(20000000 + Math.random() * 20000000);
  } else if (r < 0.95) {
    // 10% empty
    budgetInr = '';
  } else {
    // 5% invalid values
    budgetInr = 'invalid_budget';
  }

  const location = locations[Math.floor(Math.random() * locations.length)];
  const propertyType = propertyTypes[Math.floor(Math.random() * propertyTypes.length)];
  
  // Dates between today and 90 days ago
  const daysAgo = Math.floor(Math.random() * 90);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const inquiryDate = date.toISOString();

  const msg = messages[Math.floor(Math.random() * messages.length)];
  const status = Math.random() < 0.70 ? 'NEW' : (Math.random() < 0.50 ? 'CONTACTED' : 'QUALIFIED');

  records.push({
    name,
    email,
    phone,
    source,
    budgetInr,
    location,
    propertyType,
    inquiryDate,
    message: msg === null ? '' : msg,
    status
  });
}

const headers = ['name', 'email', 'phone', 'source', 'budgetInr', 'location', 'propertyType', 'inquiryDate', 'message', 'status'];
const csvRows = [headers.join(',')];

for (const record of records) {
  const rowValues = headers.map(header => {
    let val = record[header];
    if (val === null || val === undefined) {
      val = '';
    }
    let valStr = String(val);
    if (valStr.includes(',') || valStr.includes('"') || valStr.includes('\n')) {
      valStr = `"${valStr.replace(/"/g, '""')}"`;
    }
    return valStr;
  });
  csvRows.push(rowValues.join(','));
}

fs.writeFileSync(path.join(__dirname, 'sample_leads.csv'), csvRows.join('\n'), 'utf8');
console.log('✅ Generated sample_leads.csv successfully with 200 records.');
