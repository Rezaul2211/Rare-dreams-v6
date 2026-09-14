const fs = require('fs');
const file = 'src/pages/Login.tsx';
let content = fs.readFileSync(file, 'utf8');

const importTarget = "import { useAuthStore } from '../store/useAuthStore';";
if (!content.includes('const user = useAuthStore((state) => state.user);')) {
  content = content.replace(importTarget, importTarget + `\n// add user redirect\n`);
  
  const stateTarget = "const [loading, setLoading] = useState(false);";
  const stateReplacement = stateTarget + `\n  const user = useAuthStore((state) => state.user);\n\n  // Auto redirect if already logged in\n  useEffect(() => {\n    if (user && !loading) {\n      navigate(getDestinationUrl(user.role));\n    }\n  }, [user, navigate]);\n`;
  content = content.replace(stateTarget, stateReplacement);
  
  fs.writeFileSync(file, content);
  console.log('Added auto-redirect to Login');
}
