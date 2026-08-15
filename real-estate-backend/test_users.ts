import jwt from 'jsonwebtoken';
import 'dotenv/config';

async function test() {
  const token = jwt.sign({userId: '3b87c124-34ef-4e8d-b137-37e817c6487c', role: 'SUPER_ADMIN'}, process.env.JWT_SECRET as string);
  const res = await fetch('http://localhost:5000/api/super-admin/users', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  console.log(data);
}
test();
