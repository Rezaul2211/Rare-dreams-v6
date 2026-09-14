const fs = require('fs');
const file = 'src/components/ErrorBoundary.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `<p className="text-xs sm:text-sm text-neutral-500">
                ইন্টারনেট সংযোগ বা সাময়িক বাধার কারণে পেজটি খোলা যায়নি। দয়া করে পুনরায় চেষ্টা করুন।
              </p>`;

const replaceStr = `<p className="text-xs sm:text-sm text-neutral-500">
                ইন্টারনেট সংযোগ বা সাময়িক বাধার কারণে পেজটি খোলা যায়নি। দয়া করে পুনরায় চেষ্টা করুন।
              </p>
              <div className="mt-4 p-3 bg-red-50 text-red-600 text-[10px] text-left rounded-lg overflow-auto max-h-32">
                <strong>Error Details:</strong><br />
                {this.state.error?.message}
                <br /><br />
                {this.state.error?.stack}
              </div>`;

if (content.includes(targetStr)) {
  fs.writeFileSync(file, content.replace(targetStr, replaceStr));
  console.log('Patched ErrorBoundary');
} else {
  console.log('Target string not found in ErrorBoundary');
}
