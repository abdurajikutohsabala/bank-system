async function testAPI() {
  try {
    console.log("1. Testing Register...");
    let res = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: "test@bank.com",
        password: "password123",
        phone: "09171234567"
      })
    });
    let data = await res.json();
    console.log("Register Response:", data);

    console.log("\n2. Testing Login...");
    res = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: "test@bank.com",
        password: "password123"
      })
    });
    data = await res.json();
    console.log("Login Response:", data);

    if (data.token) {
      console.log("\n3. Testing Balance...");
      res = await fetch('http://localhost:3000/api/account/balance', {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${data.token}` }
      });
      let balanceData = await res.json();
      console.log("Balance Response:", balanceData);
    }

  } catch (error) {
    console.error("Error:", error.message);
  }
}

testAPI();