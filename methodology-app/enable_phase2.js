const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'server/db.json');

if (fs.existsSync(DB_FILE)) {
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    const projectId = data.activeProjectId;
    if (projectId && data.projects[projectId]) {
        // Add dummy context to compliance to unlock Phase 2
        if (data.projects[projectId].compliance.length === 0) {
            data.projects[projectId].compliance.push({
                framework: "GDPR",
                applicability: "Critical",
                classification: "High",
                drivers: "Privacy",
                implication: "Must secure data",
                reference: "Art. 32"
            });
            console.log("Added dummy compliance data to unlock Phase 2.");
        } else {
            console.log("Compliance data already exists.");
        }

        // Ensure Phase 2 arrays exist
        if (!data.projects[projectId].goals) {
            data.projects[projectId].goals = { privacy: [], security: [], rules: [] };
        }

        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
        console.log("DB updated successfully.");
    } else {
        console.error("No active project found in DB.");
    }
} else {
    console.error("DB file not found at " + DB_FILE);
}
