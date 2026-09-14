const fs = require('fs');
const file = 'src/pages/Login.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace the manual navigation in handleLogin with waiting for the store to update
// But since the useEffect already handles navigation, we can just NOT navigate manually.
// Wait, we need to show a loading state until the redirect happens.

content = content.replace(
  /const role = await fetchUserRole\(emailClean, data\.user\?\.id\);\n\s*navigate\(getDestinationUrl\(role\)\);/g,
  `// Wait for onAuthStateChange to update the store and trigger the useEffect
        // Just show a success message while waiting
        setMessage('Logging in...');`
);

fs.writeFileSync(file, content);
console.log('Fixed login race condition');
