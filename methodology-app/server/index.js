const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// Multer setup for file uploads
const upload = multer({ dest: 'uploads/' });

// --- Parsers ---

// Helper to clean input text (general function)
function cleanText(text) {
    if (!text) return '';
    return text.trim().replace(/<br\s*\/?>/gi, '\n\n');
}

// Helper to parse Company Context markdown
function parseCompanyContext(markdown) {
    const sections = [];
    const lines = markdown.split('\n');
    let currentCategory = "General";

    // Regex patterns
    const regexCategory = /^####\s+(.*)/;
    const regexQuestion = /^\*\*(\d+)\.\s+(.*?):\*\*/;
    const regexAnswer = /^\*\s+\*\*Answer:\*\*\s+(.*)/;
    const regexImplication = /^\*\s+\*Implication:\*\s+(.*)/;

    let currentItem = {};

    lines.forEach(line => {
        const catMatch = line.match(regexCategory);
        const qMatch = line.match(regexQuestion);
        const aMatch = line.match(regexAnswer);
        const iMatch = line.match(regexImplication);

        if (catMatch) {
            currentCategory = catMatch[1].trim();
        } else if (qMatch) {
            if (currentItem.id) {
                sections.push(currentItem);
            }
            currentItem = {
                id: qMatch[1],
                category: currentCategory,
                question: qMatch[2],
                answer: '',
                implication: ''
            };
        } else if (aMatch && currentItem.id) {
            currentItem.answer = cleanText(aMatch[1]);
        } else if (iMatch && currentItem.id) {
            currentItem.implication = cleanText(iMatch[1]);
        }
    });
    if (currentItem.id) {
        sections.push(currentItem);
    }

    return sections;
}

// Helper to parse Compliance Context markdown table
function parseComplianceContext(markdown) {
    const lines = markdown.split('\n');
    const data = [];
    let inTable = false;

    // Simple table parser assuming the structure: | Framework | Applicability | Classification | Drivers | Implication | Reference |

    lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed.startsWith('|')) {
            // Skip separator line
            if (trimmed.includes('---')) return;
            // Skip header line (naive check)
            if (trimmed.includes('Regulatory Framework') && trimmed.includes('Applicability')) return;

            const cells = trimmed.split('|').map(c => cleanText(c)).filter(c => c !== '');
            if (cells.length >= 5) { // Ensure enough columns
                data.push({
                    framework: cells[0],
                    applicability: cells[1],
                    classification: cells[2],
                    drivers: cells[3],
                    implication: cells[4],
                    reference: cells[5] || ''
                });
            }
        }
    });
    return data;
}


// Helper to parse Rules Catalog markdown table
function parseRulesCatalog(markdown) {
    const lines = markdown.split('\n');
    const data = [];

    lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed.startsWith('|')) {
            // Skip separator line
            if (trimmed.includes('---')) return;
            // Skip header line
            if (trimmed.includes('Rule ID') && trimmed.includes('Rule Statement')) return;

            const cells = trimmed.split('|').map(c => cleanText(c)).filter(c => c !== '');
            if (cells.length >= 4) {
                // Detect type based on keywords in the column
                let type = 'Technology';
                const typeCell = cells[2].toLowerCase();
                if (typeCell.includes('process')) type = 'Process';
                else if (typeCell.includes('people')) type = 'People';

                data.push({
                    id: cells[0],
                    statement: cells[1],
                    type: type, // Normalized type
                    rawType: cells[2],
                    traceability: cells[3]
                });
            }
        }
    });
    return data;
}

// --- Data Store with Persistence ---
const DB_FILE = path.join(__dirname, 'db.json');
let projects = {};
let activeProjectId = null;

// Helper to save to disk
const saveDB = () => {
    const data = { projects, activeProjectId };
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// Helper to load from disk
const loadDB = () => {
    if (fs.existsSync(DB_FILE)) {
        try {
            const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
            projects = data.projects || {};
            activeProjectId = data.activeProjectId;
            console.log("Loaded database from disk.");
        } catch (e) {
            console.error("Error loading DB:", e);
        }
    }
};

// Helper to create a new project structure
const createProject = (name) => ({
    id: uuidv4(),
    name,
    context: [],
    compliance: [],
    goals: {
        privacy: "",
        security: "",
        rules: "" // Raw markdown
    },
    parsedRules: [],
    riskLoop: {
        technology: [],
        process: [],
        people: []
    },
    riskMatrix: []
});

// Initialize
loadDB();

if (!activeProjectId || Object.keys(projects).length === 0) {
    const defaultProject = createProject("Default Project");
    projects[defaultProject.id] = defaultProject;
    activeProjectId = defaultProject.id;
    saveDB();
}


// Middleware to ensure active project
const withActiveProject = (req, res, next) => {
    if (!activeProjectId || !projects[activeProjectId]) {
        return res.status(404).json({ success: false, message: "No active project" });
    }
    req.project = projects[activeProjectId];
    next();
};

// --- Project Management Endpoints ---

app.get('/api/projects', (req, res) => {
    const projectList = Object.values(projects).map(p => ({ id: p.id, name: p.name, isActive: p.id === activeProjectId }));
    res.json({ success: true, data: projectList });
});

app.post('/api/projects', (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).send("Project name required");

    const newProject = createProject(name);
    projects[newProject.id] = newProject;
    activeProjectId = newProject.id; // Switch to new project automatically
    saveDB();

    res.json({ success: true, data: newProject });
});

app.post('/api/projects/switch', (req, res) => {
    const { id } = req.body;
    if (!projects[id]) return res.status(404).send("Project not found");

    activeProjectId = id;
    saveDB();
    res.json({ success: true, message: `Switched to project ${projects[id].name}` });
});

app.put('/api/projects/rename', (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim()) return res.status(400).send("Project name required");
    if (!projects[activeProjectId]) return res.status(404).send("No active project");

    projects[activeProjectId].name = name.trim();
    saveDB();
    res.json({ success: true, message: `Project renamed to ${name.trim()}` });
});

// --- Phase 1: Context ---

app.post('/api/parse-context', upload.single('file'), withActiveProject, (req, res) => {
    try {
        console.log(`[Parse Context] Request received. File: ${req.file ? req.file.path : 'Missing'}`);
        if (!req.file) {
            return res.status(400).send('No file uploaded.');
        }

        const filePath = req.file.path;
        const markdown = fs.readFileSync(filePath, 'utf8');
        fs.unlinkSync(filePath);

        const parsedData = parseCompanyContext(markdown);
        console.log(`[Parse Context] Parsed ${parsedData.length} items`);
        req.project.context = parsedData;
        saveDB();

        res.json({ success: true, data: parsedData });

    } catch (error) {
        console.error('Error parsing file:', error);
        res.status(500).send('Error parsing file.');
    }
});

app.post('/api/parse-compliance', upload.single('file'), withActiveProject, (req, res) => {
    try {
        console.log(`[Parse Compliance] Request received. File: ${req.file ? req.file.path : 'Missing'}`);
        if (!req.file) {
            return res.status(400).send('No file uploaded.');
        }

        const filePath = req.file.path;
        const markdown = fs.readFileSync(filePath, 'utf8');
        fs.unlinkSync(filePath);

        const parsedData = parseComplianceContext(markdown);
        console.log(`[Parse Compliance] Parsed ${parsedData.length} items`);
        req.project.compliance = parsedData;
        saveDB();

        res.json({ success: true, data: parsedData });

    } catch (error) {
        console.error('Error parsing compliance file:', error);
        res.status(500).send('Error parsing compliance file.');
    }
});

app.post('/api/update-compliance', withActiveProject, (req, res) => {
    const { index, item } = req.body;
    console.log(`[Update Compliance] Index: ${index}`, item);

    if (req.project.compliance && index >= 0 && index < req.project.compliance.length) {
        req.project.compliance[index] = item;
        saveDB();
        res.json({ success: true, message: 'Updated successfully' });
    } else {
        console.error("Compliance item not found or index out of bounds");
        res.status(404).send('Item not found');
    }
});

app.post('/api/update-context', withActiveProject, (req, res) => {
    const { id, answer, implication } = req.body;
    const itemIndex = req.project.context.findIndex(item => item.id === id);

    if (itemIndex > -1) {
        req.project.context[itemIndex].answer = answer;
        req.project.context[itemIndex].implication = implication;
        saveDB();
        res.json({ success: true, message: 'Updated successfully' });
    } else {
        res.status(404).send('Item not found');
    }
});

// NEW: Save full context data (for Questionnaire Mode)
app.post('/api/save-context-data', withActiveProject, (req, res) => {
    const { data } = req.body;
    if (!Array.isArray(data)) return res.status(400).send("Data must be an array");

    req.project.context = data;
    saveDB();
    res.json({ success: true, message: 'Context saved successfully' });
});

// --- Phase 2: Goals ---

app.post('/api/update-goal', withActiveProject, (req, res) => {
    const { type, content } = req.body;
    if (!type || !req.project.goals.hasOwnProperty(type)) {
        return res.status(400).send('Invalid goal type');
    }

    req.project.goals[type] = content;

    // Re-parse rules if updating rules catalog
    if (type === 'rules') {
        req.project.parsedRules = parseRulesCatalog(content);
    }
    saveDB();

    res.json({ success: true, message: 'Goal updated' });
});

app.post('/api/save-goals', upload.single('file'), withActiveProject, (req, res) => {
    try {
        const type = req.body.type;
        console.log(`[Upload Goal] Type: ${type}, File: ${req.file ? req.file.path : 'Missing'}`);
        if (!req.file || !type) return res.status(400).send('File and type required.');

        const filePath = req.file.path;
        const markdown = fs.readFileSync(filePath, 'utf8');
        fs.unlinkSync(filePath);

        if (typeof req.project.goals[type] !== 'undefined') {
            req.project.goals[type] = markdown;

            // If updating rules, also parse them into structure
            if (type === 'rules') {
                req.project.parsedRules = parseRulesCatalog(markdown);
            }
        }
        saveDB();

        res.json({ success: true, data: markdown, type });
    } catch (error) {
        res.status(500).send('Error ' + error.message);
    }
});

// --- Phase 3: Risk Loop ---

app.post('/api/update-risk-track', withActiveProject, (req, res) => {
    const { track, items } = req.body; // track: 'technology', 'process', 'people'

    if (!['technology', 'process', 'people'].includes(track)) {
        return res.status(400).send('Invalid track');
    }

    if (!Array.isArray(items)) {
        return res.status(400).send('Items must be an array');
    }

    req.project.riskLoop[track] = items;
    saveDB();
    res.json({ success: true, message: `${track} track updated`, data: items });
});

// NEW: Risk Matrix Endpoint
app.post('/api/update-risk-matrix', withActiveProject, (req, res) => {
    const { matrix } = req.body;

    if (!Array.isArray(matrix)) {
        return res.status(400).send('Matrix data must be an array');
    }

    req.project.riskMatrix = matrix;
    saveDB();
    res.json({ success: true, message: 'Risk Matrix updated', data: matrix });
});

// --- General ---

const countMarkdownItems = (md) => {
    if (!md) return 0;
    // Count lines that look like list items or headers that aren't the title
    const lines = md.split('\n');
    return lines.filter(line => /^\s*[-*+]|^\s*\d+\./.test(line)).length;
};

const calculateStats = (project) => {
    // 1. Regulatory Context Analysis
    const applicableRegulations = project.compliance.filter(c =>
        c.applicability &&
        !c.applicability.toLowerCase().includes('exempt') &&
        !c.applicability.toLowerCase().includes('n/a') &&
        !c.applicability.toLowerCase().includes('not applicable')
    );

    const criticalityCounts = {
        Critical: 0,
        High: 0,
        Medium: 0,
        Low: 0
    };

    applicableRegulations.forEach(reg => {
        const classification = (reg.classification || '').toLowerCase();
        if (classification.includes('critical')) criticalityCounts.Critical++;
        else if (classification.includes('high')) criticalityCounts.High++;
        else if (classification.includes('medium')) criticalityCounts.Medium++;
        else if (classification.includes('low')) criticalityCounts.Low++;
    });

    return {
        contextCount: project.context.length,
        complianceCount: project.compliance.length,
        complianceApplicable: applicableRegulations.length,
        regulatoryProfile: {
            applicable: applicableRegulations.map(r => r.framework.replace(/\*\*/g, '').replace(/\*/g, '').trim()), // Clean markdown for display
            criticality: criticalityCounts
        },
        goals: {
            privacy: countMarkdownItems(project.goals.privacy),
            security: countMarkdownItems(project.goals.security),
            rules: countMarkdownItems(project.goals.rules)
        },
        riskLoop: {
            technology: project.riskLoop.technology.length,
            process: project.riskLoop.process.length,
            people: project.riskLoop.people.length
        }
    };
};

const calculateProgress = (project) => {
    // Relaxed check: Phase 1 is "done" if we have ANY context or compliance data
    // This allows users to proceed even if they skip one part or verify later
    const p1Complete = project.context.length > 0 || project.compliance.length > 0;
    const p2Complete = project.goals.privacy.length > 0 && project.goals.security.length > 0 && project.goals.rules.length > 0;

    return {
        phase1: p1Complete,
        phase2: p2Complete,
        phase3: false // Phase 3 is the end for now
    };
};

app.get('/api/case-data', withActiveProject, (req, res) => {
    const progress = calculateProgress(req.project);
    const stats = calculateStats(req.project);
    res.json({
        success: true,
        data: { ...req.project, progress, stats }
    });
});


app.post('/api/reset', withActiveProject, (req, res) => {
    req.project.context = [];
    req.project.compliance = [];
    req.project.goals = { privacy: "", security: "", rules: "" };
    req.project.parsedRules = [];
    req.project.riskLoop = { technology: [], process: [], people: [] };
    req.project.riskMatrix = [];
    res.json({ success: true, message: 'Reset complete' });
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
