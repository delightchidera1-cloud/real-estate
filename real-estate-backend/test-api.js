const http = require('http');

const data = JSON.stringify({
  firstName: "Test",
  lastName: "User",
  email: "test2@example.com",
  password: "password123"
});

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
}, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    console.log('Register Response:', body);
    
    // Now login
    const loginData = JSON.stringify({
      email: "test2@example.com",
      password: "password123"
    });
    
    const loginReq = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
      }
    }, (loginRes) => {
      let loginBody = '';
      loginRes.on('data', d => loginBody += d);
      loginRes.on('end', () => {
        console.log('Login Response:', loginBody);
        const { token } = JSON.parse(loginBody);
        
        // Now publish
        const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
        const postData = `--${boundary}\r\nContent-Disposition: form-data; name="title"\r\n\r\nTest Title\r\n--${boundary}--`;
        
        const propReq = http.request({
          hostname: 'localhost',
          port: 5000,
          path: '/api/properties',
          method: 'POST',
          headers: {
            'Content-Type': `multipart/form-data; boundary=${boundary}`,
            'Authorization': `Bearer ${token}`
          }
        }, (propRes) => {
          let propBody = '';
          propRes.on('data', d => propBody += d);
          propRes.on('end', () => {
            console.log('Publish Response:', propBody);
          });
        });
        propReq.write(postData);
        propReq.end();
      });
    });
    loginReq.write(loginData);
    loginReq.end();
  });
});

req.on('error', error => {
  console.error(error);
});

req.write(data);
req.end();
