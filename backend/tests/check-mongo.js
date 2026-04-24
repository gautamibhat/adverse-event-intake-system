import mongoose from 'mongoose';

const uri = 'mongodb+srv://ae_assist_db_user:ufs9RZUu2ei6u2uV@free-cluster.heydejo.mongodb.net/?appName=free-cluster';

async function testConnection() {
  try {
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB Atlas');
    await mongoose.connection.db.admin().ping();
    console.log('✅ Ping successful');
  } catch (err) {
    console.error('❌ Connection failed');
    console.error(err.message);
  } finally {
    await mongoose.disconnect();
  }
}

testConnection();