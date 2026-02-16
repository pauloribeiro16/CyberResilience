
const fs = require('fs');
const http = require('http');
const path = require('path');

// 1. Create a dummy test file
const testFilePath = path.join(__dirname, 'test_upload.md');
const fileContent = `#### General
**1. Is this a test?**
* **Answer:** Yes, this is a test upload.
* *Implication:* It should work.`;

fs.writeFileSync(testFilePath, fileContent);
console.log(`Created test file at ${testFilePath}`);

// 2. Upload the file using native http module (to avoid external dependencies like axios/form-data if not installed)
// However, since we are in the server dir, we can assume node_modules are present if npm install ran.
// But to be safe and dependency-free for this script, let's use a simple approach if possible.
// Actually, 'axios' and 'form-data' are standard for this. Let's assume they are available or installed.
// The server has 'multer' so it expects multipart form data.

// Let's try to use axios if available, otherwise fallback or error.
try {
    const axios = require('axios');
    const FormData = require('form-data');

    const form = new FormData();
    form.append('file', fs.createReadStream(testFilePath));

    console.log('Attempting upload to http://localhost:3001/api/parse-context ...');

    form.submit('http://localhost:3001/api/parse-context', (err, res) => {
        if (err) {
            console.error('Upload failed:', err);
            process.exit(1);
        }

        console.log(`Response status: ${res.statusCode}`);
        if (res.statusCode === 200) {
            console.log('Upload successful!');
            
            // Consume response body
            res.resume();
            
            // Cleanup
            fs.unlinkSync(testFilePath);
            console.log('Test file cleaned up.');
            process.exit(0);
        } else {
            console.error('Upload failed with status:', res.statusCode);
             fs.unlinkSync(testFilePath);
            process.exit(1);
        }
    });

} catch (e) {
    console.error("Could not run test with axios/form-data. Ensure dependencies are installed.", e);
    // Cleanup if file exists
    if (fs.existsSync(testFilePath)) fs.unlinkSync(testFilePath);
    process.exit(1);
}
