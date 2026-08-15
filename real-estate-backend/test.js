require('dotenv').config();
const jwt = require('jsonwebtoken');

async function check() {
  const token = jwt.sign({userId: '3b87c124-34ef-4e8d-b137-37e817c6487c', role: 'ADMIN'}, process.env.JWT_SECRET);
  try {
    const res = await fetch('http://localhost:5000/api/admin/stats', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(await res.json());
  } catch(e) {
    console.error(e);
  }
}
check();
