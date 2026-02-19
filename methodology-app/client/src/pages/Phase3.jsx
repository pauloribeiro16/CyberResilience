import { useState, useEffect } from 'react';
import axios from 'axios';
import { Layers, RefreshCw, Cpu, Users, FileText, Check, ArrowLeft, ArrowRight, AlertTriangle, Plus, Trash2, Save, X, RotateCcw, ZoomIn, ChevronUp, ChevronDown, CornerDownRight } from 'lucide-react';
import plantumlEncoder from 'plantuml-encoder';
import TraceabilityPanel from '../components/TraceabilityPanel';
import ReactMarkdown from 'react-markdown';

// Default Data Structure for consistent initialization
const defaultTracksData = {
    technology: { requirements: [], notes: '', plantUMLs: [], images: [], useCases: [] },
    process: { requirements: [], notes: '', plantUMLs: [], images: [] },
    people: { requirements: [], notes: '', plantUMLs: [], images: [] }
};

const Phase3 = () => {
    const [caseData, setCaseData] = useState(null);
    const [isPanelMinimized, setIsPanelMinimized] = useState(false);
    const [activeTrack, setActiveTrack] = useState('technology'); // technology, process, people, matrix
    const [currentStep, setCurrentStep] = useState(0);
    const [loading, setLoading] = useState(true);

    // New State for Technology Track
    const [technologyView, setTechnologyView] = useState('requirements'); // 'requirements' | 'use_cases'
    const [selectedUseCaseId, setSelectedUseCaseId] = useState(null);

    // Track-specific Data Storage
    const [allTracksData, setAllTracksData] = useState(defaultTracksData);

    // Derived State (Getters)
    const requirements = allTracksData[activeTrack]?.requirements || [];
    const stepNotes = allTracksData[activeTrack]?.notes || '';

    // Helper to get current diagrams/images based on track and use case
    const getActiveContext = () => {
        // Defensive check
        if (!allTracksData || !allTracksData[activeTrack]) {
            console.warn(`Missing data for track: ${activeTrack}`, allTracksData);
            return { plantUMLs: [], images: [] };
        }

        if (activeTrack === 'technology') {
            const useCases = allTracksData.technology?.useCases || [];
            const activeUseCase = useCases.find(uc => uc.id === selectedUseCaseId);
            console.log("Active Use Case Context:", {
                track: activeTrack,
                id: selectedUseCaseId,
                found: !!activeUseCase,
                plantUMLs: activeUseCase?.plantUMLs,
                images: activeUseCase?.images
            });
            return {
                plantUMLs: activeUseCase?.plantUMLs || [],
                uploadedImages: activeUseCase?.images || []
            };
        }
        return {
            plantUMLs: allTracksData[activeTrack]?.plantUMLs || [],
            uploadedImages: allTracksData[activeTrack]?.images || []
        };
    };

    const { plantUMLs, uploadedImages } = getActiveContext();

    // Local UI State
    const [expandedDiagrams, setExpandedDiagrams] = useState({}); // { id: boolean }

    // Custom Setters (to maintain compatible API)
    const setRequirements = (val) => {
        const newVal = typeof val === 'function' ? val(requirements) : val;
        setAllTracksData(prev => ({
            ...prev,
            [activeTrack]: { ...prev[activeTrack], requirements: newVal }
        }));
    };
    const setStepNotes = (val) => {
        const newVal = typeof val === 'function' ? val(stepNotes) : val;
        setAllTracksData(prev => ({
            ...prev,
            [activeTrack]: { ...prev[activeTrack], notes: newVal }
        }));
    };

    // Updated Setters for Use Cases
    const setPlantUMLs = (val) => {
        if (activeTrack === 'technology' && selectedUseCaseId) {
            setAllTracksData(prev => {
                const useCases = prev.technology.useCases || [];
                const updatedUseCases = useCases.map(uc => {
                    if (uc.id === selectedUseCaseId) {
                        return { ...uc, plantUMLs: typeof val === 'function' ? val(uc.plantUMLs || []) : val };
                    }
                    return uc;
                });
                return { ...prev, technology: { ...prev.technology, useCases: updatedUseCases } };
            });
        } else {
            // Fallback for other tracks (Legacy behavior)
            const currentVal = allTracksData[activeTrack]?.plantUMLs || [];
            const newVal = typeof val === 'function' ? val(currentVal) : val;
            setAllTracksData(prev => ({
                ...prev,
                [activeTrack]: { ...prev[activeTrack], plantUMLs: newVal }
            }));
        }
    };

    const setUploadedImages = (val) => {
        if (activeTrack === 'technology' && selectedUseCaseId) {
            setAllTracksData(prev => {
                const useCases = prev.technology.useCases || [];
                const updatedUseCases = useCases.map(uc => {
                    if (uc.id === selectedUseCaseId) {
                        return { ...uc, images: typeof val === 'function' ? val(uc.images || []) : val };
                    }
                    return uc;
                });
                return { ...prev, technology: { ...prev.technology, useCases: updatedUseCases } };
            });
        } else {
            // Fallback for other tracks
            const currentVal = allTracksData[activeTrack]?.images || [];
            const newVal = typeof val === 'function' ? val(currentVal) : val;
            setAllTracksData(prev => ({
                ...prev,
                [activeTrack]: { ...prev[activeTrack], images: newVal }
            }));
        }
    };

    // Use Case Actions
    const addUseCase = () => {
        const newUseCase = {
            id: Date.now(),
            title: 'New Use Case',
            description: '',
            plantUMLs: [],
            images: []
        };
        setAllTracksData(prev => ({
            ...prev,
            technology: {
                ...(prev.technology || defaultTracksData.technology),
                useCases: [...(prev.technology?.useCases || []), newUseCase]
            }
        }));
        setSelectedUseCaseId(newUseCase.id);
    };

    const updateUseCase = (id, field, value) => {
        setAllTracksData(prev => ({
            ...prev,
            technology: {
                ...prev.technology,
                useCases: prev.technology.useCases.map(uc => uc.id === id ? { ...uc, [field]: value } : uc)
            }
        }));
    };

    const deleteUseCase = (id) => {
        setAllTracksData(prev => ({
            ...prev,
            technology: {
                ...prev.technology,
                useCases: prev.technology.useCases.filter(uc => uc.id !== id)
            }
        }));
        if (selectedUseCaseId === id) setSelectedUseCaseId(null);
    };

    // Matrix State
    const [matrixData, setMatrixData] = useState([]);
    const [iterations, setIterations] = useState([]);
    const [lightboxImage, setLightboxImage] = useState(null);

    // Sync Iterations with AllTracksData 
    // Usually we would just use iterations, but to keep the UI as is (which uses allTracksData for current editing state),
    // we just need to make sure we load PAST iterations correctly.
    // However, the UI for 'allTracksData' is for the CURRENT (in-progress) iteration.
    // The 'iterations' array holds COMPLETED iterations. 

    // When we fetch data, we should populate 'iterations'.


    const trackSteps = {
        technology: [
            { name: 'Compliance Analysis', description: 'Analyze technical rules against current architecture.' },
            { name: 'Define Security Measures', description: 'Identify necessary nodes and controls.' },
            { name: 'Functional Decomposition', description: 'Break down system into functional components.' },
            { name: 'Functional Tree Structure', description: 'Map security measures to functional tree.' }
        ],
        process: [
            { name: 'Identify Operational Gaps', description: 'Find missing workflows or policies.' },
            { name: 'Classify Gap Type', description: 'Is it a Procedure, Policy, Contract, or Checklist?' },
            { name: 'Compliance Analysis', description: 'Validate against process rules.' },
            { name: 'Define Artifact', description: 'Create final flowchart or documentation.' }
        ],
        people: [
            { name: 'Assess Human Capability', description: 'Evaluate skills and awareness levels.' },
            { name: 'Classify Role/Training', description: 'Determine if training or role change is needed.' },
            { name: 'Define Governance Measure', description: 'Establish oversight and accountability.' }
        ]
    };

    const steps = activeTrack !== 'matrix' ? trackSteps[activeTrack] : [];

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = () => {
        setLoading(true);
        axios.get('/api/case-data')
            .then(res => {
                if (res.data.success) {
                    setCaseData(res.data.data);
                    setMatrixData(res.data.data.riskMatrix || []);

                    // Parse Risk Loop Iterations
                    const loop = res.data.data.riskLoop || { technology: [], process: [], people: [] };
                    const loadedIterations = [];
                    if (loop.technology) loop.technology.forEach(i => loadedIterations.push({ track: 'technology', ...i }));
                    if (loop.process) loop.process.forEach(i => loadedIterations.push({ track: 'process', ...i }));
                    if (loop.people) loop.people.forEach(i => loadedIterations.push({ track: 'people', ...i }));

                    setIterations(loadedIterations);

                    // Load Draft
                    if (res.data.data.riskLoopDraft) {
                        const rawDraft = res.data.data.riskLoopDraft;

                        // Merge with defaults to ensure complete structure and prevent crashes
                        const draft = {
                            technology: { ...defaultTracksData.technology, ...(rawDraft.technology || {}) },
                            process: { ...defaultTracksData.process, ...(rawDraft.process || {}) },
                            people: { ...defaultTracksData.people, ...(rawDraft.people || {}) }
                        };

                        // MIGRATION LOGIC: Check for legacy data in technology track
                        if (draft.technology) {
                            const tech = draft.technology;
                            const hasLegacyData = (tech.plantUMLs?.length > 0 || tech.images?.length > 0);
                            const hasUseCases = tech.useCases && tech.useCases.length > 0;

                            if (hasLegacyData && !hasUseCases) {
                                // Create Default Use Case and Move Data
                                const defaultUseCase = {
                                    id: Date.now(),
                                    title: 'General Architecture',
                                    description: 'Migrated from previous version.',
                                    plantUMLs: tech.plantUMLs || [],
                                    images: tech.images || []
                                };
                                draft.technology.useCases = [defaultUseCase];
                                // Clear root lists to cleaner state (optional, but good for data hygiene)
                                draft.technology.plantUMLs = [];
                                draft.technology.images = [];

                                // Auto-select the default
                                setSelectedUseCaseId(defaultUseCase.id);
                            } else if (hasUseCases) {
                                // Restore selection if possible, otherwise first
                                setSelectedUseCaseId(tech.useCases[0].id);
                            }
                        }

                        console.log("Merged Draft Data:", draft);
                        setAllTracksData(draft);
                    }
                }
            })
            .catch(err => console.error("Fetch Data Error:", err))
            .finally(() => setLoading(false));
    };

    const saveDraft = () => {
        axios.post('/api/save-risk-loop-draft', { draft: allTracksData })
            .then(() => console.log("Draft saved"))
            .catch(err => console.error("Error saving draft", err));
    };

    const handleImageUpload = (e) => {
        const files = Array.from(e.target.files);
        files.forEach(file => {
            const reader = new FileReader();
            reader.onload = () => {
                setUploadedImages(prev => [...prev, {
                    name: file.name,
                    dataUrl: reader.result
                }]);
            };
            reader.readAsDataURL(file);
        });
        e.target.value = ''; // Reset file input to allow re-selection
    };

    const removeImage = (index) => {
        setUploadedImages(prev => prev.filter((_, i) => i !== index));
    };



    const handleNextStep = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1);
        }
    };

    const handleCompleteIteration = () => {
        const newIteration = {
            iteration: iterations.filter(i => i.track === activeTrack).length + 1,
            timestamp: new Date().toLocaleString(),
            requirements: [...requirements],
            notes: stepNotes,
            plantUMLs: [...plantUMLs],
            images: [...uploadedImages]
        };

        const updatedIterations = [...iterations, { track: activeTrack, ...newIteration }];
        setIterations(updatedIterations);

        // Save to Server
        // We need to filter only the current track's iterations to save
        const trackIterations = updatedIterations
            .filter(i => i.track === activeTrack)
            .map(({ track, ...rest }) => rest); // Remove 'track' key as it's redundant in the specific array

        axios.post('/api/save-risk-loop', {
            track: activeTrack,
            data: trackIterations
        }).then(() => {
            console.log("Saved iteration");
        }).catch(err => console.error("Failed to save iteration", err));

        // Start Next Iteration - PERSIST DATA (Do not reset)
        setCurrentStep(0);
    };

    const addSubRequirement = (parentIndex) => {
        const parentReq = requirements[parentIndex];
        const newReqs = [...requirements];

        // Find children to determine next ID
        // Logic: specific prefix based on parent ID
        const parentId = parentReq.id;
        let nextSuffix = 1;

        // Check existing immediate children to find the next number
        // We search the array for IDs starting with parentId + '.'
        // Note: This logic assumes user sticks to the naming convention.
        // If IDs are custom text, we simplisticly append .1, .2

        // Simple heuristic: Count how many items in the list start with THIS parent ID + dot
        // This isn't perfect for nesting but works for 1 -> 1.1 -> 1.2

        const childRegex = new RegExp(`^${parentId.replace(/\./g, '\\.')}\\.(\\d+)$`);
        let maxSuffix = 0;

        requirements.forEach(r => {
            const match = r.id.match(childRegex);
            if (match) {
                const s = parseInt(match[1]);
                if (s > maxSuffix) maxSuffix = s;
            }
        });

        const newId = `${parentId}.${maxSuffix + 1}`;

        // Insert after the parent and its current children (visual grouping)
        // For simplicity, just insert immediately after parent or find the last child?
        // Let's find index to insert: after the last item that starts with parentId
        let insertIndex = parentIndex;
        for (let i = parentIndex + 1; i < requirements.length; i++) {
            if (requirements[i].id.startsWith(parentId + '.')) {
                insertIndex = i;
            } else {
                break;
            }
        }

        newReqs.splice(insertIndex + 1, 0, { id: newId, description: '', rationale: '', traceability: '' });
        setRequirements(newReqs);
    };

    // PlantUML Helpers
    const addDiagram = () => {
        const nextId = plantUMLs.length + 1;
        const newDiagram = {
            id: Date.now(),
            name: `Diagram ${nextId}`,
            code: '@startuml\nAlice -> Bob: Hello\n@enduml'
        };
        setPlantUMLs([...plantUMLs, newDiagram]);
        setExpandedDiagrams(prev => ({ ...prev, [newDiagram.id]: true }));
    };

    const updateDiagram = (id, field, value) => {
        const updated = plantUMLs.map(d => d.id === id ? { ...d, [field]: value } : d);
        setPlantUMLs(updated);
    };

    const removeDiagram = (id) => {
        setPlantUMLs(plantUMLs.filter(d => d.id !== id));
    };

    const toggleDiagram = (id) => {
        setExpandedDiagrams(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Matrix Helpers
    const addMatrixRow = () => {
        const newRow = { asset: '', vulnerability: '', threat: '', risk: '', impact: 'Medium', likelihood: 'Medium', control: '' };
        const updated = [...matrixData, newRow];
        setMatrixData(updated);
        saveMatrix(updated);
    };

    const updateMatrixRow = (index, field, value) => {
        const updated = [...matrixData];
        updated[index] = { ...updated[index], [field]: value };
        setMatrixData(updated);
    };

    const deleteMatrixRow = (index) => {
        const updated = matrixData.filter((_, i) => i !== index);
        setMatrixData(updated);
        saveMatrix(updated);
    };

    const saveMatrix = (data) => {
        // Remove the local definition of this call and rely on the new endpoint we just confirmed
        axios.post('/api/update-risk-matrix', { matrix: data })
            .catch(err => console.error("Failed to save matrix", err));
    };

    if (loading || !caseData) return <div>Loading...</div>;

    // Safety Check for Track Data
    if (activeTrack !== 'matrix' && (!allTracksData || !allTracksData[activeTrack])) {
        console.error("Critical State Error: Missing data for", activeTrack, allTracksData);
        return <div className="p-8 text-red-600">State Error: Missing data for {activeTrack}. Please refresh.</div>;
    }

    // Filter Logic for Rules
    const allRules = [
        ...(caseData.goals?.complianceRules || []),
        ...(caseData.goals?.bestPracticeRules || [])
    ];
    const trackRules = allRules.filter(r => r.type && r.type.toLowerCase() === activeTrack.toLowerCase());

    return (
        <div className="flex bg-gray-50 min-h-screen">
            <div className={`flex-1 transition-all duration-300 p-8 ${activeTrack === 'matrix' ? (isPanelMinimized ? 'pr-6' : 'pr-6') : (isPanelMinimized ? 'pr-16' : 'pr-80')}`}>
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Phase 3: Iterative Risk Process</h2>
                    <p className="text-gray-500 mt-1">Iterate through Technology, Process, and People layers to ensure coverage.</p>
                </div>

                {/* Track Selector */}
                <div className="flex space-x-4 mb-8">
                    <button onClick={() => { setActiveTrack('technology'); setCurrentStep(0); }} className={`flex-1 p-4 rounded-xl border flex flex-col items-center justify-center transition-all ${activeTrack === 'technology' ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm' : 'border-gray-200 bg-white hover:border-blue-300'}`}>
                        <Cpu className="h-6 w-6 mb-2" />
                        <span className="font-semibold">Technology</span>
                    </button>
                    <button onClick={() => { setActiveTrack('process'); setCurrentStep(0); }} className={`flex-1 p-4 rounded-xl border flex flex-col items-center justify-center transition-all ${activeTrack === 'process' ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-sm' : 'border-gray-200 bg-white hover:border-orange-300'}`}>
                        <RefreshCw className="h-6 w-6 mb-2" />
                        <span className="font-semibold">Process</span>
                    </button>
                    <button onClick={() => { setActiveTrack('people'); setCurrentStep(0); }} className={`flex-1 p-4 rounded-xl border flex flex-col items-center justify-center transition-all ${activeTrack === 'people' ? 'border-purple-500 bg-purple-50 text-purple-700 shadow-sm' : 'border-gray-200 bg-white hover:border-purple-300'}`}>
                        <Users className="h-6 w-6 mb-2" />
                        <span className="font-semibold">People</span>
                    </button>
                    <button onClick={() => { setActiveTrack('matrix'); }} className={`flex-1 p-4 rounded-xl border flex flex-col items-center justify-center transition-all ${activeTrack === 'matrix' ? 'border-red-500 bg-red-50 text-red-700 shadow-sm' : 'border-gray-200 bg-white hover:border-red-300'}`}>
                        <AlertTriangle className="h-6 w-6 mb-2" />
                        <span className="font-semibold">Risk Matrix</span>
                    </button>
                </div>

                {activeTrack === 'matrix' ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 overflow-hidden">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-gray-800">Risk Assessment Matrix</h3>
                            <div className="space-x-2">
                                <button onClick={() => saveMatrix(matrixData)} className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm font-medium flex items-center inline-flex">
                                    <Save className="h-4 w-4 mr-2" /> Save to Server
                                </button>
                                <button onClick={addMatrixRow} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium flex items-center inline-flex">
                                    <Plus className="h-4 w-4 mr-2" /> Add Risk Entry
                                </button>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Asset</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vulnerability</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Threat</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Risk</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">Impact</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">Likelihood</th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Control</th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-16">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {matrixData.map((row, idx) => (
                                        <tr key={idx} className="hover:bg-gray-50">
                                            <td className="p-2"><input type="text" value={row.asset} onChange={e => updateMatrixRow(idx, 'asset', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500" placeholder="e.g. Database" /></td>
                                            <td className="p-2"><input type="text" value={row.vulnerability} onChange={e => updateMatrixRow(idx, 'vulnerability', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500" placeholder="e.g. Unpatched" /></td>
                                            <td className="p-2"><input type="text" value={row.threat} onChange={e => updateMatrixRow(idx, 'threat', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500" placeholder="e.g. SQL Injection" /></td>
                                            <td className="p-2"><input type="text" value={row.risk} onChange={e => updateMatrixRow(idx, 'risk', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500" placeholder="e.g. Data Leak" /></td>
                                            <td className="p-2">
                                                <select value={row.impact} onChange={e => updateMatrixRow(idx, 'impact', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500">
                                                    <option>High</option><option>Medium</option><option>Low</option>
                                                </select>
                                            </td>
                                            <td className="p-2">
                                                <select value={row.likelihood} onChange={e => updateMatrixRow(idx, 'likelihood', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500">
                                                    <option>High</option><option>Medium</option><option>Low</option>
                                                </select>
                                            </td>
                                            <td className="p-2"><input type="text" value={row.control} onChange={e => updateMatrixRow(idx, 'control', e.target.value)} className="w-full text-sm border-gray-300 rounded focus:ring-red-500 focus:border-red-500" placeholder="Mitigation..." /></td>
                                            <td className="p-2 text-center">
                                                <button onClick={() => deleteMatrixRow(idx)} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                                            </td>
                                        </tr>
                                    ))}
                                    {matrixData.length === 0 && (
                                        <tr>
                                            <td colSpan="8" className="px-6 py-12 text-center text-gray-500 italic">
                                                No risks defined. Click "Add Risk Entry" to start.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left: Step Inputs */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <div className="flex justify-between items-center mb-4">
                                    <div>
                                        <h3 className="font-bold text-gray-800">
                                            Step {currentStep + 1}: {steps[currentStep].name}
                                        </h3>
                                        <p className="text-sm text-gray-500 mt-1">{steps[currentStep].description}</p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <button onClick={saveDraft} className="flex items-center px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg mr-2" title="Save current progress without completing iteration">
                                            <Save className="h-4 w-4 mr-1" /> Save Draft
                                        </button>
                                        <button
                                            onClick={() => setCurrentStep(prev => prev - 1)}
                                            disabled={currentStep <= 0}
                                            className={`flex items-center px-4 py-2 rounded text-sm font-medium ${currentStep <= 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                        >
                                            <ArrowLeft className="mr-2 h-4 w-4" /> Previous
                                        </button>
                                        <button
                                            onClick={handleNextStep}
                                            disabled={currentStep >= steps.length - 1}
                                            className={`flex items-center px-4 py-2 rounded text-sm font-medium ${currentStep >= steps.length - 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                                        >
                                            Next Step <ArrowRight className="ml-2 h-4 w-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Technology Track Specific View Toggle */}
                                {activeTrack === 'technology' && (
                                    <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6 w-fit">
                                        <button
                                            onClick={() => setTechnologyView('requirements')}
                                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${technologyView === 'requirements' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                        >
                                            Requirements
                                        </button>
                                        <button
                                            onClick={() => setTechnologyView('use_cases')}
                                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${technologyView === 'use_cases' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                        >
                                            Use Cases (Visuals)
                                        </button>
                                    </div>
                                )}

                                {/* REQUIREMENTS VIEW (Technology 'requirements' OR other tracks) */}
                                {(activeTrack !== 'technology' || technologyView === 'requirements') && (
                                    <div className="space-y-4 mt-6">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <label className="block text-sm font-medium text-gray-700">
                                                    Requirements
                                                </label>
                                                <button
                                                    onClick={() => {
                                                        // Smart ID Generation
                                                        let nextId = "1";

                                                        // Find the last ROOT item (no dots)
                                                        let lastRoot = null;
                                                        for (let i = requirements.length - 1; i >= 0; i--) {
                                                            if (!requirements[i].id.includes('.')) {
                                                                lastRoot = requirements[i];
                                                                break;
                                                            }
                                                        }

                                                        if (lastRoot) {
                                                            const lastId = lastRoot.id;
                                                            // Check for prefix-number format (e.g. REQ-001, Task-1, A1)
                                                            const match = lastId.match(/^(.*?)(\d+)$/);
                                                            if (match) {
                                                                const prefix = match[1];
                                                                const numStr = match[2];
                                                                const num = parseInt(numStr);
                                                                // Preserve padding if present (e.g. 001)
                                                                const nextNumStr = String(num + 1).padStart(numStr.length, '0');
                                                                nextId = `${prefix}${nextNumStr}`;
                                                            } else {
                                                                // Fallback? Maybe it's not numeric at all?
                                                                nextId = `${lastId}-2`;
                                                            }
                                                        } else if (requirements.length > 0) {
                                                            // No roots found? Maybe only sub-reqs exists? (Unlikely but possible if roots deleted)
                                                            // Just increment the last item's number
                                                            const last = requirements[requirements.length - 1];
                                                            const match = last.id.match(/(\d+)$/);
                                                            if (match) {
                                                                nextId = (parseInt(match[1]) + 1).toString();
                                                            }
                                                        }

                                                        setRequirements(prev => [...prev, { id: nextId, description: '', rationale: '', traceability: '' }]);
                                                    }}
                                                    className="flex items-center px-3 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
                                                >
                                                    <Plus className="h-3 w-3 mr-1" /> Add Requirement
                                                </button>
                                            </div>
                                            {requirements.length > 0 ? (
                                                <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-28">Req. ID</th>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-1/4">Rationale</th>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-24">Traceability</th>
                                                            <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase w-20"></th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100">
                                                        {requirements.map((req, idx) => (
                                                            <tr key={idx} className="hover:bg-gray-50">
                                                                <td className="px-3 py-2">
                                                                    <input
                                                                        type="text"
                                                                        value={req.id}
                                                                        onChange={(e) => {
                                                                            const updated = [...requirements];
                                                                            updated[idx] = { ...updated[idx], id: e.target.value };
                                                                            setRequirements(updated);
                                                                        }}
                                                                        className={`w-full text-xs font-mono font-bold text-indigo-700 border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 px-2 py-1 ${req.id.includes('.') ? `ml-${Math.min(req.id.split('.').length - 1, 4) * 4}` : ''}`}
                                                                    />
                                                                </td>
                                                                <td className="px-3 py-2">
                                                                    <input
                                                                        type="text"
                                                                        value={req.description}
                                                                        onChange={(e) => {
                                                                            const updated = [...requirements];
                                                                            updated[idx] = { ...updated[idx], description: e.target.value };
                                                                            setRequirements(updated);
                                                                        }}
                                                                        className="w-full text-sm border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 px-2 py-1"
                                                                        placeholder="Describe this requirement..."
                                                                    />
                                                                </td>
                                                                <td className="px-3 py-2">
                                                                    <input
                                                                        type="text"
                                                                        value={req.rationale || ''}
                                                                        onChange={(e) => {
                                                                            const updated = [...requirements];
                                                                            updated[idx] = { ...updated[idx], rationale: e.target.value };
                                                                            setRequirements(updated);
                                                                        }}
                                                                        className="w-full text-sm border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 px-2 py-1"
                                                                        placeholder="Why is this needed?"
                                                                    />
                                                                </td>
                                                                <td className="px-3 py-2">
                                                                    <input
                                                                        type="text"
                                                                        value={req.traceability || ''}
                                                                        onChange={(e) => {
                                                                            const updated = [...requirements];
                                                                            updated[idx] = { ...updated[idx], traceability: e.target.value };
                                                                            setRequirements(updated);
                                                                        }}
                                                                        className="w-full text-sm border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 px-2 py-1"
                                                                        placeholder="e.g. RULE-01"
                                                                    />
                                                                </td>
                                                                <td className="px-3 py-2 text-center flex items-center justify-end space-x-1">
                                                                    <button
                                                                        onClick={() => addSubRequirement(idx)}
                                                                        className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                                                                        title="Add Sub-requirement"
                                                                    >
                                                                        <CornerDownRight className="h-3.5 w-3.5" />
                                                                    </button>
                                                                    <button
                                                                        onClick={() => setRequirements(prev => prev.filter((_, i) => i !== idx))}
                                                                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                                                        title="Delete"
                                                                    >
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            ) : (
                                                <div className="text-center py-6 border border-dashed border-gray-200 rounded-lg text-gray-400 text-sm">
                                                    No requirements defined yet. Click "Add Requirement" to start.
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Notes / Observations
                                            </label>
                                            <textarea
                                                value={stepNotes}
                                                onChange={(e) => setStepNotes(e.target.value)}
                                                className="w-full h-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                                                placeholder="Add your notes for this step..."
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* USE CASES VIEW (Specific to Technology Track) */}
                                {activeTrack === 'technology' && technologyView === 'use_cases' && (
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6 min-h-[400px]">
                                        {/* Use Case Sidebar */}
                                        <div className="md:col-span-1 border-r border-gray-100 pr-4">
                                            <div className="flex justify-between items-center mb-3">
                                                <h4 className="font-bold text-gray-700 text-sm">Use Cases</h4>
                                                <button onClick={addUseCase} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded">
                                                    <Plus className="h-4 w-4" />
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {(allTracksData.technology?.useCases || []).map(uc => (
                                                    <div
                                                        key={uc.id}
                                                        onClick={() => setSelectedUseCaseId(uc.id)}
                                                        className={`p-2 rounded text-sm cursor-pointer flex justify-between group ${selectedUseCaseId === uc.id ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-gray-50 text-gray-600'}`}
                                                    >
                                                        <span className="truncate">{uc.title}</span>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); deleteUseCase(uc.id); }}
                                                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 transition-opacity"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                ))}
                                                {(allTracksData.technology?.useCases || []).length === 0 && (
                                                    <p className="text-xs text-gray-400 italic">No use cases yet.</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Use Case Detail Area */}
                                        <div className="md:col-span-3 pl-2">
                                            {selectedUseCaseId ? (
                                                <div className="space-y-6">
                                                    {(() => {
                                                        const activeUC = (allTracksData.technology?.useCases || []).find(uc => uc.id === selectedUseCaseId);
                                                        return activeUC ? (
                                                            <>
                                                                <div className="grid grid-cols-1 gap-4">
                                                                    <input
                                                                        type="text"
                                                                        value={activeUC.title}
                                                                        onChange={(e) => updateUseCase(selectedUseCaseId, 'title', e.target.value)}
                                                                        className="text-lg font-bold border-b-2 border-transparent hover:border-gray-300 focus:border-indigo-500 focus:ring-0 p-0 text-gray-800 placeholder-gray-300 h-8 transition-colors"
                                                                        placeholder="Use Case Title"
                                                                    />
                                                                    <textarea
                                                                        value={activeUC.description || ''}
                                                                        onChange={(e) => updateUseCase(selectedUseCaseId, 'description', e.target.value)}
                                                                        className="w-full text-sm border-gray-200 rounded p-2 focus:border-indigo-300 focus:ring-indigo-200"
                                                                        rows={2}
                                                                        placeholder="Brief description of this use case..."
                                                                    />
                                                                </div>

                                                                {/* Shared Visuals Components (scoped to this use case) */}
                                                                {/* DEBUG VISUALS SAFE MODE */}
                                                                <div>
                                                                    <div className="flex justify-between items-center mb-4">
                                                                        <label className="text-sm font-medium text-gray-700 flex items-center">
                                                                            <FileText className="h-4 w-4 mr-2" />
                                                                            PlantUML Diagrams
                                                                        </label>
                                                                        <button
                                                                            onClick={addDiagram}
                                                                            className="flex items-center px-3 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
                                                                        >
                                                                            <Plus className="h-3 w-3 mr-1" /> Add Diagram
                                                                        </button>
                                                                    </div>
                                                                    <div className="space-y-4">
                                                                        {plantUMLs?.map((diagram) => (
                                                                            <div key={diagram.id} className="border border-gray-200 rounded-lg overflow-hidden">
                                                                                <div className="bg-gray-50 px-4 py-3 flex justify-between items-center border-b border-gray-200">
                                                                                    <input
                                                                                        type="text"
                                                                                        value={diagram.name}
                                                                                        onChange={(e) => updateDiagram(diagram.id, 'name', e.target.value)}
                                                                                        className="text-sm font-medium bg-transparent border-none focus:ring-0 text-gray-700 w-full mr-4"
                                                                                    />
                                                                                    <div className="flex items-center space-x-2">
                                                                                        <button onClick={() => toggleDiagram(diagram.id)} className="p-1.5 text-gray-500 hover:bg-gray-200">
                                                                                            {expandedDiagrams[diagram.id] ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                                                                        </button>
                                                                                        <button onClick={() => removeDiagram(diagram.id)} className="p-1.5 text-gray-400 hover:text-red-600">
                                                                                            <Trash2 className="h-4 w-4" />
                                                                                        </button>
                                                                                    </div>
                                                                                </div>
                                                                                {expandedDiagrams[diagram.id] && (
                                                                                    <div className="p-4 border-b border-gray-200 bg-white">
                                                                                        <textarea
                                                                                            value={diagram.code}
                                                                                            onChange={(e) => updateDiagram(diagram.id, 'code', e.target.value)}
                                                                                            className="w-full h-48 p-3 text-sm font-mono border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                                                                        />
                                                                                    </div>
                                                                                )}
                                                                                {diagram.code && (
                                                                                    <div className="p-4 bg-gray-50 flex justify-center relative group">
                                                                                        <img
                                                                                            src={`http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diagram.code)}`}
                                                                                            className="max-w-full max-h-64 object-contain cursor-zoom-in rounded bg-white shadow-sm"
                                                                                            onClick={() => setLightboxImage({ name: diagram.name, dataUrl: `http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diagram.code)}` })}
                                                                                        />
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>

                                                                <div>
                                                                    <label className="block text-sm font-medium text-gray-700 mb-2">Upload Images</label>
                                                                    <input
                                                                        type="file"
                                                                        accept="image/*"
                                                                        multiple
                                                                        onChange={handleImageUpload}
                                                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                                                                    />
                                                                    {uploadedImages?.length > 0 && (
                                                                        <div className="mt-4 grid grid-cols-2 gap-4">
                                                                            {uploadedImages.map((img, idx) => (
                                                                                <div key={idx} className="relative group">
                                                                                    <img
                                                                                        src={img.dataUrl}
                                                                                        alt={img.name}
                                                                                        className="w-full h-32 object-contain rounded-lg border border-gray-200 bg-gray-50 shadow-sm cursor-pointer"
                                                                                        onClick={() => setLightboxImage(img)}
                                                                                    />
                                                                                    <button onClick={() => removeImage(idx)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                                                                        <X className="h-3 w-3" />
                                                                                    </button>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </>
                                                        ) : <div>Select a use case</div>;
                                                    })()}
                                                </div >
                                            ) : (
                                                <div className="h-full flex flex-col items-center justify-center text-gray-400">
                                                    <Layers className="h-12 w-12 mb-3 opacity-20" />
                                                    <p>Select or create a Use Case to view details</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* LEGACY VIEW: Process/People Tracks (Unchanged) */}
                                {activeTrack !== 'technology' && (
                                    <div className="space-y-6 pt-6 border-t border-gray-100">
                                        {/* Visuals for Non-Tech Tracks remain at bottom */}
                                        <div>
                                            <div className="flex justify-between items-center mb-4">
                                                <label className="text-sm font-medium text-gray-700 flex items-center">
                                                    <FileText className="h-4 w-4 mr-2" />
                                                    PlantUML Diagrams
                                                </label>
                                                <button
                                                    onClick={addDiagram}
                                                    className="flex items-center px-3 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
                                                >
                                                    <Plus className="h-3 w-3 mr-1" /> Add Diagram
                                                </button>
                                            </div>

                                            {plantUMLs.length === 0 ? (
                                                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg text-gray-400 text-sm">
                                                    No diagrams created. Click "Add Diagram" to start.
                                                </div>
                                            ) : (
                                                <div className="space-y-6">
                                                    {plantUMLs.map((diagram) => (
                                                        <div key={diagram.id} className="border border-gray-200 rounded-lg overflow-hidden">
                                                            {/* Header */}
                                                            <div className="bg-gray-50 px-4 py-3 flex justify-between items-center border-b border-gray-200">
                                                                <input
                                                                    type="text"
                                                                    value={diagram.name}
                                                                    onChange={(e) => updateDiagram(diagram.id, 'name', e.target.value)}
                                                                    className="text-sm font-medium bg-transparent border-none focus:ring-0 text-gray-700 w-full mr-4"
                                                                />
                                                                <div className="flex items-center space-x-2">
                                                                    <button
                                                                        onClick={() => toggleDiagram(diagram.id)}
                                                                        className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-md transition-colors"
                                                                        title={expandedDiagrams[diagram.id] ? "Minimize Code" : "Maximize Code"}
                                                                    >
                                                                        {expandedDiagrams[diagram.id] ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                                                    </button>
                                                                    <button
                                                                        onClick={() => removeDiagram(diagram.id)}
                                                                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                                        title="Remove Diagram"
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {/* Editor (Collapsible) */}
                                                            {expandedDiagrams[diagram.id] && (
                                                                <div className="p-4 border-b border-gray-200 bg-white">
                                                                    <textarea
                                                                        value={diagram.code}
                                                                        onChange={(e) => updateDiagram(diagram.id, 'code', e.target.value)}
                                                                        className="w-full h-48 p-3 text-sm font-mono border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                                                        placeholder="@startuml\n..."
                                                                    />
                                                                </div>
                                                            )}

                                                            {/* Preview (Always Visible if code exists) */}
                                                            {diagram.code && (
                                                                <div className="p-4 bg-gray-50 flex justify-center relative group">
                                                                    <img
                                                                        src={`http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diagram.code)}`}
                                                                        alt={diagram.name}
                                                                        className="max-w-full max-h-96 object-contain cursor-zoom-in rounded bg-white shadow-sm"
                                                                        onClick={() => setLightboxImage({
                                                                            name: diagram.name,
                                                                            dataUrl: `http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diagram.code)}`
                                                                        })}
                                                                    />
                                                                    <div className="absolute bottom-4 right-4 bg-black/50 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                                        <ZoomIn className="h-4 w-4" />
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Upload Images / Diagrams
                                            </label>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                onChange={handleImageUpload}
                                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                            />
                                            {uploadedImages.length > 0 && (
                                                <div className="mt-4 space-y-4">
                                                    {uploadedImages.map((img, idx) => (
                                                        <div key={idx} className="relative group">
                                                            <img
                                                                src={img.dataUrl}
                                                                alt={img.name}
                                                                className="w-full h-64 object-contain rounded-lg border border-gray-200 bg-gray-50 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                                                                onClick={() => setLightboxImage(img)}
                                                            />
                                                            <div className="absolute bottom-8 right-2 bg-black/50 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                                <ZoomIn className="h-4 w-4" />
                                                            </div>
                                                            <button
                                                                onClick={() => removeImage(idx)}
                                                                className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                                                            >
                                                                <X className="h-4 w-4" />
                                                            </button>
                                                            <p className="text-xs text-gray-600 mt-1 truncate">{img.name}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Complete Iteration Button - shown on final step */}
                            {currentStep >= steps.length - 1 && (
                                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-5 rounded-xl border border-green-200 mt-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-semibold text-green-800">Iteration Complete</h4>
                                            <p className="text-sm text-green-600 mt-1">Save this iteration's work and start a new pass through {activeTrack}.</p>
                                        </div>
                                        <button
                                            onClick={handleCompleteIteration}
                                            className="flex items-center px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-semibold shadow-sm transition-colors"
                                        >
                                            <RotateCcw className="h-4 w-4 mr-2" /> Complete & New Iteration
                                        </button>
                                    </div>
                                    {iterations.filter(i => i.track === activeTrack).length > 0 && (
                                        <p className="text-xs text-green-500 mt-2">
                                            {iterations.filter(i => i.track === activeTrack).length} previous iteration(s) saved
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Past Iterations */}
                            {/* Past Iterations */}
                            {iterations.filter(i => i.track === activeTrack).length > 0 && (
                                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 mt-6">
                                    <h4 className="font-bold text-gray-800 mb-3 flex items-center">
                                        <RotateCcw className="h-4 w-4 mr-2 text-gray-500" />
                                        Past Iterations ({activeTrack})
                                    </h4>
                                    <div className="space-y-3">
                                        {iterations.filter(i => i.track === activeTrack).map((iter, idx) => (
                                            <div key={idx} className="p-3 border border-gray-100 rounded-lg bg-gray-50/50 text-sm">
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="font-semibold text-indigo-700">Iteration {iter.iteration}</span>
                                                    <span className="text-xs text-gray-400">{iter.timestamp}</span>
                                                </div>
                                                <div className="grid grid-cols-3 gap-2 text-xs text-gray-500">
                                                    <span>{(iter.requirements?.length || 0)} requirement(s)</span>
                                                    <span>{iter.notes ? 'Has notes' : 'No notes'}</span>
                                                    <span>{(iter.images?.length || 0)} image(s)</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Right: Rules for this Track */}
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-full max-h-[500px] overflow-y-auto">
                                <h3 className="font-bold text-gray-800 mb-4 flex items-center sticky top-0 bg-white pb-2 border-b border-gray-100">
                                    <FileText className="h-4 w-4 mr-2 text-gray-500" />
                                    Applicable Rules ({activeTrack})
                                </h3>

                                {trackRules.length > 0 ? (
                                    <div className="space-y-3">
                                        {trackRules.map((rule, idx) => (
                                            <div key={idx} className="p-3 border border-gray-100 rounded bg-gray-50/50 text-sm hover:bg-indigo-50 transition-colors">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="font-bold text-indigo-700 text-xs">{(rule.id || '').replace(/\*\*/g, '')}</span>
                                                    <span className="font-mono text-[10px] text-gray-400 bg-white px-1 border rounded">{(rule.traceability || '').replace(/\*\*/g, '')}</span>
                                                </div>
                                                <div className="text-gray-700 text-xs leading-relaxed prose prose-sm max-w-none">
                                                    <ReactMarkdown>{rule.statement}</ReactMarkdown>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-400 text-center py-8">No specific rules found for {activeTrack}. check Phase 2 inputs.</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Traceability Panel */}
            {activeTrack !== 'matrix' && (
                <TraceabilityPanel
                    context={caseData.context}
                    businessGoals={caseData.businessGoals}
                    compliance={caseData.compliance}
                    goals={caseData.goals}
                    rulesCatalog={caseData.goals?.rules}
                    isMinimized={isPanelMinimized}
                    setIsMinimized={setIsPanelMinimized}
                />
            )}

            {/* Image Lightbox Modal */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-8"
                    onClick={() => setLightboxImage(null)}
                    onKeyDown={(e) => e.key === 'Escape' && setLightboxImage(null)}
                >
                    <button
                        onClick={() => setLightboxImage(null)}
                        className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition-colors"
                    >
                        <X className="h-6 w-6" />
                    </button>
                    <div className="max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                        <img
                            src={lightboxImage.dataUrl}
                            alt={lightboxImage.name}
                            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                        />
                        <p className="text-white/70 text-sm text-center mt-3">{lightboxImage.name}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Phase3;
