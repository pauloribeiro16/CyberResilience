const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Set up file storage for uploads
const upload = multer({ dest: 'uploads/' });

// Database simulation (JSON file)
const DB_FILE = path.join(__dirname, 'db.json');

// Initial Data Structure
let projects = {};
let activeProjectId = null;

// Helper to load DB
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

// Helper to save DB
const saveDB = () => {
    const data = { projects, activeProjectId };
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// Helper to create a new project structure
const createProject = (name) => ({
    id: uuidv4(),
    name,
    context: [],
    businessGoals: [], // New field
    compliance: [],
    goals: {
        privacy: [],
        security: [],
        complianceRules: [],
        bestPracticeRules: []
    },
    riskLoop: {
        technology: [],
        process: [],
        people: []
    },
    riskMatrix: []
});

// Load DB on start
loadDB();

// Migrate old data structure to new structure
const migrateDB = () => {
    let migrated = false;
    Object.values(projects).forEach(project => {
        if (!project.goals) {
            project.goals = { privacy: [], security: [], complianceRules: [], bestPracticeRules: [] };
            migrated = true;
        } else {
            // Convert old 'rules' field to new structure
            if (project.goals.rules !== undefined && !Array.isArray(project.goals.complianceRules)) {
                project.goals.complianceRules = [];
                project.goals.bestPracticeRules = [];
                migrated = true;
            }
            // Ensure arrays exist
            if (!Array.isArray(project.goals.complianceRules)) {
                project.goals.complianceRules = [];
                migrated = true;
            }
            if (!Array.isArray(project.goals.bestPracticeRules)) {
                project.goals.bestPracticeRules = [];
                migrated = true;
            }
            // Remove old 'rules' field
            if (project.goals.rules !== undefined) {
                delete project.goals.rules;
                migrated = true;
            }
        }
    });
    if (migrated) {
        console.log("Database migrated to new structure");
        saveDB();
    }
};
migrateDB();

// --- Parsers ---

function cleanText(text) {
    if (!text) return '';
    return text.trim();
}

// VALDIATION HELPER
// Helper to parse ANY Markdown Table into an array of objects
// Assumes the first row (ignoring separator) is the header
function parseMarkdownTable(markdown, mapHeaders, requiredHeaders = []) {
    if (!markdown) throw new Error("Empty content");

    const lines = markdown.split('\n');
    const data = [];
    let headers = [];

    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('|')) return;

        // Split and clean cells - handle edge cases
        // Remove leading/trailing pipes if they exist to avoid empty strings at ends
        const content = trimmed.replace(/^\|/, '').replace(/\|$/, '');
        const rowValues = content.split('|').map(c => cleanText(c));

        if (trimmed.includes('---')) return; // Separator

        if (headers.length === 0) {
            // This is the header row
            headers = rowValues.map(h => h.toLowerCase().trim());

            // Validate headers
            if (requiredHeaders.length > 0) {
                // Check if all required headers are present (partial match allowed)
                const missing = requiredHeaders.filter(req => !headers.some(h => h.includes(req.toLowerCase())));
                if (missing.length > 0) {
                    throw new Error(`Invalid table format. Missing required columns: ${missing.join(', ')}`);
                }
            }
            return;
        }

        // Data row
        if (rowValues.length > 0) {
            const rowObj = {};
            let hasData = false;
            rowValues.forEach((val, i) => {
                if (headers[i]) {
                    // Map header to consistent key if mapper provided
                    const headerKey = headers[i];
                    // Find mapping key by checking if header contains the key (loose match)
                    let mappedKey = headerKey;

                    if (mapHeaders) {
                        // 1. Direct match
                        if (mapHeaders[headerKey]) {
                            mappedKey = mapHeaders[headerKey];
                        } else {
                            // 2. Partial match in keys (e.g. "goal id" -> "id")
                            const mappingKey = Object.keys(mapHeaders).find(k => headerKey.includes(k));
                            if (mappingKey) mappedKey = mapHeaders[mappingKey];
                        }
                    }

                    rowObj[mappedKey] = val;
                    if (val) hasData = true;
                }
            });
            // Only add if it has some meaningful data
            if (hasData && Object.keys(rowObj).length > 0) {
                data.push(rowObj);
            }
        }
    });

    if (data.length === 0) throw new Error("No valid data rows found in the table.");
    return data;
}

function parseCompanyContext(markdown) {
    const sections = [];
    const lines = markdown.split('\n');
    let currentCategory = "General";

    // Regex patterns
    const regexCategory = /^####\s+(.*)/;
    const regexQuestion = /^\*\*(\d+)\.\s+(.*?):\*\*/;
    const regexAnswer = /^\*\s+\*\*Answer:\*\*\s+(.*)/;
    // Updated to handle bold (**), italic (*), or plain text for "Implication:"
    const regexImplication = /^\*\s+(?:\*\*|\*)?Implication:(?:\*\*|\*)?\s+(.*)/i;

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

function parseComplianceContext(markdown) {
    const mapping = {
        'framework': 'framework',
        'applicability': 'applicability',
        'classification': 'classification',
        'drivers': 'drivers',
        'implication': 'implication',
        'reference': 'reference'
    };
    return parseMarkdownTable(markdown, mapping);
}

function parseRulesCatalog(markdown) {
    const mapping = {
        'rule id': 'id',
        'id': 'id',
        'statement': 'statement',
        'rule statement': 'statement',
        'type': 'type',
        'implementation type': 'type',
        'traceability': 'traceability'
    };

    // Strict validation: Must have ID and Statement columns
    const data = parseMarkdownTable(markdown, mapping, ['id', 'statement']);

    return data.map(item => {
        let type = 'Technology';
        let category = '';

        // Parse implementation type and category
        // Format: **Technology**<br>(Architecture) or just Technology
        const typeRaw = (item.type || '').trim();
        const typeMatch = typeRaw.match(/\*\*(.+?)\*\*/);
        const categoryMatch = typeRaw.match(/\((.+?)\)/);

        if (typeMatch) {
            const extractedType = typeMatch[1].toLowerCase();
            if (extractedType.includes('process')) type = 'Process';
            else if (extractedType.includes('people')) type = 'People';
            else type = 'Technology';
        } else {
            const raw = typeRaw.toLowerCase();
            if (raw.includes('process')) type = 'Process';
            else if (raw.includes('people')) type = 'People';
        }

        if (categoryMatch) {
            category = categoryMatch[1];
        }

        // Parse statement to extract title and description
        // Format: **Title**<br>Description
        let title = '';
        let description = '';
        const statementRaw = (item.statement || '').trim();

        const titleMatch = statementRaw.match(/\*\*(.+?)\*\*/);
        if (titleMatch) {
            title = titleMatch[1];
            // Extract description after <br> or <br/>
            const parts = statementRaw.split(/<br\s*\/?>/i);
            if (parts.length > 1) {
                description = parts.slice(1).join(' ').trim();
            }
        } else {
            // If no title formatting, use the whole statement as description
            description = statementRaw;
        }

        return {
            id: (item.id || '').replace(/\*\*/g, '').replace(/\*/g, '').trim(),
            title: title,
            statement: description || statementRaw,
            type: type,
            category: category,
            traceability: (item.traceability || '').replace(/\*\*/g, '').replace(/\*/g, '').trim(),
            rawType: item.type
        };
    });
}

function parseGoalMarkdown(markdown) {
    if (markdown.includes('|') && markdown.includes('---')) {
        // Flexible mapping for various table headers
        // Keys are lowercased header names from MD, Values are internal object keys
        const mapping = {
            'id': 'id',
            'privacy goal': 'goal',
            'security goal': 'goal',
            'security goal statement': 'goal',
            'objective': 'goal',
            'goal': 'goal',

            // Description / Functional Req
            'functional requirement': 'description',
            'functional requirement (concrete behavior)': 'description',
            'concrete behavior': 'description',
            'description': 'description',

            // Rationale / Strategy
            'rationale': 'rationale',
            'strategic conflict & resolution': 'rationale',
            'strategic conflict': 'rationale',

            // Regulatory / Source
            'regulatory basis': 'regulatory_basis',
            'regulatory': 'regulatory_basis',
            'source & best practice': 'regulatory_basis',
            'source': 'regulatory_basis',
            'best practice': 'regulatory_basis',

            'metric': 'metric',
            'success metric': 'metric'
        };

        const parsed = parseMarkdownTable(markdown, mapping);

        // Post-processing to ensure mandatory fields exist or have defaults relative to the specific file type if needed
        return parsed.map(item => ({
            id: (item.id || 'N/A').replace(/\*\*/g, '').replace(/\*/g, '').trim(),
            goal: (item.goal || 'Untitled Goal').replace(/\*\*/g, '').replace(/\*/g, '').trim(), // Remove bold/italic
            description: (item.description || '').replace(/\*\*/g, '').replace(/\*/g, '').trim(), // Functional Req - Remove bold/italic
            rationale: (item.rationale || '').replace(/\*\*/g, '').replace(/\*/g, '').trim(), // Strategy
            regulatory_basis: (item.regulatory_basis || '').replace(/\*\*/g, '').replace(/\*/g, '').trim(), // Source
            metric: item.metric || ''
        }));
    }

    // Fallback for non-table markdown (should ideally be rejected if we enforce structure, but keeping fallback for safety)
    return [{ id: '1', goal: 'Unstructured Goal', description: markdown, rationale: '', regulatory_basis: '', metric: '' }];
}


// --- Routes ---

// Get all projects
app.get('/api/projects', (req, res) => {
    const list = Object.values(projects).map(p => ({ id: p.id, name: p.name }));
    res.json({ success: true, projects: list, activeProjectId });
});

app.post('/api/projects/switch', (req, res) => {
    const { projectId } = req.body;
    if (projects[projectId]) {
        activeProjectId = projectId;
        saveDB();
        res.json({ success: true, activeProjectId });
    } else {
        res.status(404).json({ success: false, message: 'Project not found' });
    }
});



app.post('/api/projects', (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).send("Name required");
    const newProject = createProject(name);
    projects[newProject.id] = newProject;
    activeProjectId = newProject.id;
    saveDB();
    res.json({ success: true, project: newProject });
});

// Middleware to get active project
const withActiveProject = (req, res, next) => {
    if (!activeProjectId || !projects[activeProjectId]) {
        return res.status(404).json({ success: false, message: "No active project" });
    }
    req.project = projects[activeProjectId];
    next();
};

app.put('/api/projects/rename', withActiveProject, (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).send("Name required");

    req.project.name = name;
    projects[req.project.id].name = name; // Ensure main object is updated
    saveDB();
    res.json({ success: true, project: req.project });
});

app.get('/api/case-data', withActiveProject, (req, res) => {
    // Calculate progress stats
    const p = req.project;
    const progress = {
        phase1: p.context.length > 0 && p.compliance.length > 0,
        phase2: (p.goals.privacy.length > 0 || p.goals.security.length > 0) && (p.goals.complianceRules.length > 0 || p.goals.bestPracticeRules.length > 0),
        phase3: p.riskLoop.technology.length > 0
    };

    // Calculate Dashboard Stats
    let stats = {};
    try {
        stats = {
            contextCount: (p.context || []).length,
            complianceApplicable: (p.compliance || []).length,
            regulatoryProfile: {
                criticality: {
                    Critical: (p.compliance || []).filter(c => (c.classification || '').toLowerCase().includes('critical')).length
                }
            },
            goals: {
                rules: (p.goals?.complianceRules?.length || 0) + (p.goals?.bestPracticeRules?.length || 0)
            }
        };
    } catch (e) {
        console.error("Error generating stats:", e);
        // Fallback stats
        stats = { contextCount: 0, complianceApplicable: 0, regulatoryProfile: { criticality: { Critical: 0 } }, goals: { rules: 0 } };
    }

    res.json({
        success: true,
        data: { ...p, progress, stats }
    });
});

app.post('/api/save-context', upload.single('file'), withActiveProject, (req, res) => {
    try {
        if (!req.file) return res.status(400).send('No file uploaded.');
        const filePath = req.file.path;
        const markdown = fs.readFileSync(filePath, 'utf8');
        fs.unlinkSync(filePath); // Clean up

        const type = req.body.type; // 'company' or 'compliance'

        if (type === 'company') {
            req.project.context = parseCompanyContext(markdown);
        } else if (type === 'compliance') {
            req.project.compliance = parseComplianceContext(markdown);
        } else {
            return res.status(400).send("Invalid context type");
        }

        saveDB();
        res.json({ success: true, data: type === 'company' ? req.project.context : req.project.compliance });
    } catch (error) {
        res.status(500).send('Error parsing markdown: ' + error.message);
    }
});

// Save context data from questionnaire (no file upload)
app.post('/api/save-context-data', withActiveProject, (req, res) => {
    try {
        const { data } = req.body;
        if (!data || !Array.isArray(data)) {
            return res.status(400).send('Invalid data format');
        }

        req.project.context = data;
        saveDB();
        res.json({ success: true, data: req.project.context });
    } catch (error) {
        res.status(500).send('Error saving context data: ' + error.message);
    }
});

// Update individual context item
app.post('/api/update-context', withActiveProject, (req, res) => {
    try {
        const { id, answer, implication } = req.body;
        const item = req.project.context.find(i => i.id === id);
        if (!item) return res.status(404).send('Item not found');

        item.answer = answer;
        item.implication = implication;
        saveDB();
        res.json({ success: true });
    } catch (error) {
        res.status(500).send('Error updating context: ' + error.message);
    }
});

// Update compliance item
app.post('/api/update-compliance', withActiveProject, (req, res) => {
    try {
        const { index, item } = req.body;
        if (index < 0 || index >= req.project.compliance.length) {
            return res.status(404).send('Item not found');
        }

        req.project.compliance[index] = item;
        saveDB();
        res.json({ success: true });
    } catch (error) {
        res.status(500).send('Error updating compliance: ' + error.message);
    }
});



// Phase 2: Save Goals (Privacy, Security, Rules)
app.post('/api/save-goals', upload.single('file'), withActiveProject, (req, res) => {
    try {
        const type = req.body.type; // 'privacy', 'security', 'complianceRules', 'bestPracticeRules'
        if (!req.file || !type) return res.status(400).send('File and type required.');

        const filePath = req.file.path;
        const markdown = fs.readFileSync(filePath, 'utf8');
        fs.unlinkSync(filePath);

        let parsedData = [];
        if (type === 'complianceRules' || type === 'bestPracticeRules') {
            parsedData = parseRulesCatalog(markdown);
        } else {
            parsedData = parseGoalMarkdown(markdown);
        }

        req.project.goals[type] = parsedData;
        saveDB();

        res.json({ success: true, data: parsedData, type });
    } catch (error) {
        // Return 400 for validation errors so frontend can display them nicely
        res.status(400).send(error.message);
    }
});

// Phase 2: CRUD Operations for Goals
app.post('/api/update-goal-item', withActiveProject, (req, res) => {
    const { type, index, item } = req.body;
    if (!req.project.goals[type]) return res.status(400).send("Invalid goal type");

    if (!Array.isArray(req.project.goals[type])) {
        req.project.goals[type] = [];
    }

    if (index >= 0 && index < req.project.goals[type].length) {
        req.project.goals[type][index] = item;
        saveDB();
        res.json({ success: true, message: 'Updated successfully' });
    } else {
        res.status(404).send('Item not found');
    }
});

app.post('/api/add-goal-item', withActiveProject, (req, res) => {
    const { type, item } = req.body;
    if (!req.project.goals[type]) req.project.goals[type] = [];

    // Auto-generate ID if missing
    if (!item.id) {
        item.id = (req.project.goals[type].length + 1).toString();
    }

    req.project.goals[type].push(item);
    saveDB();
    res.json({ success: true, message: 'Added successfully', data: item });
});

app.post('/api/delete-goal-item', withActiveProject, (req, res) => {
    const { type, index } = req.body;
    if (!req.project.goals[type]) return res.status(400).send("Invalid goal type");

    if (index >= 0 && index < req.project.goals[type].length) {
        req.project.goals[type].splice(index, 1);
        saveDB();
        res.json({ success: true, message: 'Deleted successfully' });
    } else {
        res.status(404).send('Item not found');
        return res.status(404).send('Item not found');
    }
});

// Delete endpoints for clearing phase data
app.post('/api/delete-context', withActiveProject, (req, res) => {
    req.project.context = [];
    saveDB();
    res.json({ success: true, message: 'Deleted company context' });
});

app.post('/api/save-business-goals', withActiveProject, (req, res) => {
    const { goals } = req.body;
    if (!Array.isArray(goals)) return res.status(400).send("Goals must be an array");

    req.project.businessGoals = goals;
    projects[req.project.id].businessGoals = goals;
    saveDB();
    res.json({ success: true, data: req.project.businessGoals });
});

app.post('/api/delete-compliance', withActiveProject, (req, res) => {
    try {
        req.project.compliance = [];
        saveDB();
        res.json({ success: true, message: 'Compliance context deleted successfully' });
    } catch (error) {
        res.status(500).send('Error deleting compliance: ' + error.message);
    }
});

app.post('/api/delete-goals', withActiveProject, (req, res) => {
    try {
        const { type } = req.body; // 'privacy', 'security', or 'rules'
        if (!type || !['privacy', 'security', 'complianceRules', 'bestPracticeRules'].includes(type)) {
            return res.status(400).send('Valid type required (privacy, security, complianceRules, or bestPracticeRules)');
        }

        req.project.goals[type] = [];
        saveDB();
        res.json({ success: true, message: `${type.charAt(0).toUpperCase() + type.slice(1)} goals deleted successfully` });
    } catch (error) {
        res.status(500).send('Error deleting goals: ' + error.message);
    }
});

// Phase 3: Risk Loop (Iterations)
app.post('/api/save-risk-loop', withActiveProject, (req, res) => {
    try {
        const { track, data } = req.body; // track: 'technology', 'process', 'people', data: [ { iteration: 1, ... } ]

        if (!req.project.riskLoop) {
            req.project.riskLoop = { technology: [], process: [], people: [] };
        }

        if (track && data) {
            req.project.riskLoop[track] = data;
            saveDB();
            res.json({ success: true, message: `Saved ${track} iterations` });
        } else {
            res.status(400).send('Track and data required');
        }
    } catch (error) {
        res.status(500).send('Error saving risk loop: ' + error.message);
    }
});

app.post('/api/save-risk-loop-draft', withActiveProject, (req, res) => {
    try {
        const { draft } = req.body; // { technology: {...}, process: {...}, ... }
        if (!req.project.riskLoopDraft) req.project.riskLoopDraft = {};

        req.project.riskLoopDraft = draft;
        saveDB();
        res.json({ success: true });
    } catch (error) {
        res.status(500).send('Error saving draft: ' + error.message);
    }
});

app.post('/api/update-risk-matrix', withActiveProject, (req, res) => {
    try {
        const { matrix } = req.body;
        if (!Array.isArray(matrix)) return res.status(400).send("Matrix must be an array");
        req.project.riskMatrix = matrix;
        saveDB();
        res.json({ success: true });
    } catch (e) {
        res.status(500).send("Error saving matrix: " + e.message);
    }
});
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
