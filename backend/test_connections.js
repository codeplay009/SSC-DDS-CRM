const mongoose = require('mongoose');
const axios = require('axios');
require('dotenv').config();

async function runTests() {
  console.log("--- RUNNING PRE-DEPLOYMENT CHECKS ---\n");

  // 1. Check MongoDB Atlas
  try {
    process.stdout.write("1. Testing MongoDB Atlas Connection... ");
    await mongoose.connect(process.env.MONGODB_URI);
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log("✅ SUCCESS");
    console.log(`   Connected to Host: ${mongoose.connection.host}`);
    console.log(`   Found ${collections.length} collections (Config, Admins, etc.)\n`);
  } catch (err) {
    console.log("❌ FAILED");
    console.error(err);
  }

  // 2. Check Brevo Email API
  try {
    process.stdout.write("2. Testing Brevo Email API Integration... ");
    
    // We send a tiny ping test email to the sender's own email to verify API keys work
    const toEmail = process.env.FROM_EMAIL; 
    
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { name: 'System Test', email: process.env.FROM_EMAIL },
        to: [{ email: toEmail, name: 'Admin' }],
        subject: `DDS System - Brevo Connection Test`,
        htmlContent: `<p>If you are reading this, your Brevo API integration is successfully hooked up to the backend!</p>`
      },
      {
        headers: {
          'accept': 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
        },
      }
    );
    console.log("✅ SUCCESS");
    console.log(`   Email dispatched to ${toEmail}. Brevo API responded with status: ${response.status}\n`);
  } catch (err) {
    console.log("❌ FAILED");
    console.error(err.response ? err.response.data : err.message);
  }
  
  process.exit(0);
}

runTests();
